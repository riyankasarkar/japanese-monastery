import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { MOUNTAIN_LAYERS } from '../../config/sceneConfig.js';
import { clamp, getMountainHeight, smoothstep } from '../../utils/terrainMath.js';

// Builds one curved semicircular 3D mountain ridge strip using ridged fBm heights,
// slope-based rock/moss vertex colors, and subtle gully darkening.
function buildMountainRidgeGeometry(layer) {
  const {
    radius,
    depth,
    arcSpan,
    segmentsX,
    segmentsZ,
    baseY,
    peakHeight,
    baseColor,
    shoulderColor,
    rockColor,
    crestColor,
  } = layer;

  const geometry = new THREE.PlaneGeometry(1, 1, segmentsX, segmentsZ);
  const positions = geometry.attributes.position;
  const rowWidth = segmentsX + 1;
  const ridgeHeights = new Float32Array(positions.count);
  const uCoords = new Float32Array(positions.count);

  // Center the arc behind the sanctuary along the negative Z axis.
  const centerAngle = -Math.PI / 2;

  // First pass: position vertices on the curved mountain arc.
  for (let i = 0; i < positions.count; i += 1) {
    // Mapping v from bottom (0 near edge) to top (1 far edge) keeps normals pointing upward.
    const u = positions.getX(i) + 0.5;
    const v = 0.5 + positions.getY(i);

    const angle = centerAngle + (u - 0.5) * arcSpan;
    const radialDistance = radius + (v - 0.5) * depth;

    const x = Math.cos(angle) * radialDistance;
    const z = Math.sin(angle) * radialDistance;
    const ridgeHeight = getMountainHeight(u, v, layer);
    const y = baseY + ridgeHeight;

    positions.setXYZ(i, x, y, z);
    ridgeHeights[i] = ridgeHeight;
    uCoords[i] = u;
  }

  geometry.computeVertexNormals();
  const normals = geometry.attributes.normal;

  const vertexColors = new Float32Array(positions.count * 3);
  const lowColor = new THREE.Color(baseColor);
  const midShoulderColor = new THREE.Color(shoulderColor || baseColor);
  const slateRockColor = new THREE.Color(rockColor || baseColor);
  const highColor = new THREE.Color(crestColor);
  const tempColor = new THREE.Color();

  // Second pass: shade slopes by elevation, steepness (rock vs. moss), and gully concavity.
  for (let i = 0; i < positions.count; i += 1) {
    const ridgeHeight = ridgeHeights[i];
    const y = positions.getY(i);
    const u = uCoords[i];

    const col = i % rowWidth;
    const row = Math.floor(i / rowWidth);
    const yLeft = col > 0 ? positions.getY(i - 1) : y;
    const yRight = col < segmentsX ? positions.getY(i + 1) : y;
    const yUp = row > 0 ? positions.getY(i - rowWidth) : y;
    const yDown = row < segmentsZ ? positions.getY(i + rowWidth) : y;

    // Positive concavity marks eroded ravines & gullies recessed between spurs.
    const concavity = clamp((yLeft + yRight + yUp + yDown) * 0.25 - y, 0, 2.2) / 2.2;
    const slope = clamp(1 - Math.abs(normals.getY(i)), 0, 1);
    const heightRatio = clamp(ridgeHeight / (peakHeight * 0.78), 0, 1);

    // Gentle lower shoulders keep muted mossy forest tone; steep faces expose slate rock.
    tempColor.copy(lowColor).lerp(midShoulderColor, smoothstep(0.08, 0.45, heightRatio));
    const rockMask = smoothstep(0.18, 0.56, slope);
    tempColor.lerp(slateRockColor, rockMask * 0.78);

    // High windswept crests blend delicately into pale mist-kissed stone.
    const crestMask = smoothstep(0.42, 0.92, heightRatio);
    tempColor.lerp(highColor, crestMask * 0.76);

    // Free crevice darkening sculpts gullies without real-time shadow maps.
    const gullyShade = 1 - concavity * 0.34;
    const tonalShift = 0.96 + 0.08 * Math.sin(u * Math.PI * 9 + layer.seed);
    const finalShade = gullyShade * tonalShift;

    vertexColors[i * 3] = tempColor.r * finalShade;
    vertexColors[i * 3 + 1] = tempColor.g * finalShade;
    vertexColors[i * 3 + 2] = tempColor.b * finalShade;
  }

  geometry.setAttribute('color', new THREE.BufferAttribute(vertexColors, 3));

  return geometry;
}

// Three distinct layered 3D mountain ranges forming an atmospheric Japanese valley backdrop.
export default function MistyMountains() {
  const [layerMeshes, setLayerMeshes] = useState([]);

  // Create and dispose mountain geometries inside useEffect (safe under React 19 StrictMode).
  useEffect(() => {
    const built = MOUNTAIN_LAYERS.map((layer) => ({
      id: layer.id,
      geometry: buildMountainRidgeGeometry(layer),
    }));

    setLayerMeshes(built);

    return () => {
      built.forEach(({ geometry }) => geometry.dispose());
    };
  }, []);

  return (
    <group name="misty-mountains-group">
      {layerMeshes.map(({ id, geometry }) => (
        <mesh key={id} name={id} geometry={geometry}>
          <meshStandardMaterial
            vertexColors
            roughness={0.97}
            metalness={0}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
    </group>
  );
}
