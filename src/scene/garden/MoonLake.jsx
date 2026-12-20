import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { LANDMARKS, NIGHT_THEME } from '../../config/sceneConfig.js';
import { createSakuraBlossomTexture, createWaterNormalTexture } from '../../utils/proceduralTextures.js';
import {
  createNaturalCliffTextures,
  createSoftGlowTexture,
} from '../../utils/beautificationTextures.js';
import { createSeededRandom, getTerrainHeight } from '../../utils/terrainMath.js';
import JapaneseRoof from '../architecture/JapaneseRoof.jsx';
import { useSanctuaryMaterials } from '../architecture/useSanctuaryMaterials.js';

// Generates a seamless vertical waterfall ribbon CanvasTexture with soft moonlit foaming streaks.
function createWaterfallTexture() {
  const width = 128;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const rand = createSeededRandom(5519);

  ctx.clearRect(0, 0, width, height);
  const bg = ctx.createLinearGradient(0, 0, width, 0);
  bg.addColorStop(0, 'rgba(130, 174, 224, 0)');
  bg.addColorStop(0.16, 'rgba(165, 206, 248, 0.56)');
  bg.addColorStop(0.5, 'rgba(232, 246, 255, 0.92)');
  bg.addColorStop(0.84, 'rgba(165, 206, 248, 0.56)');
  bg.addColorStop(1, 'rgba(130, 174, 224, 0)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  for (let i = 0; i < 48; i += 1) {
    const x = 12 + rand() * (width - 24);
    const y = rand() * height;
    const h = 44 + rand() * 96;
    const w = 1.6 + rand() * 4.4;
    const alpha = 0.28 + rand() * 0.6;
    ctx.fillStyle = `rgba(246, 252, 255, ${alpha.toFixed(2)})`;
    ctx.fillRect(x, y, w, h);
    if (y + h > height) ctx.fillRect(x, y - height, w, h);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// Displaces a low-poly cylinder/box into an irregular jagged natural rock slab (never a smooth ball!).
function buildJaggedCliffGeometry(rx, ry, rz, seed) {
  const geo = new THREE.DodecahedronGeometry(1, 2);
  const pos = geo.attributes.position;
  const rand = createSeededRandom(seed);
  const p1 = rand() * Math.PI * 2;
  const p2 = rand() * Math.PI * 2;

  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const crag =
      1 +
      Math.sin(x * 3.1 + p1) * 0.16 +
      Math.cos(y * 2.7 + p2) * 0.14 +
      Math.sin(z * 3.5 + y * 1.9) * 0.12;
    // Slightly flatten front waterfall face and broaden lower base for natural cliff geology.
    const baseBroad = y < 0 ? 1.18 : 0.88;
    pos.setXYZ(i, x * rx * crag * baseBroad, y * ry * (0.94 + Math.cos(x * 2.3) * 0.08), z * rz * crag);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildMoonLakeGeometry() {
  const { radiusX, radiusZ } = LANDMARKS.moonLake;
  const segments = 64;
  const shape = new THREE.Shape();
  for (let i = 0; i <= segments; i += 1) {
    const ang = (i / segments) * Math.PI * 2;
    const wobble = 1 - Math.sin(ang * 4 + 0.9) * 0.065 - Math.cos(ang * 3 - 0.4) * 0.045;
    const px = Math.cos(ang) * radiusX * wobble;
    const py = -Math.sin(ang) * radiusZ * wobble;
    if (i === 0) shape.moveTo(px, py);
    else shape.lineTo(px, py);
  }
  return new THREE.ShapeGeometry(shape, 1);
}

// Destination 2 (THE MOONWALK — Fairytale World) & Destination 3 (THE MAJESTIC WATERFALL).
export default function MoonLake({
  pondReflection = true,
  reflectionRes = 384,
  sprayCount = 28,
  splashCount = 36,
  lakeFireflyCount = 32,
  castShadow = true,
}) {
  const { center, waterY } = LANDMARKS.moonLake;
  const deckPos = LANDMARKS.viewingDeck.position;
  const wfPos = LANDMARKS.waterfall.position;
  const ftnPos = LANDMARKS.fountain.position;
  const m = useSanctuaryMaterials();

  const lakeGeo = useMemo(() => buildMoonLakeGeometry(), []);
  const normalMap = useMemo(() => createWaterNormalTexture(), []);
  const normalScale = useMemo(() => new THREE.Vector2(0.045, 0.045), []);
  const tmpCamDir = useMemo(() => new THREE.Vector3(), []);
  const tmpToLake = useMemo(() => new THREE.Vector3(), []);
  const waterfallTex = useMemo(() => createWaterfallTexture(), []);
  const waterfallFastTex = useMemo(() => {
    const clone = waterfallTex.clone();
    clone.wrapS = THREE.ClampToEdgeWrapping;
    clone.wrapT = THREE.RepeatWrapping;
    clone.needsUpdate = true;
    return clone;
  }, [waterfallTex]);
  const cliffTextures = useMemo(() => createNaturalCliffTextures(), []);
  const sakuraTex = useMemo(() => createSakuraBlossomTexture(), []);
  const mistTex = useMemo(() => createSoftGlowTexture('rgba(204, 226, 255, 0.72)'), []);
  const fireflyTex = useMemo(() => createSoftGlowTexture('rgba(232, 255, 130, 0.95)'), []);

  const cliffRockMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#2c394a',
        map: cliffTextures.map,
        bumpMap: cliffTextures.bumpMap,
        bumpScale: 0.24,
        roughness: 0.88,
        metalness: 0.08,
      }),
    [cliffTextures]
  );
  const mossCapMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#214032', roughness: 0.94, metalness: 0.02 }),
    []
  );

  // Irregular jagged sculpted cliff masses (zero symmetrical spheres!).
  const cliffGeos = useMemo(
    () => ({
      main: buildJaggedCliffGeometry(7.8, 10.6, 4.4, 101),
      left: buildJaggedCliffGeometry(5.6, 8.2, 3.8, 207),
      right: buildJaggedCliffGeometry(6.2, 9.0, 3.9, 319),
      farLeft: buildJaggedCliffGeometry(4.8, 6.4, 3.2, 411),
      farRight: buildJaggedCliffGeometry(5.1, 6.8, 3.4, 523),
    }),
    []
  );

  const [reflectorObj, setReflectorObj] = useState(null);
  const koiRefs = useRef([]);
  const splashRef = useRef(null);
  const splashOuterRef = useRef(null);
  const splashDropsRef = useRef(null);
  const sprayRef = useRef(null);
  const fireflyRef = useRef(null);
  const streamRef = useRef(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    if (!pondReflection || reflectionRes <= 0) {
      setReflectorObj(null);
      return undefined;
    }
    const rGeo = lakeGeo.clone();
    const reflector = new Reflector(rGeo, {
      clipBias: 0.004,
      textureWidth: reflectionRes,
      textureHeight: reflectionRes,
      color: 0x6c8ec4,
      multisample: 0,
    });
    reflector.rotation.x = -Math.PI / 2;
    reflector.position.set(center[0], waterY, center[2]);
    reflector.name = 'moon-lake-planar-reflector';
    setReflectorObj(reflector);

    return () => {
      reflector.dispose?.();
      reflector.getRenderTarget?.().dispose();
      rGeo.dispose();
    };
  }, [pondReflection, reflectionRes, lakeGeo, center, waterY]);

  useEffect(() => {
    return () => {
      lakeGeo.dispose();
      normalMap.dispose();
      waterfallTex.dispose();
      waterfallFastTex.dispose();
      cliffTextures.map.dispose();
      cliffTextures.bumpMap.dispose();
      sakuraTex.dispose();
      mistTex.dispose();
      fireflyTex.dispose();
      cliffRockMat.dispose();
      mossCapMat.dispose();
      Object.values(cliffGeos).forEach((g) => g.dispose());
    };
  }, [
    lakeGeo,
    normalMap,
    waterfallTex,
    waterfallFastTex,
    cliffTextures,
    sakuraTex,
    mistTex,
    fireflyTex,
    cliffRockMat,
    mossCapMat,
    cliffGeos,
  ]);

  // Shoreline boulders framing the lake organically.
  const boulders = useMemo(() => {
    const rand = createSeededRandom(6143);
    const list = [];
    for (let i = 0; i < 40; i += 1) {
      const ang = (i / 40) * Math.PI * 2 + (rand() - 0.5) * 0.1;
      const wobble = 1 - Math.sin(ang * 4 + 0.9) * 0.065 - Math.cos(ang * 3 - 0.4) * 0.045;
      const wx = center[0] + Math.cos(ang) * (LANDMARKS.moonLake.radiusX + 0.9) * wobble;
      const wz = center[2] + Math.sin(ang) * (LANDMARKS.moonLake.radiusZ + 0.7) * wobble;
      if (Math.hypot(wx - deckPos[0], wz - deckPos[2]) < 4.5) continue;
      if (Math.hypot(wx - 66.2, wz - 12.6) < 4.8) continue;
      list.push({
        x: wx,
        y: Math.max(getTerrainHeight(wx, wz) - 0.08, waterY - 0.1),
        z: wz,
        sx: 0.75 + rand() * 1.15,
        sy: 0.34 + rand() * 0.46,
        sz: 0.65 + rand() * 1.0,
        rotY: rand() * Math.PI * 2,
      });
    }
    return list;
  }, [center, waterY, deckPos]);

  const koiList = useMemo(
    () => [
      { cx: 59.5, cz: 3.4, rx: 4.0, rz: 2.2, speed: 0.22, phase: 0.2, color: '#f0783c' },
      { cx: 63.2, cz: 1.5, rx: 3.6, rz: 2.6, speed: -0.18, phase: 1.8, color: '#f5efe6' },
      { cx: 59.0, cz: 0.8, rx: 3.2, rz: 2.1, speed: 0.25, phase: 3.4, color: '#e04f2f' },
      { cx: 67.4, cz: 4.8, rx: 4.5, rz: 2.4, speed: 0.19, phase: 4.9, color: '#f2994a' },
      { cx: 65.5, cz: 5.5, rx: 3.0, rz: 1.8, speed: 0.27, phase: 0.9, color: '#e65b32' },
    ],
    []
  );

  // Rising mist puffs floating gently upward from the waterfall impact zone.
  const sprayPuffs = useMemo(() => {
    const rand = createSeededRandom(7211);
    return Array.from({ length: sprayCount }, () => ({
      x: (rand() - 0.5) * 14.0,
      baseY: 0.4 + rand() * 1.4,
      z: 0.8 + rand() * 3.8,
      scale: 2.2 + rand() * 2.8,
      phase: rand() * Math.PI * 2,
      speed: 0.45 + rand() * 0.5,
    }));
  }, [sprayCount]);

  // Physical outward-and-downward splash droplets arcing from the base impact zone under gravity.
  const splashDrops = useMemo(() => {
    const rand = createSeededRandom(7417);
    return Array.from({ length: splashCount }, () => ({
      startX: (rand() - 0.5) * 12.2,
      startY: 0.55 + rand() * 0.65,
      startZ: 0.35 + rand() * 0.8,
      vx: (rand() - 0.5) * 2.6,
      vy: 1.6 + rand() * 1.8,
      vz: 1.8 + rand() * 2.8,
      period: 0.75 + rand() * 0.55,
      phase: rand() * 1.2,
      size: 0.09 + rand() * 0.09,
    }));
  }, [splashCount]);

  // Magical lakeside fireflies floating above the bridge, pavilion & blossoms.
  const lakeFireflies = useMemo(() => {
    const rand = createSeededRandom(8221);
    return Array.from({ length: lakeFireflyCount }, () => ({
      cx: 50 + rand() * 24,
      cz: -8 + rand() * 22,
      baseY: 1.0 + rand() * 3.2,
      phase: rand() * Math.PI * 2,
      speed: 0.35 + rand() * 0.4,
    }));
  }, [lakeFireflyCount]);

  useFrame((state, delta) => {
    // Skip planar Reflector.onBeforeRender when Moon Lake is far away or behind the camera.
    if (reflectorObj) {
      const cam = state.camera;
      tmpToLake.set(center[0] - cam.position.x, waterY - cam.position.y, center[2] - cam.position.z);
      const dist = tmpToLake.length();
      if (dist < 22) {
        reflectorObj.visible = true;
      } else if (dist > 68) {
        reflectorObj.visible = false;
      } else {
        cam.getWorldDirection(tmpCamDir);
        reflectorObj.visible = tmpToLake.divideScalar(dist).dot(tmpCamDir) > -0.2;
      }
    }

    const step = Math.min(delta, 0.05);
    normalMap.offset.x += step * 0.015;
    normalMap.offset.y += step * 0.01;
    // Positive V offset scrolls texels from V=1 (top cliff lip) -> V=0 (pool surface) = DOWNWARD gravity flow!
    waterfallTex.offset.y += step * 1.18;
    waterfallFastTex.offset.y += step * 1.72;

    const t = state.clock.elapsedTime;
    // Expanding concentric foam ripples spreading outward cleanly on the horizontal pool plane (local XY).
    if (splashRef.current) {
      const cycle1 = (t * 0.45) % 1;
      const scale1 = 0.75 + cycle1 * 0.85;
      splashRef.current.scale.set(scale1, scale1, 1);
      splashRef.current.material.opacity = (1 - cycle1) * 0.52;
    }
    if (splashOuterRef.current) {
      const cycle2 = (t * 0.45 + 0.5) % 1;
      const scale2 = 0.75 + cycle2 * 1.15;
      splashOuterRef.current.scale.set(scale2, scale2, 1);
      splashOuterRef.current.material.opacity = (1 - cycle2) * 0.42;
    }
    if (streamRef.current) {
      streamRef.current.material.opacity = 0.64 + Math.sin(t * 7.5) * 0.1;
    }

    // Physical gravity-driven splash droplets bursting outward & falling downward into the pool.
    for (let i = 0; i < splashDrops.length; i += 1) {
      const d = splashDrops[i];
      const tau = (t + d.phase) % d.period;
      const x = d.startX + d.vx * tau;
      const y = Math.max(0.08, d.startY + d.vy * tau - 4.8 * tau * tau);
      const z = d.startZ + d.vz * tau;
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(d.size * (y > 0.1 ? 1 : 0.01));
      dummy.updateMatrix();
      splashDropsRef.current?.setMatrixAt(i, dummy.matrix);
    }
    if (splashDropsRef.current) splashDropsRef.current.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < sprayPuffs.length; i += 1) {
      const s = sprayPuffs[i];
      const lift = ((t * s.speed + s.phase) % 2.4) / 2.4;
      dummy.position.set(s.x + Math.sin(t * 0.6 + s.phase) * 0.6, s.baseY + lift * 2.4, s.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(s.scale * (0.75 + lift * 0.65));
      dummy.updateMatrix();
      sprayRef.current?.setMatrixAt(i, dummy.matrix);
    }
    if (sprayRef.current) sprayRef.current.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < lakeFireflies.length; i += 1) {
      const f = lakeFireflies[i];
      dummy.position.set(
        f.cx + Math.sin(t * f.speed + f.phase) * 1.6,
        f.baseY + Math.sin(t * 1.4 + f.phase) * 0.42,
        f.cz + Math.cos(t * f.speed * 0.8 + f.phase) * 1.4
      );
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(0.11 + (0.5 + 0.5 * Math.sin(t * 3.2 + f.phase * 2)) * 0.14);
      dummy.updateMatrix();
      fireflyRef.current?.setMatrixAt(i, dummy.matrix);
    }
    if (fireflyRef.current) fireflyRef.current.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < koiList.length; i += 1) {
      const mesh = koiRefs.current[i];
      if (!mesh) continue;
      const k = koiList[i];
      const ang = t * k.speed + k.phase;
      const nx = k.cx + Math.cos(ang) * k.rx;
      const nz = k.cz + Math.sin(ang) * k.rz;
      const dx = -Math.sin(ang) * k.rx * k.speed;
      const dz = Math.cos(ang) * k.rz * k.speed;
      mesh.position.set(nx, waterY - 0.16, nz);
      mesh.rotation.y = Math.atan2(dx, dz) + Math.sin(t * 4.2 + k.phase) * 0.09;
    }
  });

  // Curved Japanese arched Moon Bridge spanning the near cove!
  const bridgePlanks = useMemo(() => {
    const count = 13;
    const span = 8.4;
    const archH = 1.45;
    return Array.from({ length: count }, (_, i) => {
      const f = i / (count - 1);
      const x = (f - 0.5) * span;
      const y = Math.cos((f - 0.5) * Math.PI) * archH;
      const pitch = Math.sin((f - 0.5) * Math.PI) * (archH * Math.PI) / span;
      return { x, y, pitch };
    });
  }, []);

  return (
    <group name="moon-lake-world">
      {reflectorObj && <primitive object={reflectorObj} />}

      {/* Mirror-like midnight-indigo lake water */}
      <mesh
        key={`lake-film-${pondReflection ? 'reflect' : 'opaque'}`}
        name="moon-lake-water"
        geometry={lakeGeo}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[center[0], waterY + 0.03, center[2]]}
      >
        <meshStandardMaterial
          color={pondReflection ? '#06132b' : '#0a1e3e'}
          normalMap={normalMap}
          normalScale={normalScale}
          roughness={pondReflection ? 0.06 : 0.14}
          metalness={pondReflection ? 0.16 : 0.62}
          transparent={pondReflection}
          opacity={pondReflection ? 0.3 : 0.94}
        />
      </mesh>

      {/* Natural shoreline boulders */}
      {boulders.map((b, idx) => (
        <mesh
          key={`lb-${idx}`}
          position={[b.x, b.y, b.z]}
          rotation={[0, b.rotY, 0]}
          scale={[b.sx, b.sy, b.sz]}
          material={idx % 3 === 0 ? mossCapMat : cliffRockMat}
          receiveShadow
          castShadow={castShadow}
        >
          <dodecahedronGeometry args={[0.72, 1]} />
        </mesh>
      ))}

      {/* Peaceful swimming koi */}
      {koiList.map((k, idx) => (
        <mesh
          key={`lkoi-${idx}`}
          ref={(el) => {
            koiRefs.current[idx] = el;
          }}
          position={[k.cx, waterY - 0.16, k.cz]}
          scale={[0.18, 0.1, 0.56]}
        >
          <sphereGeometry args={[0.5, 8, 6]} />
          <meshStandardMaterial color={k.color} emissive={k.color} emissiveIntensity={0.42} roughness={0.4} />
        </mesh>
      ))}

      {/* ===== GRACEFUL ARCHED JAPANESE MOON BRIDGE (TSUKI-BASHI) ===== */}
      <group name="moon-arch-bridge" position={[57.6, waterY + 0.15, 5.2]} rotation={[0, -0.45, 0]}>
        {bridgePlanks.map((p, idx) => (
          <group key={`mbp-${idx}`} position={[p.x, p.y, 0]} rotation={[0, 0, -p.pitch]}>
            <mesh material={m.cedarWarm} receiveShadow castShadow={castShadow}>
              <boxGeometry args={[0.78, 0.18, 2.05]} />
            </mesh>
            {[-0.98, 0.98].map((sz) => (
              <mesh key={`mbr-${sz}`} position={[0, 0.42, sz]} material={m.lacquerRed}>
                <boxGeometry args={[0.82, 0.11, 0.12]} />
              </mesh>
            ))}
          </group>
        ))}
        {/* Bridge end posts with brass giboshi caps & warm lanterns */}
        {[-3.95, 3.95].map((ex) =>
          [-0.98, 0.98].map((sz) => (
            <group key={`mbe-${ex}-${sz}`} position={[ex, 0.35, sz]}>
              <mesh position={[0, 0.32, 0]} material={m.lacquerRed}>
                <boxGeometry args={[0.18, 0.95, 0.18]} />
              </mesh>
              <mesh position={[0, 0.88, 0]} material={m.goldAccent}>
                <sphereGeometry args={[0.11, 10, 8]} />
              </mesh>
            </group>
          ))
        )}
      </group>

      {/* ===== MOON-VIEWING PAVILION (TSUKIMI-TEI) BESIDE THE WATER ===== */}
      <group name="moon-viewing-pavilion" position={[65.8, waterY + 0.12, 10.6]} rotation={[0, -2.55, 0]}>
        {/* Stone base & cedar floor deck */}
        <mesh position={[0, 0.2, 0]} material={m.graniteDark} receiveShadow>
          <boxGeometry args={[5.4, 0.48, 5.4]} />
        </mesh>
        <mesh position={[0, 0.52, 0]} material={m.floorboardMaterial} receiveShadow castShadow={castShadow}>
          <boxGeometry args={[5.0, 0.2, 5.0]} />
        </mesh>
        {/* Four graceful dark cedar pillars */}
        {[
          [-2.0, -2.0],
          [2.0, -2.0],
          [-2.0, 2.0],
          [2.0, 2.0],
        ].map(([px, pz], idx) => (
          <mesh key={`pp-${idx}`} position={[px, 2.05, pz]} material={m.cedarDark} castShadow={castShadow}>
            <cylinderGeometry args={[0.14, 0.16, 3.1, 10]} />
          </mesh>
        ))}
        {/* Red-lacquered pavilion railings (open facing the lake) */}
        <mesh position={[-2.0, 1.05, 0]} material={m.lacquerRed}>
          <boxGeometry args={[0.12, 0.1, 4.1]} />
        </mesh>
        <mesh position={[2.0, 1.05, 0]} material={m.lacquerRed}>
          <boxGeometry args={[0.12, 0.1, 4.1]} />
        </mesh>
        {/* Warm hanging paper lantern glowing beneath the curved pavilion roof */}
        <mesh position={[0, 2.45, 0]} material={m.lanternCore}>
          <cylinderGeometry args={[0.24, 0.2, 0.52, 8]} />
        </mesh>
        <pointLight
          color={NIGHT_THEME.lanternGlow}
          intensity={18}
          distance={20}
          decay={1.5}
          position={[0, 2.3, 0]}
        />
        <JapaneseRoof
          position={[0, 3.55, 0]}
          width={6.6}
          depth={6.6}
          ridgeLength={1.4}
          height={1.85}
          thickness={0.16}
          cornerLift={0.48}
          rafterCountX={9}
          rafterCountZ={9}
          useSmallTiles
          showRidgeFinials
          castShadow={castShadow}
        />
      </group>

      {/* ===== WOODEN VIEWING DECK (TSUKIMI-DAI) ===== */}
      <group name="moon-viewing-deck" position={deckPos}>
        <mesh position={[1.8, 0.1, 0]} material={m.floorboardMaterial} receiveShadow castShadow={castShadow}>
          <boxGeometry args={[5.6, 0.2, 6.8]} />
        </mesh>
        {[
          [-0.6, -3.0],
          [-0.6, 3.0],
          [4.2, -3.0],
          [4.2, 3.0],
        ].map(([px, pz], idx) => (
          <mesh key={`pile-${idx}`} position={[px, -0.75, pz]} material={m.cedarDark}>
            <cylinderGeometry args={[0.14, 0.16, 1.75, 8]} />
          </mesh>
        ))}
        {[
          [4.35, -3.2],
          [4.35, 3.2],
        ].map(([lx, lz], idx) => (
          <group key={`dl-${idx}`} position={[lx, 0.2, lz]}>
            <mesh position={[0, 0.42, 0]} material={m.cedarDark}>
              <boxGeometry args={[0.24, 0.84, 0.24]} />
            </mesh>
            <mesh position={[0, 1.0, 0]} material={m.lanternCore}>
              <cylinderGeometry args={[0.14, 0.14, 0.3, 6]} />
            </mesh>
            <mesh position={[0, 1.24, 0]} material={m.graniteLight}>
              <coneGeometry args={[0.38, 0.22, 6]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Pink cherry blossom trees framing the Moonwalk shoreline */}
      {[
        { x: 52.8, z: -8.6, scale: 1.28 },
        { x: 74.2, z: 11.4, scale: 1.32 },
        { x: 61.5, z: -13.2, scale: 1.24 },
      ].map((s, idx) => {
        const y = getTerrainHeight(s.x, s.z);
        return (
          <group key={`msak-${idx}`} position={[s.x, y - 0.12, s.z]} scale={[s.scale, s.scale, s.scale]}>
            <mesh position={[0, 1.85, 0]} material={m.cedarDark} castShadow={castShadow}>
              <cylinderGeometry args={[0.18, 0.34, 3.8, 8]} />
            </mesh>
            {[
              [0, 4.3, 0, 3.2],
              [-1.6, 3.8, 0.6, 2.6],
              [1.6, 3.7, -0.4, 2.6],
              [0.3, 4.8, 0.9, 2.4],
            ].map(([bx, by, bz, bs], bi) => (
              <mesh key={`msb-${bi}`} position={[bx, by, bz]} rotation={[0.2, bi * 1.1, 0]}>
                <planeGeometry args={[bs, bs * 0.85]} />
                <meshStandardMaterial
                  map={sakuraTex}
                  transparent
                  alphaTest={0.05}
                  side={THREE.DoubleSide}
                  color="#f8d2e2"
                  emissive="#723f56"
                  emissiveIntensity={0.38}
                  depthWrite={false}
                />
              </mesh>
            ))}
          </group>
        );
      })}

      {/* Shoreline stone lanterns */}
      {[
        { x: 52.8, z: -6.2 },
        { x: 56.2, z: 12.6 },
        { x: 74.5, z: 11.4 },
        { x: 80.2, z: -4.2 },
        { x: 65.4, z: -12.6 },
      ].map((l, idx) => {
        const y = Math.max(getTerrainHeight(l.x, l.z), waterY + 0.05);
        return (
          <group key={`ll-${idx}`} position={[l.x, y - 0.04, l.z]}>
            <mesh position={[0, 0.11, 0]} material={m.graniteDark}>
              <cylinderGeometry args={[0.3, 0.38, 0.22, 6]} />
            </mesh>
            <mesh position={[0, 0.72, 0]} material={m.granite}>
              <cylinderGeometry args={[0.12, 0.16, 1.04, 8]} />
            </mesh>
            <mesh position={[0, 1.32, 0]} material={m.lanternCore}>
              <cylinderGeometry args={[0.16, 0.16, 0.32, 6]} />
            </mesh>
            <mesh position={[0, 1.62, 0]} material={m.graniteLight}>
              <coneGeometry args={[0.46, 0.28, 6]} />
            </mesh>
          </group>
        );
      })}

      {/* ===== MAJESTIC TOWERING MULTI-CASCADE WATERFALL (~17m tall x ~24m wide!) ===== */}
      <group name="mountain-waterfall" position={[wfPos[0] + 1.2, wfPos[1], wfPos[2]]} rotation={[0, -0.58, 0]}>
        {/* Sculpted jagged fractured wet-slate cliff massif */}
        <mesh geometry={cliffGeos.main} position={[0, 7.6, -5.6]} material={cliffRockMat} castShadow={castShadow} receiveShadow />
        <mesh geometry={cliffGeos.left} position={[-7.2, 5.6, -4.0]} material={cliffRockMat} castShadow={castShadow} />
        <mesh geometry={cliffGeos.right} position={[7.4, 6.2, -4.2]} material={cliffRockMat} castShadow={castShadow} />
        <mesh geometry={cliffGeos.farLeft} position={[-12.2, 4.0, -2.5]} material={cliffRockMat} />
        <mesh geometry={cliffGeos.farRight} position={[12.8, 4.4, -2.6]} material={cliffRockMat} />

        {/* Clinging moss cushions crowning rock ledges */}
        {[
          [0, 16.5, -4.2, 6.5, 1.4, 3.0],
          [-6.8, 12.6, -3.2, 4.8, 1.2, 2.4],
          [7.2, 13.6, -3.2, 5.0, 1.2, 2.5],
          [-11.8, 9.2, -2.0, 3.8, 1.1, 2.2],
          [12.2, 9.8, -2.0, 4.0, 1.1, 2.2],
        ].map(([mx, my, mz, sx, sy, sz], idx) => (
          <mesh key={`moss-${idx}`} position={[mx, my, mz]} scale={[sx, sy, sz]} material={mossCapMat}>
            <dodecahedronGeometry args={[1, 1]} />
          </mesh>
        ))}

        {/* MAIN CENTRAL CASCADE (towering 16m drop flowing strictly DOWNWARD top -> bottom!) */}
        <mesh position={[0, 7.8, -0.25]} rotation={[-0.14, 0, 0]}>
          <planeGeometry args={[6.4, 16.2]} />
          <meshBasicMaterial map={waterfallTex} transparent opacity={0.86} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0.25, 7.7, 0.25]} rotation={[-0.16, 0, 0]}>
          <planeGeometry args={[4.2, 15.8]} />
          <meshBasicMaterial map={waterfallFastTex} transparent opacity={0.64} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>

        {/* SECONDARY SIDE CASCADES (left & right streams flowing downward!) */}
        <mesh position={[-5.6, 6.0, -0.15]} rotation={[-0.12, 0.08, 0]}>
          <planeGeometry args={[2.8, 12.4]} />
          <meshBasicMaterial map={waterfallFastTex} transparent opacity={0.74} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[6.1, 6.4, -0.1]} rotation={[-0.12, -0.08, 0]}>
          <planeGeometry args={[3.2, 13.0]} />
          <meshBasicMaterial map={waterfallTex} transparent opacity={0.78} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>

        {/* Spreading concentric pool ripples, gravity splash droplets & gently rising base mist */}
        <mesh ref={splashRef} position={[0, 0.11, 1.8]} rotation={[-Math.PI * 0.5, 0, 0]}>
          <ringGeometry args={[1.8, 5.4, 28]} />
          <meshBasicMaterial color="#d2e8ff" transparent opacity={0.44} depthWrite={false} />
        </mesh>
        <mesh ref={splashOuterRef} position={[0, 0.1, 1.8]} rotation={[-Math.PI * 0.5, 0, 0]}>
          <ringGeometry args={[2.6, 6.8, 28]} />
          <meshBasicMaterial color="#b8dafc" transparent opacity={0.32} depthWrite={false} />
        </mesh>
        <instancedMesh
          key={`splash-drops-${splashDrops.length}`}
          ref={splashDropsRef}
          args={[null, null, splashDrops.length]}
        >
          <sphereGeometry args={[1, 6, 6]} />
          <meshBasicMaterial color="#e8f4ff" transparent opacity={0.78} />
        </instancedMesh>
        <instancedMesh
          key={`spray-puffs-${sprayPuffs.length}`}
          ref={sprayRef}
          args={[null, null, sprayPuffs.length]}
        >
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            map={mistTex}
            transparent
            opacity={0.34}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </instancedMesh>

        {/* Soft cool moonlight illuminating the falling water ribbons */}
        <pointLight color="#b2d0ff" intensity={24} distance={32} decay={1.5} position={[0, 8.8, 6.2]} />
      </group>

      {/* Wooden Waterfall Observation Platform overlooking the full cascade */}
      <group name="waterfall-observation-deck" position={[65.2, waterY + 0.72, -3.4]} rotation={[0, -0.58, 0]}>
        <mesh position={[0, 0, 0]} material={m.floorboardMaterial} receiveShadow castShadow={castShadow}>
          <boxGeometry args={[5.2, 0.2, 3.6]} />
        </mesh>
        {[-2.3, 2.3].map((px) =>
          [-1.5, 1.5].map((pz) => (
            <mesh key={`op-${px}-${pz}`} position={[px, -0.65, pz]} material={m.cedarDark}>
              <cylinderGeometry args={[0.12, 0.14, 1.4, 8]} />
            </mesh>
          ))
        )}
        <mesh position={[0, 0.58, -1.72]} material={m.lacquerRed}>
          <boxGeometry args={[5.2, 0.09, 0.12]} />
        </mesh>
      </group>

      {/* ===== JAPANESE STONE BASIN FOUNTAIN (TSUKUBAI) ===== */}
      <group name="stone-tsukubai-fountain" position={ftnPos} rotation={[0, 0.4, 0]}>
        <mesh position={[0, -0.05, 0]} material={m.graniteDark} receiveShadow>
          <cylinderGeometry args={[1.35, 1.5, 0.14, 10]} />
        </mesh>
        <mesh position={[0, 0.32, 0]} material={m.granite} castShadow={castShadow}>
          <cylinderGeometry args={[0.56, 0.62, 0.64, 12]} />
        </mesh>
        <mesh position={[0, 0.65, 0]} rotation={[-Math.PI * 0.5, 0, 0]}>
          <circleGeometry args={[0.42, 16]} />
          <meshStandardMaterial color="#4e79ab" roughness={0.08} metalness={0.5} />
        </mesh>
        <mesh position={[0, 0.62, -0.82]}>
          <cylinderGeometry args={[0.055, 0.065, 1.28, 8]} />
          <meshStandardMaterial color="#426b49" roughness={0.62} />
        </mesh>
        <mesh position={[0, 1.08, -0.45]} rotation={[1.28, 0, 0]}>
          <cylinderGeometry args={[0.045, 0.05, 0.88, 8]} />
          <meshStandardMaterial color="#4d7a53" roughness={0.62} />
        </mesh>
        <mesh ref={streamRef} position={[0, 0.84, -0.05]} rotation={[0.12, 0, 0]}>
          <cylinderGeometry args={[0.018, 0.032, 0.42, 6]} />
          <meshBasicMaterial color="#cfe7ff" transparent opacity={0.68} />
        </mesh>
      </group>

      {/* Magical glowing lakeside fireflies */}
      <instancedMesh
        key={`lake-fireflies-${lakeFireflies.length}`}
        ref={fireflyRef}
        args={[null, null, lakeFireflies.length]}
      >
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={fireflyTex}
          transparent
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </instancedMesh>
    </group>
  );
}
