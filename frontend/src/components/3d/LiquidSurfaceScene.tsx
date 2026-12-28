import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { BeverageProduct } from '../../types/beverage';
import {
  getBubbleSpriteTexture,
  getSplashWingTexture,
  getVortexFoamTexture,
} from './canTextures';
import { FruitProp3D } from './FruitProps';
import type { LiquidWaveSimulation } from './wavePhysics';

export interface SplashEventState {
  age: number;
  intensity: number;
  centerX: number;
}

export interface FloodStateRef {
  level: number; // -1 = hidden below screen, 0 = resting waterline, 1 = fully covering top viewport
  phase: 'idle' | 'rising' | 'full' | 'draining';
  progress: number;
  incoming: BeverageProduct | null;
}

interface LiquidSurfaceSceneProps {
  flavor: BeverageProduct;
  waveSim: LiquidWaveSimulation;
  splashEventRef: React.MutableRefObject<SplashEventState>;
  floodRef: React.MutableRefObject<FloodStateRef>;
  propModeRef: React.MutableRefObject<'float' | 'exit-up' | 'rain-in'>;
  reducedMotion?: boolean;
}

const ICE_VERT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;

  void main() {
    vLocalPos = position;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const ICE_FRAG = /* glsl */ `
  uniform vec3 uTint;
  uniform vec3 uCrest;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vViewPos);
    float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);
    float fresnel = pow(1.0 - ndv, 2.05);

    // Crisp dual key studio specular facets matching BigChill.mp4 crystal cubes
    vec3 L1 = normalize(vec3(0.55, 0.85, 0.6));
    vec3 H1 = normalize(L1 + V);
    float spec1 = pow(max(0.0, dot(N, H1)), 48.0);

    vec3 L2 = normalize(vec3(-0.72, 0.4, 0.52));
    vec3 H2 = normalize(L2 + V);
    float spec2 = pow(max(0.0, dot(N, H2)), 26.0);

    // Diagonal internal glass caustic streak + sharp bevel highlight edge
    float bevel = smoothstep(0.18, 0.27, max(abs(vLocalPos.x), max(abs(vLocalPos.y), abs(vLocalPos.z))));
    float diag = exp(-pow(((vLocalPos.x + vLocalPos.y * 0.8) - 0.04) * 9.5, 2.0)) * 0.55;
    float edgeLine = smoothstep(0.24, 0.275, abs(vLocalPos.x)) + smoothstep(0.24, 0.26, abs(vLocalPos.y));
    edgeLine = clamp(edgeLine, 0.0, 1.0);

    // Subtle icy prismatic rainbow rim dispersion like real glass ice cubes in studio light
    vec3 prism = vec3(
      smoothstep(0.25, 0.85, fresnel + vLocalPos.x * 0.55),
      smoothstep(0.15, 0.80, fresnel),
      smoothstep(0.10, 0.78, fresnel - vLocalPos.y * 0.55)
    );

    // Dark refractive corner thickness for high contrast against bright cream backdrop
    vec3 baseCol = mix(uTint * 0.62, vec3(0.92, 0.96, 1.0), 0.28);
    float cornerDark = smoothstep(0.45, 0.0, ndv) * (0.46 - 0.14 * bevel);
    vec3 col = baseCol * (1.0 - cornerDark);
    col = mix(col, mix(uCrest, vec3(1.0), 0.85), fresnel * 0.88);
    col += prism * fresnel * 0.32;
    col += vec3(1.0) * (spec1 * 1.65 + spec2 * 0.72 + diag * 0.36 + edgeLine * 0.42);

    // Clear glassy interior, razor-sharp shimmering white & dark refractive bevel rims
    float alpha = clamp(0.22 + fresnel * 0.78 + spec1 * 0.72 + spec2 * 0.36 + edgeLine * 0.32 + diag * 0.22, 0.0, 0.98);
    gl_FragColor = vec4(col, alpha);
  }
`;

// Front cutaway tank driven directly by the live 96-column spring-wave DataTexture
const FRONT_WAVE_VERT = /* glsl */ `
  uniform sampler2D uWaveTex;
  uniform float uTime;
  uniform float uBaseY;
  uniform float uTankHeight;
  varying vec2 vUv;
  varying float vFoam;
  varying float vSlope;
  varying float vCrest;

  void main() {
    vUv = uv;
    vec3 pos = position;

    vec4 waveData = texture2D(uWaveTex, vec2(uv.x, 0.5));
    float h = (waveData.r * 3.6) - 1.8;
    float s = (waveData.g * 4.0) - 2.0;
    float f = waveData.b;

    // Gentle secondary harmonic sheen so outer flanks look alive even at rest
    float micro =
      sin(uv.x * 16.0 + uTime * 2.1) * 0.02 +
      cos(uv.x * 29.0 - uTime * 1.7) * 0.01;

    float topMask = smoothstep(0.05, 1.0, uv.y);
    pos.y += (h + micro) * topMask;

    vFoam = f;
    vSlope = s;
    vCrest = h;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const FRONT_WAVE_FRAG = /* glsl */ `
  uniform vec3 uColorTop;
  uniform vec3 uColorDeep;
  uniform vec3 uColorCrest;
  uniform float uTime;
  uniform float uSplashBoost;
  varying vec2 vUv;
  varying float vFoam;
  varying float vSlope;
  varying float vCrest;

  void main() {
    float y = vUv.y;
    // Ultra-dense, richly saturated poured beverage gradient with luminous subsurface body
    float depth = pow(1.0 - y, 0.78);
    vec3 richTop = uColorTop * 1.12;
    vec3 deepAbyss = uColorDeep * 0.72;
    vec3 col = mix(richTop, deepAbyss, depth);

    // Rich subsurface glow band right beneath the waterline so liquid feels thick & alive
    float scatter = exp(-pow((y - 0.86) * 5.2, 2.0));
    col += uColorTop * scatter * 0.24;

    // Subtle volumetric slanted caustic light shafts swaying inside liquid
    float beamX = vUv.x + (1.0 - y) * 0.22;
    float shaft1 = exp(-pow((beamX - (0.28 + sin(uTime * 0.28) * 0.04)) * 9.0, 2.0));
    float shaft2 = exp(-pow((beamX - (0.56 + cos(uTime * 0.22) * 0.05)) * 7.5, 2.0));
    float shaft3 = exp(-pow((beamX - (0.82 + sin(uTime * 0.31) * 0.04)) * 10.5, 2.0));
    float shafts = (shaft1 * 0.5 + shaft2 * 0.44 + shaft3 * 0.3) * (0.25 + 0.75 * y);
    col += uColorCrest * shafts * 0.16;

    // Subtle animated submerged caustic ripples near upper waterline
    float c1 = sin((vUv.x * 24.0 + y * 9.0) - uTime * 1.15) * 0.5 + 0.5;
    float c2 = sin((vUv.x * 38.0 - y * 6.5) + uTime * 0.9) * 0.5 + 0.5;
    float caustic = pow(c1 * c2, 4.0) * smoothstep(0.4, 0.97, y);
    col += mix(uColorCrest, vec3(1.0), 0.32) * caustic * 0.24;

    // Razor-crisp THIN glass meniscus rim matching BigChill.mp4
    float thinRim = smoothstep(0.984, 0.990, y) * (1.0 - smoothstep(0.991, 0.996, y));
    float glassDepth = smoothstep(0.968, 0.983, y) * (1.0 - smoothstep(0.983, 0.988, y));
    float topEdgeAA = 1.0 - smoothstep(0.993, 0.999, y);

    float slopeFoam = smoothstep(0.32, 1.1, abs(vSlope));
    float foamMask = clamp(vFoam * 0.72 + slopeFoam * 0.38 + uSplashBoost * 0.24, 0.0, 1.0);

    col *= 1.0 - glassDepth * 0.18;
    col = mix(col, mix(uColorCrest, vec3(1.0), 0.72), thinRim * (0.72 + foamMask * 0.28));
    col = mix(col, uColorCrest * 1.14, smoothstep(0.955, 0.988, y) * foamMask * 0.26);

    // Delicate inner glow behind center submerged can silhouette
    float centerGlow = exp(-pow((vUv.x - 0.5) * 4.4, 2.0)) * smoothstep(0.08, 0.85, y);
    col += uColorCrest * centerGlow * 0.1;

    // Dense glossy liquid opacity: vivid jewel-toned body with crisp submerged readability
    float alpha = mix(0.82, 0.99, depth);
    alpha = max(alpha, thinRim * 0.95);
    alpha *= topEdgeAA;

    gl_FragColor = vec4(col, alpha);
  }
`;

// Perspective top surface seamlessly welded to the front wave DataTexture edge
const TOP_SURFACE_VERT = /* glsl */ `
  uniform sampler2D uWaveTex;
  uniform float uTime;
  varying vec2 vUv;
  varying float vHeight;
  varying float vFoam;

  void main() {
    vUv = uv;
    vec3 pos = position;

    // uv.y = 0 is front wall edge; sample exact physical heightfield there!
    vec4 waveData = texture2D(uWaveTex, vec2(uv.x, 0.5));
    float h = (waveData.r * 3.6) - 1.8;
    float f = waveData.b;

    float frontLock = pow(1.0 - uv.y, 1.35);
    float backRipple =
      sin(pos.x * 1.6 + pos.y * 1.4 - uTime * 1.55) * 0.075 +
      cos(pos.x * 2.5 - pos.y * 1.2 + uTime * 1.1) * 0.04;

    float zLift = mix(backRipple, h, frontLock);
    pos.z += zLift;
    vHeight = zLift;
    vFoam = f * frontLock;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const TOP_SURFACE_FRAG = /* glsl */ `
  uniform vec3 uColorTop;
  uniform vec3 uColorDeep;
  uniform vec3 uColorCrest;
  uniform float uTime;
  varying vec2 vUv;
  varying float vHeight;
  varying float vFoam;

  void main() {
    // Fresnel depth fade from glossy front edge back into airy perspective horizon
    float backFade = smoothstep(1.0, 0.12, vUv.y);
    float sheen = smoothstep(-0.18, 0.42, vHeight);

    vec3 col = mix(uColorTop * 1.06, uColorCrest, sheen * 0.56 + 0.08);
    // Faint sky reflection glints along undulating ridges
    float glint = pow(max(0.0, sin(vUv.x * 28.0 + uTime * 1.9) * cos(vUv.y * 10.0 - uTime * 1.3)), 4.0);
    col += vec3(1.0) * (pow(sheen, 2.5) * 0.3 + glint * 0.18 + vFoam * 0.28);

    // Rich deep liquid tint toward back edge for dense pool perspective
    col = mix(col, uColorDeep * 0.88, smoothstep(0.55, 1.0, vUv.y) * 0.38);

    float alpha = mix(0.56, 0.88, backFade) + vFoam * 0.12;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.96));
  }
`;

// Full-screen rising liquid flood transition shader (renders IN 3D WebGL directly over old scene!)
const FLOOD_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uWaveAmp;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float edgeMask = smoothstep(0.86, 1.0, uv.y);
    float wave =
      sin(uv.x * 11.0 + uTime * 4.2) * 0.18 +
      sin(uv.x * 21.0 - uTime * 3.1) * 0.08 +
      cos(uv.x * 6.5 + uTime * 2.4) * 0.14;
    pos.y += wave * uWaveAmp * edgeMask;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const FLOOD_FRAG = /* glsl */ `
  uniform vec3 uColorTop;
  uniform vec3 uColorDeep;
  uniform vec3 uColorCrest;
  uniform float uTime;
  uniform float uAlpha;
  varying vec2 vUv;

  void main() {
    float depth = pow(1.0 - vUv.y, 0.85);
    vec3 col = mix(uColorTop * 1.08, uColorDeep * 0.82, depth * 0.9);

    // Dramatic diagonal volumetric god rays matching frames 00:00.000, 00:02.000, 00:06.250
    float bx = vUv.x + (1.0 - vUv.y) * 0.26;
    float s1 = exp(-pow((bx - 0.26) * 8.0, 2.0));
    float s2 = exp(-pow((bx - 0.56) * 6.5, 2.0));
    float s3 = exp(-pow((bx - 0.86) * 9.0, 2.0));
    col += uColorCrest * (s1 * 0.45 + s2 * 0.55 + s3 * 0.3) * 0.35;

    // Bright silky translucent top meniscus wave crest (antialiased smooth top edge!)
    float meniscus = smoothstep(0.962, 0.982, vUv.y) * (1.0 - smoothstep(0.986, 0.995, vUv.y));
    float rim = smoothstep(0.982, 0.991, vUv.y) * (1.0 - smoothstep(0.993, 0.999, vUv.y));
    float topAA = 1.0 - smoothstep(0.994, 1.0, vUv.y);
    col = mix(col, mix(uColorCrest, vec3(1.0), 0.45), meniscus * 0.72);
    col = mix(col, vec3(1.0), rim * 0.9);

    // Dense saturated flood wave (still reveals softly glowing wordmark behind it!)
    float a = (0.94 + depth * 0.05) * uAlpha;
    a = max(a, rim * uAlpha * 0.98);
    a *= topAA;
    gl_FragColor = vec4(col, a);
  }
`;

interface FloatingProp {
  id: number;
  x: number;
  yOffset: number;
  z: number;
  scale: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  speed: number;
  phase: number;
  kind: 'ice' | 'fruit-whole' | 'fruit-half' | 'leaf';
}

interface PropPhysicsState {
  y: number;
  vy: number;
  spin: number;
  splashedIn: boolean;
}

interface SplashDrop {
  side: -1 | 1;
  angle: number;
  speed: number;
  vy: number;
  zVel: number;
  scale: number;
  delay: number;
}

export function LiquidSurfaceScene({
  flavor,
  waveSim,
  splashEventRef,
  floodRef,
  propModeRef,
  reducedMotion = false,
}: LiquidSurfaceSceneProps) {
  const bubblesRef = useRef<THREE.InstancedMesh>(null);
  const floodBubblesRef = useRef<THREE.InstancedMesh>(null);
  const splashDropsRef = useRef<THREE.InstancedMesh>(null);

  const wingLeftRef = useRef<THREE.Mesh>(null);
  const wingRightRef = useRef<THREE.Mesh>(null);
  const wingBackRef = useRef<THREE.Mesh>(null);

  const vortexLeftRef = useRef<THREE.Mesh>(null);
  const vortexRightRef = useRef<THREE.Mesh>(null);
  const collarRingRef = useRef<THREE.Mesh>(null);

  const floodMeshRef = useRef<THREE.Mesh>(null);
  const propGroupRefs = useRef<(THREE.Group | null)[]>([]);
  const propPhysRef = useRef<PropPhysicsState[]>([]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const targetTop = useMemo(() => new THREE.Color(), []);
  const targetDeep = useMemo(() => new THREE.Color(), []);
  const targetCrest = useMemo(() => new THREE.Color(), []);

  const bubbleTex = useMemo(() => getBubbleSpriteTexture(), []);
  const vortexTex = useMemo(() => getVortexFoamTexture(), []);
  const splashWingTex = useMemo(() => getSplashWingTexture(), []);

  const frontUniforms = useMemo(
    () => ({
      uWaveTex: { value: waveSim.texture },
      uTime: { value: 0 },
      uBaseY: { value: -0.52 },
      uTankHeight: { value: 4.1 },
      uSplashBoost: { value: 0 },
      uColorTop: { value: new THREE.Color(flavor.palette.liquidTop) },
      uColorDeep: { value: new THREE.Color(flavor.palette.liquidDeep) },
      uColorCrest: { value: new THREE.Color(flavor.palette.liquidCrest) },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [waveSim]
  );

  const iceUniforms = useMemo(
    () => ({
      uTint: { value: new THREE.Color(flavor.palette.liquidTop) },
      uCrest: { value: new THREE.Color(flavor.palette.liquidCrest) },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const topUniforms = useMemo(
    () => ({
      uWaveTex: { value: waveSim.texture },
      uTime: { value: 0 },
      uColorTop: { value: new THREE.Color(flavor.palette.liquidTop) },
      uColorDeep: { value: new THREE.Color(flavor.palette.liquidDeep) },
      uColorCrest: { value: new THREE.Color(flavor.palette.liquidCrest) },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [waveSim]
  );

  const floodUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uWaveAmp: { value: 1.0 },
      uAlpha: { value: 0 },
      uColorTop: { value: new THREE.Color(flavor.palette.liquidTop) },
      uColorDeep: { value: new THREE.Color(flavor.palette.liquidDeep) },
      uColorCrest: { value: new THREE.Color(flavor.palette.liquidCrest) },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const iceGeo = useMemo(() => new RoundedBoxGeometry(0.56, 0.52, 0.54, 4, 0.12), []);
  const bubblePlaneGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);

  // Curved organic splash wing ribbon geometry hugging can flank & flaring upward-outward
  const wingGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(1.55, 1.55, 14, 14);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i); // -0.775 -> +0.775
      const y = pos.getY(i); // -0.775 -> +0.775
      const u = (x + 0.775) / 1.55;
      const v = (y + 0.775) / 1.55;
      const bendZ = -Math.sin(u * Math.PI * 0.9) * 0.42 - v * 0.28;
      const flareX = x + Math.pow(v, 1.65) * 0.46;
      pos.setXYZ(i, flareX, y + 0.72, bendZ);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  // Authentic per-flavor studio prop layout matching BigChill.mp4 (00:07.5, 00:10.0, 00:12.0, 00:14.5!)
  const props = useMemo<FloatingProp[]>(() => {
    const isLeaf = flavor.garnishType === 'matcha-leaf';
    const isBerry = flavor.garnishType === 'strawberry';
    const isUbe = flavor.garnishType === 'ube-slice';

    const list: FloatingProp[] = [
      // Sparkling beveled crystal ice cubes framing left & right
      { id: 0, x: -3.28, yOffset: 0.08, z: 0.52, scale: 0.98, rotX: 0.48, rotY: 0.62, rotZ: 0.22, speed: 1.0, phase: 0.3, kind: 'ice' },
      { id: 1, x: -1.68, yOffset: -0.02, z: 0.88, scale: 0.82, rotX: 0.52, rotY: 0.34, rotZ: -0.36, speed: 1.24, phase: 0.9, kind: 'ice' },
      { id: 2, x: 2.22, yOffset: 0.04, z: 0.82, scale: 0.92, rotX: -0.34, rotY: 0.92, rotZ: -0.28, speed: 1.15, phase: 1.7, kind: 'ice' },
      { id: 3, x: 3.92, yOffset: 0.14, z: -0.05, scale: 0.96, rotX: 0.28, rotY: -0.5, rotZ: 0.4, speed: 0.92, phase: 2.9, kind: 'ice' },

      // Surface hero botanicals / fruits (tilted to showcase crease, veins, calyx crown, or bark rim!)
      {
        id: 4,
        x: -2.56,
        yOffset: isBerry ? 0.16 : 0.12,
        z: 0.72,
        scale: isLeaf ? 0.98 : isBerry ? 1.12 : isUbe ? 1.08 : 0.94,
        rotX: isUbe ? 0.38 : isLeaf ? 0.25 : 0.2,
        rotY: isBerry ? 0.35 : 0.42,
        rotZ: isUbe ? -0.28 : 0.28,
        speed: 1.08,
        phase: 1.2,
        kind: 'fruit-whole',
      },
      {
        id: 5,
        x: -3.88,
        yOffset: 0.08,
        z: 0.05,
        scale: isBerry ? 1.04 : isUbe ? 1.04 : 0.88,
        rotX: isUbe ? 0.48 : 0.3,
        rotY: -0.38,
        rotZ: isUbe ? 0.22 : -0.24,
        speed: 0.95,
        phase: 3.1,
        kind: 'fruit-whole',
      },
      {
        id: 6,
        x: 1.62,
        yOffset: isBerry ? 0.18 : 0.14,
        z: 0.95,
        scale: isBerry ? 1.08 : isUbe ? 0.98 : 0.84,
        rotX: isUbe ? 0.42 : 0.22,
        rotY: -0.45,
        rotZ: isUbe ? 0.3 : 0.34,
        speed: 1.18,
        phase: 2.1,
        kind: 'fruit-whole',
      },
      {
        id: 7,
        x: 3.08,
        yOffset: 0.12,
        z: 0.56,
        scale: isBerry ? 1.14 : isUbe ? 1.12 : 0.96,
        rotX: isUbe ? 0.34 : 0.24,
        rotY: -0.58,
        rotZ: isUbe ? -0.24 : -0.32,
        speed: 1.05,
        phase: 0.6,
        kind: 'fruit-whole',
      },
      {
        id: 8,
        x: 4.32,
        yOffset: -0.02,
        z: 0.28,
        scale: isUbe ? 1.0 : 0.86,
        rotX: isUbe ? 0.52 : 0.18,
        rotY: 0.3,
        rotZ: -0.2,
        speed: 0.88,
        phase: 1.8,
        kind: 'fruit-whole',
      },

      // Deeper FULLY SUBMERGED tumbling botanicals visible through translucent liquid
      {
        id: 9,
        x: -2.28,
        yOffset: -1.16,
        z: 1.08,
        scale: isBerry ? 1.05 : isUbe ? 1.02 : 0.88,
        rotX: isUbe ? 0.92 : 0.45,
        rotY: 0.38,
        rotZ: 0.48,
        speed: 0.72,
        phase: 3.8,
        kind: 'fruit-whole',
      },
      {
        id: 10,
        x: 2.68,
        yOffset: -1.26,
        z: 1.12,
        scale: isBerry ? 0.98 : isUbe ? 0.94 : 0.84,
        rotX: isUbe ? 1.02 : 0.35,
        rotY: -0.25,
        rotZ: -0.36,
        speed: 0.68,
        phase: 4.6,
        kind: 'fruit-whole',
      },
      {
        id: 11,
        x: -3.52,
        yOffset: -1.58,
        z: 1.02,
        scale: isBerry ? 0.9 : 0.78,
        rotX: isUbe ? 0.78 : 0.25,
        rotY: 0.72,
        rotZ: -0.32,
        speed: 0.62,
        phase: 5.2,
        kind: 'fruit-whole',
      },
      // Extra floating accent piece flanking left/right like BigChill.mp4
      {
        id: 12,
        x: -1.42,
        yOffset: -0.92,
        z: 1.12,
        scale: isLeaf ? 0.72 : 0.74,
        rotX: isUbe ? 0.66 : 0.3,
        rotY: 0.55,
        rotZ: 0.52,
        speed: 0.78,
        phase: 2.7,
        kind: 'fruit-whole',
      },
      {
        id: 13,
        x: 1.56,
        yOffset: -1.04,
        z: 1.08,
        scale: isLeaf ? 0.76 : 0.78,
        rotX: isUbe ? 0.74 : -0.22,
        rotY: -0.45,
        rotZ: -0.42,
        speed: 0.82,
        phase: 1.4,
        kind: 'fruit-whole',
      },
    ];

    // Extra fluttering tea leaves drifting near surface for Zen Matcha
    if (isLeaf) {
      list.push(
        { id: 14, x: -2.02, yOffset: 0.28, z: 0.92, scale: 0.78, rotX: 0.42, rotY: 0.6, rotZ: 0.55, speed: 1.2, phase: 0.5, kind: 'leaf' },
        { id: 15, x: 2.58, yOffset: 0.26, z: 0.82, scale: 0.82, rotX: -0.28, rotY: -0.5, rotZ: -0.62, speed: 1.1, phase: 2.4, kind: 'leaf' }
      );
    }
    return list;
  }, [flavor.garnishType]);

  // Reset per-prop drop physics whenever flavor set changes
  useEffect(() => {
    propPhysRef.current = props.map((p, idx) => ({
      y: propModeRef.current === 'rain-in' ? 3.2 + idx * 0.32 : -0.45 + p.yOffset,
      vy: 0,
      spin: 0,
      splashedIn: propModeRef.current !== 'rain-in',
    }));
  }, [props, propModeRef]);

  // 110 crisp glass-refracting carbonated micro-bubbles (dense near center wake!)
  const bubbles = useMemo(
    () =>
      Array.from({ length: 110 }, (_, i) => {
        const centerBias = i < 48 ? (Math.sin(i * 7.3) * 1.65) : (((i * 1.732) % 13.6) - 6.8);
        return {
          x: centerBias,
          yBase: -3.5 + ((i * 0.531) % 3.2),
          z: 1.48 + (i % 5) * 0.04,
          scale: i % 9 === 0 ? 0.14 : 0.042 + (i % 6) * 0.017,
          speed: 0.34 + (i % 7) * 0.11,
          phase: i * 0.85,
        };
      }),
    []
  );

  // 72 extra glass bubbles surging through full-screen flood transition
  const floodBubbles = useMemo(
    () =>
      Array.from({ length: 72 }, (_, i) => ({
        x: (i < 38 ? Math.sin(i * 5.9) * 1.8 : (((i * 2.17) % 12.6) - 6.3)),
        yOffset: -4.2 + ((i * 0.77) % 8.4),
        scale: i % 7 === 0 ? 0.16 : 0.055 + (i % 5) * 0.022,
        speed: 0.65 + (i % 5) * 0.24,
        phase: i * 0.71,
      })),
    []
  );

  // Twin fan streams of 68 velocity-stretched ballistic teardrop spray particles
  const splashDrops = useMemo<SplashDrop[]>(
    () =>
      Array.from({ length: 68 }, (_, i) => {
        const side: -1 | 1 = i % 2 === 0 ? -1 : 1;
        const spread = (i / 68) * 0.88;
        return {
          side,
          angle: 0.25 + spread * 0.85,
          speed: 1.45 + (i % 7) * 0.34,
          vy: 2.35 + (i % 9) * 0.32,
          zVel: ((i % 5) - 2) * 0.28,
          scale: 0.036 + (i % 5) * 0.022,
          delay: (i % 6) * 0.016,
        };
      }),
    []
  );

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.045);
    const t = reducedMotion ? 0 : state.clock.elapsedTime;

    // 1. Advance live 1D coupled spring-column wave tank!
    waveSim.step(dt, t, reducedMotion);

    // Smooth color transitions for resting tank
    targetTop.set(flavor.palette.liquidTop);
    targetDeep.set(flavor.palette.liquidDeep);
    targetCrest.set(flavor.palette.liquidCrest);
    const cLerp = 1 - Math.exp(-dt * 12);
    frontUniforms.uColorTop.value.lerp(targetTop, cLerp);
    frontUniforms.uColorDeep.value.lerp(targetDeep, cLerp);
    frontUniforms.uColorCrest.value.lerp(targetCrest, cLerp);
    topUniforms.uColorTop.value.lerp(targetTop, cLerp);
    topUniforms.uColorDeep.value.lerp(targetDeep, cLerp);
    topUniforms.uColorCrest.value.lerp(targetCrest, cLerp);
    iceUniforms.uTint.value.lerp(targetTop, cLerp);
    iceUniforms.uCrest.value.lerp(targetCrest, cLerp);

    // 2. Advance active splash event envelope
    const sp = splashEventRef.current;
    sp.age += dt;
    const spEnv =
      sp.age >= 0 && sp.age < 1.9
        ? Math.exp(-sp.age * 1.45) * Math.min(1, sp.age * 14) * sp.intensity
        : 0;

    frontUniforms.uTime.value = t;
    frontUniforms.uSplashBoost.value = spEnv;
    topUniforms.uTime.value = t;

    // 3. Sculpted 3D translucent splash wing ribbons erupting left & right on plunge/dunk
    const animateWing = (
      mesh: THREE.Mesh | null,
      dir: number,
      zShift: number,
      delay: number,
      widthMult: number
    ) => {
      if (!mesh) return;
      const age = sp.age - delay;
      if (age <= 0 || age > 1.12 || reducedMotion || sp.intensity < 0.15) {
        mesh.visible = false;
        return;
      }
      mesh.visible = true;
      const p = age / 1.12;
      const rise = Math.sin(Math.pow(p, 0.48) * Math.PI);
      const flare = 0.72 + p * 0.85;
      mesh.position.set(
        sp.centerX + dir * (0.64 + p * 0.42),
        -0.58 + waveSim.sampleHeight(sp.centerX + dir * 0.55) * 0.55,
        zShift
      );
      mesh.scale.set(dir * widthMult * flare * sp.intensity, Math.max(0.05, rise * 1.52 * sp.intensity), 1);
      mesh.rotation.set(-0.08 * dir, dir * 0.32, -dir * (0.1 + p * 0.38));
      const mat = mesh.material as THREE.MeshPhysicalMaterial;
      mat.opacity = Math.max(0, Math.sin(p * Math.PI) * 0.98);
      // Dense saturated flavor liquid splash
      mat.color.copy(frontUniforms.uColorTop.value).lerp(frontUniforms.uColorDeep.value, 0.18);
    };

    animateWing(wingLeftRef.current, -1, -0.05, 0.0, 1.05);
    animateWing(wingRightRef.current, 1, -0.08, 0.025, 1.12);
    animateWing(wingBackRef.current, -1, -0.45, 0.04, 1.28);

    // 4. Compact misty underwater vortex foam curls hugging tightly to submerged can flanks!
  // 1. Add delicate mirror glint highlight on top plane right behind floating fruits
  const updateVortex = (mesh: THREE.Mesh | null, side: -1 | 1) => {
    if (!mesh) return;
    const breathe = 0.94 + Math.sin(t * 2.0 + side) * 0.06;
    const burst = 1.0 + spEnv * 0.56;
    const swayX = Math.sin(t * 1.2 + side * 0.8) * 0.035;
    mesh.position.set(
      side * (0.64 + spEnv * 0.24) + swayX,
      -1.14 + Math.cos(t * 1.4) * 0.035,
      1.52
    );
    mesh.scale.set(side * 0.88 * burst * breathe, 1.18 * burst * breathe, 1);
    mesh.rotation.z = side * (-0.06 - spEnv * 0.14 + Math.sin(t * 1.4) * 0.04);
    const mat = mesh.material as THREE.MeshBasicMaterial;
    // Silky calligraphic curl — delicate ethereal swirl at rest, vivid spiral on plunge!
    mat.opacity = Math.min(0.92, 0.26 + spEnv * 0.62);
    mat.color.copy(frontUniforms.uColorCrest.value).lerp(new THREE.Color('#FFFFFF'), 0.78);
  };
    updateVortex(vortexLeftRef.current, -1);
    updateVortex(vortexRightRef.current, 1);

    // 5. Crisp foam collar ripple ring expanding from can waterline intersection
    if (collarRingRef.current) {
      if (sp.age >= 0 && sp.age < 1.55 && sp.intensity > 0.15) {
        const p = sp.age / 1.55;
        collarRingRef.current.visible = true;
        collarRingRef.current.position.set(sp.centerX, -0.36 + waveSim.sampleHeight(sp.centerX) * 0.6, 0.1);
        const s = 0.72 + p * 2.6;
        collarRingRef.current.scale.set(s, s, 1);
        const mat = collarRingRef.current.material as THREE.MeshBasicMaterial;
        mat.opacity = (1 - p) * 0.58;
        mat.color.copy(frontUniforms.uColorCrest.value);
      } else {
        collarRingRef.current.visible = false;
      }
    }

    // 6. Ballistic velocity-stretched teardrop spray arcs shooting off left/right crests
    if (splashDropsRef.current) {
      for (let i = 0; i < splashDrops.length; i++) {
        const d = splashDrops[i];
        const lt = sp.age - d.delay;
        if (lt <= 0 || lt > 1.28 || reducedMotion || sp.intensity < 0.15) {
          dummy.scale.setScalar(0.0001);
          dummy.position.set(0, -12, 0);
        } else {
          const vx = d.side * Math.sin(d.angle) * d.speed * 1.45 * sp.intensity;
          const vy0 = d.vy * sp.intensity;
          const g = 7.4;
          const rx = sp.centerX + d.side * 0.52 + vx * lt;
          const ry = -0.32 + vy0 * lt - 0.5 * g * lt * lt;
          const rz = 0.25 + d.zVel * lt;
          const curVy = vy0 - g * lt;
          const speedMag = Math.hypot(vx, curVy);
          const stretch = Math.max(1, Math.min(2.8, 0.8 + speedMag * 0.26));

          if (ry < -0.58) {
            dummy.scale.setScalar(0.0001);
          } else {
            dummy.position.set(rx, ry, rz);
            dummy.rotation.set(0, 0, Math.atan2(curVy, vx) - Math.PI / 2);
            dummy.scale.set(d.scale, d.scale * stretch, d.scale);
          }
        }
        dummy.updateMatrix();
        splashDropsRef.current.setMatrixAt(i, dummy.matrix);
      }
      splashDropsRef.current.instanceMatrix.needsUpdate = true;
    }

    // 7. Full-screen 3D rising liquid flood transition mesh (projection-exact on ALL screen sizes!)
    const flood = floodRef.current;
    const camZ = state.camera.position.z;
    const camY = state.camera.position.y;
    const fovRad = THREE.MathUtils.degToRad((state.camera as THREE.PerspectiveCamera).fov || 38);
    const halfVisH = Math.max(1.5, (camZ - 1.96) * Math.tan(fovRad * 0.5));
    const visBottom = camY - halfVisH - 0.35;
    const visTop = camY + halfVisH + 0.55;

    if (floodMeshRef.current) {
      if (flood.phase === 'idle') {
        floodMeshRef.current.visible = false;
      } else {
        floodMeshRef.current.visible = true;
        const inc = flood.incoming ?? flavor;
        floodUniforms.uColorTop.value.set(inc.palette.liquidTop);
        floodUniforms.uColorDeep.value.set(inc.palette.liquidDeep);
        floodUniforms.uColorCrest.value.set(inc.palette.liquidCrest);
        floodUniforms.uTime.value = t;

        const crestY = THREE.MathUtils.lerp(visBottom, visTop, flood.level);
        floodMeshRef.current.position.y = crestY - 6.0;
        floodUniforms.uWaveAmp.value = flood.phase === 'full' ? 0.32 : 0.72;
        floodUniforms.uAlpha.value = flood.phase === 'draining'
          ? Math.max(0, Math.min(1, (flood.level + 0.04) * 3.8))
          : 1.0;
      }
    }

    // Rising glass bubbles inside the flood transition curtain
    if (floodBubblesRef.current) {
      const showFloodBubbles = flood.phase !== 'idle' && flood.level > 0.04;
      floodBubblesRef.current.visible = showFloodBubbles;
      if (showFloodBubbles) {
        const crestY = THREE.MathUtils.lerp(visBottom, visTop, flood.level);
        const span = Math.max(2.0, visTop - visBottom);
        for (let i = 0; i < floodBubbles.length; i++) {
          const b = floodBubbles[i];
          const yy = visBottom + (((b.yOffset + 4.2 + t * b.speed * 1.8) % span) + span) % span;
          if (yy > crestY - 0.18) {
            dummy.scale.setScalar(0.0001);
          } else {
            dummy.position.set(b.x + Math.sin(t * 2.0 + b.phase) * 0.14, yy, 2.06);
            dummy.rotation.set(0, 0, 0);
            dummy.scale.setScalar(b.scale);
          }
          dummy.updateMatrix();
          floodBubblesRef.current.setMatrixAt(i, dummy.matrix);
        }
        floodBubblesRef.current.instanceMatrix.needsUpdate = true;
      }
    }

    // 8. Individual prop buoyancy coupled to waveSim height + slope + rain-in splashes!
    const mode = propModeRef.current;
    props.forEach((prop, idx) => {
      const grp = propGroupRefs.current[idx];
      if (!grp) return;
      if (!propPhysRef.current[idx]) {
        propPhysRef.current[idx] = { y: -0.45 + prop.yOffset, vy: 0, spin: 0, splashedIn: true };
      }
      const st = propPhysRef.current[idx];

      const waveY = waveSim.sampleHeight(prop.x);
      const waveSlope = waveSim.sampleSlope(prop.x);
      const restY = -0.45 + prop.yOffset + waveY;

      if (mode === 'exit-up') {
        // Caught in rising flood wave — float swiftly up off top edge (00:01.750, 00:04.000)
        st.vy += 12.5 * dt;
        st.y += st.vy * dt;
        st.spin += dt * 3.8;
      } else if (mode === 'rain-in') {
        // Drop down from above receding waterline (00:04.250, 00:06.500) & trigger micro-ripples!
        if (!st.splashedIn) {
          st.vy -= 17.5 * dt;
          st.y += st.vy * dt;
          st.spin += dt * 2.6;
          if (st.y <= restY + 0.08) {
            st.splashedIn = true;
            waveSim.splash(prop.x, 0.72, -0.14 * prop.scale, 0.48);
            st.vy *= 0.35;
          }
        } else {
          const spring = (restY - st.y) * 28.0;
          st.vy = (st.vy + spring * dt) * Math.exp(-dt * 4.5);
          st.y += st.vy * dt;
          st.spin *= Math.exp(-dt * 3.5);
        }
      } else {
        // Buoyant bob tracking live traveling wave surface + subtle fluid drift
        const spring = (restY - st.y) * 26.0;
        st.vy = (st.vy + spring * dt) * Math.exp(-dt * 5.2);
        st.y += st.vy * dt;
        st.spin *= Math.exp(-dt * 3.0);
      }

      grp.position.set(
        prop.x + (reducedMotion ? 0 : Math.sin(t * 0.48 + prop.phase) * 0.08),
        st.y,
        prop.z
      );
      grp.rotation.set(
        prop.rotX + (reducedMotion ? 0 : Math.sin(t * prop.speed + prop.phase) * 0.14) + st.spin * 0.4,
        prop.rotY + (reducedMotion ? 0 : Math.cos(t * 0.58 + prop.phase) * 0.18) + st.spin * 0.5,
        prop.rotZ + waveSlope * 0.52 + (reducedMotion ? 0 : Math.sin(t * 0.7 + prop.phase) * 0.08)
      );
    });

    // 9. Crisp glass-refracting rising carbonation bubbles in resting tank
    if (bubblesRef.current) {
      for (let i = 0; i < bubbles.length; i++) {
        const b = bubbles[i];
        const progress = reducedMotion ? (b.phase % 1) : ((t * b.speed + b.phase) % 3.15) / 3.15;
        const localTop = -0.45 + waveSim.sampleHeight(b.x);
        const yy = -3.45 + progress * (localTop + 3.4);
        const xx = b.x + Math.sin(t * 1.4 + b.phase) * 0.09;
        const fade = Math.sin(progress * Math.PI);
        if (yy > localTop - 0.06) {
          dummy.scale.setScalar(0.0001);
        } else {
          dummy.position.set(xx, yy, b.z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.setScalar(b.scale * (0.48 + fade * 0.72));
        }
        dummy.updateMatrix();
        bubblesRef.current.setMatrixAt(i, dummy.matrix);
      }
      bubblesRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* Front translucent cutaway cross-section wave tank driven by live spring simulation */}
      <mesh position={[0, -2.5, 1.42]} renderOrder={3}>
        <planeGeometry args={[18, 4.1, 112, 16]} />
        <shaderMaterial
          vertexShader={FRONT_WAVE_VERT}
          fragmentShader={FRONT_WAVE_FRAG}
          uniforms={frontUniforms}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Perspective receding top water plane welded seamlessly to front heightfield */}
      <mesh position={[0, -0.45, -0.58]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
        <planeGeometry args={[18, 4.0, 96, 20]} />
        <shaderMaterial
          vertexShader={TOP_SURFACE_VERT}
          fragmentShader={TOP_SURFACE_FRAG}
          uniforms={topUniforms}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Sculpted curved 3D splash wing ribbons erupting on plunge/dunk impact */}
      <mesh ref={wingLeftRef} geometry={wingGeo} visible={false} renderOrder={2}>
        <meshPhysicalMaterial
          map={splashWingTex}
          color={flavor.palette.liquidTop}
          transparent
          opacity={0.85}
          roughness={0.08}
          metalness={0.02}
          clearcoat={1}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <mesh ref={wingRightRef} geometry={wingGeo} visible={false} renderOrder={2}>
        <meshPhysicalMaterial
          map={splashWingTex}
          color={flavor.palette.liquidTop}
          transparent
          opacity={0.85}
          roughness={0.08}
          metalness={0.02}
          clearcoat={1}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <mesh ref={wingBackRef} geometry={wingGeo} visible={false} renderOrder={0}>
        <meshPhysicalMaterial
          map={splashWingTex}
          color={flavor.palette.liquidCrest}
          transparent
          opacity={0.65}
          roughness={0.12}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Twin swirling underwater vortex foam plumes hugging the submerged can flanks */}
      <mesh ref={vortexLeftRef} position={[-0.86, -1.32, 1.52]} renderOrder={4}>
        <planeGeometry args={[1.35, 1.55]} />
        <meshBasicMaterial
          map={vortexTex}
          color="#FFFFFF"
          transparent
          opacity={0.36}
          depthWrite={false}
          blending={THREE.NormalBlending}
        />
      </mesh>
      <mesh ref={vortexRightRef} position={[0.86, -1.32, 1.52]} renderOrder={4}>
        <planeGeometry args={[1.35, 1.55]} />
        <meshBasicMaterial
          map={vortexTex}
          color="#FFFFFF"
          transparent
          opacity={0.36}
          depthWrite={false}
          blending={THREE.NormalBlending}
        />
      </mesh>

      {/* Expanding waterline foam collar ring */}
      <mesh ref={collarRingRef} position={[0, -0.36, 0.1]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.62, 0.94, 56]} />
        <meshBasicMaterial
          color={flavor.palette.liquidCrest}
          transparent
          opacity={0.5}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Floating crystalline beveled ice cubes & botanical garnishes */}
      {props.map((prop, idx) => (
        <group
          key={`${flavor.id}-${prop.kind}-${prop.id}`}
          ref={(el) => {
            propGroupRefs.current[idx] = el;
          }}
          scale={prop.scale}
        >
          {prop.kind === 'ice' && (
            <mesh geometry={iceGeo} renderOrder={0}>
              <shaderMaterial
                vertexShader={ICE_VERT}
                fragmentShader={ICE_FRAG}
                uniforms={iceUniforms}
                transparent
                depthWrite={false}
              />
            </mesh>
          )}
          {prop.kind === 'fruit-whole' && (
            <FruitProp3D flavor={flavor} variant="whole" />
          )}
          {prop.kind === 'fruit-half' && (
            <FruitProp3D flavor={flavor} variant="half" />
          )}
          {prop.kind === 'leaf' && (
            <FruitProp3D flavor={flavor} variant="leaf" />
          )}
        </group>
      ))}

      {/* Crisp glass-refracting micro-bubbles inside resting tank */}
      <instancedMesh ref={bubblesRef} args={[bubblePlaneGeo, undefined, bubbles.length]} renderOrder={5}>
        <meshBasicMaterial
          map={bubbleTex}
          transparent
          opacity={0.9}
          depthWrite={false}
        />
      </instancedMesh>

      {/* Velocity-stretched saturated glossy teardrop spray burst particles */}
      <instancedMesh ref={splashDropsRef} args={[undefined, undefined, splashDrops.length]}>
        <sphereGeometry args={[1, 10, 10]} />
        <meshPhysicalMaterial
          color={flavor.palette.liquidDeep}
          emissive={flavor.palette.liquidTop}
          emissiveIntensity={0.28}
          transparent
          opacity={0.96}
          roughness={0.06}
          clearcoat={1}
          envMapIntensity={1.6}
        />
      </instancedMesh>

      {/* Full-viewport 3D rising liquid flood transition tank */}
      <mesh ref={floodMeshRef} position={[0, -9, 1.96]} visible={false} renderOrder={10}>
        <planeGeometry args={[24, 12.0, 96, 8]} />
        <shaderMaterial
          vertexShader={FLOOD_VERT}
          fragmentShader={FLOOD_FRAG}
          uniforms={floodUniforms}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Extra glass bubbles surging inside full-screen flood wave */}
      <instancedMesh
        ref={floodBubblesRef}
        args={[bubblePlaneGeo, undefined, floodBubbles.length]}
        visible={false}
        renderOrder={11}
      >
        <meshBasicMaterial
          map={bubbleTex}
          transparent
          opacity={0.94}
          depthWrite={false}
        />
      </instancedMesh>
    </group>
  );
}
