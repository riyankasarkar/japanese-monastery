import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createPetalTexture } from '../../utils/proceduralTextures.js';
import { createSeededRandom } from '../../utils/terrainMath.js';

// Gently drifting twilight sakura petals floating across the pond, bridge, and lanterns.
export default function SakuraPetals({ count = 92 }) {
  const meshRef = useRef(null);
  const petalTexture = useMemo(() => createPetalTexture(), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const petals = useMemo(() => {
    const rand = createSeededRandom(991);
    return Array.from({ length: count }, () => ({
      x: (rand() - 0.5) * 28,
      y: 0.6 + rand() * 10.5,
      z: -12 + rand() * 26,
      fallSpeed: 0.22 + rand() * 0.26,
      driftX: 0.18 + rand() * 0.28,
      driftZ: (rand() - 0.5) * 0.16,
      phase: rand() * Math.PI * 2,
      spinX: (rand() - 0.5) * 1.4,
      spinY: (rand() - 0.5) * 1.6,
      scale: 0.075 + rand() * 0.065,
    }));
  }, [count]);

  useEffect(() => () => petalTexture.dispose(), [petalTexture]);

  useFrame((state, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const step = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    for (let i = 0; i < petals.length; i += 1) {
      const p = petals[i];
      p.y -= p.fallSpeed * step;
      p.x += (p.driftX + Math.sin(t * 0.7 + p.phase) * 0.22) * step;
      p.z += (p.driftZ + Math.cos(t * 0.6 + p.phase) * 0.12) * step;

      if (p.y < 0.22) {
        p.y = 9.5 + (i % 5) * 0.6;
        p.x = -12 + ((i * 3.7) % 24);
      }
      if (p.x > 16) p.x = -15;

      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(t * p.spinX + p.phase, t * p.spinY, Math.sin(t + p.phase) * 0.8);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      key={`petals-${petals.length}`}
      ref={meshRef}
      name="falling-sakura-petals"
      args={[null, null, petals.length]}
    >
      <planeGeometry args={[1, 1.25]} />
      <meshBasicMaterial
        map={petalTexture}
        transparent
        side={THREE.DoubleSide}
        depthWrite={false}
        opacity={0.86}
      />
    </instancedMesh>
  );
}
