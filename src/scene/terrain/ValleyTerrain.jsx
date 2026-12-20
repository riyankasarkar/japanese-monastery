import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { TERRAIN_CONFIG } from '../../config/sceneConfig.js';
import {
  clamp,
  createSeededRandom,
  getFlowerGardenInfluence,
  getMoonLakeInfluence,
  getPagodaTerraceInfluence,
  getPathDistance,
  getPondInfluence,
  getSteppingStoneLayout,
  getTerraceInfluence,
  getTerrainHeight,
  smoothstep,
} from '../../utils/terrainMath.js';

// Creates an irregular, naturally weathered garden stone slab geometry from a low-poly cylinder.
// Using 3 distinct variants rendered via InstancedMesh avoids cookie-cutter tiles in only 3 draw calls.
function buildOrganicStoneGeometry(baseRadius, height, seed) {
  const geometry = new THREE.CylinderGeometry(baseRadius * 0.92, baseRadius * 1.14, height, 11, 2);
  const positions = geometry.attributes.position;
  const random = createSeededRandom(seed);

  // Random harmonic lobes give each rock variant its own organic hand-hewn outline.
  const p1 = random() * Math.PI * 2;
  const p2 = random() * Math.PI * 2;
  const p3 = random() * Math.PI * 2;
  const amp1 = 0.14 + random() * 0.06;
  const amp2 = 0.09 + random() * 0.05;
  const amp3 = 0.05 + random() * 0.03;

  for (let i = 0; i < positions.count; i += 1) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const z = positions.getZ(i);

    const radialDist = Math.hypot(x, z);
    if (radialDist > 0.001) {
      const angle = Math.atan2(z, x);
      const lobe =
        1 +
        Math.sin(angle * 2 + p1) * amp1 +
        Math.cos(angle * 3 + p2) * amp2 +
        Math.sin(angle * 5 + p3) * amp3;

      // Softly taper upper edges so rocks look worn and rounded instead of sharp cylinders.
      const isTopRim = y > height * 0.2;
      const topBevel = isTopRim ? 0.92 : 1;

      positions.setX(i, x * lobe * topBevel);
      positions.setZ(i, z * lobe * topBevel);

      if (y > 0) {
        // Gentle undulating top surface mimics naturally weathered stepping stone.
        const wear = Math.sin(angle * 2 + p2) * 0.014 + Math.cos(angle * 3 + p1) * 0.008;
        positions.setY(i, y + wear);
      }
    } else if (y > 0) {
      // Subtle dome at the center of the stone top.
      positions.setY(i, y + 0.012);
    }
  }

  geometry.computeVertexNormals();
  return geometry;
}

// Sculpted 3D rolling valley terrain + organically varied instanced stepping-stone path.
// Uses vertex colors instead of external images to keep RAM usage minimal.
export default function ValleyTerrain() {
  const [terrainGeometry, setTerrainGeometry] = useState(null);
  const [stoneGeometries, setStoneGeometries] = useState(null);
  const stoneMeshRefs = useRef([]);

  const stones = useMemo(() => getSteppingStoneLayout(), []);

  // Split stones into 3 buckets matching our 3 organic rock slab variants.
  const stoneBuckets = useMemo(() => {
    const buckets = [[], [], []];
    stones.forEach((stone) => {
      buckets[stone.variant].push(stone);
    });
    return buckets;
  }, [stones]);

  // Build terrain mesh inside useEffect so disposal is safe under React 19 StrictMode.
  useEffect(() => {
    const { size, segments, colors } = TERRAIN_CONFIG;
    const geometry = new THREE.PlaneGeometry(size, size, segments, segments);

    // Rotate onto the X-Z floor first so vertex X and Z match world coordinates directly.
    geometry.rotateX(-Math.PI / 2);

    const positions = geometry.attributes.position;
    const vertexColors = new Float32Array(positions.count * 3);

    // First pass: assign exact world heights from shared getTerrainHeight(x, z),
    // then compute vertex normals so slope-based rock & concavity shading are accurate.
    for (let i = 0; i < positions.count; i += 1) {
      const x = positions.getX(i);
      const z = positions.getZ(i);
      positions.setY(i, getTerrainHeight(x, z));
    }
    geometry.computeVertexNormals();

    const normals = geometry.attributes.normal;
    const rowWidth = segments + 1;

    const meadowColor = new THREE.Color(colors.meadow);
    const mossHighlightColor = new THREE.Color(colors.mossHighlight);
    const hollowShadeColor = new THREE.Color(colors.hollowShade);
    const hillsideColor = new THREE.Color(colors.hillside);
    const rockColor = new THREE.Color(colors.rock);
    const earthColor = new THREE.Color(colors.earth);
    const terraceColor = new THREE.Color(colors.terrace);
    const pondBedColor = new THREE.Color(colors.pondBed);
    const pondEdgeColor = new THREE.Color(colors.pondEdge);
    const gardenMeadowColor = new THREE.Color(colors.gardenMeadow || colors.meadow);
    const tempColor = new THREE.Color();

    // Second pass: blend moss, earth, slope rock, landmarks, and subtle concavity shading.
    for (let i = 0; i < positions.count; i += 1) {
      const x = positions.getX(i);
      const y = positions.getY(i);
      const z = positions.getZ(i);

      const col = i % rowWidth;
      const row = Math.floor(i / rowWidth);
      const yLeft = col > 0 ? positions.getY(i - 1) : y;
      const yRight = col < segments ? positions.getY(i + 1) : y;
      const yUp = row > 0 ? positions.getY(i - rowWidth) : y;
      const yDown = row < segments ? positions.getY(i + rowWidth) : y;

      // Positive when neighbors sit higher than this vertex (gully, bank toe, or mossy hollow).
      const concavity = clamp((yLeft + yRight + yUp + yDown) * 0.25 - y, 0, 0.55) / 0.55;
      // 0 on flat ground, higher on steeper ridge flanks.
      const slope = clamp(1 - normals.getY(i), 0, 1);

      // Start with calm sage-moss meadow.
      tempColor.copy(meadowColor);

      // Warm sunlit moss highlights gather softly across raised mounds and knolls.
      const patchMix =
        0.5 +
        0.5 * Math.sin(x * 0.14 + Math.cos(z * 0.11) * 1.4) * Math.cos(z * 0.12 - 0.5);
      const heightWarmth = smoothstep(0.15, 1.45, y);
      tempColor.lerp(
        mossHighlightColor,
        clamp(smoothstep(0.28, 0.85, patchMix) * 0.52 + heightWarmth * 0.24, 0, 0.7)
      );

      // Damp shaded moss collects naturally in lower hollows for visible relief.
      const hollowMask = 1 - smoothstep(-0.15, 0.58, y);
      tempColor.lerp(hollowShadeColor, hollowMask * 0.45);

      // Subtle muted earth shifts add organic warmth near gentle undulations.
      const earthNoise = 0.5 + 0.5 * Math.cos(x * 0.19 - z * 0.17 + 0.9);
      tempColor.lerp(earthColor, smoothstep(0.64, 0.95, earthNoise) * 0.3);

      // Deeper cool pine-moss anchors the rising flanking slopes.
      const slopeElevation = smoothstep(1.3, 6.8, y);
      tempColor.lerp(hillsideColor, slopeElevation * 0.74);

      // Expose subtle slate rock on steeper flank ridges (never inside the flat terrace).
      const terraceMask = Math.max(getTerraceInfluence(x, z), getPagodaTerraceInfluence(x, z));
      const rockMask = smoothstep(0.11, 0.34, slope) * (1 - terraceMask);
      tempColor.lerp(rockColor, rockMask * 0.68);

      // Compacted warm earth border hugging the stepping-stone walkway.
      if (z > -7 && z < 16.5 && x > -9.5 && x < 2.5) {
        const pathDist = getPathDistance(x, z);
        const pathShoulder = 1 - smoothstep(0.55, 2.4, pathDist);
        tempColor.lerp(earthColor, pathShoulder * 0.44);
      }

      // Pale gravel-stone terrace marks the future monastery site cleanly.
      tempColor.lerp(terraceColor, terraceMask * 0.76);

      // Shallow basin transitions smoothly from mossy bank to natural river-silt floor.
      const pondMask = getPondInfluence(x, z);
      if (pondMask > 0.01) {
        const edgeMix = smoothstep(0.02, 0.5, pondMask);
        const deepMix = smoothstep(0.52, 0.98, pondMask);
        tempColor.lerp(pondEdgeColor, edgeMix * 0.65);
        tempColor.lerp(pondBedColor, deepMix * 0.72);
      }

      // Lush emerald-tinted meadow underfoot across The Secret Flower Garden.
      const gardenMask = getFlowerGardenInfluence(x, z);
      if (gardenMask > 0.01) {
        tempColor.lerp(gardenMeadowColor, gardenMask * 0.75);
      }

      // Deep dark silt & stone rim along the expansive Moon Lake bed.
      const lakeMask = getMoonLakeInfluence(x, z);
      if (lakeMask > 0.01) {
        const edgeMix = smoothstep(0.02, 0.45, lakeMask);
        const deepMix = smoothstep(0.45, 0.95, lakeMask);
        tempColor.lerp(pondEdgeColor, edgeMix * 0.68);
        tempColor.lerp(pondBedColor, deepMix * 0.85);
      }

      // Free baked crevice darkening inside gullies and hollows (no shadow maps needed).
      const aoShade = 1 - concavity * 0.3 * (1 - terraceMask * 0.85);
      const microTone = 0.96 + 0.08 * clamp(Math.sin(x * 0.31) * Math.cos(z * 0.29), -1, 1);
      const finalTone = aoShade * microTone;
      vertexColors[i * 3] = tempColor.r * finalTone;
      vertexColors[i * 3 + 1] = tempColor.g * finalTone;
      vertexColors[i * 3 + 2] = tempColor.b * finalTone;
    }

    geometry.setAttribute('color', new THREE.BufferAttribute(vertexColors, 3));

    setTerrainGeometry(geometry);

    return () => {
      geometry.dispose();
    };
  }, []);

  // Build 3 distinct organic stone slab geometries safely under React 19 StrictMode.
  useEffect(() => {
    const { baseRadius, height } = TERRAIN_CONFIG.steppingStones;
    const geometries = [
      buildOrganicStoneGeometry(baseRadius, height, 101),
      buildOrganicStoneGeometry(baseRadius, height, 211),
      buildOrganicStoneGeometry(baseRadius, height, 307),
    ];
    setStoneGeometries(geometries);

    return () => {
      geometries.forEach((geometry) => geometry.dispose());
    };
  }, []);

  // Populate the 3 InstancedMeshes with exact slope alignment and natural color shifts.
  useEffect(() => {
    if (!stoneGeometries) return;

    const dummy = new THREE.Object3D();
    const upAxis = new THREE.Vector3(0, 1, 0);
    const surfaceNormal = new THREE.Vector3();
    const slopeQuat = new THREE.Quaternion();
    const yawQuat = new THREE.Quaternion();
    const lightStone = new THREE.Color(TERRAIN_CONFIG.colors.stoneLight);
    const darkStone = new THREE.Color(TERRAIN_CONFIG.colors.stoneDark);
    const warmEarth = new THREE.Color(TERRAIN_CONFIG.colors.earth);
    const stoneColor = new THREE.Color();

    stoneBuckets.forEach((bucket, variantIndex) => {
      const mesh = stoneMeshRefs.current[variantIndex];
      if (!mesh || bucket.length === 0) return;

      bucket.forEach((stone, index) => {
        // Sample nearby terrain heights to compute the exact upward ground normal.
        const hRight = getTerrainHeight(stone.x + 0.4, stone.z);
        const hLeft = getTerrainHeight(stone.x - 0.4, stone.z);
        const hFront = getTerrainHeight(stone.x, stone.z + 0.4);
        const hBack = getTerrainHeight(stone.x, stone.z - 0.4);

        surfaceNormal.set(hLeft - hRight, 0.8, hBack - hFront).normalize();
        slopeQuat.setFromUnitVectors(upAxis, surfaceNormal);
        yawQuat.setFromAxisAngle(upAxis, stone.rotationY);

        dummy.position.set(stone.x, stone.y + 0.025, stone.z);
        dummy.quaternion.copy(slopeQuat).multiply(yawQuat);
        dummy.scale.set(stone.scaleX, stone.scaleY, stone.scaleZ);
        dummy.updateMatrix();

        mesh.setMatrixAt(index, dummy.matrix);

        stoneColor
          .copy(darkStone)
          .lerp(lightStone, stone.colorMix)
          .lerp(warmEarth, stone.warmTint);
        mesh.setColorAt(index, stoneColor);
      });

      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) {
        mesh.instanceColor.needsUpdate = true;
      }
    });
  }, [stoneGeometries, stoneBuckets]);

  return (
    <group name="valley-terrain-group">
      {terrainGeometry && (
        <mesh name="valley-terrain" geometry={terrainGeometry} receiveShadow>
          <meshStandardMaterial
            vertexColors
            roughness={0.94}
            metalness={0.02}
          />
        </mesh>
      )}

      {stoneGeometries &&
        stoneBuckets.map((bucket, variantIndex) => {
          if (bucket.length === 0) return null;
          return (
            <instancedMesh
              key={`stone-variant-${variantIndex}`}
              ref={(el) => {
                stoneMeshRefs.current[variantIndex] = el;
              }}
              name={`stepping-stone-variant-${variantIndex}`}
              args={[stoneGeometries[variantIndex], null, bucket.length]}
              receiveShadow
              castShadow
            >
              <meshStandardMaterial roughness={0.9} metalness={0.03} />
            </instancedMesh>
          );
        })}
    </group>
  );
}
