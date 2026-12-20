import * as THREE from 'three';

// Shared parametric evaluation of a traditional Japanese curved hip roof point.
// u, v in [0, 1] where (u, v) = (0.5, 0.5) is the ridge center; outer edges flare upward at corners.
export function evaluateJapaneseRoofPoint(u, v, opts) {
  const {
    width,
    depth,
    ridgeLength = 0,
    height,
    curvePower = 1.95,
    cornerLift = 0.62,
    eaveSag = 0.14,
  } = opts;

  const halfW = width * 0.5;
  const halfD = depth * 0.5;
  const halfRidge = Math.min(ridgeLength * 0.5, halfW * 0.85);

  const px = (u - 0.5) * width;
  const pz = (v - 0.5) * depth;

  // Normalized distance from the ridge segment (0 along ridge, 1 at outer eaves).
  const dx = Math.max(0, Math.abs(px) - halfRidge) / Math.max(0.001, halfW - halfRidge);
  const dz = Math.abs(pz) / Math.max(0.001, halfD);
  const t = Math.max(dx, dz); // 0 on ridge, 1 at perimeter eaves

  // Concave slope profile (sori): steep near ridge, gracefully flattened toward eaves.
  const slopeDrop = Math.pow(t, 1 / curvePower);
  let py = height * (1 - slopeDrop);

  // Corner flare (sori at diagonal hips): rises gracefully toward the 4 roof corners.
  const nx = Math.abs(px) / Math.max(0.001, halfW);
  const nz = Math.abs(pz) / Math.max(0.001, halfD);
  const cornerFactor = Math.pow(nx * nz, 1.35);
  py += cornerFactor * cornerLift;

  // Subtle upward curl right along the outer eave edge between corners.
  const edgeCurl = Math.pow(t, 4.0) * eaveSag;
  py += edgeCurl;

  // Subtle outward horn projection at corners gives unmistakable Japanese temple silhouette.
  const flareOut = cornerFactor * 0.28;
  const sx = px + Math.sign(px) * flareOut;
  const sz = pz + Math.sign(pz) * flareOut;

  return [sx, py, sz];
}

// Builds a closed thick curved Japanese tiled roof shell (top tiled deck + dark cedar underside + eave rim).
export function createCurvedRoofGeometry(opts = {}) {
  const {
    width = 14,
    depth = 10,
    ridgeLength = 5.2,
    height = 3.2,
    thickness = 0.2,
    segmentsX = 36,
    segmentsZ = 28,
    curvePower = 1.95,
    cornerLift = 0.62,
    eaveSag = 0.14,
  } = opts;

  const evalOpts = { width, depth, ridgeLength, height, curvePower, cornerLift, eaveSag };
  const positions = [];
  const uvs = [];
  const indices = [];

  const stride = segmentsX + 1;

  // Top surface vertices.
  for (let iz = 0; iz <= segmentsZ; iz += 1) {
    const v = iz / segmentsZ;
    for (let ix = 0; ix <= segmentsX; ix += 1) {
      const u = ix / segmentsX;
      const [x, y, z] = evaluateJapaneseRoofPoint(u, v, evalOpts);
      positions.push(x, y, z);

      // Align U along the eave width and V running down the slope so barrel tiles cascade naturally.
      const nx = Math.abs(x) / Math.max(0.001, width * 0.5);
      const nz = Math.abs(z) / Math.max(0.001, depth * 0.5);
      if (nx > nz && ridgeLength < width * 0.9) {
        uvs.push(v * 1.4, Math.abs(u - 0.5) * 2.0);
      } else {
        uvs.push(u * 2.2, Math.abs(v - 0.5) * 2.0);
      }
    }
  }

  for (let iz = 0; iz < segmentsZ; iz += 1) {
    for (let ix = 0; ix < segmentsX; ix += 1) {
      const a = iz * stride + ix;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  // Thick underside soffit vertices (shifted down by thickness).
  const bottomOffset = positions.length / 3;
  for (let iz = 0; iz <= segmentsZ; iz += 1) {
    const v = iz / segmentsZ;
    for (let ix = 0; ix <= segmentsX; ix += 1) {
      const u = ix / segmentsX;
      const [x, y, z] = evaluateJapaneseRoofPoint(u, v, evalOpts);
      positions.push(x, y - thickness, z);
      uvs.push(u, v);
    }
  }

  // Underside winding inverted so normals point downward.
  for (let iz = 0; iz < segmentsZ; iz += 1) {
    for (let ix = 0; ix < segmentsX; ix += 1) {
      const a = bottomOffset + iz * stride + ix;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  // Stitch all four outer eave fascia edges so the roof feels carved and monumental from below.
  const stitchEdge = (getIdxTop, getIdxBot, count, flip = false) => {
    for (let i = 0; i < count; i += 1) {
      const t0 = getIdxTop(i);
      const t1 = getIdxTop(i + 1);
      const b0 = getIdxBot(i);
      const b1 = getIdxBot(i + 1);
      if (flip) {
        indices.push(t0, b0, t1, t1, b0, b1);
      } else {
        indices.push(t0, t1, b0, t1, b1, b0);
      }
    }
  };

  stitchEdge((i) => i, (i) => bottomOffset + i, segmentsX, false);
  stitchEdge(
    (i) => segmentsZ * stride + i,
    (i) => bottomOffset + segmentsZ * stride + i,
    segmentsX,
    true
  );
  stitchEdge((i) => i * stride, (i) => bottomOffset + i * stride, segmentsZ, true);
  stitchEdge(
    (i) => i * stride + segmentsX,
    (i) => bottomOffset + i * stride + segmentsX,
    segmentsZ,
    false
  );

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// Builds curved tiled hip ridge tubes (kudari-mune) running from ridge ends to all 4 upturned corners.
export function createHipRibGeometries(opts = {}) {
  const {
    width = 14,
    depth = 10,
    ridgeLength = 5.2,
    height = 3.2,
    curvePower = 1.95,
    cornerLift = 0.62,
    eaveSag = 0.14,
    tubeRadius = 0.11,
  } = opts;

  const evalOpts = { width, depth, ridgeLength, height, curvePower, cornerLift, eaveSag };
  const ridgeUOffset = Math.min(ridgeLength / width, 0.85) * 0.5;
  const corners = [
    { startU: 0.5 - ridgeUOffset, startV: 0.5, endU: 0, endV: 0 },
    { startU: 0.5 + ridgeUOffset, startV: 0.5, endU: 1, endV: 0 },
    { startU: 0.5 - ridgeUOffset, startV: 0.5, endU: 0, endV: 1 },
    { startU: 0.5 + ridgeUOffset, startV: 0.5, endU: 1, endV: 1 },
  ];

  return corners.map(({ startU, startV, endU, endV }) => {
    const pts = [];
    const steps = 16;
    for (let i = 0; i <= steps; i += 1) {
      const f = i / steps;
      const u = startU + (endU - startU) * f;
      const v = startV + (endV - startV) * f;
      const [x, y, z] = evaluateJapaneseRoofPoint(u, v, evalOpts);
      pts.push(new THREE.Vector3(x, y + 0.055, z));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.TubeGeometry(curve, 18, tubeRadius, 8, false);
  });
}

// Graceful arched stone bridge curve helper.
export function getBridgeDeckY(localX, spanLength, archHeight) {
  const half = spanLength * 0.5;
  const t = Math.max(-1, Math.min(1, localX / half));
  return Math.cos(t * Math.PI * 0.5) * archHeight;
}
