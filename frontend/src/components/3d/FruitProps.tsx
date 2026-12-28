import { useMemo } from 'react';
import * as THREE from 'three';
import type { BeverageProduct } from '../../types/beverage';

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

const cache = new Map<string, THREE.CanvasTexture>();

/* -------------------------------------------------------------------------- */
/*  1. ROASTED COFFEE BEAN TEXTURES (color + bump)                            */
/* -------------------------------------------------------------------------- */
function getCoffeeBeanTextures(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  if (cache.has('bean-map') && cache.has('bean-bump')) {
    return { map: cache.get('bean-map')!, bumpMap: cache.get('bean-bump')! };
  }

  const size = 256;
  const cm = document.createElement('canvas');
  cm.width = size; cm.height = size;
  const ctx = cm.getContext('2d')!;

  const cb = document.createElement('canvas');
  cb.width = size; cb.height = size;
  const bctx = cb.getContext('2d')!;

  // Rich dark-roast espresso gradient
  const g = ctx.createRadialGradient(size * 0.45, size * 0.42, 18, size * 0.5, size * 0.5, size * 0.62);
  g.addColorStop(0, '#5A311D');
  g.addColorStop(0.55, '#3D1E10');
  g.addColorStop(1, '#1E0C05');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  bctx.fillStyle = '#9A9A9A';
  bctx.fillRect(0, 0, size, size);

  // Fine organic roast grain pores
  const rand = mulberry32(4211);
  for (let i = 0; i < 160; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 4 + rand() * 9;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(92,50,28,0.08)' : 'rgba(18,7,3,0.09)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    bctx.fillStyle = rand() > 0.5 ? '#B8B8B8' : '#707070';
    bctx.beginPath();
    bctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Signature S-curve center crease chaff line along UV seam face
  ctx.save();
  ctx.strokeStyle = '#120602';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(size * 0.5, 18);
  ctx.bezierCurveTo(size * 0.56, size * 0.34, size * 0.44, size * 0.66, size * 0.5, size - 18);
  ctx.stroke();

  // Warm golden-tan papery silverskin chaff peeking deep inside crease
  ctx.strokeStyle = 'rgba(196,142,88,0.65)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(size * 0.5, 24);
  ctx.bezierCurveTo(size * 0.55, size * 0.34, size * 0.45, size * 0.66, size * 0.5, size - 24);
  ctx.stroke();
  ctx.restore();

  bctx.strokeStyle = '#121212';
  bctx.lineWidth = 14;
  bctx.lineCap = 'round';
  bctx.beginPath();
  bctx.moveTo(size * 0.5, 18);
  bctx.bezierCurveTo(size * 0.56, size * 0.34, size * 0.44, size * 0.66, size * 0.5, size - 18);
  bctx.stroke();

  const map = new THREE.CanvasTexture(cm);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(cb);
  cache.set('bean-map', map);
  cache.set('bean-bump', bumpMap);
  return { map, bumpMap };
}

/* -------------------------------------------------------------------------- */
/*  2. MATCHA / GREEN TEA LEAF TEXTURES                                       */
/* -------------------------------------------------------------------------- */
function getMatchaLeafTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  alphaMap: THREE.CanvasTexture;
} {
  if (cache.has('matcha-map') && cache.has('matcha-bump') && cache.has('matcha-alpha')) {
    return {
      map: cache.get('matcha-map')!,
      bumpMap: cache.get('matcha-bump')!,
      alphaMap: cache.get('matcha-alpha')!,
    };
  }

  const w = 256;
  const h = 256;
  const cm = document.createElement('canvas'); cm.width = w; cm.height = h;
  const ctx = cm.getContext('2d')!;
  const cb = document.createElement('canvas'); cb.width = w; cb.height = h;
  const bctx = cb.getContext('2d')!;
  const ca = document.createElement('canvas'); ca.width = w; ca.height = h;
  const actx = ca.getContext('2d')!;

  // Slender pointed Japanese tea leaf silhouette (matches BigChill.mp4 00:09.500!)
  const drawPath = (g: CanvasRenderingContext2D) => {
    g.beginPath();
    g.moveTo(128, 246);
    g.bezierCurveTo(72, 206, 48, 146, 66, 88);
    g.bezierCurveTo(80, 44, 110, 20, 128, 8);
    g.bezierCurveTo(146, 20, 176, 44, 190, 88);
    g.bezierCurveTo(208, 146, 184, 206, 128, 246);
    g.closePath();
  };

  actx.fillStyle = '#000000';
  actx.fillRect(0, 0, w, h);
  actx.fillStyle = '#FFFFFF';
  drawPath(actx);
  actx.fill();

  // Rich shade-grown matcha green gradient
  const lg = ctx.createLinearGradient(60, 235, 195, 16);
  lg.addColorStop(0, '#234210');
  lg.addColorStop(0.45, '#4B7D1D');
  lg.addColorStop(0.82, '#6BA331');
  lg.addColorStop(1, '#3B6516');
  ctx.fillStyle = lg;
  ctx.fillRect(0, 0, w, h);

  // Darker center blade crease & sun-bright margin
  const sideGrad = ctx.createLinearGradient(52, 0, 204, 0);
  sideGrad.addColorStop(0, 'rgba(163,230,53,0.28)');
  sideGrad.addColorStop(0.48, 'rgba(20,40,8,0.18)');
  sideGrad.addColorStop(0.52, 'rgba(20,40,8,0.18)');
  sideGrad.addColorStop(1, 'rgba(163,230,53,0.28)');
  ctx.fillStyle = sideGrad;
  ctx.fillRect(0, 0, w, h);

  bctx.fillStyle = '#7E7E7E';
  bctx.fillRect(0, 0, w, h);

  // Crisp midrib + curved lateral veins
  ctx.strokeStyle = 'rgba(217,249,157,0.58)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(128, 242);
  ctx.lineTo(128, 16);
  ctx.stroke();

  bctx.strokeStyle = '#E8E8E8';
  bctx.lineWidth = 5.5;
  bctx.beginPath();
  bctx.moveTo(128, 242);
  bctx.lineTo(128, 16);
  bctx.stroke();

  for (let i = 0; i < 7; i++) {
    const yy = 212 - i * 26;
    const span = 58 - i * 6.5;
    ctx.strokeStyle = 'rgba(217,249,157,0.34)';
    ctx.lineWidth = 2;
    bctx.strokeStyle = '#C8C8C8';
    bctx.lineWidth = 3;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(128, yy);
      ctx.quadraticCurveTo(128 + s * span * 0.55, yy - 11, 128 + s * span, yy - 24);
      ctx.stroke();
      bctx.beginPath();
      bctx.moveTo(128, yy);
      bctx.quadraticCurveTo(128 + s * span * 0.55, yy - 11, 128 + s * span, yy - 24);
      bctx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(cm);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(cb);
  const alphaMap = new THREE.CanvasTexture(ca);
  cache.set('matcha-map', map);
  cache.set('matcha-bump', bumpMap);
  cache.set('matcha-alpha', alphaMap);
  return { map, bumpMap, alphaMap };
}

/* -------------------------------------------------------------------------- */
/*  3. FRESH STRAWBERRY TEXTURES (scarlet skin + recessed golden achenes)     */
/* -------------------------------------------------------------------------- */
function getStrawberryTextures(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  if (cache.has('berry-map') && cache.has('berry-bump')) {
    return { map: cache.get('berry-map')!, bumpMap: cache.get('berry-bump')! };
  }

  const w = 512;
  const h = 512;
  const cm = document.createElement('canvas'); cm.width = w; cm.height = h;
  const ctx = cm.getContext('2d')!;
  const cb = document.createElement('canvas'); cb.width = w; cb.height = h;
  const bctx = cb.getContext('2d')!;

  // LatheGeometry V goes from 0 (tip bottom) -> 1 (shoulder top)
  // Canvas Y=0 is top (shoulder collar), Y=h is bottom (ripe ruby tip)
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0.0, '#FBCFE8');
  g.addColorStop(0.11, '#F43F5E');
  g.addColorStop(0.32, '#E11D48');
  g.addColorStop(0.72, '#C81E35');
  g.addColorStop(1.0, '#881337');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  bctx.fillStyle = '#9C9C9C';
  bctx.fillRect(0, 0, w, h);

  // Subtle ripe crimson mottling
  const rand = mulberry32(9001);
  for (let i = 0; i < 60; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const r = 16 + rand() * 34;
    const rg = ctx.createRadialGradient(x, y, 2, x, y, r);
    rg.addColorStop(0, rand() > 0.5 ? 'rgba(255,140,150,0.16)' : 'rgba(110,12,32,0.18)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Offset honeycomb rows of realistic recessed golden strawberry achenes (seeds!)
  const rows = 15;
  const cols = 18;
  for (let row = 1; row < rows; row++) {
    const v = row / rows;
    const y = v * h;
    const offset = row % 2 === 0 ? 0.5 : 0.0;
    const scaleY = 0.72 + Math.sin(v * Math.PI) * 0.45;

    for (let col = 0; col < cols; col++) {
      const x = ((col + offset) / cols) * w + (rand() - 0.5) * 3.5;
      const yy = y + (rand() - 0.5) * 3.0;

      // Soft dark dimple pit around each seed
      const pit = ctx.createRadialGradient(x, yy, 1, x, yy, 9.5 * scaleY);
      pit.addColorStop(0, 'rgba(88,8,24,0.68)');
      pit.addColorStop(0.55, 'rgba(155,18,42,0.34)');
      pit.addColorStop(1, 'rgba(155,18,42,0)');
      ctx.fillStyle = pit;
      ctx.beginPath();
      ctx.ellipse(x, yy, 7.5, 9.5 * scaleY, 0, 0, Math.PI * 2);
      ctx.fill();

      // Bump map dimple cavity (dark rim, raised tiny seed center)
      const bpit = bctx.createRadialGradient(x, yy, 1, x, yy, 9.5 * scaleY);
      bpit.addColorStop(0, '#363636');
      bpit.addColorStop(0.7, '#646464');
      bpit.addColorStop(1, '#9C9C9C');
      bctx.fillStyle = bpit;
      bctx.beginPath();
      bctx.ellipse(x, yy, 7.5, 9.5 * scaleY, 0, 0, Math.PI * 2);
      bctx.fill();

      // Tiny plump golden teardrop seed inside pit
      ctx.fillStyle = '#FCD34D';
      ctx.beginPath();
      ctx.ellipse(x, yy, 2.3, 3.6 * scaleY, 0.08 * (rand() - 0.5), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FEF3C7';
      ctx.beginPath();
      ctx.ellipse(x - 0.7, yy - 0.8, 0.85, 1.3 * scaleY, 0, 0, Math.PI * 2);
      ctx.fill();

      bctx.fillStyle = '#EAEAEA';
      bctx.beginPath();
      bctx.ellipse(x, yy, 2.4, 3.6 * scaleY, 0, 0, Math.PI * 2);
      bctx.fill();
    }
  }

  const map = new THREE.CanvasTexture(cm);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  const bumpMap = new THREE.CanvasTexture(cb);
  bumpMap.wrapS = THREE.RepeatWrapping;
  cache.set('berry-map', map);
  cache.set('berry-bump', bumpMap);
  return { map, bumpMap };
}

/* -------------------------------------------------------------------------- */
/*  4. UBE / PURPLE YAM SLICE TEXTURES (earthy bark rim + violet mottled flesh)*/
/* -------------------------------------------------------------------------- */
function getUbeTextures(): {
  fleshMap: THREE.CanvasTexture;
  fleshBump: THREE.CanvasTexture;
  barkMap: THREE.CanvasTexture;
} {
  if (cache.has('ube-flesh') && cache.has('ube-bump') && cache.has('ube-bark')) {
    return {
      fleshMap: cache.get('ube-flesh')!,
      fleshBump: cache.get('ube-bump')!,
      barkMap: cache.get('ube-bark')!,
    };
  }

  const size = 256;
  const cF = document.createElement('canvas'); cF.width = size; cF.height = size;
  const ctx = cF.getContext('2d')!;
  const cB = document.createElement('canvas'); cB.width = size; cB.height = size;
  const bctx = cB.getContext('2d')!;
  const cR = document.createElement('canvas'); cR.width = size; cR.height = size;
  const rctx = cR.getContext('2d')!;

  const c = size / 2;
  const rand = mulberry32(7733);

  // Outer dark earthy yam bark rim
  ctx.fillStyle = '#381B2C';
  ctx.fillRect(0, 0, size, size);

  // Thin pale violet sub-skin ring
  ctx.fillStyle = '#C4B5FD';
  ctx.beginPath();
  ctx.arc(c, c, 120, 0, Math.PI * 2);
  ctx.fill();

  // Vibrant royal-ube starchy flesh base
  const fg = ctx.createRadialGradient(c - 10, c - 12, 12, c, c, 118);
  fg.addColorStop(0, '#9B6EE8');
  fg.addColorStop(0.55, '#7E4FD6');
  fg.addColorStop(0.88, '#6B34BE');
  fg.addColorStop(1, '#501F96');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.arc(c, c, 116, 0, Math.PI * 2);
  ctx.fill();

  bctx.fillStyle = '#888888';
  bctx.fillRect(0, 0, size, size);

  // Organic pale lavender concentric yam marbling swirls (subtle realism like 00:13.500 & 00:14.000!)
  for (let i = 0; i < 65; i++) {
    const a = rand() * Math.PI * 2;
    const dist = Math.sqrt(rand()) * 102;
    const x = c + Math.cos(a) * dist;
    const y = c + Math.sin(a) * dist;
    const r = 8 + rand() * 24;
    const mg = ctx.createRadialGradient(x, y, 1, x, y, r);
    mg.addColorStop(0, rand() > 0.45 ? 'rgba(216,196,254,0.28)' : 'rgba(76,29,149,0.26)');
    mg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine starchy pinpoint pores
  for (let i = 0; i < 420; i++) {
    const a = rand() * Math.PI * 2;
    const dist = Math.sqrt(rand()) * 110;
    const x = c + Math.cos(a) * dist;
    const y = c + Math.sin(a) * dist;
    const pr = 0.9 + rand() * 1.8;
    ctx.fillStyle = rand() > 0.45 ? 'rgba(245,243,255,0.26)' : 'rgba(46,16,101,0.22)';
    ctx.beginPath();
    ctx.arc(x, y, pr, 0, Math.PI * 2);
    ctx.fill();
    bctx.fillStyle = rand() > 0.5 ? '#A8A8A8' : '#646464';
    bctx.beginPath();
    bctx.arc(x, y, pr, 0, Math.PI * 2);
    bctx.fill();
  }

  // Bark skin texture (dark fibrous purple-brown edge around slice wall!)
  const bg = rctx.createLinearGradient(0, 0, 0, size);
  bg.addColorStop(0, '#2B1622');
  bg.addColorStop(0.5, '#4A2B3D');
  bg.addColorStop(1, '#22101A');
  rctx.fillStyle = bg;
  rctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 320; i++) {
    rctx.fillStyle = rand() > 0.5 ? 'rgba(139,92,120,0.26)' : 'rgba(18,8,14,0.38)';
    rctx.fillRect(rand() * size, rand() * size, 3 + rand() * 12, 2 + rand() * 4);
  }

  const fleshMap = new THREE.CanvasTexture(cF);
  fleshMap.colorSpace = THREE.SRGBColorSpace;
  const fleshBump = new THREE.CanvasTexture(cB);
  const barkMap = new THREE.CanvasTexture(cR);
  barkMap.colorSpace = THREE.SRGBColorSpace;
  cache.set('ube-flesh', fleshMap);
  cache.set('ube-bump', fleshBump);
  cache.set('ube-bark', barkMap);
  return { fleshMap, fleshBump, barkMap };
}

interface FruitProp3DProps {
  flavor: BeverageProduct;
  variant: 'whole' | 'half' | 'leaf';
}

/**
 * Photorealistic sculpted 3D botanicals matching the exact 4 ingredients from BigChill.mp4:
 * - Espresso Wave: roasted coffee beans with real physical 3D S-curve crease
 * - Zen Matcha:    twisted arched Japanese green tea leaves with fine veins
 * - Ruby Berry:    plump heart-conical seeded strawberries with 7-petal green calyx crown
 * - Velvet Ube:    hand-cut oval purple yam disc slices with earthy fibrous bark rims
 */
export function FruitProp3D({ flavor }: FruitProp3DProps) {
  const beanTex = useMemo(() => getCoffeeBeanTextures(), []);
  const matchaTex = useMemo(() => getMatchaLeafTextures(), []);
  const berryTex = useMemo(() => getStrawberryTextures(), []);
  const ubeTex = useMemo(() => getUbeTextures(), []);

  // 1. Pillowed coffee bean geometry with physical carved S-curve crease on +Z face
  const coffeeBeanGeo = useMemo(() => {
    const geo = new THREE.SphereGeometry(0.30, 32, 24);
    geo.rotateY(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i) * 0.78;
      let y = pos.getY(i) * 1.06;
      let z = pos.getZ(i) * 0.56;
      // Flatten back face subtly and carve crisp S-curve center cleft on +Z face
      if (z > 0) {
        const sCurve = Math.sin(y * 7.2) * 0.025;
        const dist = Math.abs(x - sCurve);
        const crease = Math.exp(-Math.pow(dist / 0.036, 2.0)) * 0.068 * Math.cos(Math.min(1.4, Math.abs(y) * 4.2));
        z -= crease;
      } else {
        z *= 0.85;
      }
      pos.setXYZ(i, x, y, z);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  // 2. Curved, twisted, arched matcha tea leaf geometry
  const matchaLeafGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(0.66, 0.92, 10, 14);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const vFold = Math.abs(x) * 0.24;
      const arch = -y * y * 0.42;
      const twist = Math.sin(y * 2.4) * x * 0.35;
      pos.setZ(i, vFold + arch + twist);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  // 3. Plump conical heart-shaped strawberry geometry (wide dimpled shoulder -> sweet rounded tip!)
  const strawberryGeo = useMemo(() => {
    const pts: THREE.Vector2[] = [
      new THREE.Vector2(0.0, -0.44),
      new THREE.Vector2(0.09, -0.41),
      new THREE.Vector2(0.18, -0.32),
      new THREE.Vector2(0.28, -0.18),
      new THREE.Vector2(0.36, -0.02),
      new THREE.Vector2(0.40, 0.14),
      new THREE.Vector2(0.38, 0.26),
      new THREE.Vector2(0.29, 0.34),
      new THREE.Vector2(0.16, 0.36),
      new THREE.Vector2(0.05, 0.32),
      new THREE.Vector2(0.0, 0.31),
    ];
    return new THREE.LatheGeometry(pts, 36);
  }, []);

  // Individual sculpted pointed sepal leaf for strawberry calyx crown
  const sepalGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(0.09, 0.1, 0.0, 0.32);
    s.quadraticCurveTo(-0.09, 0.1, 0, 0);
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: 0.016,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    });
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      // Graceful downward droop curling around berry shoulder
      pos.setZ(i, pos.getZ(i) - y * y * 0.85);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  // 4. Organic slightly asymmetric hand-cut ube yam disc slice geometry
  const ubeSliceGeo = useMemo(() => {
    const geo = new THREE.CylinderGeometry(0.42, 0.41, 0.135, 36, 1, false);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const angle = Math.atan2(z, x);
      // Natural slightly oval lumpy yam contour
      const wobble = 1.0 + Math.sin(angle * 2 + 0.5) * 0.1 + Math.cos(angle * 3 - 0.8) * 0.045;
      pos.setXYZ(i, x * wobble * 1.12, y, z * wobble * 0.88);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  // Dispatch exact authentic 3D botanical/fruit matching each BIG CHILL flavor!
  if (flavor.garnishType === 'coffee-bean') {
    return (
      <mesh geometry={coffeeBeanGeo} castShadow receiveShadow>
        <meshPhysicalMaterial
          map={beanTex.map}
          bumpMap={beanTex.bumpMap}
          bumpScale={0.032}
          roughness={0.34}
          metalness={0.04}
          clearcoat={0.48}
          clearcoatRoughness={0.22}
        />
      </mesh>
    );
  }

  if (flavor.garnishType === 'matcha-leaf') {
    return (
      <mesh geometry={matchaLeafGeo} rotation={[-0.55, 0, 0]} castShadow>
        <meshPhysicalMaterial
          map={matchaTex.map}
          bumpMap={matchaTex.bumpMap}
          bumpScale={0.026}
          alphaMap={matchaTex.alphaMap}
          alphaTest={0.2}
          roughness={0.44}
          metalness={0.02}
          clearcoat={0.24}
          clearcoatRoughness={0.34}
          side={THREE.DoubleSide}
        />
      </mesh>
    );
  }

  if (flavor.garnishType === 'strawberry') {
    return (
      <group>
        {/* Plump scarlet berry body with recessed golden achenes */}
        <mesh geometry={strawberryGeo} castShadow receiveShadow>
          <meshPhysicalMaterial
            map={berryTex.map}
            bumpMap={berryTex.bumpMap}
            bumpScale={0.038}
            roughness={0.24}
            metalness={0.02}
            clearcoat={0.48}
            clearcoatRoughness={0.28}
          />
        </mesh>

        {/* Sculpted 7-petal curled bright green calyx leaf crown */}
        <group position={[0, 0.34, 0]}>
          {Array.from({ length: 7 }, (_, i) => {
            const angle = (i / 7) * Math.PI * 2 + (i % 2) * 0.14;
            const len = i % 2 === 0 ? 1.05 : 0.88;
            return (
              <mesh
                key={i}
                geometry={sepalGeo}
                rotation={[Math.PI * 0.44, angle, 0]}
                scale={[0.92, len, 1]}
                position={[Math.sin(angle) * 0.03, 0.01, Math.cos(angle) * 0.03]}
              >
                <meshPhysicalMaterial
                  color={i % 2 === 0 ? '#15803D' : '#16A34A'}
                  roughness={0.46}
                  clearcoat={0.22}
                  side={THREE.DoubleSide}
                />
              </mesh>
            );
          })}
          {/* Short crisp green curved stem */}
          <mesh position={[0, 0.08, 0]} rotation={[0.16, 0, -0.22]}>
            <cylinderGeometry args={[0.024, 0.034, 0.18, 10]} />
            <meshStandardMaterial color="#166534" roughness={0.62} />
          </mesh>
        </group>
      </group>
    );
  }

  // 'ube-slice': organic oval purple yam disc with earthy brown bark side wall & mottled violet flesh faces
  return (
    <mesh geometry={ubeSliceGeo} castShadow receiveShadow>
      {/* Material array: [0] curved side bark wall, [1] top flesh face, [2] bottom flesh face */}
      <meshPhysicalMaterial
        attach="material-0"
        map={ubeTex.barkMap}
        roughness={0.78}
        metalness={0.02}
      />
      <meshPhysicalMaterial
        attach="material-1"
        map={ubeTex.fleshMap}
        bumpMap={ubeTex.fleshBump}
        bumpScale={0.022}
        roughness={0.42}
        clearcoat={0.28}
        clearcoatRoughness={0.32}
      />
      <meshPhysicalMaterial
        attach="material-2"
        map={ubeTex.fleshMap}
        bumpMap={ubeTex.fleshBump}
        bumpScale={0.022}
        roughness={0.42}
        clearcoat={0.28}
        clearcoatRoughness={0.32}
      />
    </mesh>
  );
}
