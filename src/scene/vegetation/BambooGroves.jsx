import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createBambooLeafTexture } from '../../utils/proceduralTextures.js';
import { createSeededRandom, getTerrainHeight } from '../../utils/terrainMath.js';

// Dense instanced Japanese bamboo groves with tall segmented stalks and airy feathery leaf sprays.
// Replaces solid cone tops with natural alpha-mapped leaf cards gently swaying in the night breeze.
export default function BambooGroves({ count = 152 }) {
  const stalkRef = useRef(null);
  const leafARef = useRef(null);
  const leafBRef = useRef(null);
  const groupRef = useRef(null);
  const leafTexture = useMemo(() => createBambooLeafTexture(), []);

  useEffect(() => () => leafTexture.dispose(), [leafTexture]);

  const culms = useMemo(() => {
    const rand = createSeededRandom(829);
    const groves = [
      // Left outer foreground framing grove (kept cleanly clear of the Craft & Hero lenses)
      { cx: -15.6, cz: 10.6, rx: 2.6, rz: 3.2, share: 0.28 },
      // Mid-left flanking grove beside pagoda slope
      { cx: -19.8, cz: -5.4, rx: 3.4, rz: 4.5, share: 0.24 },
      // Right outer edge grove pushed comfortably clear of the Craft camera at [8.8, 5.8, 5.2]
      { cx: 14.6, cz: 9.8, rx: 2.8, rz: 3.0, share: 0.24 },
      // Right rear terrace edge behind bell pavilion
      { cx: 18.8, cz: -7.2, rx: 3.2, rz: 4.0, share: 0.24 },
    ];

    const list = [];
    groves.forEach((g) => {
      const n = Math.max(8, Math.round(count * g.share));
      for (let i = 0; i < n; i += 1) {
        const ang = rand() * Math.PI * 2;
        const dist = Math.sqrt(rand());
        const x = g.cx + Math.cos(ang) * g.rx * dist;
        const z = g.cz + Math.sin(ang) * g.rz * dist;
        const y = getTerrainHeight(x, z);
        const h = 6.4 + rand() * 5.4;
        const radius = 0.048 + rand() * 0.036;
        const leanX = (rand() - 0.5) * 0.14;
        const leanZ = (rand() - 0.5) * 0.14;
        const rotY = rand() * Math.PI * 2;
        const shade = 0.78 + rand() * 0.42;
        list.push({ x, y, z, h, radius, leanX, leanZ, rotY, shade });
      }
    });
    return list;
  }, [count]);

  const geometries = useMemo(() => {
    const stalk = new THREE.CylinderGeometry(0.048, 0.088, 1, 6, 3);
    stalk.translate(0, 0.5, 0);
    const leafCard = new THREE.PlaneGeometry(2.3, 2.0);
    return { stalk, leafCard };
  }, []);

  useEffect(() => {
    return () => {
      geometries.stalk.dispose();
      geometries.leafCard.dispose();
    };
  }, [geometries]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const stalkColor = new THREE.Color();
    const leafColor = new THREE.Color();
    const baseStalk = new THREE.Color('#3b6146');
    const baseLeaf = new THREE.Color('#5a8f6f');

    culms.forEach((c, i) => {
      dummy.position.set(c.x, c.y - 0.15, c.z);
      dummy.rotation.set(c.leanX, c.rotY, c.leanZ);
      dummy.scale.set(c.radius * 12, c.h, c.radius * 12);
      dummy.updateMatrix();
      stalkRef.current?.setMatrixAt(i, dummy.matrix);
      stalkColor.copy(baseStalk).multiplyScalar(c.shade);
      stalkRef.current?.setColorAt(i, stalkColor);

      // Two crossed feathery leaf sprays near the top of each bamboo culm.
      const tipX = c.x + Math.sin(c.leanZ) * c.h * 0.7;
      const tipZ = c.z + Math.sin(c.leanX) * c.h * 0.7;
      const leafY = c.y + c.h * 0.88;
      const s = 0.85 + c.shade * 0.45;

      dummy.position.set(tipX, leafY, tipZ);
      dummy.rotation.set(c.leanX, c.rotY, c.leanZ);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      leafARef.current?.setMatrixAt(i, dummy.matrix);
      leafColor.copy(baseLeaf).multiplyScalar(c.shade);
      leafARef.current?.setColorAt(i, leafColor);

      dummy.position.set(tipX, leafY - 0.35, tipZ);
      dummy.rotation.set(c.leanX, c.rotY + Math.PI * 0.5, c.leanZ);
      dummy.scale.set(s * 0.92, s * 0.92, s * 0.92);
      dummy.updateMatrix();
      leafBRef.current?.setMatrixAt(i, dummy.matrix);
      leafBRef.current?.setColorAt(i, leafColor);
    });

    [stalkRef, leafARef, leafBRef].forEach((r) => {
      if (!r.current) return;
      r.current.instanceMatrix.needsUpdate = true;
      if (r.current.instanceColor) r.current.instanceColor.needsUpdate = true;
    });
  }, [culms]);

  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;
    groupRef.current.rotation.z = Math.sin(t * 0.45) * 0.008;
    groupRef.current.rotation.x = Math.cos(t * 0.34) * 0.005;
  });

  return (
    <group key={`bamboo-group-${culms.length}`} ref={groupRef} name="bamboo-groves">
      <instancedMesh ref={stalkRef} args={[geometries.stalk, null, culms.length]}>
        <meshStandardMaterial roughness={0.62} metalness={0.05} />
      </instancedMesh>
      <instancedMesh ref={leafARef} args={[geometries.leafCard, null, culms.length]}>
        <meshStandardMaterial
          map={leafTexture}
          transparent
          alphaTest={0.22}
          side={THREE.DoubleSide}
          roughness={0.86}
          metalness={0.02}
        />
      </instancedMesh>
      <instancedMesh ref={leafBRef} args={[geometries.leafCard, null, culms.length]}>
        <meshStandardMaterial
          map={leafTexture}
          transparent
          alphaTest={0.22}
          side={THREE.DoubleSide}
          roughness={0.86}
          metalness={0.02}
        />
      </instancedMesh>
    </group>
  );
}
