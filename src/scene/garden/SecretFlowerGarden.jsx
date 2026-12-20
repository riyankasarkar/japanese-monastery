import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { NIGHT_THEME } from '../../config/sceneConfig.js';
import { createSakuraBlossomTexture } from '../../utils/proceduralTextures.js';
import {
  createCosmosTexture,
  createDaisyTexture,
  createHydrangeaClusterTexture,
  createSoftGlowTexture,
  createWisteriaCurtainTexture,
} from '../../utils/beautificationTextures.js';
import { createSeededRandom, getTerrainHeight } from '../../utils/terrainMath.js';
import { useSanctuaryMaterials } from '../architecture/useSanctuaryMaterials.js';

// Smooth curved world-space walkway linking Monastery pond -> Daisy Paradise -> Moonwalk bridge.
function getGardenWalkPoint(t) {
  const x = 10.2 + t * 38.6;
  const z = 4.6 - t * 2.2 + Math.sin(t * Math.PI * 1.4) * 2.4;
  return { x, z };
}

function GardenLantern({ x, z, scale = 0.96, castShadow = false }) {
  const m = useSanctuaryMaterials();
  const y = getTerrainHeight(x, z);
  return (
    <group position={[x, y - 0.04, z]} scale={[scale, scale, scale]}>
      <mesh position={[0, 0.11, 0]} material={m.graniteDark} castShadow={castShadow}>
        <cylinderGeometry args={[0.3, 0.38, 0.22, 6]} />
      </mesh>
      <mesh position={[0, 0.72, 0]} material={m.granite} castShadow={castShadow}>
        <cylinderGeometry args={[0.12, 0.16, 1.04, 8]} />
      </mesh>
      <mesh position={[0, 1.32, 0]} material={m.graniteLight}>
        <cylinderGeometry args={[0.28, 0.18, 0.18, 6]} />
      </mesh>
      <mesh position={[0, 1.56, 0]} material={m.lanternCore}>
        <cylinderGeometry args={[0.16, 0.16, 0.32, 6]} />
      </mesh>
      <mesh position={[0, 1.84, 0]} material={m.graniteLight} castShadow={castShadow}>
        <coneGeometry args={[0.46, 0.28, 6]} />
      </mesh>
    </group>
  );
}

function GardenBench({ x, z, rotY = 0 }) {
  const m = useSanctuaryMaterials();
  const y = getTerrainHeight(x, z);
  return (
    <group position={[x, y, z]} rotation={[0, rotY, 0]}>
      <mesh position={[0, 0.44, 0]} material={m.cedarWarm} castShadow receiveShadow>
        <boxGeometry args={[2.2, 0.1, 0.7]} />
      </mesh>
      <mesh position={[0, 0.5, 0]} material={m.cedarDark}>
        <boxGeometry args={[2.2, 0.03, 0.06]} />
      </mesh>
      {[-0.8, 0.8].map((lx) => (
        <mesh key={`leg-${lx}`} position={[lx, 0.2, 0]} material={m.granite}>
          <boxGeometry args={[0.22, 0.42, 0.6]} />
        </mesh>
      ))}
    </group>
  );
}

// Lush wooden pergola arch completely draped in hanging alpha-mapped wisteria blossom curtains!
function WisteriaPergola({ x, z, rotY = 0, wisteriaTex, seed = 11 }) {
  const m = useSanctuaryMaterials();
  const y = getTerrainHeight(x, z);
  const drapesRef = useRef(null);

  const curtains = useMemo(() => {
    const rand = createSeededRandom(seed);
    const list = [];
    // Overhead cascading rows draping downward along all sides & inner arch!
    [-1.9, -1.0, 0, 1.0, 1.9].forEach((oz) => {
      [-1.05, 0, 1.05].forEach((ox) => {
        if (Math.abs(ox) < 0.2 && Math.abs(oz) < 0.8) return; // keep walking headroom clear center
        list.push({
          ox: ox + (rand() - 0.5) * 0.24,
          oz: oz + (rand() - 0.5) * 0.22,
          w: 1.55 + rand() * 0.45,
          h: 1.55 + rand() * 0.65,
          rotY: (Math.abs(ox) > 0.5 ? Math.PI * 0.5 : 0) + (rand() - 0.5) * 0.45,
          tint: rand() < 0.3 ? '#f4ebff' : rand() < 0.7 ? '#d1b5ff' : '#b28cf5',
        });
      });
    });
    return list;
  }, [seed]);

  useFrame((state) => {
    if (!drapesRef.current) return;
    drapesRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.85 + seed) * 0.025;
  });

  return (
    <group position={[x, y, z]} rotation={[0, rotY, 0]}>
      {[
        [-1.35, -2.2],
        [1.35, -2.2],
        [-1.35, 2.2],
        [1.35, 2.2],
      ].map(([px, pz], idx) => (
        <group key={`wp-${idx}`} position={[px, 0, pz]}>
          <mesh position={[0, 0.14, 0]} material={m.graniteDark}>
            <cylinderGeometry args={[0.18, 0.22, 0.28, 8]} />
          </mesh>
          <mesh position={[0, 1.85, 0]} material={m.cedarDark} castShadow>
            <boxGeometry args={[0.18, 3.6, 0.18]} />
          </mesh>
        </group>
      ))}
      {[-2.2, 2.2].map((pz) => (
        <mesh key={`wb-${pz}`} position={[0, 3.6, pz]} material={m.cedarTrim} castShadow>
          <boxGeometry args={[3.3, 0.18, 0.22]} />
        </mesh>
      ))}
      {[-1.35, -0.7, 0, 0.7, 1.35].map((rx, idx) => (
        <mesh key={`wr-${idx}`} position={[rx, 3.75, 0]} material={m.cedarDark}>
          <boxGeometry args={[0.11, 0.11, 5.1]} />
        </mesh>
      ))}
      {/* Deep-green leafy pergola roof mat */}
      <mesh position={[0, 3.88, 0]}>
        <boxGeometry args={[3.15, 0.22, 4.9]} />
        <meshStandardMaterial color="#1d3b2d" roughness={0.9} />
      </mesh>
      {/* Draped cascading purple, lavender & pearl-white wisteria curtains */}
      <group ref={drapesRef} position={[0, 3.72, 0]}>
        {curtains.map((c, idx) => (
          <mesh key={`wc-${idx}`} position={[c.ox, -c.h * 0.44, c.oz]} rotation={[0, c.rotY, 0]}>
            <planeGeometry args={[c.w, c.h]} />
            <meshStandardMaterial
              map={wisteriaTex}
              color={c.tint}
              emissive="#3b2660"
              emissiveIntensity={0.48}
              transparent
              alphaTest={0.14}
              side={THREE.DoubleSide}
              roughness={0.82}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

// Destination 1: THE SECRET FLOWER GARDEN — DAISY PARADISE.
// Prominent white daisies with golden yellow centers, pink cosmos, rich hydrangea clusters,
// purple Japanese irises, white lilies, lush wisteria pergolas, fluttering butterflies & glowing fireflies!
export default function SecretFlowerGarden({
  density = 0.78,
  butterflyCount = 18,
  enableSecondaryLights = true,
  castShadow = true,
}) {
  const m = useSanctuaryMaterials();

  const textures = useMemo(() => {
    return {
      daisy: createDaisyTexture(),
      cosmos: createCosmosTexture(),
      wisteria: createWisteriaCurtainTexture(),
      hydrangea: createHydrangeaClusterTexture(),
      sakura: createSakuraBlossomTexture(),
      firefly: createSoftGlowTexture('rgba(232, 255, 130, 0.95)'),
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(textures).forEach((t) => t.dispose());
    };
  }, [textures]);

  const stoneRef = useRef(null);
  const daisyStemRef = useRef(null);
  const daisyHeadRef = useRef(null);
  const cosmosStemRef = useRef(null);
  const cosmosHeadRef = useRef(null);
  const hydLeafRef = useRef(null);
  const hydBloomRef = useRef(null);
  const irisBladeRef = useRef(null);
  const irisBloomRef = useRef(null);
  const lilyHeadRef = useRef(null);
  const bflyLeftRef = useRef(null);
  const bflyRightRef = useRef(null);
  const fireflyRef = useRef(null);
  const swayGroupRef = useRef(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Winding spaced stepping-stone walkway.
  const pathStones = useMemo(() => {
    const rand = createSeededRandom(2011);
    const count = 38;
    const list = [];
    for (let i = 0; i < count; i += 1) {
      const t = i / (count - 1);
      const pt = getGardenWalkPoint(t);
      const x = pt.x;
      const z = pt.z + (rand() - 0.5) * 0.22;
      const y = getTerrainHeight(x, z);
      list.push({
        x,
        y: Math.max(y + 0.04, 0.24),
        z,
        sx: 0.54 + rand() * 0.22,
        sz: 0.44 + rand() * 0.18,
        rotY: rand() * Math.PI,
      });
    }
    return list;
  }, []);

  // Dense natural clustered flower beds — Daisies are the STAR visual feature!
  const beds = useMemo(() => {
    const rand = createSeededRandom(3049);
    const daisies = [];
    const cosmos = [];
    const hydrangeas = [];
    const irises = [];
    const lilies = [];

    const isOffPath = (x, z) => {
      const t = (x - 10.2) / 38.6;
      if (t < 0 || t > 1) return true;
      const pt = getGardenWalkPoint(t);
      return Math.hypot(x - pt.x, z - pt.z) > 1.78;
    };

    // Curated natural daisy meadow drift centers right beside the camera path!
    const daisyDrifts = [
      [21.8, 7.6], [23.8, 2.2], [25.6, 8.2], [27.2, 1.0], [29.4, 7.8],
      [31.5, 0.6], [33.8, 6.2], [35.4, 0.2], [37.6, 6.8], [39.8, 1.2], [42.0, 5.2],
    ];
    const targetDaisies = Math.round(340 * density);
    for (let i = 0; i < targetDaisies; i += 1) {
      const [dx, dz] = daisyDrifts[i % daisyDrifts.length];
      const ang = rand() * Math.PI * 2;
      const rad = Math.sqrt(rand()) * (2.6 + rand() * 1.4);
      const x = dx + Math.cos(ang) * rad;
      const z = dz + Math.sin(ang) * rad;
      if (!isOffPath(x, z)) continue;
      const y = getTerrainHeight(x, z);
      const h = 0.42 + rand() * 0.42;
      const s = 0.34 + rand() * 0.26;
      daisies.push({ x, y, z, h, s, rotY: rand() * Math.PI * 2, tilt: (rand() - 0.5) * 0.45 });
    }

    // Romantic blush-pink cosmos drifting behind and among the daisies.
    const cosmosDrifts = [
      [23.2, 9.2], [26.5, -1.8], [30.2, 9.0], [32.8, -2.5], [36.8, 8.2], [41.0, -2.2],
    ];
    const targetCosmos = Math.round(180 * density);
    for (let i = 0; i < targetCosmos; i += 1) {
      const [cx, cz] = cosmosDrifts[i % cosmosDrifts.length];
      const ang = rand() * Math.PI * 2;
      const rad = Math.sqrt(rand()) * 3.4;
      const x = cx + Math.cos(ang) * rad;
      const z = cz + Math.sin(ang) * rad;
      if (!isOffPath(x, z)) continue;
      const y = getTerrainHeight(x, z);
      const h = 0.55 + rand() * 0.45;
      const s = 0.32 + rand() * 0.22;
      cosmos.push({ x, y, z, h, s, rotY: rand() * Math.PI * 2, tilt: (rand() - 0.5) * 0.4 });
    }

    // Lush hydrangea mounds crowned with multi-floret textured blossom sprites!
    const targetHyd = Math.round(110 * density);
    let tries = 0;
    while (hydrangeas.length < targetHyd && tries < targetHyd * 10) {
      tries += 1;
      const x = 19.0 + rand() * 25.5;
      const z = -8.5 + rand() * 21.0;
      if (!isOffPath(x, z) || Math.hypot(x - 32.5, z - 2.2) > 14.5) continue;
      const y = getTerrainHeight(x, z);
      const s = 0.65 + rand() * 0.48;
      const c = rand();
      const color = c < 0.35 ? '#6d9cf2' : c < 0.65 ? '#9f85eb' : c < 0.88 ? '#e89fd1' : '#b8d4ff';
      hydrangeas.push({ x, y, z, s, color, rotY: rand() * Math.PI * 2 });
    }

    // Royal purple Japanese irises.
    const targetIris = Math.round(110 * density);
    tries = 0;
    while (irises.length < targetIris && tries < targetIris * 10) {
      tries += 1;
      const x = 20.5 + rand() * 24.0;
      const z = -7.5 + rand() * 19.5;
      if (!isOffPath(x, z) || Math.hypot(x - 32.5, z - 2.2) > 13.8) continue;
      const y = getTerrainHeight(x, z);
      const h = 0.72 + rand() * 0.52;
      irises.push({
        x,
        y,
        z,
        h,
        rotY: rand() * Math.PI * 2,
        color: rand() < 0.6 ? '#9167eb' : '#6584f2',
      });
    }

    // Star-shaped luminous white lilies.
    const targetLilies = Math.round(90 * density);
    tries = 0;
    while (lilies.length < targetLilies && tries < targetLilies * 10) {
      tries += 1;
      const x = 20.0 + rand() * 24.0;
      const z = -7.5 + rand() * 18.5;
      if (!isOffPath(x, z) || Math.hypot(x - 32.5, z - 2.2) > 13.4) continue;
      const y = getTerrainHeight(x, z);
      lilies.push({
        x,
        y: y + 0.45 + rand() * 0.28,
        z,
        s: 0.28 + rand() * 0.16,
        rotY: rand() * Math.PI * 2,
      });
    }

    return { daisies, cosmos, hydrangeas, irises, lilies };
  }, [density]);

  // Fluttering butterflies & magical drifting garden fireflies.
  const butterflies = useMemo(() => {
    const rand = createSeededRandom(4093);
    return Array.from({ length: butterflyCount }, () => ({
      cx: 22 + rand() * 21,
      cz: -3 + rand() * 11,
      baseY: 1.5 + rand() * 1.4,
      rx: 1.2 + rand() * 2.1,
      rz: 1.0 + rand() * 1.8,
      speed: 0.48 + rand() * 0.42,
      phase: rand() * Math.PI * 2,
      flapSpeed: 10.5 + rand() * 5,
      color: rand() < 0.4 ? '#ffe29a' : rand() < 0.75 ? '#c4e0ff' : '#efc7ff',
    }));
  }, [butterflyCount]);

  const fireflies = useMemo(() => {
    const rand = createSeededRandom(5101);
    const n = Math.max(14, Math.round(42 * density));
    return Array.from({ length: n }, () => ({
      cx: 19 + rand() * 26,
      cz: -8 + rand() * 20,
      baseY: 1.2 + rand() * 3.0,
      phase: rand() * Math.PI * 2,
      speed: 0.4 + rand() * 0.5,
    }));
  }, [density]);

  useEffect(() => {
    const color = new THREE.Color();

    pathStones.forEach((s, i) => {
      dummy.position.set(s.x, s.y, s.z);
      dummy.rotation.set(0, s.rotY, 0);
      dummy.scale.set(s.sx, 0.12, s.sz);
      dummy.updateMatrix();
      stoneRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (stoneRef.current) stoneRef.current.instanceMatrix.needsUpdate = true;

    // Prominent White Daisies (stem + crisp upturned white petal head facing slightly upward/toward viewer!)
    beds.daisies.forEach((d, i) => {
      dummy.position.set(d.x, d.y + d.h * 0.5, d.z);
      dummy.rotation.set(d.tilt * 0.25, d.rotY, 0);
      dummy.scale.set(0.025, d.h, 0.025);
      dummy.updateMatrix();
      daisyStemRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(d.x, d.y + d.h, d.z);
      dummy.rotation.set(-0.55 + d.tilt * 0.35, d.rotY * 0.4, 0);
      dummy.scale.setScalar(d.s);
      dummy.updateMatrix();
      daisyHeadRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (daisyStemRef.current) daisyStemRef.current.instanceMatrix.needsUpdate = true;
    if (daisyHeadRef.current) daisyHeadRef.current.instanceMatrix.needsUpdate = true;

    // Pink Cosmos
    beds.cosmos.forEach((c, i) => {
      dummy.position.set(c.x, c.y + c.h * 0.5, c.z);
      dummy.rotation.set(c.tilt * 0.2, c.rotY, 0);
      dummy.scale.set(0.024, c.h, 0.024);
      dummy.updateMatrix();
      cosmosStemRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(c.x, c.y + c.h, c.z);
      dummy.rotation.set(-0.48 + c.tilt * 0.3, c.rotY, 0);
      dummy.scale.setScalar(c.s);
      dummy.updateMatrix();
      cosmosHeadRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (cosmosStemRef.current) cosmosStemRef.current.instanceMatrix.needsUpdate = true;
    if (cosmosHeadRef.current) cosmosHeadRef.current.instanceMatrix.needsUpdate = true;

    // Textured Hydrangeas (leaf mound + rich floret billboard crown)
    beds.hydrangeas.forEach((h, i) => {
      dummy.position.set(h.x, h.y + h.s * 0.24, h.z);
      dummy.rotation.set(0, h.rotY, 0);
      dummy.scale.set(h.s * 0.65, h.s * 0.42, h.s * 0.65);
      dummy.updateMatrix();
      hydLeafRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(h.x, h.y + h.s * 0.62, h.z);
      dummy.rotation.set(-0.4, h.rotY, 0);
      dummy.scale.setScalar(h.s * 0.92);
      dummy.updateMatrix();
      hydBloomRef.current?.setMatrixAt(i, dummy.matrix);
      hydBloomRef.current?.setColorAt(i, color.set(h.color));
    });
    if (hydLeafRef.current) hydLeafRef.current.instanceMatrix.needsUpdate = true;
    if (hydBloomRef.current) {
      hydBloomRef.current.instanceMatrix.needsUpdate = true;
      if (hydBloomRef.current.instanceColor) hydBloomRef.current.instanceColor.needsUpdate = true;
    }

    // Japanese Irises
    beds.irises.forEach((ir, i) => {
      dummy.position.set(ir.x, ir.y + ir.h * 0.4, ir.z);
      dummy.rotation.set(0, ir.rotY, 0);
      dummy.scale.set(0.06, ir.h * 0.85, 0.06);
      dummy.updateMatrix();
      irisBladeRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(ir.x, ir.y + ir.h * 0.88, ir.z);
      dummy.rotation.set(0, ir.rotY, 0);
      dummy.scale.set(0.18, 0.24, 0.18);
      dummy.updateMatrix();
      irisBloomRef.current?.setMatrixAt(i, dummy.matrix);
      irisBloomRef.current?.setColorAt(i, color.set(ir.color));
    });
    if (irisBladeRef.current) irisBladeRef.current.instanceMatrix.needsUpdate = true;
    if (irisBloomRef.current) {
      irisBloomRef.current.instanceMatrix.needsUpdate = true;
      if (irisBloomRef.current.instanceColor) irisBloomRef.current.instanceColor.needsUpdate = true;
    }

    // White Lilies
    beds.lilies.forEach((li, i) => {
      dummy.position.set(li.x, li.y, li.z);
      dummy.rotation.set(-0.55, li.rotY, 0);
      dummy.scale.setScalar(li.s);
      dummy.updateMatrix();
      lilyHeadRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (lilyHeadRef.current) lilyHeadRef.current.instanceMatrix.needsUpdate = true;

    butterflies.forEach((b, i) => {
      color.set(b.color);
      bflyLeftRef.current?.setColorAt(i, color);
      bflyRightRef.current?.setColorAt(i, color);
    });
    if (bflyLeftRef.current?.instanceColor) bflyLeftRef.current.instanceColor.needsUpdate = true;
    if (bflyRightRef.current?.instanceColor) bflyRightRef.current.instanceColor.needsUpdate = true;
  }, [pathStones, beds, butterflies, dummy]);

  // Animate gentle breeze swaying flowers + flapping butterflies + softly pulsing fireflies!
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (swayGroupRef.current) {
      swayGroupRef.current.rotation.z = Math.sin(t * 0.72) * 0.004;
    }

    for (let i = 0; i < butterflies.length; i += 1) {
      const b = butterflies[i];
      const ang = t * b.speed + b.phase;
      const x = b.cx + Math.cos(ang) * b.rx;
      const z = b.cz + Math.sin(ang * 1.3) * b.rz;
      const y = b.baseY + Math.sin(t * 2.1 + b.phase) * 0.28;
      const yaw = Math.atan2(-Math.sin(ang) * b.rx, Math.cos(ang * 1.3) * b.rz * 1.3);
      const flap = Math.sin(t * b.flapSpeed + b.phase) * 0.85;

      dummy.position.set(x, y, z);
      dummy.rotation.set(0, yaw, flap);
      dummy.scale.set(0.12, 0.085, 0.085);
      dummy.updateMatrix();
      bflyLeftRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.rotation.set(0, yaw, -flap);
      dummy.updateMatrix();
      bflyRightRef.current?.setMatrixAt(i, dummy.matrix);
    }
    if (bflyLeftRef.current) bflyLeftRef.current.instanceMatrix.needsUpdate = true;
    if (bflyRightRef.current) bflyRightRef.current.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < fireflies.length; i += 1) {
      const f = fireflies[i];
      const x = f.cx + Math.sin(t * f.speed + f.phase) * 1.4;
      const z = f.cz + Math.cos(t * f.speed * 0.8 + f.phase) * 1.3;
      const y = f.baseY + Math.sin(t * 1.3 + f.phase) * 0.45;
      const pulse = 0.09 + (0.5 + 0.5 * Math.sin(t * 3.1 + f.phase * 2.0)) * 0.11;
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(pulse);
      dummy.updateMatrix();
      fireflyRef.current?.setMatrixAt(i, dummy.matrix);
    }
    if (fireflyRef.current) fireflyRef.current.instanceMatrix.needsUpdate = true;
  });

  const archPlacements = useMemo(
    () => [0.32, 0.56, 0.78].map((t, idx) => ({ ...getGardenWalkPoint(t), seed: 51 + idx * 17 })),
    []
  );

  return (
    <group key={`daisy-garden-${beds.daisies.length}-${butterflyCount}`} name="secret-flower-garden">
      {/* Winding stepping stone walkway */}
      <instancedMesh ref={stoneRef} args={[null, null, pathStones.length]} receiveShadow>
        <cylinderGeometry args={[0.92, 1.05, 1, 9]} />
        <meshStandardMaterial color="#6d7687" roughness={0.88} metalness={0.03} />
      </instancedMesh>

      {/* Gently swaying flower beds */}
      <group ref={swayGroupRef}>
        {/* DAISIES — Prominent crisp white petals + golden yellow centers! */}
        <instancedMesh ref={daisyStemRef} args={[null, null, beds.daisies.length]}>
          <cylinderGeometry args={[1, 1.2, 1, 5]} />
          <meshStandardMaterial color="#2a5738" roughness={0.85} />
        </instancedMesh>
        <instancedMesh ref={daisyHeadRef} args={[null, null, beds.daisies.length]}>
          <planeGeometry args={[1, 1]} />
          <meshStandardMaterial
            map={textures.daisy}
            transparent
            alphaTest={0.2}
            side={THREE.DoubleSide}
            emissive="#4a4a38"
            emissiveIntensity={0.34}
            roughness={0.62}
          />
        </instancedMesh>

        {/* PINK COSMOS */}
        <instancedMesh ref={cosmosStemRef} args={[null, null, beds.cosmos.length]}>
          <cylinderGeometry args={[1, 1.2, 1, 5]} />
          <meshStandardMaterial color="#265236" roughness={0.85} />
        </instancedMesh>
        <instancedMesh ref={cosmosHeadRef} args={[null, null, beds.cosmos.length]}>
          <planeGeometry args={[1, 1]} />
          <meshStandardMaterial
            map={textures.cosmos}
            transparent
            alphaTest={0.2}
            side={THREE.DoubleSide}
            emissive="#4c233a"
            emissiveIntensity={0.36}
            roughness={0.66}
          />
        </instancedMesh>

        {/* TEXTURED HYDRANGEA CLUSTERS */}
        <instancedMesh ref={hydLeafRef} args={[null, null, beds.hydrangeas.length]}>
          <dodecahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color="#1b382b" roughness={0.92} />
        </instancedMesh>
        <instancedMesh ref={hydBloomRef} args={[null, null, beds.hydrangeas.length]}>
          <planeGeometry args={[1, 1]} />
          <meshStandardMaterial
            map={textures.hydrangea}
            transparent
            alphaTest={0.18}
            side={THREE.DoubleSide}
            emissive="#1e1c3a"
            emissiveIntensity={0.36}
            roughness={0.78}
          />
        </instancedMesh>

        {/* ROYAL PURPLE JAPANESE IRISES */}
        <instancedMesh ref={irisBladeRef} args={[null, null, beds.irises.length]}>
          <coneGeometry args={[1, 1, 4]} />
          <meshStandardMaterial color="#234d34" roughness={0.86} />
        </instancedMesh>
        <instancedMesh ref={irisBloomRef} args={[null, null, beds.irises.length]}>
          <octahedronGeometry args={[1, 0]} />
          <meshStandardMaterial emissive="#2a194a" emissiveIntensity={0.42} roughness={0.7} />
        </instancedMesh>

        {/* LUMINOUS WHITE LILIES */}
        <instancedMesh ref={lilyHeadRef} args={[null, null, beds.lilies.length]}>
          <planeGeometry args={[1, 1]} />
          <meshStandardMaterial
            map={textures.daisy}
            color="#fff6f8"
            transparent
            alphaTest={0.2}
            side={THREE.DoubleSide}
            emissive="#52464f"
            emissiveIntensity={0.3}
          />
        </instancedMesh>
      </group>

      {/* Three lush wisteria-covered cedar pergola arches */}
      {archPlacements.map((a, idx) => (
        <WisteriaPergola
          key={`warch-${idx}`}
          x={a.x}
          z={a.z}
          rotY={idx === 1 ? -0.08 : 0.08}
          wisteriaTex={textures.wisteria}
          seed={a.seed}
        />
      ))}

      {/* Resting benches & warm stone lanterns */}
      <GardenBench x={28.6} z={7.8} rotY={0.25} />
      <GardenBench x={35.8} z={-3.6} rotY={-0.36} />
      <GardenLantern x={17.8} z={6.4} castShadow={castShadow} />
      <GardenLantern x={23.2} z={1.2} castShadow={castShadow} />
      <GardenLantern x={27.0} z={4.8} castShadow={castShadow} />
      <GardenLantern x={34.8} z={-1.0} castShadow={castShadow} />
      <GardenLantern x={41.4} z={5.4} castShadow={castShadow} />
      <GardenLantern x={45.2} z={-0.4} castShadow={castShadow} />

      {/* Warm golden & optional lilac garden lighting pools */}
      <pointLight
        color={NIGHT_THEME.lanternGlow}
        intensity={22}
        distance={24}
        decay={1.5}
        position={[27.8, 3.6, 4.2]}
      />
      {enableSecondaryLights && (
        <pointLight
          color="#d7baff"
          intensity={16}
          distance={22}
          decay={1.5}
          position={[37.8, 3.9, 2.2]}
        />
      )}

      {/* Framing cherry blossom sakura trees */}
      {[
        { x: 26.8, z: -6.2, scale: 1.28 },
        { x: 37.8, z: 10.2, scale: 1.2 },
      ].map((s, idx) => {
        const y = getTerrainHeight(s.x, s.z);
        return (
          <group key={`gsak-${idx}`} position={[s.x, y - 0.12, s.z]} scale={[s.scale, s.scale, s.scale]}>
            <mesh position={[0, 1.8, 0]} material={m.cedarDark} castShadow={castShadow}>
              <cylinderGeometry args={[0.18, 0.34, 3.7, 8]} />
            </mesh>
            {[
              [0, 4.2, 0, 3.1],
              [-1.5, 3.7, 0.6, 2.5],
              [1.6, 3.6, -0.4, 2.5],
              [0.3, 4.6, 0.9, 2.3],
            ].map(([bx, by, bz, bs], bi) => (
              <mesh key={`gsb-${bi}`} position={[bx, by, bz]} rotation={[0.2, bi * 1.1, 0]}>
                <planeGeometry args={[bs, bs * 0.85]} />
                <meshStandardMaterial
                  map={textures.sakura}
                  transparent
                  alphaTest={0.05}
                  side={THREE.DoubleSide}
                  color="#f5d2df"
                  emissive="#723f56"
                  emissiveIntensity={0.36}
                  depthWrite={false}
                />
              </mesh>
            ))}
          </group>
        );
      })}

      {/* Fluttering butterflies & glowing twilight fireflies */}
      <instancedMesh ref={bflyLeftRef} args={[null, null, butterflies.length]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial side={THREE.DoubleSide} transparent opacity={0.92} />
      </instancedMesh>
      <instancedMesh ref={bflyRightRef} args={[null, null, butterflies.length]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial side={THREE.DoubleSide} transparent opacity={0.92} />
      </instancedMesh>
      <instancedMesh ref={fireflyRef} args={[null, null, fireflies.length]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={textures.firefly}
          transparent
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </instancedMesh>
    </group>
  );
}
