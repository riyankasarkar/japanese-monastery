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

// Smooth GSAP-scrubbed continuous camera journey through exterior -> 1F -> staircase -> 2F -> balcony,
// paired with optional free OrbitControls exploration mode.
export default function CameraRig({
  scrollProgress = 0,
  scrollProgressRef = null,
  exploreMode = false,
  activeActIndex = 0,
}) {
  const { camera } = useThree();
  const controlsRef = useRef(null);
  const currentLookAt = useRef(new THREE.Vector3(...CAMERA_PATH_WAYPOINTS[0].look));
  const parallax = useRef({ x: 0, y: 0 });
  const tweenProxy = useRef({ progress: 0 });
  const activeTween = useRef(null);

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

  useEffect(() => {
    const handlePointerMove = (e) => {
      parallax.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
      parallax.current.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', handlePointerMove);
  }, []);

  // Bidirectional GSAP scrub tween glides camera smoothly up OR down the building on scroll.
  useEffect(() => {
    if (exploreMode) return undefined;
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
  }, [scrollProgress, exploreMode]);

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
    activeTween.current?.kill();

    gsap.to(camera.position, {
      x: act.position[0],
      y: act.position[1],
      z: act.position[2],
      duration: 0.9,
      ease: 'power3.inOut',
      overwrite: true,
    });
    gsap.to(currentLookAt.current, {
      x: act.lookAt[0],
      y: act.lookAt[1],
      z: act.lookAt[2],
      duration: 0.9,
      ease: 'power3.inOut',
      overwrite: true,
    });
    return undefined;
  }, [exploreMode, activeActIndex, camera]);

  useFrame((state) => {
    if (exploreMode) {
      if (controlsRef.current) {
        currentLookAt.current.copy(controlsRef.current.target);
      }
      return;
    }

    const p = Math.max(0, Math.min(1, tweenProxy.current.progress));
    // Keep sliding shoji doors tightly synchronized with the smoothed camera progress!
    if (scrollProgressRef) {
      scrollProgressRef.current = p;
    }

    const nextFov = evaluatePath(p, posCurve, lookCurve, tmpPos, tmpTarget);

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
      />
    );
  }

  return null;
}
