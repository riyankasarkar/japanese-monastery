import * as THREE from 'three';
import { createSeededRandom } from './terrainMath.js';

// Realistic lunar surface texture (512x256) with soft maria seas, highlands & subtle craters.
export function createMoonSurfaceTexture() {
  const width = 512;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const rand = createSeededRandom(7703);

  // Soft pearl-silver lunar highland base.
  const base = ctx.createLinearGradient(0, 0, 0, height);
  base.addColorStop(0, '#eef3fc');
  base.addColorStop(0.5, '#f5f8ff');
  base.addColorStop(1, '#dce6f5');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, width, height);

  // Broad lunar maria (subtle blue-grey volcanic plains).
  for (let i = 0; i < 18; i += 1) {
    const cx = rand() * width;
    const cy = height * (0.2 + rand() * 0.6);
    const r = 24 + rand() * 62;
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
    const alpha = 0.08 + rand() * 0.14;
    g.addColorStop(0, `rgba(116, 134, 166, ${alpha.toFixed(2)})`);
    g.addColorStop(0.65, `rgba(132, 150, 182, ${(alpha * 0.6).toFixed(2)})`);
    g.addColorStop(1, 'rgba(132, 150, 182, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Delicate impact craters with faint bright rims.
  for (let i = 0; i < 55; i += 1) {
    const cx = rand() * width;
    const cy = height * (0.12 + rand() * 0.76);
    const r = 3 + rand() * 11;
    ctx.fillStyle = `rgba(104, 122, 152, ${(0.08 + rand() * 0.1).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(255, 255, 255, ${(0.18 + rand() * 0.18).toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx - 0.6, cy - 0.6, r * 1.05, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// Recognizable white daisy bloom with individual crisp white petals and golden yellow center!
export function createDaisyTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  const cx = size * 0.5;
  const cy = size * 0.5;
  const petals = 14;

  // Individual elongated rounded white petals radiating symmetrically around the disc.
  for (let i = 0; i < petals; i += 1) {
    const ang = (i / petals) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);

    const pg = ctx.createLinearGradient(0, 0, 56, 0);
    pg.addColorStop(0, '#dfe5f2');
    pg.addColorStop(0.35, '#fbfcff');
    pg.addColorStop(0.92, '#ffffff');
    pg.addColorStop(1, '#e8eef8');

    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.bezierCurveTo(22, -10.5, 50, -9.5, 56, 0);
    ctx.bezierCurveTo(50, 9.5, 22, 10.5, 8, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Rich golden-yellow textured pollen center disc.
  const cg = ctx.createRadialGradient(cx - 3, cy - 3, 2, cx, cy, 18);
  cg.addColorStop(0, '#ffe86b');
  cg.addColorStop(0.65, '#f2b824');
  cg.addColorStop(1, '#c47c10');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.arc(cx, cy, 16.5, 0, Math.PI * 2);
  ctx.fill();

  const rand = createSeededRandom(211);
  for (let i = 0; i < 28; i += 1) {
    const a = rand() * Math.PI * 2;
    const d = rand() * 13;
    ctx.fillStyle = rand() < 0.5 ? 'rgba(255, 245, 175, 0.7)' : 'rgba(180, 108, 12, 0.55)';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// Delicate blush-pink cosmos flower with 8 notched scalloped petals and warm amber center.
export function createCosmosTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  const cx = size * 0.5;
  const cy = size * 0.5;
  const petals = 8;

  for (let i = 0; i < petals; i += 1) {
    const ang = (i / petals) * Math.PI * 2 + 0.12;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);

    const pg = ctx.createLinearGradient(8, 0, 56, 0);
    pg.addColorStop(0, '#c85086');
    pg.addColorStop(0.45, '#f08db8');
    pg.addColorStop(1, '#ffd0e5');

    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.bezierCurveTo(22, -16, 48, -16, 54, -5);
    ctx.quadraticCurveTo(58, 0, 54, 5);
    ctx.bezierCurveTo(48, 16, 22, 16, 8, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  const cg = ctx.createRadialGradient(cx, cy, 2, cx, cy, 13);
  cg.addColorStop(0, '#ffe46e');
  cg.addColorStop(0.75, '#e8a220');
  cg.addColorStop(1, '#b56a0e');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.arc(cx, cy, 12.5, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// Lush cascading hanging wisteria curtain texture (individual purple/lavender/white florets!).
export function createWisteriaCurtainTexture() {
  const width = 128;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, width, height);

  const rand = createSeededRandom(6121);
  // 5 graceful drooping flower racemes per curtain card.
  const strands = [18, 40, 64, 88, 110];
  strands.forEach((sx, si) => {
    const maxLen = height * (0.62 + (si % 2 === 0 ? 0.3 : 0.16) + rand() * 0.08);
    // Thin green stem spine
    ctx.strokeStyle = 'rgba(42, 74, 52, 0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx + (rand() - 0.5) * 6, maxLen);
    ctx.stroke();

    // Cascading cluster florets tapering delicately toward the bottom tip.
    const count = 24;
    for (let i = 0; i < count; i += 1) {
      const f = i / (count - 1);
      const y = f * maxLen;
      const spread = (1 - f * 0.78) * 14 + 2;
      const x = sx + (rand() - 0.5) * spread * 2;
      const r = (1 - f * 0.52) * 8.5 + 3.0;
      const mix = rand();
      const color =
        f > 0.72 || mix < 0.25
          ? 'rgba(240, 228, 255, 0.92)'
          : mix < 0.62
            ? 'rgba(182, 146, 236, 0.92)'
            : 'rgba(134, 96, 206, 0.9)';
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(x, y, r * 0.82, r * 1.05, (rand() - 0.5) * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// Rich hydrangea cluster sprite composed of tiny overlapping 4-petal florets.
export function createHydrangeaClusterTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  const rand = createSeededRandom(3319);
  for (let i = 0; i < 38; i += 1) {
    const a = rand() * Math.PI * 2;
    const d = Math.sqrt(rand()) * 42;
    const px = size * 0.5 + Math.cos(a) * d;
    const py = size * 0.5 + Math.sin(a) * d;
    const r = 8 + rand() * 5;
    const bright = 0.76 + rand() * 0.24;
    const v = Math.round(255 * bright);
    ctx.fillStyle = `rgba(${v}, ${v}, ${Math.min(255, v + 8)}, 0.92)`;
    for (let p = 0; p < 4; p += 1) {
      const pa = (p / 4) * Math.PI * 2 + rand() * 0.4;
      ctx.beginPath();
      ctx.arc(px + Math.cos(pa) * r * 0.5, py + Math.sin(pa) * r * 0.5, r * 0.52, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// Soft radial spray & mist puff texture for waterfall base foam & glowing fireflies.
export function createSoftGlowTexture(innerRgba = 'rgba(225, 240, 255, 0.92)') {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
  g.addColorStop(0, innerRgba);
  g.addColorStop(0.45, innerRgba.replace(/[\d.]+\)$/, '0.38)'));
  g.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Fractured wet mountain slate texture (zero artificial brick lines!) for towering waterfall cliffs.
export function createNaturalCliffTextures() {
  const size = 256;
  const aCanvas = document.createElement('canvas');
  const bCanvas = document.createElement('canvas');
  aCanvas.width = bCanvas.width = size;
  aCanvas.height = bCanvas.height = size;
  const aCtx = aCanvas.getContext('2d');
  const bCtx = bCanvas.getContext('2d');
  const rand = createSeededRandom(8831);

  aCtx.fillStyle = '#252f3d';
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, size, size);

  // Diagonal fractured rock strata streaks & wet vertical mineral stains.
  for (let i = 0; i < 120; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 10 + rand() * 38;
    const h = 18 + rand() * 64;
    const tone = Math.round(30 + rand() * 40);
    aCtx.fillStyle = `rgba(${tone}, ${tone + 8}, ${tone + 20}, ${(0.25 + rand() * 0.35).toFixed(2)})`;
    aCtx.fillRect(x, y, w, h);

    const bv = Math.round(40 + rand() * 170);
    bCtx.fillStyle = `rgba(${bv}, ${bv}, ${bv}, 0.45)`;
    bCtx.fillRect(x, y, w, h);
  }

  // Subtle moss streaks gathered along horizontal fractures.
  for (let i = 0; i < 36; i += 1) {
    aCtx.fillStyle = `rgba(38, 72, 54, ${(0.22 + rand() * 0.28).toFixed(2)})`;
    aCtx.fillRect(rand() * size, rand() * size, 20 + rand() * 50, 6 + rand() * 14);
  }

  const map = new THREE.CanvasTexture(aCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 3);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 3);
  return { map, bumpMap };
}
