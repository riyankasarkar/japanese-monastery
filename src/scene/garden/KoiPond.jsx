import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { LANDMARKS, TERRAIN_CONFIG } from '../../config/sceneConfig.js';
import { createWaterNormalTexture } from '../../utils/proceduralTextures.js';
import { createSeededRandom, getTerrainHeight } from '../../utils/terrainMath.js';
import { useSanctuaryMaterials } from '../architecture/useSanctuaryMaterials.js';

// Creates an organic oval pond surface in XY plane (+Z normal) matching the sculpted basin.
// Kept unrotated for Three.js Reflector (which requires a local +Z normal), then rotated -PI/2 on X.
function buildPondShapeGeometry() {
  const { innerRadiusX, innerRadiusZ, outerRadiusX, outerRadiusZ } = TERRAIN_CONFIG.pond;
  const rx = (innerRadiusX + outerRadiusX) * 0.5 - 0.85;
  const rz = (innerRadiusZ + outerRadiusZ) * 0.5 - 0.55;
  const segments = 48;
  const shape = new THREE.Shape();

  for (let i = 0; i <= segments; i += 1) {
    const angle = (i / segments) * Math.PI * 2;
    const wobble = 1 - Math.sin(angle * 3 + 0.6) * 0.085;
    const px = Math.cos(angle) * rx * wobble;
    const py = -Math.sin(angle) * rz * wobble;
    if (i === 0) shape.moveTo(px, py);
    else shape.lineTo(px, py);
  }

  return new THREE.ShapeGeometry(shape, 1);
}

// Reflective midnight koi pond with planar Reflector mirror, animated normal-map ripples,
// mossy shoreline boulders, floating lily pads, and gently gliding koi accents.
export default function KoiPond({ pondReflection = true, reflectionRes = 384 }) {
  const { pond } = TERRAIN_CONFIG;
  const waterY = LANDMARKS.pondWaterY;
  const m = useSanctuaryMaterials();

  const waterGeo = useMemo(() => buildPondShapeGeometry(), []);
  const normalMap = useMemo(() => createWaterNormalTexture(), []);
  const normalScale = useMemo(() => new THREE.Vector2(0.055, 0.055), []);
  const tmpCamDir = useMemo(() => new THREE.Vector3(), []);
  const tmpToPond = useMemo(() => new THREE.Vector3(), []);
  const [reflectorObj, setReflectorObj] = useState(null);
  const koiRefs = useRef([]);

  // Build Three.js planar Reflector only when quality preset allows real reflections.
  useEffect(() => {
    if (!pondReflection || reflectionRes <= 0) {
      setReflectorObj(null);
      return undefined;
    }

    const reflectorGeo = waterGeo.clone();
    const reflector = new Reflector(reflectorGeo, {
      clipBias: 0.004,
      textureWidth: reflectionRes,
      textureHeight: reflectionRes,
      color: 0x6280b3,
      multisample: 0,
    });
    reflector.rotation.x = -Math.PI / 2;
    reflector.position.set(pond.x, waterY + 0.04, pond.z);
    reflector.name = 'pond-planar-reflector';
    setReflectorObj(reflector);

    return () => {
      reflector.dispose?.();
      reflector.getRenderTarget?.().dispose();
      reflectorGeo.dispose();
    };
  }, [pondReflection, reflectionRes, waterGeo, pond.x, pond.z, waterY]);

  useEffect(() => {
    return () => {
      waterGeo.dispose();
      normalMap.dispose();
    };
  }, [waterGeo, normalMap]);

  // Shoreline mossy granite boulders arranged organically around the pond rim.
  const boulders = useMemo(() => {
    const rand = createSeededRandom(313);
    const list = [];
    const count = 26;
    const baseRx = 8.4;
    const baseRz = 4.65;

    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.14;
      const wobble = 1 - Math.sin(angle * 3 + 0.6) * 0.085;
      const rJitter = 0.94 + rand() * 0.22;
      const wx = pond.x + Math.cos(angle) * baseRx * wobble * rJitter;
      const wz = pond.z + Math.sin(angle) * baseRz * wobble * rJitter;

      // Leave clean landing clearance right under both ends of the arched bridge.
      if (Math.hypot(wx + 0.2, wz - 3.0) < 2.6) continue;

      const wy = getTerrainHeight(wx, wz);
      list.push({
        x: wx,
        y: Math.max(wy - 0.08, waterY - 0.14),
        z: wz,
        sx: 0.48 + rand() * 0.68,
        sy: 0.19 + rand() * 0.24,
        sz: 0.45 + rand() * 0.58,
        rotY: rand() * Math.PI * 2,
      });
    }
    return list;
  }, [pond.x, pond.z, waterY]);

  // Floating lily pad clusters tucked gracefully near the pond edges.
  const lilyPads = useMemo(() => {
    const rand = createSeededRandom(607);
    const clusters = [
      { cx: 5.1, cz: 3.1, count: 6 },
      { cx: -4.4, cz: 3.6, count: 5 },
      { cx: 4.2, cz: 0.8, count: 4 },
    ];
    const pads = [];
    clusters.forEach(({ cx, cz, count }) => {
      for (let i = 0; i < count; i += 1) {
        pads.push({
          x: cx + (rand() - 0.5) * 1.9,
          z: cz + (rand() - 0.5) * 1.3,
          r: 0.18 + rand() * 0.16,
          rotY: rand() * Math.PI * 2,
        });
      }
    });
    return pads;
  }, []);

  // Graceful koi fish paths gliding gently under the rippled surface.
  const koiData = useMemo(
    () => [
      { cx: 3.2, cz: 2.6, rx: 1.9, rz: 1.0, speed: 0.26, phase: 0.4, color: '#e66c35' },
      { cx: 2.6, cz: 3.1, rx: 1.5, rz: 0.85, speed: -0.22, phase: 2.1, color: '#f2e8dc' },
      { cx: 4.3, cz: 2.1, rx: 1.4, rz: 0.75, speed: 0.3, phase: 4.2, color: '#d94d26' },
      { cx: -3.2, cz: 2.3, rx: 1.25, rz: 0.72, speed: 0.24, phase: 1.4, color: '#f08a3e' },
    ],
    []
  );

  // Subtle continuous ripple scroll + peaceful koi swimming directly on refs (zero GC).
  // Also skips planar Reflector.onBeforeRender when the pond is far away or behind the camera.
  useFrame((state, delta) => {
    if (reflectorObj) {
      const cam = state.camera;
      tmpToPond.set(pond.x - cam.position.x, waterY - cam.position.y, pond.z - cam.position.z);
      const dist = tmpToPond.length();
      if (dist < 15) {
        reflectorObj.visible = true;
      } else if (dist > 62) {
        reflectorObj.visible = false;
      } else {
        cam.getWorldDirection(tmpCamDir);
        reflectorObj.visible = tmpToPond.divideScalar(dist).dot(tmpCamDir) > -0.25;
      }
    }

    const step = Math.min(delta, 0.05);
    normalMap.offset.x += step * 0.012;
    normalMap.offset.y += step * 0.008;

    const t = state.clock.elapsedTime;
    for (let i = 0; i < koiData.length; i += 1) {
      const mesh = koiRefs.current[i];
      if (!mesh) continue;
      const k = koiData[i];
      const ang = t * k.speed + k.phase;
      const nx = k.cx + Math.cos(ang) * k.rx;
      const nz = k.cz + Math.sin(ang) * k.rz;
      const dx = -Math.sin(ang) * k.rx * k.speed;
      const dz = Math.cos(ang) * k.rz * k.speed;
      mesh.position.set(nx, waterY - 0.14, nz);
      mesh.rotation.y = Math.atan2(dx, dz) + Math.sin(t * 4.5 + k.phase) * 0.08;
    }
  });

  return (
    <group name="koi-pond-group">
      {/* Real planar reflection layer mirroring the glowing monastery & bridge */}
      {reflectorObj && <primitive object={reflectorObj} />}

      {/* Semi-transparent deep-indigo rippled water film layered smoothly above reflector */}
      <mesh
        key={`pond-film-${pondReflection ? 'reflect' : 'opaque'}`}
        name="pond-water-surface"
        geometry={waterGeo}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[pond.x, waterY + 0.055, pond.z]}
      >
        <meshStandardMaterial
          color={pondReflection ? '#061229' : '#0b1e3b'}
          normalMap={normalMap}
          normalScale={normalScale}
          roughness={pondReflection ? 0.06 : 0.14}
          metalness={pondReflection ? 0.14 : 0.62}
          transparent={pondReflection}
          opacity={pondReflection ? 0.34 : 0.94}
        />
      </mesh>

      {/* Mossy granite boulders framing the natural pond edge */}
      {boulders.map((b, idx) => (
        <mesh
          key={`boulder-${idx}`}
          position={[b.x, b.y, b.z]}
          rotation={[0, b.rotY, 0]}
          scale={[b.sx, b.sy, b.sz]}
          material={idx % 3 === 0 ? m.graniteLight : m.graniteDark}
          receiveShadow
          castShadow
        >
          <dodecahedronGeometry args={[0.72, 1]} />
        </mesh>
      ))}

      {/* Subtle lily pads resting quietly on the pond surface */}
      {lilyPads.map((p, idx) => (
        <mesh
          key={`lily-${idx}`}
          position={[p.x, waterY + 0.025, p.z]}
          rotation={[-Math.PI * 0.5, 0, p.rotY]}
        >
          <circleGeometry args={[p.r, 12, 0.25, Math.PI * 1.85]} />
          <meshStandardMaterial color="#1f3b2c" roughness={0.78} metalness={0.04} />
        </mesh>
      ))}

      {/* Gently swimming koi accents glimpsed just beneath the ripples */}
      {koiData.map((k, idx) => (
        <mesh
          key={`koi-${idx}`}
          ref={(el) => {
            koiRefs.current[idx] = el;
          }}
          position={[k.cx, waterY - 0.14, k.cz]}
          scale={[0.14, 0.08, 0.42]}
        >
          <sphereGeometry args={[0.5, 8, 6]} />
          <meshStandardMaterial
            color={k.color}
            emissive={k.color}
            emissiveIntensity={0.35}
            roughness={0.45}
          />
        </mesh>
      ))}
    </group>
  );
}
