import * as THREE from 'three';
import type { BeverageProduct } from '../../types/beverage';
import bigChillLogoUrl from '../../assets/big-chill-logo.png';

let brandLogoImg: HTMLImageElement | null = null;
let brandLogoLoaded = false;
const onLogoLoadCallbacks: Array<() => void> = [];

if (typeof Image !== 'undefined') {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    brandLogoImg = img;
    brandLogoLoaded = true;
    while (onLogoLoadCallbacks.length > 0) {
      const cb = onLogoLoadCallbacks.pop();
      cb?.();
    }
  };
  img.src = bigChillLogoUrl;
}

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const wrapCache = new Map<string, THREE.CanvasTexture>();
const sharedMaps: {
  bump?: THREE.CanvasTexture;
  roughness?: THREE.CanvasTexture;
  lid?: THREE.CanvasTexture;
  bubble?: THREE.CanvasTexture;
  vortex?: THREE.CanvasTexture;
  splashWing?: THREE.CanvasTexture;
} = {};
const garnishCache = new Map<string, THREE.CanvasTexture>();

function drawBotanicalMotif(
  ctx: CanvasRenderingContext2D,
  flavor: BeverageProduct,
  cx: number,
  cy: number,
  scale: number,
  angle: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  if (flavor.garnishType === 'coffee-bean') {
    // Roasted coffee bean motif with curved center crease
    ctx.fillStyle = '#3B1E10';
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#190A04';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -28);
    ctx.bezierCurveTo(8, -10, -8, 10, 0, 28);
    ctx.stroke();
    ctx.strokeStyle = '#D6A478';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.bezierCurveTo(8, -10, -8, 10, 0, 26);
    ctx.stroke();
  } else if (flavor.garnishType === 'matcha-leaf') {
    // Slender veined Japanese tea leaf motif
    ctx.fillStyle = '#3F6B18';
    ctx.beginPath();
    ctx.moveTo(0, 36);
    ctx.bezierCurveTo(-24, 18, -28, -12, 0, -38);
    ctx.bezierCurveTo(28, -12, 24, 18, 0, 36);
    ctx.fill();
    ctx.strokeStyle = '#D9F99D';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 32);
    ctx.lineTo(0, -32);
    ctx.moveTo(0, 8);
    ctx.lineTo(-14, -4);
    ctx.moveTo(0, 8);
    ctx.lineTo(14, -4);
    ctx.stroke();
  } else if (flavor.garnishType === 'strawberry') {
    // Plump seeded strawberry motif with green crown
    ctx.fillStyle = '#DC1E48';
    ctx.beginPath();
    ctx.moveTo(0, 34);
    ctx.bezierCurveTo(-28, 18, -30, -14, -14, -22);
    ctx.quadraticCurveTo(0, -28, 14, -22);
    ctx.bezierCurveTo(30, -14, 28, 18, 0, 34);
    ctx.fill();
    ctx.fillStyle = '#15803D';
    ctx.beginPath();
    ctx.moveTo(-18, -22);
    ctx.lineTo(-6, -16);
    ctx.lineTo(0, -34);
    ctx.lineTo(6, -16);
    ctx.lineTo(18, -22);
    ctx.lineTo(8, -10);
    ctx.lineTo(0, -14);
    ctx.lineTo(-8, -10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FDE68A';
    for (const [sx, sy] of [[-10, -4], [0, -2], [10, -4], [-8, 10], [8, 10], [0, 18]]) {
      ctx.beginPath();
      ctx.ellipse(sx, sy, 2.2, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Oval ube purple yam slice with earthy dark bark rim & lavender marbling
    ctx.fillStyle = '#381B2C';
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 27, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8B5CF6';
    ctx.beginPath();
    ctx.ellipse(0, 0, 29, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#DDD6FE';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 19, 14, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#6D28D9';
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function getCanWrapTexture(flavor: BeverageProduct): THREE.CanvasTexture {
  const cached = wrapCache.get(flavor.id);
  if (cached) return cached;

  const width = 1024;
  const height = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const { palette } = flavor;

  // Base cream upper coat
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, palette.canSecondary);
  bg.addColorStop(0.54, '#FFFFFF');
  bg.addColorStop(0.55, palette.canPrimary);
  bg.addColorStop(1, palette.canAccent);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle metallic horizontal brush streaks
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  for (let y = 0; y < height; y += 6) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Wavy liquid split divider wrapping seamlessly around cylinder
  ctx.fillStyle = palette.canPrimary;
  ctx.beginPath();
  ctx.moveTo(0, height);
  for (let x = 0; x <= width; x += 16) {
    const t = (x / width) * Math.PI * 2;
    const wave =
      Math.sin(t * 2) * 32 +
      Math.sin(t * 4 + 1.1) * 14 +
      Math.cos(t * 3) * 10;
    ctx.lineTo(x, 515 + wave);
  }
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  // Thin crisp crest highlight line above wave
  ctx.strokeStyle = palette.liquidCrest;
  ctx.lineWidth = 12;
  ctx.beginPath();
  for (let x = 0; x <= width; x += 16) {
    const t = (x / width) * Math.PI * 2;
    const wave =
      Math.sin(t * 2) * 32 +
      Math.sin(t * 4 + 1.1) * 14 +
      Math.cos(t * 3) * 10;
    if (x === 0) ctx.moveTo(x, 515 + wave);
    else ctx.lineTo(x, 515 + wave);
  }
  ctx.stroke();

  // Deeper bottom gradient band for rich underwater silhouette
  const lower = ctx.createLinearGradient(0, 580, 0, height);
  lower.addColorStop(0, 'rgba(0,0,0,0)');
  lower.addColorStop(1, 'rgba(0,0,0,0.38)');
  ctx.fillStyle = lower;
  ctx.fillRect(0, 580, width, height - 580);

  // Scattered botanical illustrations across the wrap
  const rand = mulberry32(hashSeed(flavor.id));
  for (let i = 0; i < 14; i++) {
    const x = 60 + rand() * (width - 120);
    const y = 130 + rand() * 760;
    const s = 0.52 + rand() * 0.65;
    const a = (rand() - 0.5) * 1.4;
    ctx.globalAlpha = y < 500 ? 0.34 : 0.42;
    drawBotanicalMotif(ctx, flavor, x, y, s, a);
  }
  ctx.globalAlpha = 1;

  // Front face center (u = 0.5 -> x = 512)
  const frontX = 512;

  const paintLogo = () => {
    if (!brandLogoImg) return;
    // Cylinder UV aspect correction: wrap circumference (2*pi*0.56 = 3.518) / sleeve height (2.18) = 1.614
    const drawH = 174;
    const drawW = Math.round(drawH / 1.614);
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.18)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
    ctx.drawImage(brandLogoImg, frontX - drawW / 2, 52, drawW, drawH);
    ctx.restore();
  };

  if (brandLogoLoaded && brandLogoImg) {
    paintLogo();
  }

  // Giant bold brand wordmark on front
  ctx.fillStyle = palette.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 98px "Bricolage Grotesque", "Plus Jakarta Sans", sans-serif';
  ctx.fillText('BIG', frontX, 286);
  ctx.fillText('CHILL', frontX, 376);

  // Small editorial pill badge beneath wordmark
  ctx.fillStyle = palette.ink;
  ctx.beginPath();
  ctx.roundRect(frontX - 104, 424, 208, 36, 18);
  ctx.fill();
  ctx.fillStyle = palette.canSecondary;
  ctx.font = '700 16px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(flavor.accentLabel.toUpperCase(), frontX, 442);

  // Crisp white flavor name inside rich lower liquid zone
  const lowerTextColor = '#FFFFFF';
  ctx.fillStyle = lowerTextColor;
  ctx.shadowColor = 'rgba(0,0,0,0.28)';
  ctx.shadowBlur = 10;
  ctx.font = '800 68px "Bricolage Grotesque", "Plus Jakarta Sans", sans-serif';
  ctx.fillText(flavor.wordLeft.toUpperCase(), frontX, 650);
  ctx.fillText(flavor.wordRight.toUpperCase(), frontX, 725);
  ctx.shadowBlur = 0;

  // Sub-specs line on front lower can
  ctx.fillStyle = lowerTextColor;
  ctx.globalAlpha = 0.88;
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText(
    `${flavor.nutrition.volumeMl}ML  •  ${flavor.nutrition.calories} CAL  •  ${flavor.nutrition.serveTempC}°C`,
    frontX,
    820
  );
  ctx.globalAlpha = 1;

  // Back-side panel (wraps seamlessly around x=0 and x=1024 edges!)
  const drawBackPanel = (bx: number) => {
    ctx.save();
    ctx.textAlign = 'left';
    ctx.fillStyle = palette.ink;
    ctx.font = '800 28px "Bricolage Grotesque", sans-serif';
    ctx.fillText('COLD-PRESSED', bx, 210);
    ctx.fillText('BOTANICAL FIZZ', bx, 245);

    ctx.font = '500 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Ingredients:', bx, 300);
    flavor.botanicals.slice(0, 3).forEach((b, idx) => {
      ctx.fillText(`• ${b}`, bx, 330 + idx * 28);
    });

    // Crisp barcode motif
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(bx - 6, 690, 154, 92);
    ctx.fillStyle = palette.ink;
    const bRand = mulberry32(hashSeed(flavor.sku));
    let cursor = bx + 4;
    while (cursor < bx + 138) {
      const bw = bRand() > 0.55 ? 5 : 2;
      ctx.fillRect(cursor, 702, bw, 56);
      cursor += bw + (bRand() > 0.45 ? 4 : 2);
    }
    ctx.font = '600 14px "JetBrains Mono", monospace';
    ctx.fillText(flavor.sku, bx + 4, 773);
    ctx.restore();
  };
  drawBackPanel(42);
  drawBackPanel(848);

  // Subtle painted specular mist droplets
  const dropRand = mulberry32(hashSeed(`${flavor.id}-drops`));
  for (let i = 0; i < 160; i++) {
    const dx = dropRand() * width;
    const dy = 80 + dropRand() * 860;
    const dr = 1.8 + dropRand() * 5.2;
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.arc(dx, dy, dr, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.arc(dx - dr * 0.3, dy - dr * 0.3, dr * 0.32, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;

  if (!brandLogoLoaded) {
    onLogoLoadCallbacks.push(() => {
      paintLogo();
      texture.needsUpdate = true;
    });
  }

  wrapCache.set(flavor.id, texture);
  return texture;
}

export function getCondensationBumpMap(): THREE.CanvasTexture {
  if (sharedMaps.bump) return sharedMaps.bump;
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#505050';
  ctx.fillRect(0, 0, size, size);

  const rand = mulberry32(198422);
  for (let i = 0; i < 520; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1.5 + rand() * 5.5;
    const grad = ctx.createRadialGradient(x, y, 0.2, x, y, r);
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(0.65, '#C8C8C8');
    grad.addColorStop(1, '#505050');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.85, r * 1.15, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle vertical condensation drip trails
  for (let i = 0; i < 18; i++) {
    const x = rand() * size;
    const y = rand() * size * 0.7;
    const len = 30 + rand() * 90;
    const grad = ctx.createLinearGradient(x, y, x, y + len);
    grad.addColorStop(0, '#606060');
    grad.addColorStop(0.85, '#B8B8B8');
    grad.addColorStop(1, '#FFFFFF');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2 + rand() * 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 6, y + len);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  sharedMaps.bump = tex;
  return tex;
}

export function getCondensationRoughnessMap(): THREE.CanvasTexture {
  if (sharedMaps.roughness) return sharedMaps.roughness;
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Base satin aluminum label roughness
  ctx.fillStyle = '#6A6A6A';
  ctx.fillRect(0, 0, size, size);

  const rand = mulberry32(198422);
  for (let i = 0; i < 520; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1.5 + rand() * 5.5;
    // Droplets are glossy (dark roughness = shiny!)
    ctx.fillStyle = '#141414';
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.85, r * 1.15, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  sharedMaps.roughness = tex;
  return tex;
}

export function getBrushedLidTexture(): THREE.CanvasTexture {
  if (sharedMaps.lid) return sharedMaps.lid;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;
  ctx.fillStyle = '#D5DAE2';
  ctx.fillRect(0, 0, size, size);

  for (let r = 8; r < c; r += 2.2) {
    ctx.strokeStyle = r % 4.4 < 2.2 ? 'rgba(255,255,255,0.28)' : 'rgba(90,98,110,0.16)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  sharedMaps.lid = tex;
  return tex;
}

export function getGarnishSliceTexture(flavor: BeverageProduct): THREE.CanvasTexture {
  const cached = garnishCache.get(flavor.garnishType);
  if (cached) return cached;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;
  ctx.clearRect(0, 0, size, size);

  if (flavor.garnishType === 'coffee-bean') {
    ctx.fillStyle = '#3B1E10';
    ctx.beginPath();
    ctx.ellipse(c, c, 72, 98, 0.25, 0, Math.PI * 2);
    ctx.fill();
  } else if (flavor.garnishType === 'matcha-leaf') {
    ctx.fillStyle = '#4B7D1D';
    ctx.beginPath();
    ctx.ellipse(c, c, 54, 96, 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (flavor.garnishType === 'strawberry') {
    ctx.fillStyle = '#E11D48';
    ctx.beginPath();
    ctx.arc(c, c, 94, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#7B47DA';
    ctx.beginPath();
    ctx.ellipse(c, c, 102, 82, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  garnishCache.set(flavor.garnishType, tex);
  return tex;
}

/**
 * Crisp glass-refracting carbonated bubble sprite: transparent interior,
 * subtle dark refractive rim, razor-sharp bright white upper-left crescent highlight,
 * and secondary bottom-right internal caustic glint.
 */
export function getBubbleSpriteTexture(): THREE.CanvasTexture {
  if (sharedMaps.bubble) return sharedMaps.bubble;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;
  const r = size * 0.42;

  ctx.clearRect(0, 0, size, size);

  // Subtle inner tint ring giving hollow spherical volume
  const body = ctx.createRadialGradient(c, c, r * 0.48, c, c, r);
  body.addColorStop(0, 'rgba(255,255,255,0.02)');
  body.addColorStop(0.76, 'rgba(255,255,255,0.14)');
  body.addColorStop(0.92, 'rgba(255,255,255,0.68)');
  body.addColorStop(1, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(c, c, r, 0, Math.PI * 2);
  ctx.fill();

  // Faint dark refractive outer rim for crisp contrast against bright liquid
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(c, c, r * 0.94, 0, Math.PI * 2);
  ctx.stroke();

  // Bright crisp white outer rim
  ctx.strokeStyle = 'rgba(255,255,255,0.72)';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.arc(c, c, r * 0.89, 0, Math.PI * 2);
  ctx.stroke();

  // Upper-left specular arc glint
  ctx.strokeStyle = 'rgba(255,255,255,0.96)';
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(c, c, r * 0.62, Math.PI * 1.08, Math.PI * 1.56);
  ctx.stroke();

  // Sharp tiny specular pinpoint dot
  ctx.fillStyle = 'rgba(255,255,255,0.98)';
  ctx.beginPath();
  ctx.arc(c - r * 0.34, c - r * 0.34, r * 0.13, 0, Math.PI * 2);
  ctx.fill();

  // Secondary bottom-right internal bounce glint
  ctx.fillStyle = 'rgba(255,255,255,0.62)';
  ctx.beginPath();
  ctx.arc(c + r * 0.36, c + r * 0.36, r * 0.09, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  sharedMaps.bubble = tex;
  return tex;
}

/**
 * Calligraphic silky cream vortex curl texture matching BigChill.mp4 (00:10.000, 00:12.000, 00:14.500):
 * Smooth tapering liquid ribbons spiraling cleanly upward from the submerged can edge —
 * zero polka-dot stippling, purely fluid silk curls.
 */
export function getVortexFoamTexture(): THREE.CanvasTexture {
  if (sharedMaps.vortex) return sharedMaps.vortex;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  // Helper to stroke a smoothly tapering calligraphic ribbon along a bezier path
  const drawTaperRibbon = (
    p0: [number, number],
    p1: [number, number],
    p2: [number, number],
    p3: [number, number],
    maxW: number,
    alpha: number,
    blurPx: number
  ) => {
    ctx.save();
    ctx.filter = blurPx > 0 ? `blur(${blurPx}px)` : 'none';
    const steps = 42;
    for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1);
      const mt = 1 - t;
      const x =
        mt * mt * mt * p0[0] +
        3 * mt * mt * t * p1[0] +
        3 * mt * t * t * p2[0] +
        t * t * t * p3[0];
      const y =
        mt * mt * mt * p0[1] +
        3 * mt * mt * t * p1[1] +
        3 * mt * t * t * p2[1] +
        t * t * t * p3[1];
      const taper = Math.sin(Math.pow(t, 0.72) * Math.PI);
      const r = Math.max(0.8, maxW * taper);
      ctx.fillStyle = `rgba(255,255,255,${alpha * (0.35 + taper * 0.65)})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  // Broad soft outer vapor wake
  drawTaperRibbon([38, 224], [88, 172], [176, 128], [134, 52], 24, 0.14, 14);
  drawTaperRibbon([54, 212], [108, 166], [164, 108], [104, 62], 16, 0.22, 8);

  // Crisp calligraphic main vortex spiral curl
  drawTaperRibbon([44, 220], [104, 180], [170, 122], [138, 60], 8.5, 0.38, 3);
  // Secondary tightly curled eye inside the spiral head
  drawTaperRibbon([138, 60], [122, 34], [86, 46], [102, 76], 5.5, 0.42, 2);
  // Fine trailing silk tendril peeling outward
  drawTaperRibbon([72, 184], [138, 152], [186, 114], [174, 72], 4.2, 0.28, 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  sharedMaps.vortex = tex;
  return tex;
}

/**
 * Organic glossy liquid splash wing/plume silhouette alpha texture with
 * curved rising peaks, lacy torn crest fingers, and bright rim highlights.
 */
export function getSplashWingTexture(): THREE.CanvasTexture {
  if (sharedMaps.splashWing) return sharedMaps.splashWing;
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  // Sweeping jagged crown wing rising sharply on the right edge & flaring outward
  const grad = ctx.createLinearGradient(0, h, w * 0.85, 0);
  grad.addColorStop(0, 'rgba(255,255,255,0.92)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.82)');
  grad.addColorStop(0.82, 'rgba(255,255,255,0.95)');
  grad.addColorStop(1, 'rgba(255,255,255,0.35)');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.bezierCurveTo(18, h * 0.62, 62, h * 0.34, 88, h * 0.14);
  // Peak 1 (tall curled outer tongue)
  ctx.quadraticCurveTo(100, h * 0.04, 114, h * 0.24);
  ctx.bezierCurveTo(126, h * 0.42, 138, h * 0.38, 152, h * 0.18);
  // Peak 2 (mid splash finger)
  ctx.quadraticCurveTo(166, h * 0.02, 178, h * 0.22);
  ctx.bezierCurveTo(190, h * 0.44, 210, h * 0.36, 224, h * 0.28);
  // Peak 3 (outer trailing tip)
  ctx.quadraticCurveTo(242, h * 0.2, 238, h * 0.46);
  ctx.bezierCurveTo(234, h * 0.72, 250, h * 0.86, 256, h);
  ctx.closePath();
  ctx.fill();

  // Soft vertical bottom fade so splash wing merges invisibly into the liquid tank (zero hard bottom edge!)
  ctx.globalCompositeOperation = 'destination-in';
  const fadeMask = ctx.createLinearGradient(0, 0, 0, h);
  fadeMask.addColorStop(0.0, 'rgba(255,255,255,1)');
  fadeMask.addColorStop(0.72, 'rgba(255,255,255,1)');
  fadeMask.addColorStop(0.92, 'rgba(255,255,255,0.22)');
  fadeMask.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = fadeMask;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';

  // Internal glossy wet highlight streak along leading splash edge
  ctx.strokeStyle = 'rgba(255,255,255,0.98)';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(24, h * 0.88);
  ctx.bezierCurveTo(46, h * 0.56, 74, h * 0.32, 98, h * 0.14);
  ctx.stroke();

  // Tear-out lacy liquid droplets detached just above crest peaks
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  const drops = [
    [94, 18, 7],
    [134, 34, 5],
    [172, 16, 6.5],
    [206, 48, 4.5],
    [240, 62, 5.5],
  ];
  for (const [dx, dy, dr] of drops) {
    ctx.beginPath();
    ctx.ellipse(dx, dy, dr * 0.85, dr * 1.25, 0.35, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  sharedMaps.splashWing = tex;
  return tex;
}
