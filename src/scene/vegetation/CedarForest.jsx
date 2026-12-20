import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { createSeededRandom, getTerrainHeight } from '../../utils/terrainMath.js';

// Builds an organic scalloped Japanese cedar (sugi) foliage bough tier instead of a smooth toy cone.
function buildCedarBoughGeometry(radius, height, seed) {
  const geo = new THREE.ConeGeometry(radius, height, 11, 2);
  const pos = geo.attributes.position;
  const rand = createSeededRandom(seed);
  const p1 = rand() * Math.PI * 2;
  const p2 = rand() * Math.PI * 2;

  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.05) {
      const ang = Math.atan2(z, x);
      // Irregular scalloped drooping needle lobes break up triangular geometry.
      const lobe = 0.86 + Math.sin(ang * 3 + p1) * 0.16 + Math.cos(ang * 5 + p2) * 0.09;
      const droop = y < 0 ? -Math.abs(Math.sin(ang * 4 + p1)) * 0.22 : 0;
      pos.setXYZ(i, x * lobe, y + droop, z * lobe);
    }
  }
  geo.translate(0, height * 0.35, 0);
  geo.computeVertexNormals();
  return geo;
}

// Instanced ancient Japanese cedar (Sugi / Cryptomeria) forest encircling the sanctuary.
// Uses organic scalloped multi-tier foliage crowns while staying at just 5 draw calls total.
export default function CedarForest({ count = 78, castShadow = true }) {
  const trunkRef = useRef(null);
  const tier1Ref = useRef(null);
  const tier2Ref = useRef(null);
  const tier3Ref = useRef(null);
  const tier4Ref = useRef(null);

  const trees = useMemo(() => {
    const rand = createSeededRandom(701);
    const list = [];

    // Keep monastery, pagoda, bell pavilion, pond, torii, flower garden, moon lake & camera corridors clear!
    const isClearZone = (x, z) => {
      if (Math.abs(x - 0.8) < 16.5 && z > -18.5 && z < -2.4) return false;
      if (Math.hypot(x + 14.0, z + 11.6) < 7.6) return false;
      if (Math.hypot(x - 12.4, z + 8.2) < 5.0) return false;
      if (Math.hypot((x - 1.4) / 11.8, (z - 2.8) / 6.8) < 1.0) return false;
      if (Math.hypot(x + 11.8, z - 7.6) < 4.5) return false;
      if (x > -15.5 && x < 14.5 && z > -3.5 && z < 28.0) return false;
      // Clear Secret Flower Garden, connecting pathway, Moon Lake, viewing deck & waterfall view!
      if (x > 13.0 && z > -22.0 && z < 16.5) return false;
      return true;
    };

    let attempts = 0;
    while (list.length < count && attempts < count * 22) {
      attempts += 1;
      const angle = (rand() - 0.5) * Math.PI * 1.48 - Math.PI * 0.5;
      const dist = 19.0 + Math.pow(rand(), 0.82) * 32.0;
      const x = Math.cos(angle) * dist * 1.18;
      const z = Math.sin(angle) * dist - 3.5;

      if (!isClearZone(x, z)) continue;

      const y = getTerrainHeight(x, z);
      const height = 10.5 + rand() * 8.5;
      const radius = 0.25 + rand() * 0.16;
      const canopyScale = 0.92 + rand() * 0.48;
      const tiltX = (rand() - 0.5) * 0.06;
      const tiltZ = (rand() - 0.5) * 0.06;
      const rotY = rand() * Math.PI * 2;
      const shade = 0.82 + rand() * 0.42;
      list.push({ x, y, z, height, radius, canopyScale, tiltX, tiltZ, rotY, shade });
    }
    return list;
  }, [count]);

  const geometries = useMemo(() => {
    const trunk = new THREE.CylinderGeometry(0.11, 0.34, 1, 7);
    trunk.translate(0, 0.5, 0);
    return {
      trunk,
      tier1: buildCedarBoughGeometry(3.2, 1.85, 101),
      tier2: buildCedarBoughGeometry(2.75, 1.75, 202),
      tier3: buildCedarBoughGeometry(2.2, 1.65, 303),
      tier4: buildCedarBoughGeometry(1.55, 1.55, 404),
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
    };
  }, [geometries]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const baseNeedle = new THREE.Color('#1d353a');
    const upperNeedle = new THREE.Color('#27484e');

    trees.forEach((t, i) => {
      dummy.position.set(t.x, t.y - 0.25, t.z);
      dummy.rotation.set(t.tiltX, t.rotY, t.tiltZ);
      dummy.scale.set(t.radius * 3.0, t.height * 0.86, t.radius * 3.0);
      dummy.updateMatrix();
      trunkRef.current?.setMatrixAt(i, dummy.matrix);

      const tiers = [
        { ref: tier1Ref, yF: 0.34, sx: 1.18, sy: 0.135, ry: 0.2, mix: 0.0 },
        { ref: tier2Ref, yF: 0.52, sx: 1.06, sy: 0.13, ry: 1.3, mix: 0.32 },
        { ref: tier3Ref, yF: 0.69, sx: 0.96, sy: 0.125, ry: 2.5, mix: 0.65 },
        { ref: tier4Ref, yF: 0.84, sx: 0.85, sy: 0.12, ry: 3.7, mix: 1.0 },
      ];

      tiers.forEach((tr) => {
        dummy.position.set(t.x, t.y + t.height * tr.yF, t.z);
        dummy.rotation.set(t.tiltX, t.rotY + tr.ry, t.tiltZ);
        dummy.scale.set(t.canopyScale * tr.sx, t.height * tr.sy, t.canopyScale * tr.sx);
        dummy.updateMatrix();
        tr.ref.current?.setMatrixAt(i, dummy.matrix);
        color.copy(baseNeedle).lerp(upperNeedle, tr.mix).multiplyScalar(t.shade);
        tr.ref.current?.setColorAt(i, color);
      });
    });

    [trunkRef, tier1Ref, tier2Ref, tier3Ref, tier4Ref].forEach((r) => {
      if (!r.current) return;
      r.current.instanceMatrix.needsUpdate = true;
      if (r.current.instanceColor) r.current.instanceColor.needsUpdate = true;
    });
  }, [trees]);

  return (
    <group key={`cedar-group-${trees.length}`} name="japanese-cedar-forest">
      <instancedMesh
        ref={trunkRef}
        args={[geometries.trunk, null, trees.length]}
        castShadow={castShadow}
        receiveShadow
      >
        <meshStandardMaterial color="#3c2e25" roughness={0.94} metalness={0.02} />
      </instancedMesh>
      <instancedMesh ref={tier1Ref} args={[geometries.tier1, null, trees.length]} castShadow={castShadow}>
        <meshStandardMaterial roughness={0.88} metalness={0.04} />
      </instancedMesh>
      <instancedMesh ref={tier2Ref} args={[geometries.tier2, null, trees.length]} castShadow={castShadow}>
        <meshStandardMaterial roughness={0.86} metalness={0.04} />
      </instancedMesh>
      <instancedMesh ref={tier3Ref} args={[geometries.tier3, null, trees.length]}>
        <meshStandardMaterial roughness={0.85} metalness={0.04} />
      </instancedMesh>
      <instancedMesh ref={tier4Ref} args={[geometries.tier4, null, trees.length]}>
        <meshStandardMaterial roughness={0.84} metalness={0.04} />
      </instancedMesh>
    </group>
  );
}
