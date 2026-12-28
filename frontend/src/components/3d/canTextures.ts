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

  if (flavor.garnishType === 'citrus-yuzu') {
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(0, 0, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFDF0';
    ctx.beginPath();
    ctx.arc(0, 0, 35, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 8; i++) {
      const a0 = (i * Math.PI) / 4 + 0.08;
      const a1 = a0 + Math.PI / 4 - 0.16;
      ctx.fillStyle = i % 2 === 0 ? '#FBBF24' : '#FCD34D';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 31, a0, a1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#FFFDF0';
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (flavor.garnishType === 'blood-orange') {
    ctx.fillStyle = '#9F1239';
    ctx.beginPath();
    ctx.arc(0, 0, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFE4E6';
    ctx.beginPath();
    ctx.arc(0, 0, 36, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 9; i++) {
      const a0 = (i * Math.PI * 2) / 9 + 0.07;
      const a1 = a0 + (Math.PI * 2) / 9 - 0.14;
      ctx.fillStyle = i % 2 === 0 ? '#E11D48' : '#FB7185';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 31, a0, a1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#FFF1F2';
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (flavor.garnishType === 'mint-lime') {
    // Leaf cluster
    ctx.fillStyle = '#0F766E';
    ctx.beginPath();
    ctx.ellipse(-18, -6, 26, 12, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#14B8A6';
    ctx.beginPath();
    ctx.ellipse(16, 4, 24, 11, 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#CCFBF1';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-36, 6);
    ctx.lineTo(0, -18);
    ctx.moveTo(0, -4);
    ctx.lineTo(34, 14);
    ctx.stroke();
    // Little lime dot
    ctx.fillStyle = '#A7F3D0';
    ctx.beginPath();
    ctx.arc(0, 18, 8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Halved mission fig
    ctx.fillStyle = '#3B0764';
    ctx.beginPath();
    ctx.moveTo(0, -44);
    ctx.bezierCurveTo(28, -22, 36, 4, 34, 22);
    ctx.bezierCurveTo(32, 42, 16, 46, 0, 46);
    ctx.bezierCurveTo(-16, 46, -32, 42, -34, 22);
    ctx.bezierCurveTo(-36, 4, -28, -22, 0, -44);
    ctx.fill();
    ctx.fillStyle = '#F3E8FF';
    ctx.beginPath();
    ctx.ellipse(0, 12, 26, 27, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9D174D';
    ctx.beginPath();
    ctx.ellipse(0, 13, 19, 21, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FDE68A';
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const r = i % 2 === 0 ? 11 : 6;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r, 13 + Math.sin(a) * r * 1.15, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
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

  // Crisp flavor name inside liquid zone (high contrast dark ink on bright Yuzu)
  const lowerTextColor = flavor.id === 'yuzu-coast' ? palette.ink : '#FFFFFF';
  ctx.fillStyle = lowerTextColor;
  ctx.shadowColor = flavor.id === 'yuzu-coast' ? 'rgba(255,255,255,0.28)' : 'rgba(0,0,0,0.24)';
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

  if (flavor.garnishType === 'citrus-yuzu') {
    ctx.fillStyle = '#EAB308';
    ctx.beginPath();
    ctx.arc(c, c, 122, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFDE8';
    ctx.beginPath();
    ctx.arc(c, c, 108, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 8; i++) {
      const a0 = (i * Math.PI) / 4 + 0.08;
      const a1 = a0 + Math.PI / 4 - 0.16;
      ctx.fillStyle = i % 2 === 0 ? '#FACC15' : '#FDE047';
      ctx.beginPath();
      ctx.moveTo(c, c);
      ctx.arc(c, c, 98, a0, a1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#FFFDE8';
    ctx.beginPath();
    ctx.arc(c, c, 16, 0, Math.PI * 2);
    ctx.fill();
  } else if (flavor.garnishType === 'blood-orange') {
    ctx.fillStyle = '#BE123C';
    ctx.beginPath();
    ctx.arc(c, c, 122, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFE4E6';
    ctx.beginPath();
    ctx.arc(c, c, 108, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 10; i++) {
      const a0 = (i * Math.PI * 2) / 10 + 0.06;
      const a1 = a0 + (Math.PI * 2) / 10 - 0.12;
      ctx.fillStyle = i % 2 === 0 ? '#E11D48' : '#FB7185';
      ctx.beginPath();
      ctx.moveTo(c, c);
      ctx.arc(c, c, 98, a0, a1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#FFF1F2';
    ctx.beginPath();
    ctx.arc(c, c, 14, 0, Math.PI * 2);
    ctx.fill();
  } else if (flavor.garnishType === 'mint-lime') {
    ctx.fillStyle = '#0F766E';
    ctx.beginPath();
    ctx.arc(c, c, 122, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ECFDF5';
    ctx.beginPath();
    ctx.arc(c, c, 108, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 8; i++) {
      const a0 = (i * Math.PI) / 4 + 0.08;
      const a1 = a0 + Math.PI / 4 - 0.16;
      ctx.fillStyle = i % 2 === 0 ? '#2DD4BF' : '#5EEAD4';
      ctx.beginPath();
      ctx.moveTo(c, c);
      ctx.arc(c, c, 98, a0, a1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#ECFDF5';
    ctx.beginPath();
    ctx.arc(c, c, 14, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Rich purple fig interior
    ctx.fillStyle = '#3B0764';
    ctx.beginPath();
    ctx.arc(c, c, 122, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F3E8FF';
    ctx.beginPath();
    ctx.arc(c, c, 108, 0, Math.PI * 2);
    ctx.fill();
    const grad = ctx.createRadialGradient(c, c, 10, c, c, 96);
    grad.addColorStop(0, '#BE123C');
    grad.addColorStop(0.65, '#831843');
    grad.addColorStop(1, '#581C87');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(c, c, 95, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FDE68A';
    const rand = mulberry32(4411);
    for (let i = 0; i < 52; i++) {
      const a = rand() * Math.PI * 2;
      const r = 10 + Math.sqrt(rand()) * 72;
      ctx.beginPath();
      ctx.arc(c + Math.cos(a) * r, c + Math.sin(a) * r, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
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
 * Painterly billowing underwater vortex foam plume hugging tightly against the
 * submerged can flank — zero hard stroke outlines, purely soft layered mist & curl.
 */
export function getVortexFoamTexture(): THREE.CanvasTexture {
  if (sharedMaps.vortex) return sharedMaps.vortex;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  // Soft misty base cloud clustered near bottom-left (right against the can edge)
  const puffs = [
    { x: 56, y: 196, r: 58, a: 0.34 },
    { x: 84, y: 162, r: 54, a: 0.32 },
    { x: 118, y: 130, r: 48, a: 0.30 },
    { x: 146, y: 98, r: 42, a: 0.36 },
    { x: 138, y: 66, r: 38, a: 0.40 },
    { x: 112, y: 62, r: 30, a: 0.28 },
    { x: 96, y: 84, r: 24, a: 0.22 },
    { x: 168, y: 122, r: 36, a: 0.20 },
    { x: 74, y: 124, r: 34, a: 0.24 },
  ];

  for (const p of puffs) {
    const grad = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.r);
    grad.addColorStop(0, `rgba(255,255,255,${p.a})`);
    grad.addColorStop(0.48, `rgba(255,255,255,${p.a * 0.45})`);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Delicate internal vapor wisps drifting along curl arc (heavily blurred so never outline-like)
  ctx.save();
  ctx.filter = 'blur(12px)';
  ctx.beginPath();
  ctx.moveTo(42, 212);
  ctx.bezierCurveTo(96, 178, 162, 134, 146, 78);
  ctx.bezierCurveTo(138, 52, 108, 48, 96, 70);
  ctx.strokeStyle = 'rgba(255,255,255,0.48)';
  ctx.lineWidth = 28;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.filter = 'blur(7px)';
  ctx.beginPath();
  ctx.moveTo(58, 198);
  ctx.bezierCurveTo(116, 162, 166, 118, 142, 68);
  ctx.strokeStyle = 'rgba(255,255,255,0.38)';
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.restore();

  // Micro entrained air fizz specks scattered inside plume
  const rand = mulberry32(88317);
  for (let i = 0; i < 48; i++) {
    const t = rand();
    const cx = 56 + t * 94 + (rand() - 0.5) * 44;
    const cy = 205 - t * 145 + (rand() - 0.5) * 40;
    const r = 1.2 + rand() * 3.0;
    ctx.fillStyle = `rgba(255,255,255,${0.2 + rand() * 0.45})`;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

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
