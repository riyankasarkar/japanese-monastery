import * as THREE from 'three';
import { createSeededRandom } from './terrainMath.js';

// Draws an ellipse seamlessly across the left/right edges of a wrap-around sky canvas.
function drawWrappedEllipse(ctx, width, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  for (const offset of [-width, 0, width]) {
    ctx.beginPath();
    ctx.ellipse(x + offset, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSoftGlow(ctx, cx, cy, innerRadius, outerRadius, stops) {
  const gradient = ctx.createRadialGradient(cx, cy, innerRadius, cx, cy, outerRadius);
  stops.forEach(([offset, color]) => gradient.addColorStop(offset, color));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
}

// Helper to configure repeating PBR CanvasTextures consistently.
function makeRepeatingTexture(canvas, repeatX = 1, repeatY = 1, isSRGB = false) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  if (isSRGB) {
    texture.colorSpace = THREE.SRGBColorSpace;
  }
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

// Builds a rich deep-indigo twilight sky dome with moon halo, crisp starfield, and night wisps.
export function createNightSkyTexture(skyConfig) {
  const { width, height, gradientStops, moon, wisps } = skyConfig;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // 1. Deep indigo vertical sky gradient.
  const verticalGradient = ctx.createLinearGradient(0, 0, 0, height);
  gradientStops.forEach(([stop, color]) => verticalGradient.addColorStop(stop, color));
  ctx.fillStyle = verticalGradient;
  ctx.fillRect(0, 0, width, height);

  // 2. Subtle starfield concentrated in the upper night sky dome.
  const starRand = createSeededRandom(409);
  for (let i = 0; i < 420; i += 1) {
    const x = starRand() * width;
    const v = 0.05 + Math.pow(starRand(), 0.72) * 0.36;
    const y = height * v;
    const r = starRand() < 0.88 ? 0.55 + starRand() * 0.7 : 1.15 + starRand() * 0.75;
    const alpha = (0.28 + starRand() * 0.62) * (1 - Math.max(0, (v - 0.3) / 0.14));
    if (alpha <= 0.03) continue;
    const tint = starRand() < 0.25 ? '210, 224, 255' : starRand() < 0.5 ? '255, 244, 224' : '232, 240, 255';
    ctx.fillStyle = `rgba(${tint}, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Soft twilight horizon luminescence behind the central mountain saddle.
  drawSoftGlow(ctx, width * 0.5, height * 0.49, 0, width * 0.38, [
    [0, 'rgba(66, 94, 152, 0.32)'],
    [0.5, 'rgba(42, 62, 108, 0.14)'],
    [1, 'rgba(20, 32, 64, 0)'],
  ]);

  // 4. Subtle cool moon halo and crisp luminous lunar disc.
  const moonX = width * 0.5;
  const moonY = height * moon.elevationV;
  drawSoftGlow(ctx, moonX, moonY, 0, width * moon.haloRadius, [
    [0, 'rgba(176, 206, 255, 0.34)'],
    [0.35, 'rgba(116, 150, 214, 0.14)'],
    [1, 'rgba(40, 62, 110, 0)'],
  ]);
  drawSoftGlow(ctx, moonX, moonY, 0, width * moon.midRadius, [
    [0, 'rgba(222, 236, 255, 0.52)'],
    [0.42, 'rgba(164, 194, 244, 0.2)'],
    [1, 'rgba(90, 122, 180, 0)'],
  ]);
  drawSoftGlow(ctx, moonX, moonY, 0, width * moon.coreRadius, [
    [0, 'rgba(248, 251, 255, 0.98)'],
    [0.62, 'rgba(228, 238, 255, 0.88)'],
    [0.86, 'rgba(182, 206, 248, 0.22)'],
    [1, 'rgba(182, 206, 248, 0)'],
  ]);

  // 5. Delicate indigo twilight cloud streaks wrapped seamlessly around the horizon.
  const wispRand = createSeededRandom(wisps.seed);
  for (let i = 0; i < wisps.count; i += 1) {
    const cx = wispRand() * width;
    const cy = height * (wisps.minV + wispRand() * (wisps.maxV - wisps.minV));
    const rx = width * (0.08 + wispRand() * 0.16);
    const ry = height * (0.008 + wispRand() * 0.017);
    const alpha = wisps.minAlpha + wispRand() * (wisps.maxAlpha - wisps.minAlpha);
    const distFromMoon = Math.abs(cx - moonX) / (width * 0.5);
    const color =
      distFromMoon < 0.35
        ? `rgba(128, 156, 206, ${alpha.toFixed(3)})`
        : `rgba(54, 78, 126, ${(alpha * 1.15).toFixed(3)})`;
    drawWrappedEllipse(ctx, width, cx, cy, rx, ry, color);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return texture;
}

// Preserved & adapted soft asymmetric mist wisp texture (zero alpha at every edge).
export function createMistTexture(variant = 0) {
  const width = 256;
  const height = 128;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, width, height);

  const presets = [
    [
      { cx: 0.24, cy: 0.56, rx: 0.14, ry: 0.15, a: 0.42 },
      { cx: 0.36, cy: 0.47, rx: 0.18, ry: 0.22, a: 0.56 },
      { cx: 0.48, cy: 0.5, rx: 0.16, ry: 0.18, a: 0.48 },
      { cx: 0.62, cy: 0.46, rx: 0.17, ry: 0.13, a: 0.38 },
      { cx: 0.76, cy: 0.52, rx: 0.14, ry: 0.09, a: 0.28 },
      { cx: 0.85, cy: 0.48, rx: 0.09, ry: 0.06, a: 0.2 },
      { cx: 0.31, cy: 0.64, rx: 0.11, ry: 0.08, a: 0.26 },
      { cx: 0.56, cy: 0.39, rx: 0.1, ry: 0.08, a: 0.24 },
    ],
    [
      { cx: 0.2, cy: 0.5, rx: 0.12, ry: 0.1, a: 0.28 },
      { cx: 0.32, cy: 0.45, rx: 0.15, ry: 0.18, a: 0.52 },
      { cx: 0.44, cy: 0.53, rx: 0.12, ry: 0.11, a: 0.34 },
      { cx: 0.57, cy: 0.49, rx: 0.14, ry: 0.12, a: 0.32 },
      { cx: 0.69, cy: 0.42, rx: 0.16, ry: 0.2, a: 0.54 },
      { cx: 0.82, cy: 0.48, rx: 0.11, ry: 0.1, a: 0.28 },
      { cx: 0.62, cy: 0.59, rx: 0.1, ry: 0.08, a: 0.22 },
      { cx: 0.37, cy: 0.58, rx: 0.09, ry: 0.07, a: 0.22 },
    ],
  ];

  const puffs = presets[variant % presets.length];
  const random = createSeededRandom(variant === 0 ? 113 : 227);

  puffs.forEach(({ cx, cy, rx, ry, a }) => {
    const px = width * cx;
    const py = height * cy;
    const radX = width * rx;
    const radY = height * ry;
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(1, radY / radX);
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, radX);
    gradient.addColorStop(0, `rgba(255, 255, 255, ${a.toFixed(3)})`);
    gradient.addColorStop(0.45, `rgba(255, 255, 255, ${(a * 0.58).toFixed(3)})`);
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(0, 0, radX, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  for (let i = 0; i < 6; i += 1) {
    const px = width * (0.18 + random() * 0.64);
    const py = height * (0.34 + random() * 0.34);
    const radX = width * (0.09 + random() * 0.11);
    const radY = height * (0.05 + random() * 0.07);
    const alpha = 0.14 + random() * 0.14;
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(1, radY / radX);
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, radX);
    gradient.addColorStop(0, `rgba(255, 255, 255, ${alpha.toFixed(3)})`);
    gradient.addColorStop(0.55, `rgba(255, 255, 255, ${(alpha * 0.45).toFixed(3)})`);
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(0, 0, radX, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.globalCompositeOperation = 'destination-out';
  const carveX = width * (variant === 0 ? 0.57 : 0.51);
  const carveY = height * (variant === 0 ? 0.6 : 0.43);
  const carveR = width * 0.12;
  const carveGrad = ctx.createRadialGradient(carveX, carveY, 0, carveX, carveY, carveR);
  carveGrad.addColorStop(0, 'rgba(0, 0, 0, 0.42)');
  carveGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = carveGrad;
  ctx.fillRect(0, 0, width, height);

  ctx.globalCompositeOperation = 'destination-in';
  ctx.save();
  ctx.translate(width * 0.5, height * 0.5);
  ctx.scale(1, 0.48);
  const mask = ctx.createRadialGradient(0, 0, width * 0.12, 0, 0, width * 0.47);
  mask.addColorStop(0, 'rgba(255, 255, 255, 1)');
  mask.addColorStop(0.68, 'rgba(255, 255, 255, 0.88)');
  mask.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = mask;
  ctx.beginPath();
  ctx.arc(0, 0, width * 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.globalCompositeOperation = 'source-over';

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return texture;
}

export function createMistTextures() {
  return [createMistTexture(0), createMistTexture(1)];
}

// Traditional Japanese curved glazed ceramic roof tiles (kawara) with subtle mossy weathering.
export function createRoofTileTextures(repeatX = 6, repeatY = 3) {
  const size = 256;
  const albedoCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  albedoCanvas.width = bumpCanvas.width = roughCanvas.width = size;
  albedoCanvas.height = bumpCanvas.height = roughCanvas.height = size;

  const aCtx = albedoCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');
  const rand = createSeededRandom(311);

  aCtx.fillStyle = '#1b2230';
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#404040';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#909090';
  rCtx.fillRect(0, 0, size, size);

  const cols = 10;
  const rows = 8;
  const colW = size / cols;
  const rowH = size / rows;

  for (let row = 0; row < rows; row += 1) {
    const y = row * rowH;
    // Horizontal tile course shadow under overlapping lip.
    const lipGrad = bCtx.createLinearGradient(0, y, 0, y + rowH);
    lipGrad.addColorStop(0, '#181818');
    lipGrad.addColorStop(0.18, '#707070');
    lipGrad.addColorStop(0.9, '#b8b8b8');
    lipGrad.addColorStop(1, '#303030');
    bCtx.fillStyle = lipGrad;
    bCtx.fillRect(0, y, size, rowH);

    const aRowGrad = aCtx.createLinearGradient(0, y, 0, y + rowH);
    aRowGrad.addColorStop(0, '#0f141e');
    aRowGrad.addColorStop(0.22, '#222b3d');
    aRowGrad.addColorStop(0.86, '#2b364a');
    aRowGrad.addColorStop(1, '#141a26');
    aCtx.fillStyle = aRowGrad;
    aCtx.fillRect(0, y, size, rowH);

    for (let col = 0; col < cols; col += 1) {
      const x = col * colW;
      const jitter = (rand() - 0.5) * 10;

      // Raised cylindrical barrel rib between flat pans (hon-kawara-buki).
      const ribGrad = bCtx.createLinearGradient(x, 0, x + colW * 0.42, 0);
      ribGrad.addColorStop(0, '#383838');
      ribGrad.addColorStop(0.5, '#f2f2f2');
      ribGrad.addColorStop(1, '#383838');
      bCtx.fillStyle = ribGrad;
      bCtx.fillRect(x, y, colW * 0.42, rowH);

      const aRib = aCtx.createLinearGradient(x, 0, x + colW * 0.42, 0);
      const base = Math.round(48 + jitter);
      aRib.addColorStop(0, `rgb(${base - 22}, ${base - 14}, ${base + 2})`);
      aRib.addColorStop(0.5, `rgb(${base + 16}, ${base + 26}, ${base + 48})`);
      aRib.addColorStop(1, `rgb(${base - 22}, ${base - 14}, ${base + 2})`);
      aCtx.fillStyle = aRib;
      aCtx.fillRect(x, y, colW * 0.42, rowH);

      // Subtle glossy sheen variation on individual glazed ceramic tiles.
      const rVal = Math.round(88 + rand() * 58);
      rCtx.fillStyle = `rgb(${rVal}, ${rVal}, ${rVal})`;
      rCtx.fillRect(x + 1, y + 1, colW - 2, rowH - 2);

      // Occasional muted damp moss fleck on shaded joints.
      if (rand() < 0.14) {
        aCtx.fillStyle = `rgba(38, 62, 48, ${(0.22 + rand() * 0.25).toFixed(2)})`;
        aCtx.fillRect(x + rand() * colW * 0.5, y + rowH * 0.65, colW * 0.35, rowH * 0.32);
      }
    }
  }

  return {
    map: makeRepeatingTexture(albedoCanvas, repeatX, repeatY, true),
    bumpMap: makeRepeatingTexture(bumpCanvas, repeatX, repeatY, false),
    roughnessMap: makeRepeatingTexture(roughCanvas, repeatX, repeatY, false),
  };
}

// Weathered dark Japanese cedar wood grain (sugi) with plank seams.
export function createCedarWoodTextures(repeatX = 2, repeatY = 2) {
  const size = 256;
  const albedoCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  albedoCanvas.width = bumpCanvas.width = size;
  albedoCanvas.height = bumpCanvas.height = size;

  const aCtx = albedoCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');
  const rand = createSeededRandom(523);

  aCtx.fillStyle = '#3a281d';
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Subtle vertical wood grain streaks.
  for (let i = 0; i < 180; i += 1) {
    const x = rand() * size;
    const w = 1 + rand() * 3.2;
    const tone = rand();
    const r = Math.round(42 + tone * 34);
    const g = Math.round(28 + tone * 22);
    const b = Math.round(20 + tone * 14);
    aCtx.fillStyle = `rgba(${r}, ${g}, ${b}, ${(0.28 + rand() * 0.38).toFixed(2)})`;
    aCtx.fillRect(x, 0, w, size);

    const bVal = Math.round(95 + tone * 90);
    bCtx.fillStyle = `rgba(${bVal}, ${bVal}, ${bVal}, 0.38)`;
    bCtx.fillRect(x, 0, w, size);
  }

  // Soft plank dividers.
  const planks = 6;
  const plankW = size / planks;
  for (let p = 0; p < planks; p += 1) {
    const x = p * plankW;
    aCtx.fillStyle = 'rgba(18, 12, 8, 0.55)';
    aCtx.fillRect(x, 0, 2, size);
    bCtx.fillStyle = 'rgba(20, 20, 20, 0.85)';
    bCtx.fillRect(x, 0, 2, size);
  }

  return {
    map: makeRepeatingTexture(albedoCanvas, repeatX, repeatY, true),
    bumpMap: makeRepeatingTexture(bumpCanvas, repeatX, repeatY, false),
  };
}

// Aged hand-fitted Japanese granite masonry (ishigaki) with subtle mossy joints.
export function createGraniteStoneTextures(repeatX = 3, repeatY = 2) {
  const size = 256;
  const albedoCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  albedoCanvas.width = bumpCanvas.width = size;
  albedoCanvas.height = bumpCanvas.height = size;

  const aCtx = albedoCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');
  const rand = createSeededRandom(619);

  aCtx.fillStyle = '#262b33';
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#202020';
  bCtx.fillRect(0, 0, size, size);

  const rows = 5;
  const rowH = size / rows;
  for (let r = 0; r < rows; r += 1) {
    const y = r * rowH;
    let x = r % 2 === 0 ? 0 : -26;
    while (x < size) {
      const w = 44 + rand() * 44;
      const base = Math.round(62 + rand() * 34);
      const blue = Math.round(base * 1.09);
      aCtx.fillStyle = `rgb(${base - 3}, ${base}, ${blue})`;
      aCtx.fillRect(x + 2, y + 2, w - 4, rowH - 4);

      const bv = Math.round(145 + rand() * 65);
      bCtx.fillStyle = `rgb(${bv}, ${bv}, ${bv})`;
      bCtx.fillRect(x + 2, y + 2, w - 4, rowH - 4);

      // Subtle mineral speckle inside each granite block.
      for (let s = 0; s < 16; s += 1) {
        const sx = x + 3 + rand() * Math.max(4, w - 6);
        const sy = y + 3 + rand() * (rowH - 6);
        const sp = Math.round(base + (rand() - 0.5) * 32);
        aCtx.fillStyle = `rgba(${sp}, ${sp + 2}, ${sp + 6}, 0.55)`;
        aCtx.fillRect(sx, sy, 2 + rand() * 2, 2);
      }

      // Faint damp moss gathered along lower mortar joint.
      if (rand() < 0.42) {
        aCtx.fillStyle = `rgba(42, 66, 48, ${(0.24 + rand() * 0.28).toFixed(2)})`;
        aCtx.fillRect(x + 1, y + rowH - 5, w - 2, 5);
      }

      x += w;
    }
  }

  return {
    map: makeRepeatingTexture(albedoCanvas, repeatX, repeatY, true),
    bumpMap: makeRepeatingTexture(bumpCanvas, repeatX, repeatY, false),
  };
}

// Luminous warm amber shoji sliding screen texture with crisp dark cedar kumiko lattice.
export function createShojiTexture(cols = 4, rows = 7) {
  const width = 256;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Warm interior lantern glow gradient (brighter amber heart, deeper honey corners).
  const bg = ctx.createRadialGradient(
    width * 0.5,
    height * 0.52,
    width * 0.06,
    width * 0.5,
    height * 0.52,
    width * 0.68
  );
  bg.addColorStop(0, '#ffe3a3');
  bg.addColorStop(0.45, '#ffbe66');
  bg.addColorStop(0.82, '#d47f2e');
  bg.addColorStop(1, '#8c4b1c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle translucent interior architectural shadow band for depth.
  const floorFade = ctx.createLinearGradient(0, height * 0.72, 0, height);
  floorFade.addColorStop(0, 'rgba(65, 32, 12, 0)');
  floorFade.addColorStop(1, 'rgba(48, 24, 10, 0.55)');
  ctx.fillStyle = floorFade;
  ctx.fillRect(0, height * 0.72, width, height * 0.28);

  // Subtle warm vertical fiber texture in the washi paper.
  const rand = createSeededRandom(821);
  for (let i = 0; i < 65; i += 1) {
    ctx.fillStyle = `rgba(255, 246, 222, ${(0.04 + rand() * 0.08).toFixed(3)})`;
    ctx.fillRect(rand() * width, 0, 1 + rand() * 2, height);
  }

  // Lower solid cedar kick panel (koshi-ita) typical of authentic temple shoji.
  const kickH = height * 0.16;
  ctx.fillStyle = '#2d1e15';
  ctx.fillRect(0, height - kickH, width, kickH);
  ctx.fillStyle = '#3d2a1e';
  ctx.fillRect(0, height - kickH, width, 4);

  // Crisp outer frame and fine interior kumiko muntins.
  ctx.fillStyle = '#241710';
  const frame = 9;
  ctx.fillRect(0, 0, width, frame);
  ctx.fillRect(0, 0, frame, height);
  ctx.fillRect(width - frame, 0, frame, height);
  ctx.fillRect(0, height - frame, width, frame);

  const usableH = height - kickH;
  for (let c = 1; c < cols; c += 1) {
    const x = (width / cols) * c - 2.5;
    ctx.fillRect(x, 0, 5, usableH);
  }
  for (let r = 1; r < rows; r += 1) {
    const y = (usableH / rows) * r - 2;
    ctx.fillRect(0, y, width, 4);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
// Authentic dark-lacquered Japanese sanctuary plaque (hengaku) with brushed gold kanji calligraphy.
export function createCalligraphyPlaqueTexture(text = '\u9759\u5bc2') {
  const width = 256;
  const height = 160;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Deep dark lacquered wood face
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, '#2a1c14');
  bg.addColorStop(0.5, '#1d130e');
  bg.addColorStop(1, '#140c08');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Inner subtle antique gold border
  ctx.strokeStyle = '#c49b4a';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, width - 20, height - 20);
  ctx.strokeStyle = 'rgba(212, 174, 92, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, width - 40, height - 40);

  // Brushed gold kanji characters
  ctx.fillStyle = '#e5c171';
  ctx.shadowColor = 'rgba(255, 198, 96, 0.35)';
  ctx.shadowBlur = 8;
  ctx.font = '500 72px "Noto Serif JP", "Yu Mincho", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, width * 0.5, height * 0.53);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

// Seamless silky multi-wave normal map for calm animated pond ripples (no tiled grid look).
export function createWaterNormalTexture() {
  const size = 256;
  const heights = new Float32Array(size * size);

  const tau = Math.PI * 2;
  for (let y = 0; y < size; y += 1) {
    const v = (y / size) * tau;
    for (let x = 0; x < size; x += 1) {
      const u = (x / size) * tau;
      // Gentle broad swell frequencies avoid high-frequency cross-hatching.
      const h =
        Math.sin(u * 1 + Math.cos(v * 2) * 0.7) * 0.42 +
        Math.cos(v * 2 - u * 1) * 0.3 +
        Math.sin(u * 3 + v * 2 + 1.1) * 0.16 +
        Math.cos(v * 3 - u * 2 + 0.5) * 0.12;
      heights[y * size + x] = h;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const strength = 1.15;

  for (let y = 0; y < size; y += 1) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x += 1) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const dx = (heights[y * size + xp] - heights[y * size + xm]) * strength;
      const dy = (heights[yp * size + x] - heights[ym * size + x]) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);
      const idx = (y * size + x) * 4;
      img.data[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      img.data[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      img.data[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      img.data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return makeRepeatingTexture(canvas, 1.8, 1.3, false);
}

// Soft sakura blossom cluster sprite for airy twilight cherry canopies.
export function createSakuraBlossomTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  const rand = createSeededRandom(947);
  // Paint delicate layered blush clouds rather than sharp dark circles.
  for (let i = 0; i < 46; i += 1) {
    const angle = rand() * Math.PI * 2;
    const dist = Math.sqrt(rand()) * 38;
    const px = size * 0.5 + Math.cos(angle) * dist;
    const py = size * 0.5 + Math.sin(angle) * dist;
    const r = 6 + rand() * 11;
    const pink = rand();
    const rgb =
      pink < 0.42
        ? '255, 224, 236'
        : pink < 0.78
          ? '242, 186, 210'
          : '214, 152, 184';
    const g = ctx.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, `rgba(${rgb}, ${(0.42 + rand() * 0.25).toFixed(2)})`);
    g.addColorStop(0.5, `rgba(${rgb}, ${(0.22 + rand() * 0.14).toFixed(2)})`);
    g.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

// Single delicate sakura petal sprite for falling twilight petals.
export function createPetalTexture() {
  const size = 32;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  ctx.save();
  ctx.translate(size * 0.5, size * 0.5);
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.bezierCurveTo(9, -8, 10, 6, 0, 12);
  ctx.bezierCurveTo(-10, 6, -9, -8, 0, -11);
  ctx.closePath();

  const grad = ctx.createRadialGradient(0, 0, 1, 0, 0, 12);
  grad.addColorStop(0, 'rgba(255, 224, 234, 1)');
  grad.addColorStop(0.7, 'rgba(240, 174, 200, 0.94)');
  grad.addColorStop(1, 'rgba(204, 134, 168, 0.7)');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

// Airy feathery Japanese bamboo leaf spray texture (replaces primitive cone hats on bamboo stalks!).
export function createBambooLeafTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  const rand = createSeededRandom(1307);
  ctx.save();
  ctx.translate(size * 0.5, size * 0.66);

  // Paint delicate arched sprays of slender pointed bamboo leaves.
  const leaves = 18;
  for (let i = 0; i < leaves; i += 1) {
    const spread = (i / (leaves - 1) - 0.5) * 2.4;
    const angle = -Math.PI * 0.5 + spread + (rand() - 0.5) * 0.25;
    const len = 34 + rand() * 34;
    const wid = 4.2 + rand() * 3.2;

    ctx.save();
    ctx.rotate(angle);
    const tone = rand();
    ctx.fillStyle =
      tone < 0.45
        ? 'rgba(46, 86, 62, 0.88)'
        : tone < 0.8
          ? 'rgba(62, 108, 76, 0.86)'
          : 'rgba(34, 66, 52, 0.9)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.45, -wid, len, 0);
    ctx.quadraticCurveTo(len * 0.45, wid, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

// Woven Japanese tatami mat texture with classic dark indigo/brocade cloth border (heri).
export function createTatamiTexture(repeatX = 1, repeatY = 1) {
  const width = 256;
  const height = 128;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const rand = createSeededRandom(1409);

  // Warm muted rush-straw (igusa) base toned for warm amber lantern interiors.
  ctx.fillStyle = '#9c8b5e';
  ctx.fillRect(0, 0, width, height);

  // Fine woven horizontal straw grain.
  for (let y = 0; y < height; y += 2) {
    const shade = Math.round(138 + (rand() - 0.5) * 24);
    ctx.fillStyle = `rgb(${shade + 14}, ${shade + 2}, ${shade - 38})`;
    ctx.fillRect(0, y, width, 1);
  }

  // Subtle vertical weft shading.
  for (let x = 0; x < width; x += 6) {
    ctx.fillStyle = 'rgba(72, 58, 30, 0.08)';
    ctx.fillRect(x, 0, 1, height);
  }

  // Classic dark indigo cloth border (heri) along the two long edges.
  ctx.fillStyle = '#1b2436';
  ctx.fillRect(0, 0, width, 8);
  ctx.fillRect(0, height - 8, width, 8);
  ctx.fillStyle = 'rgba(196, 158, 86, 0.25)';
  ctx.fillRect(0, 7, width, 1);
  ctx.fillRect(0, height - 8, width, 1);

  return makeRepeatingTexture(canvas, repeatX, repeatY, true);
}

// Polished aged cypress/cedar interior plank floorboards (itama).
export function createFloorboardTexture(repeatX = 3, repeatY = 2) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rand = createSeededRandom(1523);

  ctx.fillStyle = '#3b281c';
  ctx.fillRect(0, 0, size, size);

  const planks = 6;
  const pw = size / planks;
  for (let p = 0; p < planks; p += 1) {
    const x = p * pw;
    const tone = rand() * 18;
    ctx.fillStyle = `rgb(${Math.round(58 + tone)}, ${Math.round(39 + tone * 0.7)}, ${Math.round(26 + tone * 0.45)})`;
    ctx.fillRect(x + 1, 0, pw - 2, size);

    for (let g = 0; g < 18; g += 1) {
      ctx.fillStyle = `rgba(32, 18, 10, ${(0.12 + rand() * 0.16).toFixed(2)})`;
      ctx.fillRect(x + 2 + rand() * (pw - 4), 0, 1 + rand() * 1.5, size);
    }

    // Plank seam
    ctx.fillStyle = 'rgba(14, 9, 6, 0.75)';
    ctx.fillRect(x, 0, 2, size);
    // Occasional staggered cross joint
    const jy = Math.round(((p * 89 + 40) % size));
    ctx.fillRect(x, jy, pw, 2);
  }

  return makeRepeatingTexture(canvas, repeatX, repeatY, true);
}

// Traditional tokonoma hanging scroll (kakejiku) with subtle sumi-e ink mountain silhouette.
export function createHangingScrollTexture() {
  const width = 128;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Silk brocade border
  ctx.fillStyle = '#2e2a24';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = '#9c7e47';
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 12, width - 16, height - 24);

  // Aged warm parchment inner panel
  const paper = ctx.createLinearGradient(0, 28, 0, height - 30);
  paper.addColorStop(0, '#dfd0b4');
  paper.addColorStop(1, '#c4b18e');
  ctx.fillStyle = paper;
  ctx.fillRect(16, 30, width - 32, height - 62);

  // Pale misty ink mountain peaks
  ctx.fillStyle = 'rgba(42, 46, 56, 0.34)';
  ctx.beginPath();
  ctx.moveTo(16, 178);
  ctx.lineTo(48, 118);
  ctx.lineTo(74, 148);
  ctx.lineTo(96, 108);
  ctx.lineTo(width - 16, 178);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(26, 30, 38, 0.56)';
  ctx.beginPath();
  ctx.moveTo(16, 188);
  ctx.lineTo(38, 146);
  ctx.lineTo(68, 166);
  ctx.lineTo(width - 16, 134);
  ctx.lineTo(width - 16, 188);
  ctx.closePath();
  ctx.fill();

  // Subtle vermilion artist hanko seal
  ctx.fillStyle = '#9e3528';
  ctx.fillRect(width - 34, height - 58, 10, 10);

  // Brushed vertical Zen kanji
  ctx.fillStyle = '#1f1c18';
  ctx.font = '400 28px "Noto Serif JP", "Yu Mincho", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('\u9759', 44, 72);
  ctx.fillText('\u5bc2', 44, 106);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
