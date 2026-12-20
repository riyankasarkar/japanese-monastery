import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { createSakuraBlossomTexture } from '../../utils/proceduralTextures.js';
import { createSeededRandom, getTerrainHeight } from '../../utils/terrainMath.js';

// One gracefully twisted cherry blossom (sakura) tree with dark bark limbs and layered
// soft pink blossom clusters illuminated subtly by moonlight and amber lantern bounce.
function SakuraTree({ x, z, scale = 1, rotY = 0, lean = 0, seed = 11, blossomTexture }) {
  const baseY = getTerrainHeight(x, z);

  const puffs = useMemo(() => {
    const rand = createSeededRandom(seed);
    const list = [];
    const centers = [
      { cx: 0, cy: 4.3, cz: 0, r: 1.5 },
      { cx: -1.45, cy: 3.8, cz: 0.6, r: 1.25 },
      { cx: 1.65, cy: 3.6, cz: 0.45, r: 1.3 },
      { cx: 0.45, cy: 3.9, cz: -1.25, r: 1.15 },
      { cx: -0.75, cy: 4.65, cz: -0.3, r: 1.05 },
    ];
    centers.forEach((c) => {
      for (let i = 0; i < 4; i += 1) {
        list.push({
          pos: [
            c.cx + (rand() - 0.5) * 1.15,
            c.cy + (rand() - 0.5) * 0.65,
            c.cz + (rand() - 0.5) * 1.15,
          ],
          size: c.r * (1.2 + rand() * 0.45),
          rot: [rand() * 0.4 - 0.2, rand() * Math.PI * 2, rand() * 0.4 - 0.2],
        });
      }
    });
    return list;
  }, [seed]);

  const barkMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#2e2224',
        roughness: 0.92,
        metalness: 0.02,
      }),
    []
  );

  useEffect(() => () => barkMat.dispose(), [barkMat]);

  return (
    <group position={[x, baseY - 0.15, z]} rotation={[0, rotY, lean]} scale={[scale, scale, scale]}>
      {/* Main gnarled trunk */}
      <mesh position={[0, 1.55, 0]} rotation={[0.04, 0, -0.06]} material={barkMat} castShadow>
        <cylinderGeometry args={[0.19, 0.34, 3.2, 8]} />
      </mesh>
      {/* Spreading main limbs */}
      <mesh position={[-0.75, 2.95, 0.28]} rotation={[0.25, 0.3, 0.65]} material={barkMat} castShadow>
        <cylinderGeometry args={[0.09, 0.16, 2.2, 7]} />
      </mesh>
      <mesh position={[0.85, 2.85, 0.22]} rotation={[0.18, -0.2, -0.72]} material={barkMat} castShadow>
        <cylinderGeometry args={[0.085, 0.15, 2.35, 7]} />
      </mesh>
      <mesh position={[0.18, 3.15, -0.62]} rotation={[-0.55, 0.1, -0.18]} material={barkMat}>
        <cylinderGeometry args={[0.08, 0.13, 1.9, 7]} />
      </mesh>

      {/* Airy dusk-pink sakura blossom cards angled outward so canopy looks lush from all angles */}
      {puffs.map((p, idx) => (
        <group key={`puff-${idx}`} position={p.pos} rotation={p.rot}>
          <mesh>
            <planeGeometry args={[p.size, p.size * 0.85]} />
            <meshStandardMaterial
              map={blossomTexture}
              transparent
              alphaTest={0.04}
              side={THREE.DoubleSide}
              color="#f5d2df"
              emissive="#7a445d"
              emissiveIntensity={0.38}
              roughness={0.86}
              depthWrite={false}
            />
          </mesh>
          <mesh rotation={[Math.PI * 0.38, Math.PI * 0.35, 0]}>
            <planeGeometry args={[p.size * 0.92, p.size * 0.78]} />
            <meshStandardMaterial
              map={blossomTexture}
              transparent
              alphaTest={0.04}
              side={THREE.DoubleSide}
              color="#fae0ea"
              emissive="#693b50"
              emissiveIntensity={0.32}
              roughness={0.86}
              depthWrite={false}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// Strategic sakura trees framing the pond, monastery flanks, and pagoda slope.
export default function SakuraTrees() {
  const blossomTexture = useMemo(() => createSakuraBlossomTexture(), []);

  useEffect(() => () => blossomTexture.dispose(), [blossomTexture]);

  const placements = [
    // Hero sakura leaning delicately over the right bank of the koi pond
    { x: 9.8, z: 3.4, scale: 1.15, rotY: 2.3, lean: 0.16, seed: 101 },
    // Left terrace edge framing the gap between pagoda and monastery hall
    { x: -8.6, z: -6.8, scale: 1.06, rotY: 0.8, lean: -0.06, seed: 211 },
    // Right rear framing bell pavilion
    { x: 15.6, z: -11.0, scale: 1.2, rotY: -0.6, lean: 0.08, seed: 307 },
    // Soft distant blossom tucked behind the left pagoda slope (keeps hero foreground lens clean!)
    { x: -16.8, z: -4.2, scale: 1.18, rotY: 1.4, lean: 0.1, seed: 401 },
    // Graceful blossom crown near the rear-right pond bank
    { x: 10.6, z: -1.6, scale: 0.94, rotY: 1.9, lean: 0.08, seed: 509 },
  ];

  return (
    <group name="sakura-cherry-trees">
      {placements.map((p, idx) => (
        <SakuraTree key={`sakura-${idx}`} {...p} blossomTexture={blossomTexture} />
      ))}
    </group>
  );
}
