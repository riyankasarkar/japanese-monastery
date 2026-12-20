import { TERRAIN_CONFIG } from '../config/sceneConfig.js';

// Clamp a number between min and max.
export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

// Smooth transition curve from 0 to 1 (avoids sharp kinks in terrain slopes).
export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

// Deterministic seeded random generator (Mulberry32) so layouts stay identical on every reload.
export function createSeededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Fast deterministic integer hash returning a value in [0, 1).
function hash2D(ix, iz, seed) {
  let n =
    Math.imul(ix, 374761393) +
    Math.imul(iz, 668265263) +
    Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

// Quintic smoothing curve produces continuous slopes without boxy grid creases.
function quintic(t) {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

// Deterministic 2D value noise returning smooth values in [0, 1].
export function valueNoise2D(x, z, seed = 0) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = quintic(x - ix);
  const fz = quintic(z - iz);

  const a = hash2D(ix, iz, seed);
  const b = hash2D(ix + 1, iz, seed);
  const c = hash2D(ix, iz + 1, seed);
  const d = hash2D(ix + 1, iz + 1, seed);

  const ab = a + (b - a) * fx;
  const cd = c + (d - c) * fx;
  return ab + (cd - ab) * fz;
}

// Multi-octave fractal Brownian motion (fBm) returning organic values around [-1, 1].
export function fbm2D(x, z, octaves = 4, seed = 0, lacunarity = 2.04, gain = 0.5) {
  let sum = 0;
  let amplitude = 0.5;
  let frequency = 1;
  let normalizer = 0;

  for (let i = 0; i < octaves; i += 1) {
    const n = valueNoise2D(x * frequency, z * frequency, seed + i * 31) * 2 - 1;
    sum += n * amplitude;
    normalizer += amplitude;
    frequency *= lacunarity;
    amplitude *= gain;
  }

  return sum / normalizer;
}

// Ridged multifractal fBm returning [0, 1] with crisp alpine crests and concave valleys.
export function ridgedFbm2D(x, z, octaves = 4, seed = 0, lacunarity = 2.1, gain = 0.52) {
  let sum = 0;
  let amplitude = 0.55;
  let frequency = 1;
  let weight = 1;
  let normalizer = 0;

  for (let i = 0; i < octaves; i += 1) {
    const n = valueNoise2D(x * frequency, z * frequency, seed + i * 47) * 2 - 1;
    let ridge = 1 - Math.abs(n);
    ridge = ridge * ridge * weight;
    weight = clamp(ridge * 1.6, 0.25, 1.0);
    sum += ridge * amplitude;
    normalizer += amplitude;
    frequency *= lacunarity;
    amplitude *= gain;
  }

  return clamp(sum / normalizer, 0, 1);
}

// Natural multi-scale ground variation replacing glassy sine ripples.
function naturalValleyNoise(x, z) {
  const broad = fbm2D(x * 0.038, z * 0.038, 4, 17);
  const detail = fbm2D(x * 0.11, z * 0.11, 2, 71) * 0.26;
  return broad + detail;
}

// Normalized oval distance from a center point (1.0 on the ellipse edge).
function ovalDistance(x, z, cx, cz, rx, rz) {
  const dx = (x - cx) / rx;
  const dz = (z - cz) / rz;
  return Math.sqrt(dx * dx + dz * dz);
}

// Returns 1 inside the sanctuary terrace plateau, fading smoothly to 0 outside.
export function getTerraceInfluence(x, z) {
  const { terrace } = TERRAIN_CONFIG;
  const d = ovalDistance(
    x,
    z,
    terrace.x,
    terrace.z,
    terrace.outerRadiusX,
    terrace.outerRadiusZ
  );
  const innerNorm = Math.min(
    terrace.innerRadiusX / terrace.outerRadiusX,
    terrace.innerRadiusZ / terrace.outerRadiusZ
  );
  return 1 - smoothstep(innerNorm, 1, d);
}

// Returns 1 inside the left-rear pagoda shoulder terrace, fading smoothly to 0 outside.
export function getPagodaTerraceInfluence(x, z) {
  const { pagodaTerrace } = TERRAIN_CONFIG;
  if (!pagodaTerrace) return 0;
  const d = ovalDistance(
    x,
    z,
    pagodaTerrace.x,
    pagodaTerrace.z,
    pagodaTerrace.outerRadiusX,
    pagodaTerrace.outerRadiusZ
  );
  const innerNorm = Math.min(
    pagodaTerrace.innerRadiusX / pagodaTerrace.outerRadiusX,
    pagodaTerrace.innerRadiusZ / pagodaTerrace.outerRadiusZ
  );
  return 1 - smoothstep(innerNorm, 1, d);
}

// Returns 1 deep inside the reserved koi pond basin, fading smoothly to 0 outside.
export function getPondInfluence(x, z) {
  const { pond } = TERRAIN_CONFIG;
  // Tiny wobble gives the future shoreline a natural, hand-carved shape.
  const wobble = Math.sin(Math.atan2(z - pond.z, x - pond.x) * 3 + 0.6) * 0.08;
  const d =
    ovalDistance(x, z, pond.x, pond.z, pond.outerRadiusX, pond.outerRadiusZ) +
    wobble;
  const innerNorm = Math.min(
    pond.innerRadiusX / pond.outerRadiusX,
    pond.innerRadiusZ / pond.outerRadiusZ
  );
  return 1 - smoothstep(innerNorm, 1, d);
}

// Evaluates a point along the stepping-stone quadratic Bezier curve (t in 0..1).
export function getPathPoint(t) {
  const { steppingStones } = TERRAIN_CONFIG;
  const inv = 1 - t;
  const midX =
    (steppingStones.startX + steppingStones.endX) * 0.5 +
    steppingStones.curveOffsetX;
  const midZ = (steppingStones.startZ + steppingStones.endZ) * 0.5 + 1.1;

  return {
    x:
      inv * inv * steppingStones.startX +
      2 * inv * t * midX +
      t * t * steppingStones.endX,
    z:
      inv * inv * steppingStones.startZ +
      2 * inv * t * midZ +
      t * t * steppingStones.endZ,
  };
}

// Approximate shortest horizontal distance from (x, z) to the curved walking path.
// Used to blend subtle muted earth tones along the shoulders of the stepping stones.
export function getPathDistance(x, z) {
  const samples = 24;
  let minDistSq = Infinity;

  for (let i = 0; i <= samples; i += 1) {
    const pt = getPathPoint(i / samples);
    const dx = x - pt.x;
    const dz = z - pt.z;
    const distSq = dx * dx + dz * dz;
    if (distSq < minDistSq) {
      minDistSq = distSq;
    }
  }

  return Math.sqrt(minDistSq);
}

// Single source of truth for terrain height at any world (x, z) position.
// ValleyTerrain vertices, stepping stones, and future buildings/trees all call this.
// Returns 1 inside The Secret Flower Garden meadow terrace, fading smoothly to 0 outside.
export function getFlowerGardenInfluence(x, z) {
  const { flowerGarden } = TERRAIN_CONFIG;
  if (!flowerGarden) return 0;
  const d = ovalDistance(
    x,
    z,
    flowerGarden.x,
    flowerGarden.z,
    flowerGarden.outerRadiusX,
    flowerGarden.outerRadiusZ
  );
  const innerNorm = Math.min(
    flowerGarden.innerRadiusX / flowerGarden.outerRadiusX,
    flowerGarden.innerRadiusZ / flowerGarden.outerRadiusZ
  );
  return 1 - smoothstep(innerNorm, 1, d);
}

// Returns 1 inside the Moon Lake basin, fading smoothly to 0 along natural undulating shores.
export function getMoonLakeInfluence(x, z) {
  const { moonLake } = TERRAIN_CONFIG;
  if (!moonLake) return 0;
  const wobble =
    Math.sin(Math.atan2(z - moonLake.z, x - moonLake.x) * 4 + 0.9) * 0.065 +
    Math.cos(Math.atan2(z - moonLake.z, x - moonLake.x) * 3 - 0.4) * 0.045;
  const d =
    ovalDistance(x, z, moonLake.x, moonLake.z, moonLake.outerRadiusX, moonLake.outerRadiusZ) +
    wobble;
  const innerNorm = Math.min(
    moonLake.innerRadiusX / moonLake.outerRadiusX,
    moonLake.innerRadiusZ / moonLake.outerRadiusZ
  );
  return 1 - smoothstep(innerNorm, 1, d);
}

export function getTerrainHeight(x, z) {
  const { terrace, pagodaTerrace, pond, flowerGarden, moonLake } = TERRAIN_CONFIG;

  // Organic fBm valley undulations with gentle micro-relief (never excessively rough).
  const valleyNoise = naturalValleyNoise(x, z);
  let height = valleyNoise * 1.15 + 0.18;

  // Push eastern outer hillside outward so Flower Garden (+X=32.5) and Moon Lake (+X=66.5) sit naturally in a valley!
  const westFlank = smoothstep(-14, -52, x);
  const eastFlank = smoothstep(84, 118, x);
  const outerFlankMask = Math.max(westFlank, eastFlank);
  const rearSlopeMask = smoothstep(-22, -66, z);
  const flankMask = clamp(Math.max(outerFlankMask, rearSlopeMask), 0, 1);
  const flankRidges = ridgedFbm2D(x * 0.042, z * 0.042, 3, 109);
  height += (flankRidges - 0.32) * flankMask * 2.4;

  // Asymmetrical side knolls outside the monastery core & new pathway corridor.
  const leftKnoll =
    Math.exp(-((x + 16.5) * (x + 16.5)) / 46 - ((z - 2.0) * (z - 2.0)) / 58) * 1.45;
  height += leftKnoll;

  // Flanking valley hillsides and rear backdrop rise naturally around the expanded sanctuary.
  height += outerFlankMask * outerFlankMask * 6.8;
  height += rearSlopeMask * rearSlopeMask * 8.2;

  // Keep the far foreground gently settled so establishing cameras stay clear.
  const frontGentle = smoothstep(14, 34, z);
  height += frontGentle * 0.28;

  // Blend smoothly up to the flat elevated terrace reserved for the monastery.
  const terraceMask = getTerraceInfluence(x, z);
  height = height * (1 - terraceMask) + terrace.height * terraceMask;

  // Blend smoothly up to the slightly elevated shoulder supporting the 3-tier pagoda.
  if (pagodaTerrace) {
    const pagodaMask = getPagodaTerraceInfluence(x, z);
    height = height * (1 - pagodaMask) + pagodaTerrace.height * pagodaMask;
  }

  // Carve a gentle, shallow natural basin reserved for the koi pond.
  const pondMask = getPondInfluence(x, z);
  const basinDepth = pond.depth + Math.sin(x * 0.42) * Math.cos(z * 0.42) * 0.03;
  height = height * (1 - pondMask) + basinDepth * pondMask;

  // Smoothly terrace The Secret Flower Garden meadow.
  if (flowerGarden) {
    const gardenMask = getFlowerGardenInfluence(x, z);
    const gardenRoll = Math.sin(x * 0.12) * Math.cos(z * 0.14) * 0.12;
    height = height * (1 - gardenMask) + (flowerGarden.height + gardenRoll) * gardenMask;
  }

  // Carve the expansive Moon Lake basin connected beyond the flower garden.
  if (moonLake) {
    const lakeMask = getMoonLakeInfluence(x, z);
    const lakeBed = moonLake.depth + Math.sin(x * 0.18) * Math.cos(z * 0.16) * 0.08;
    height = height * (1 - lakeMask) + lakeBed * lakeMask;
  }

  return height;
}

// Generates evenly spaced world coordinates along the curved stepping-stone path
// using arc-length sampling so gaps remain calm, rhythmic, and believable.
export function getSteppingStoneLayout() {
  const { steppingStones } = TERRAIN_CONFIG;
  const random = createSeededRandom(73);
  const denseCount = 120;
  const points = [];
  const cumulativeLengths = [0];

  for (let i = 0; i <= denseCount; i += 1) {
    const pt = getPathPoint(i / denseCount);
    points.push(pt);
    if (i > 0) {
      const prev = points[i - 1];
      const seg = Math.hypot(pt.x - prev.x, pt.z - prev.z);
      cumulativeLengths.push(cumulativeLengths[i - 1] + seg);
    }
  }

  const totalLength = cumulativeLengths[cumulativeLengths.length - 1];
  const stones = [];
  let prevVariant = -1;

  for (let i = 0; i < steppingStones.count; i += 1) {
    // Keep endpoints anchored cleanly while letting middle stones vary gently in spacing.
    const isEndpoint = i === 0 || i === steppingStones.count - 1;
    const spacingJitter = isEndpoint ? 0 : (random() - 0.5) * 0.28;
    const targetDist = clamp(
      ((i + spacingJitter) / (steppingStones.count - 1)) * totalLength,
      0,
      totalLength
    );

    // Find the curve segment containing targetDist and interpolate smoothly.
    let segIdx = 0;
    while (
      segIdx < cumulativeLengths.length - 2 &&
      cumulativeLengths[segIdx + 1] < targetDist
    ) {
      segIdx += 1;
    }

    const segStart = cumulativeLengths[segIdx];
    const segEnd = cumulativeLengths[segIdx + 1];
    const localT = segEnd > segStart ? (targetDist - segStart) / (segEnd - segStart) : 0;

    const p0 = points[segIdx];
    const p1 = points[segIdx + 1];
    const baseX = p0.x + (p1.x - p0.x) * localT;
    const baseZ = p0.z + (p1.z - p0.z) * localT;

    // Tangent direction lets stones align loosely along the curved garden walkway.
    const tangentX = p1.x - p0.x;
    const tangentZ = p1.z - p0.z;
    const pathAngle = Math.atan2(tangentX, tangentZ);
    const perpX = Math.cos(pathAngle);
    const perpZ = -Math.sin(pathAngle);

    // Organic hand-laid lateral shift avoids a rigid left-right tiled pattern.
    const lateralShift = (random() - 0.5) * 0.24;
    const x = baseX + perpX * lateralShift;
    const z = baseZ + perpZ * lateralShift;

    // Avoid repeating the same weathered rock silhouette back-to-back.
    let variant = Math.floor(random() * 3);
    if (variant === prevVariant) {
      variant = (variant + 1) % 3;
    }
    prevVariant = variant;

    stones.push({
      x,
      z,
      y: getTerrainHeight(x, z),
      variant,
      scaleX: 0.78 + random() * 0.5,
      scaleY: 0.82 + random() * 0.48,
      scaleZ: 0.72 + random() * 0.5,
      rotationY: pathAngle + (random() - 0.5) * 1.15,
      colorMix: 0.1 + random() * 0.88,
      warmTint: random() * 0.22,
    });
  }

  return stones;
}

// Ridged multifractal height profile for a curved mountain band.
// Produces crisp irregular crests, spurs, concave gullies, and an open central saddle.
export function getMountainHeight(u, v, layer) {
  const {
    seed,
    peakHeight,
    ridgeFloor = 0.2,
    centerSaddle,
    ridgeSharpness,
    phaseOffset = 0,
  } = layer;

  // Taper heights smoothly near the far left/right arc edges.
  const edgeFade = smoothstep(0, 0.11, u) * (1 - smoothstep(0.89, 1, u));

  // Cross-section envelope forms a grounded mountain mass peaking slightly behind the front edge.
  const ridgeProfile = Math.sin(v * Math.PI);
  const crestShape = Math.pow(ridgeProfile, 0.68);

  // Keep the central valley opening lower so the future monastery silhouette reads cleanly.
  const distFromCenter = Math.abs(u - 0.5) * 2;
  const valleyOpening =
    centerSaddle + (1 - centerSaddle) * smoothstep(0.08, 0.54, distFromCenter);

  // Domain-warped ridged fBm generates sharp, asymmetrical Japanese peaks and eroded gullies.
  const sampleX = (u + phaseOffset * 0.14) * 5.4;
  const sampleZ = v * 2.6 + seed * 0.13;
  const warpX = fbm2D(sampleX * 0.55, sampleZ * 0.55, 2, seed + 101) * 0.65;
  const warpZ = fbm2D(sampleX * 0.55 + 4.3, sampleZ * 0.55 - 2.1, 2, seed + 157) * 0.4;

  const mainRidge = ridgedFbm2D(sampleX + warpX, sampleZ + warpZ, 4, seed);
  const secondarySpurs = ridgedFbm2D(sampleX * 1.9 - warpZ, sampleZ * 1.8 + warpX, 3, seed + 211);
  const broadMass = fbm2D(sampleX * 0.42, sampleZ * 0.38, 2, seed + 59) * 0.5 + 0.5;

  const combined = mainRidge * 0.62 + secondarySpurs * 0.23 + broadMass * 0.15;
  const sculpted = Math.pow(clamp(combined, 0, 1), ridgeSharpness);

  // Guaranteed modest ridge base keeps layered ranges readable across saddles.
  const ridgeSignal = ridgeFloor + (1 - ridgeFloor) * sculpted;

  return ridgeSignal * peakHeight * edgeFade * crestShape * valleyOpening;
}
