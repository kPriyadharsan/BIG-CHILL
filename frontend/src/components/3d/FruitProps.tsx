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

const texCache = new Map<string, THREE.CanvasTexture>();

function getPeelMaps(kind: 'yuzu' | 'blood-orange' | 'lime' | 'fig'): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const mKey = `peel-map-${kind}`;
  const bKey = `peel-bump-${kind}`;
  if (texCache.has(mKey) && texCache.has(bKey)) {
    return { map: texCache.get(mKey)!, bumpMap: texCache.get(bKey)! };
  }

  const size = 256;
  const cMap = document.createElement('canvas');
  cMap.width = size;
  cMap.height = size;
  const ctx = cMap.getContext('2d')!;

  const cBump = document.createElement('canvas');
  cBump.width = size;
  cBump.height = size;
  const bctx = cBump.getContext('2d')!;

  const rand = mulberry32(kind === 'yuzu' ? 101 : kind === 'blood-orange' ? 202 : kind === 'lime' ? 303 : 404);

  if (kind === 'yuzu') {
    const g = ctx.createLinearGradient(0, 0, 0, size);
    g.addColorStop(0, '#EAB308');
    g.addColorStop(0.5, '#FACC15');
    g.addColorStop(1, '#CA8A04');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#909090';
    bctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 650; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 1.6 + rand() * 3.0;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(202,138,4,0.22)' : 'rgba(254,240,138,0.25)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      bctx.fillStyle = rand() > 0.5 ? '#555555' : '#D2D2D2';
      bctx.beginPath();
      bctx.arc(x, y, r, 0, Math.PI * 2);
      bctx.fill();
    }
  } else if (kind === 'blood-orange') {
    // Rich pebbled Moro orange skin with deep ruby crimson blush
    const g = ctx.createLinearGradient(0, 0, 0, size);
    g.addColorStop(0, '#9F1239');
    g.addColorStop(0.38, '#E11D48');
    g.addColorStop(0.75, '#EA580C');
    g.addColorStop(1, '#9A3412');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#888888';
    bctx.fillRect(0, 0, size, size);
    // Natural ruby blush patches
    for (let i = 0; i < 16; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 24 + rand() * 44;
      const rg = ctx.createRadialGradient(x, y, 2, x, y, r);
      rg.addColorStop(0, 'rgba(136,19,55,0.45)');
      rg.addColorStop(1, 'rgba(136,19,55,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 720; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 1.4 + rand() * 2.6;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(127,29,29,0.2)' : 'rgba(255,200,150,0.16)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      bctx.fillStyle = rand() > 0.45 ? '#525252' : '#CECECE';
      bctx.beginPath();
      bctx.arc(x, y, r, 0, Math.PI * 2);
      bctx.fill();
    }
  } else if (kind === 'lime') {
    const g = ctx.createLinearGradient(0, 0, 0, size);
    g.addColorStop(0, '#0F766E');
    g.addColorStop(0.45, '#16A34A');
    g.addColorStop(0.85, '#15803D');
    g.addColorStop(1, '#14532D');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#888888';
    bctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 650; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 1.3 + rand() * 2.5;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(20,83,45,0.28)' : 'rgba(134,239,172,0.22)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      bctx.fillStyle = rand() > 0.5 ? '#545454' : '#CCCCCC';
      bctx.beginPath();
      bctx.arc(x, y, r, 0, Math.PI * 2);
      bctx.fill();
    }
  } else {
    // Black Mission Fig skin: ribbed velvety royal indigo-violet with dark shoulder
    const g = ctx.createLinearGradient(0, 0, 0, size);
    g.addColorStop(0, '#2E1065');
    g.addColorStop(0.35, '#4C1D95');
    g.addColorStop(0.75, '#5B21B6');
    g.addColorStop(1, '#1E1B4B');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, size, size);
    // Subtle longitudinal skin ribs
    for (let x = 0; x < size; x += 12) {
      const rib = ctx.createLinearGradient(x, 0, x + 12, 0);
      rib.addColorStop(0, 'rgba(0,0,0,0.2)');
      rib.addColorStop(0.5, 'rgba(196,181,253,0.16)');
      rib.addColorStop(1, 'rgba(0,0,0,0.2)');
      ctx.fillStyle = rib;
      ctx.fillRect(x, 0, 12, size);
      const bg = bctx.createLinearGradient(x, 0, x + 12, 0);
      bg.addColorStop(0, '#444444');
      bg.addColorStop(0.5, '#DCDCDC');
      bg.addColorStop(1, '#444444');
      bctx.fillStyle = bg;
      bctx.fillRect(x, 0, 12, size);
    }
    // Dusty waxy bloom flecks
    for (let i = 0; i < 180; i++) {
      ctx.fillStyle = 'rgba(221,214,254,0.1)';
      ctx.beginPath();
      ctx.arc(rand() * size, rand() * size, 3 + rand() * 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const map = new THREE.CanvasTexture(cMap);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  texCache.set(mKey, map);
  texCache.set(bKey, bumpMap);
  return { map, bumpMap };
}

function getCutPulpTexture(kind: 'citrus-yuzu' | 'blood-orange' | 'mint-lime' | 'sliced-fig'): THREE.CanvasTexture {
  const key = `pulp-v2-${kind}`;
  if (texCache.has(key)) return texCache.get(key)!;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;
  const rand = mulberry32(kind.length * 911);

  ctx.clearRect(0, 0, size, size);

  if (kind === 'sliced-fig') {
    // Velvet plum outer skin -> creamy lavender pith -> glossy crimson-berry flesh -> golden seeds
    ctx.fillStyle = '#3B0764';
    ctx.beginPath();
    ctx.arc(c, c, 126, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#F5F3FF';
    ctx.beginPath();
    ctx.arc(c, c, 114, 0, Math.PI * 2);
    ctx.fill();

    const flesh = ctx.createRadialGradient(c, c, 8, c, c, 102);
    flesh.addColorStop(0, '#E11D48');
    flesh.addColorStop(0.55, '#9D174D');
    flesh.addColorStop(0.86, '#6B21A8');
    flesh.addColorStop(1, '#F3E8FF');
    ctx.fillStyle = flesh;
    ctx.beginPath();
    ctx.arc(c, c, 102, 0, Math.PI * 2);
    ctx.fill();

    // Soft radial pulp filaments
    for (let i = 0; i < 42; i++) {
      const a = (i / 42) * Math.PI * 2;
      ctx.strokeStyle = 'rgba(255,228,230,0.2)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(a) * 16, c + Math.sin(a) * 16);
      ctx.lineTo(c + Math.cos(a) * 94, c + Math.sin(a) * 94);
      ctx.stroke();
    }

    // Crisp glistening golden fig seeds
    for (let i = 0; i < 78; i++) {
      const a = rand() * Math.PI * 2;
      const r = 10 + Math.sqrt(rand()) * 76;
      const sx = c + Math.cos(a) * r;
      const sy = c + Math.sin(a) * r;
      ctx.fillStyle = '#9F1239';
      ctx.beginPath();
      ctx.arc(sx + 1, sy + 1, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FDE68A';
      ctx.beginPath();
      ctx.arc(sx, sy, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    const outerRind =
      kind === 'citrus-yuzu' ? '#CA8A04' : kind === 'blood-orange' ? '#9F1239' : '#15803D';
    const pulpMain =
      kind === 'citrus-yuzu' ? '#FACC15' : kind === 'blood-orange' ? '#BE123C' : '#4ADE80';
    const pulpDeep =
      kind === 'citrus-yuzu' ? '#EA580C' : kind === 'blood-orange' ? '#4C0519' : '#166534';
    const pulpBright =
      kind === 'citrus-yuzu' ? '#FEF08A' : kind === 'blood-orange' ? '#FB7185' : '#BBF7D0';
    const pithColor =
      kind === 'citrus-yuzu' ? '#FEF9C3' : kind === 'blood-orange' ? '#FFE4E6' : '#ECFDF5';
    const segments = kind === 'blood-orange' ? 10 : 8;

    // Thick pebbled outer rind + crisp ivory pith
    ctx.fillStyle = outerRind;
    ctx.beginPath();
    ctx.arc(c, c, 126, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pithColor;
    ctx.beginPath();
    ctx.arc(c, c, 114, 0, Math.PI * 2);
    ctx.fill();

    // Rich juicy cellular segments
    for (let i = 0; i < segments; i++) {
      const a0 = (i * Math.PI * 2) / segments + 0.055;
      const a1 = a0 + (Math.PI * 2) / segments - 0.11;
      const sg = ctx.createRadialGradient(c, c, 14, c, c, 104);
      sg.addColorStop(0, pulpDeep);
      sg.addColorStop(0.55, pulpMain);
      sg.addColorStop(1, pulpDeep);
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.moveTo(c, c);
      ctx.arc(c, c, 103, a0, a1);
      ctx.closePath();
      ctx.fill();

      // Tiny glossy juice vesicles inside each segment
      for (let v = 0; v < 22; v++) {
        const va = a0 + 0.05 + rand() * (a1 - a0 - 0.1);
        const vr = 22 + rand() * 76;
        ctx.fillStyle = rand() > 0.35 ? pulpBright : 'rgba(255,255,255,0.45)';
        ctx.globalAlpha = 0.25 + rand() * 0.45;
        ctx.beginPath();
        ctx.ellipse(
          c + Math.cos(va) * vr,
          c + Math.sin(va) * vr,
          4.2,
          2.1,
          va,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // Center white pith star core
    ctx.fillStyle = pithColor;
    ctx.beginPath();
    ctx.arc(c, c, 14, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  texCache.set(key, tex);
  return tex;
}

function getLeafTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  alphaMap: THREE.CanvasTexture;
} {
  const mk = 'leaf-map-v2';
  const bk = 'leaf-bump-v2';
  const ak = 'leaf-alpha-v2';
  if (texCache.has(mk) && texCache.has(bk) && texCache.has(ak)) {
    return {
      map: texCache.get(mk)!,
      bumpMap: texCache.get(bk)!,
      alphaMap: texCache.get(ak)!,
    };
  }

  const w = 256;
  const h = 256;
  const cm = document.createElement('canvas');
  cm.width = w; cm.height = h;
  const ctx = cm.getContext('2d')!;

  const cb = document.createElement('canvas');
  cb.width = w; cb.height = h;
  const bctx = cb.getContext('2d')!;

  const ca = document.createElement('canvas');
  ca.width = w; ca.height = h;
  const actx = ca.getContext('2d')!;

  // Organic serrated botanical leaf silhouette
  const drawLeafPath = (g: CanvasRenderingContext2D) => {
    g.beginPath();
    g.moveTo(128, 244);
    g.bezierCurveTo(64, 212, 34, 152, 54, 96);
    g.bezierCurveTo(72, 48, 112, 24, 128, 10);
    g.bezierCurveTo(144, 24, 184, 48, 202, 96);
    g.bezierCurveTo(222, 152, 192, 212, 128, 244);
    g.closePath();
  };

  actx.fillStyle = '#000000';
  actx.fillRect(0, 0, w, h);
  actx.fillStyle = '#FFFFFF';
  drawLeafPath(actx);
  actx.fill();

  const lg = ctx.createLinearGradient(0, 244, 0, 10);
  lg.addColorStop(0, '#052E16');
  lg.addColorStop(0.45, '#14532D');
  lg.addColorStop(0.82, '#15803D');
  lg.addColorStop(1, '#166534');
  ctx.fillStyle = lg;
  ctx.fillRect(0, 0, w, h);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, w, h);

  // Midrib & curved botanical veins (matches the gorgeous Matcha leaf sheen in BigChill.mp4!)
  ctx.strokeStyle = 'rgba(220,252,231,0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(128, 242);
  ctx.lineTo(128, 18);
  ctx.stroke();

  bctx.strokeStyle = '#E6E6E6';
  bctx.lineWidth = 6;
  bctx.beginPath();
  bctx.moveTo(128, 242);
  bctx.lineTo(128, 18);
  bctx.stroke();

  for (let i = 0; i < 6; i++) {
    const yy = 204 - i * 28;
    const span = 62 - i * 7;
    ctx.strokeStyle = 'rgba(220,252,231,0.34)';
    ctx.lineWidth = 2.2;
    bctx.strokeStyle = '#C8C8C8';
    bctx.lineWidth = 3.5;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(128, yy);
      ctx.quadraticCurveTo(128 + side * span * 0.5, yy - 12, 128 + side * span, yy - 26);
      ctx.stroke();
      bctx.beginPath();
      bctx.moveTo(128, yy);
      bctx.quadraticCurveTo(128 + side * span * 0.5, yy - 12, 128 + side * span, yy - 26);
      bctx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(cm);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(cb);
  const alphaMap = new THREE.CanvasTexture(ca);
  texCache.set(mk, map);
  texCache.set(bk, bumpMap);
  texCache.set(ak, alphaMap);
  return { map, bumpMap, alphaMap };
}

interface FruitProp3DProps {
  flavor: BeverageProduct;
  variant: 'whole' | 'half' | 'leaf';
}

/**
 * Photorealistic sculpted 3D fruits & botanical leaves matching BigChill.mp4
 * studio quality — plump oblate citrus with stems/leaves, carved juicy halves,
 * pear-shaped ribbed figs, and arched veined spearmint leaves.
 */
export function FruitProp3D({ flavor, variant }: FruitProp3DProps) {
  const leafTex = useMemo(() => getLeafTextures(), []);

  // Curved organic leaf geometry
  const curvedLeafGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(0.68, 0.88, 8, 12);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      // Natural V-fold midrib curl + graceful tip droop
      const fold = Math.abs(x) * 0.24;
      const arch = -y * y * 0.34;
      pos.setZ(i, fold + arch);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  // Pear-shaped sculpted Black Mission Fig geometry
  const wholeFigGeo = useMemo(() => {
    const pts: THREE.Vector2[] = [
      new THREE.Vector2(0.0, -0.36),
      new THREE.Vector2(0.24, -0.33),
      new THREE.Vector2(0.36, -0.18),
      new THREE.Vector2(0.34, 0.02),
      new THREE.Vector2(0.22, 0.2),
      new THREE.Vector2(0.1, 0.34),
      new THREE.Vector2(0.04, 0.44),
      new THREE.Vector2(0.0, 0.45),
    ];
    return new THREE.LatheGeometry(pts, 32);
  }, []);

  const peelKind =
    flavor.garnishType === 'citrus-yuzu'
      ? 'yuzu'
      : flavor.garnishType === 'blood-orange'
        ? 'blood-orange'
        : flavor.garnishType === 'mint-lime'
          ? 'lime'
          : 'fig';

  const peelMaps = useMemo(() => getPeelMaps(peelKind), [peelKind]);
  const pulpTex = useMemo(() => getCutPulpTexture(flavor.garnishType), [flavor.garnishType]);

  if (variant === 'leaf') {
    return (
      <mesh geometry={curvedLeafGeo} rotation={[-0.7, 0, 0]}>
        <meshPhysicalMaterial
          map={leafTex.map}
          bumpMap={leafTex.bumpMap}
          bumpScale={0.028}
          alphaMap={leafTex.alphaMap}
          alphaTest={0.2}
          roughness={0.5}
          metalness={0.02}
          clearcoat={0.18}
          clearcoatRoughness={0.38}
          side={THREE.DoubleSide}
        />
      </mesh>
    );
  }

  if (variant === 'whole') {
    if (flavor.garnishType === 'sliced-fig') {
      return (
        <group>
          <mesh geometry={wholeFigGeo} castShadow>
            <meshPhysicalMaterial
              map={peelMaps.map}
              bumpMap={peelMaps.bumpMap}
              bumpScale={0.018}
              roughness={0.36}
              clearcoat={0.58}
              clearcoatRoughness={0.22}
            />
          </mesh>
          {/* Little woody fig stem */}
          <mesh position={[0, 0.46, 0]} rotation={[0.12, 0, 0.16]}>
            <cylinderGeometry args={[0.022, 0.036, 0.12, 10]} />
            <meshStandardMaterial color="#4A3728" roughness={0.85} />
          </mesh>
        </group>
      );
    }

    // Plump sculpted whole citrus (Yuzu / Blood Orange / Persian Lime) + fresh leaf & stem!
    const isLime = flavor.garnishType === 'mint-lime';
    return (
      <group>
        <mesh scale={isLime ? [0.92, 1.06, 0.92] : [1.05, 0.92, 1.05]} castShadow>
          <sphereGeometry args={[0.38, 32, 24]} />
          <meshPhysicalMaterial
            map={peelMaps.map}
            bumpMap={peelMaps.bumpMap}
            bumpScale={0.036}
            roughness={0.4}
            metalness={0.02}
            clearcoat={0.38}
            clearcoatRoughness={0.3}
          />
        </mesh>
        {/* Crisp calyx stem */}
        <mesh position={[0, isLime ? 0.40 : 0.35, 0]} rotation={[0.15, 0, -0.2]}>
          <cylinderGeometry args={[0.022, 0.04, 0.12, 10]} />
          <meshStandardMaterial color="#3F6212" roughness={0.7} />
        </mesh>
        {/* Lush glossy botanical leaf tucked at stem */}
        <mesh
          geometry={curvedLeafGeo}
          position={[0.16, isLime ? 0.42 : 0.37, 0.04]}
          rotation={[-1.05, 0.35, -0.6]}
          scale={0.44}
        >
          <meshPhysicalMaterial
            map={leafTex.map}
            bumpMap={leafTex.bumpMap}
            bumpScale={0.024}
            alphaMap={leafTex.alphaMap}
            alphaTest={0.2}
            roughness={0.48}
            clearcoat={0.18}
            clearcoatRoughness={0.36}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>
    );
  }

  // Sculpted juicy 3D fruit HALF (curved hemispherical rind back + wet glistening pulp face!)
  return (
    <group>
      {/* Plump rounded dome rind back */}
      <mesh rotation={[Math.PI, 0, 0]} scale={[1, 0.62, 1]} castShadow>
        <sphereGeometry args={[0.42, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshPhysicalMaterial
          map={peelMaps.map}
          bumpMap={peelMaps.bumpMap}
          bumpScale={0.034}
          roughness={0.42}
          clearcoat={0.34}
          clearcoatRoughness={0.3}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Juicy glistening cut pulp face */}
      <mesh position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.42, 36]} />
        <meshPhysicalMaterial
          map={pulpTex}
          roughness={0.16}
          metalness={0.02}
          clearcoat={0.95}
          clearcoatRoughness={0.08}
        />
      </mesh>
    </group>
  );
}
