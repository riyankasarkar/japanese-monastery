import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import gsap from 'gsap';
import * as THREE from 'three';
import { CAMERA_ACTS, CAMERA_PATH_WAYPOINTS } from '../config/sceneConfig.js';

// Samples a piecewise-linear normalized progress parameter across CAMERA_PATH_WAYPOINTS
// so each architectural zone (exterior, doors, 1F hall, stairs, 2F rooms, balcony) matches exact scroll %.
function evaluatePath(p, posCurve, lookCurve, outPos, outLook) {
  const n = CAMERA_PATH_WAYPOINTS.length - 1;
  let seg = 0;
  while (seg < n - 1 && CAMERA_PATH_WAYPOINTS[seg + 1].p < p) {
    seg += 1;
  }
  const p0 = CAMERA_PATH_WAYPOINTS[seg].p;
  const p1 = CAMERA_PATH_WAYPOINTS[seg + 1].p;
  const localT = p1 > p0 ? (p - p0) / (p1 - p0) : 0;
  const u = Math.max(0, Math.min(1, (seg + localT) / n));

  posCurve.getPoint(u, outPos);
  lookCurve.getPoint(u, outLook);

  return THREE.MathUtils.lerp(
    CAMERA_PATH_WAYPOINTS[seg].fov,
    CAMERA_PATH_WAYPOINTS[seg + 1].fov,
    localT
  );
}

const REF_ASPECT = 16 / 9;
const MIN_DESKTOP_WIDTH = 1280;

// Smooth exterior pullback limit per camera progress zone so pulled-back portrait cameras
// stay strictly clear of CedarForest (z < 28), foreground BambooGroves (x > 17.4),
// garden lanterns, and the waterfall observation deck.
function getMaxExteriorPullback(p) {
  if (p < 0.11) {
    // Approach: ramp cleanly to 0 before crossing into the shoji doorway.
    return 3.2 * (1 - THREE.MathUtils.smoothstep(p, 0.06, 0.11));
  }
  if (p > 0.6) {
    const exitBlend = THREE.MathUtils.smoothstep(p, 0.6, 0.65);
    let zoneMax = 2.0; // Flower Garden stays strictly east of bamboo grove (x <= 17.4)
    if (p >= 0.72 && p < 0.87) {
      zoneMax = THREE.MathUtils.lerp(2.0, 3.5, (p - 0.72) / 0.15);
    } else if (p >= 0.87) {
      zoneMax = THREE.MathUtils.lerp(3.5, 3.2, Math.min(1, (p - 0.87) / 0.13));
    }
    return zoneMax * exitBlend;
  }
  return 0;
}

// Computes subtle, distortion-free FOV & exterior pullback adjustments for portrait/narrow
// and ultrawide viewports while preserving exact desktop framing at 1280px+ widescreen.
function getResponsiveCameraAdjust(baseFov, width, height, p) {
  const aspect = width / Math.max(1, height);

  if (width >= MIN_DESKTOP_WIDTH && aspect >= 1.55 && aspect <= 2.15) {
    return { fov: baseFov, pullBack: 0, targetLift: 0 };
  }

  const isIndoors = p >= 0.1 && p <= 0.6;

  if (aspect < REF_ASPECT) {
    const deficit = THREE.MathUtils.clamp((REF_ASPECT - aspect) / (REF_ASPECT - 0.45), 0, 1);
    const maxFovBoost = isIndoors ? 8 : 12;
    const fov = Math.min(isIndoors ? 62 : 58, baseFov + deficit * maxFovBoost);
    const maxPull = getMaxExteriorPullback(p);
    const pullBack = maxPull * Math.pow(deficit, 1.1);
    const targetLift = maxPull > 0 ? -0.45 * deficit : 0;
    return { fov, pullBack, targetLift };
  }

  // Gentle clamp on extreme ultrawide screens (21:9+ / landscape phones) to prevent edge stretch.
  const wideFactor = THREE.MathUtils.clamp((aspect - 2.15) / 0.85, 0, 1);
  return {
    fov: Math.max(36, baseFov - wideFactor * 3.5),
    pullBack: 0,
    targetLift: 0,
  };
}

// Smooth GSAP-scrubbed continuous camera journey through exterior -> 1F -> staircase -> 2F -> balcony,
// paired with optional free OrbitControls exploration mode.
export default function CameraRig({
  scrollProgress = 0,
  scrollProgressRef = null,
  rawScrollProgressRef = null,
  exploreMode = false,
  activeActIndex = 0,
}) {
  const { camera, size } = useThree();
  const controlsRef = useRef(null);
  const currentLookAt = useRef(new THREE.Vector3(...CAMERA_PATH_WAYPOINTS[0].look));
  const parallax = useRef({ x: 0, y: 0 });
  const tweenProxy = useRef({ progress: 0 });
  const activeTween = useRef(null);
  const lastScrollTarget = useRef(-1);
  const sizeRef = useRef(size);
  sizeRef.current = size;

  const { posCurve, lookCurve } = useMemo(() => {
    const posPts = CAMERA_PATH_WAYPOINTS.map((w) => new THREE.Vector3(...w.pos));
    const lookPts = CAMERA_PATH_WAYPOINTS.map((w) => new THREE.Vector3(...w.look));
    return {
      posCurve: new THREE.CatmullRomCurve3(posPts, false, 'centripetal', 0.5),
      lookCurve: new THREE.CatmullRomCurve3(lookPts, false, 'centripetal', 0.5),
    };
  }, []);

  const tmpPos = useMemo(() => new THREE.Vector3(), []);
  const tmpTarget = useMemo(() => new THREE.Vector3(), []);
  const tmpDir = useMemo(() => new THREE.Vector3(), []);

  // Run subtle cursor parallax ONLY on fine-pointer (mouse/trackpad) devices; never on touch.
  useEffect(() => {
    const mq = window.matchMedia('(pointer: fine)');
    let listening = false;

    const handlePointerMove = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      parallax.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
      parallax.current.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };

    const syncListener = () => {
      if (mq.matches && !listening) {
        window.addEventListener('pointermove', handlePointerMove, { passive: true });
        listening = true;
      } else if (!mq.matches && listening) {
        window.removeEventListener('pointermove', handlePointerMove);
        listening = false;
        parallax.current.x = 0;
        parallax.current.y = 0;
      }
    };

    syncListener();
    mq.addEventListener?.('change', syncListener);
    return () => {
      mq.removeEventListener?.('change', syncListener);
      if (listening) {
        window.removeEventListener('pointermove', handlePointerMove);
      }
    };
  }, []);

  useEffect(() => {
    return () => {
      activeTween.current?.kill();
    };
  }, []);

  // Bidirectional GSAP scrub tween glides camera smoothly up OR down the building on scroll
  // (also driven directly by rawScrollProgressRef inside useFrame to avoid per-scroll React renders).
  useEffect(() => {
    if (exploreMode || rawScrollProgressRef) return undefined;
    activeTween.current?.kill();
    activeTween.current = gsap.to(tweenProxy.current, {
      progress: scrollProgress,
      duration: 0.85,
      ease: 'power2.out',
      overwrite: true,
    });
    return () => {
      activeTween.current?.kill();
    };
  }, [scrollProgress, exploreMode, rawScrollProgressRef]);

  // Smoothly restore the active chapter camera when leaving Explore mode.
  useEffect(() => {
    if (exploreMode) {
      if (controlsRef.current) {
        controlsRef.current.target.copy(currentLookAt.current);
        controlsRef.current.update();
      }
      return undefined;
    }

    const act = CAMERA_ACTS[activeActIndex] || CAMERA_ACTS[0];
    tweenProxy.current.progress = act.progress;
    lastScrollTarget.current = act.progress;
    activeTween.current?.kill();

    const { pullBack, targetLift } = getResponsiveCameraAdjust(
      act.fov,
      sizeRef.current.width,
      sizeRef.current.height,
      act.progress
    );

    let destX = act.position[0];
    let destY = act.position[1];
    let destZ = act.position[2];
    if (pullBack > 0) {
      tmpDir
        .set(
          act.position[0] - act.lookAt[0],
          act.position[1] - act.lookAt[1],
          act.position[2] - act.lookAt[2]
        )
        .normalize();
      destX += tmpDir.x * pullBack;
      // Never dip below the authored exterior camera height on pullback.
      destY = Math.max(destY, destY + tmpDir.y * pullBack);
      destZ += tmpDir.z * pullBack;
    }

    const posTween = gsap.to(camera.position, {
      x: destX,
      y: destY,
      z: destZ,
      duration: 0.9,
      ease: 'power3.inOut',
      overwrite: true,
    });
    const lookTween = gsap.to(currentLookAt.current, {
      x: act.lookAt[0],
      y: act.lookAt[1] + targetLift,
      z: act.lookAt[2],
      duration: 0.9,
      ease: 'power3.inOut',
      overwrite: true,
    });
    return () => {
      posTween.kill();
      lookTween.kill();
    };
  }, [exploreMode, activeActIndex, camera, tmpDir]);

  useFrame((state) => {
    if (exploreMode) {
      if (controlsRef.current) {
        currentLookAt.current.copy(controlsRef.current.target);
      }
      return;
    }

    if (rawScrollProgressRef) {
      const targetP = rawScrollProgressRef.current;
      if (Math.abs(targetP - lastScrollTarget.current) > 0.0005) {
        lastScrollTarget.current = targetP;
        activeTween.current?.kill();
        activeTween.current = gsap.to(tweenProxy.current, {
          progress: targetP,
          duration: 0.85,
          ease: 'power2.out',
          overwrite: true,
        });
      }
    }

    const p = Math.max(0, Math.min(1, tweenProxy.current.progress));
    // Keep sliding shoji doors tightly synchronized with the smoothed camera progress!
    if (scrollProgressRef) {
      scrollProgressRef.current = p;
    }

    const baseFov = evaluatePath(p, posCurve, lookCurve, tmpPos, tmpTarget);
    const { fov: nextFov, pullBack, targetLift } = getResponsiveCameraAdjust(
      baseFov,
      sizeRef.current.width,
      sizeRef.current.height,
      p
    );

    if (pullBack > 0) {
      tmpDir.subVectors(tmpPos, tmpTarget).normalize();
      tmpPos.x += tmpDir.x * pullBack;
      tmpPos.y = Math.max(tmpPos.y, tmpPos.y + tmpDir.y * pullBack);
      tmpPos.z += tmpDir.z * pullBack;
    }
    if (targetLift !== 0) {
      tmpTarget.y += targetLift;
    }

    // Subtle human-scale breathing + tighter parallax indoors so camera never clips walls/stairs!
    const isIndoors = p > 0.2 && p < 0.88;
    const amp = isIndoors ? 0.08 : 0.34;
    const t = state.clock.elapsedTime;
    const breathX = Math.sin(t * 0.28) * (amp * 0.25) + parallax.current.x * amp;
    const breathY = Math.cos(t * 0.22) * (amp * 0.14) - parallax.current.y * (amp * 0.35);

    camera.position.lerp(
      tmpPos.set(tmpPos.x + breathX, tmpPos.y + breathY, tmpPos.z),
      0.14
    );
    currentLookAt.current.lerp(tmpTarget, 0.14);
    camera.lookAt(currentLookAt.current);

    if (Math.abs(camera.fov - nextFov) > 0.04) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, nextFov, 0.1);
      camera.updateProjectionMatrix();
    }
  });

  if (exploreMode) {
    return (
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.06}
        enablePan={false}
        minDistance={4.0}
        maxDistance={56}
        minPolarAngle={0.28}
        maxPolarAngle={Math.PI * 0.485}
        touches={{
          ONE: THREE.TOUCH.ROTATE,
          TWO: THREE.TOUCH.DOLLY_ROTATE,
        }}
      />
    );
  }

  return null;
}
