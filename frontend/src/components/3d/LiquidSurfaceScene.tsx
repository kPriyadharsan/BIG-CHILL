import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { BeverageProduct } from '../../types/beverage';
import {
  getBubbleSpriteTexture,
  getGarnishSliceTexture,
  getSplashWingTexture,
  getVortexFoamTexture,
} from './canTextures';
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
    float fresnel = pow(1.0 - ndv, 2.3);

    // Crisp dual key studio specular facets
    vec3 L1 = normalize(vec3(0.55, 0.82, 0.65));
    vec3 H1 = normalize(L1 + V);
    float spec1 = pow(max(0.0, dot(N, H1)), 36.0);

    vec3 L2 = normalize(vec3(-0.7, 0.35, 0.55));
    vec3 H2 = normalize(L2 + V);
    float spec2 = pow(max(0.0, dot(N, H2)), 20.0);

    // Subtle beveled corner glint & icy prismatic edge dispersion
    float edgeMask = smoothstep(0.16, 0.28, max(abs(vLocalPos.x), max(abs(vLocalPos.y), abs(vLocalPos.z))));
    vec3 prism = vec3(
      smoothstep(0.2, 0.9, fresnel + vLocalPos.x * 0.45),
      smoothstep(0.15, 0.85, fresnel),
      smoothstep(0.1, 0.8, fresnel - vLocalPos.y * 0.45)
    );

    // Clear crystalline core showing background & flavor color cleanly right through!
    vec3 baseCol = mix(uTint * 0.85, vec3(0.97, 0.99, 1.0), 0.36);
    // Crisp dark internal corner refraction contrast like real studio ice
    float cornerDark = smoothstep(0.36, 0.0, ndv) * (0.34 - 0.16 * edgeMask);
    vec3 col = baseCol * (1.0 - cornerDark);
    col = mix(col, mix(uCrest, vec3(1.0), 0.78), fresnel * 0.88);
    col += prism * fresnel * 0.24;
    col += vec3(1.0) * (spec1 * 1.45 + spec2 * 0.62);

    // Transparent glassy center, bright sparkling crystal rims
    float alpha = clamp(0.18 + fresnel * 0.76 + spec1 * 0.68 + spec2 * 0.34, 0.0, 0.96);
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
    // Rich juicy translucent liquid body — deeper saturated tone matching studio beverage shot
    float depth = pow(1.0 - y, 0.96);
    vec3 col = mix(uColorTop, uColorDeep, depth * 0.92);

    // Volumetric slanted sunbeam / god-ray shafts sweeping softly across liquid body
    float beamX = vUv.x + (1.0 - y) * 0.22;
    float shaft1 = exp(-pow((beamX - (0.28 + sin(uTime * 0.28) * 0.04)) * 9.0, 2.0));
    float shaft2 = exp(-pow((beamX - (0.56 + cos(uTime * 0.22) * 0.05)) * 7.5, 2.0));
    float shaft3 = exp(-pow((beamX - (0.82 + sin(uTime * 0.31) * 0.04)) * 10.5, 2.0));
    float shafts = (shaft1 * 0.55 + shaft2 * 0.48 + shaft3 * 0.35) * (0.25 + 0.75 * y);
    col += uColorCrest * shafts * 0.18;

    // Subtle animated submerged caustic ripples near upper waterline
    float c1 = sin((vUv.x * 22.0 + y * 8.0) - uTime * 1.15) * 0.5 + 0.5;
    float c2 = sin((vUv.x * 34.0 - y * 6.0) + uTime * 0.9) * 0.5 + 0.5;
    float caustic = pow(c1 * c2, 4.0) * smoothstep(0.35, 0.97, y);
    col += mix(uColorCrest, vec3(1.0), 0.4) * caustic * 0.28;

    // Butter-smooth antialiased double meniscus rim (zero top-edge pixel speckles!)
    float strip = smoothstep(0.948, 0.972, y) * (1.0 - smoothstep(0.978, 0.992, y));
    float glassLine = smoothstep(0.974, 0.985, y) * (1.0 - smoothstep(0.988, 0.997, y));
    float topEdgeAA = 1.0 - smoothstep(0.992, 0.999, y);

    // Foam intensifies naturally on steeper wave slopes & fresh splash impacts
    float slopeFoam = smoothstep(0.28, 1.05, abs(vSlope));
    float foamMask = clamp(vFoam * 0.75 + slopeFoam * 0.42 + uSplashBoost * 0.28, 0.0, 1.0);
    float crestBand = smoothstep(0.925, 0.985, y);

    col = mix(col, mix(uColorCrest, vec3(1.0), 0.52), strip * (0.36 + foamMask * 0.32));
    col = mix(col, vec3(1.0), glassLine * (0.76 + foamMask * 0.22));
    col = mix(col, uColorCrest * 1.14, crestBand * foamMask * 0.3);

    // Subtle darker refraction line right below meniscus lip for real glass tank thickness
    float underLip = smoothstep(0.915, 0.948, y) * (1.0 - smoothstep(0.948, 0.972, y));
    col *= 1.0 - underLip * 0.1;

    // Luminous backlight glow behind center submerged can
    float centerGlow = exp(-pow((vUv.x - 0.5) * 4.2, 2.0)) * smoothstep(0.06, 0.85, y);
    col += uColorCrest * centerGlow * 0.12;

    // Rich glossy alpha: reveals submerged can, garnishes & ice clearly while feeling deeply liquid
    float alpha = mix(0.68, 0.96, depth);
    alpha = max(alpha, strip * 0.86);
    alpha = max(alpha, glassLine * 0.98);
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

    vec3 col = mix(uColorTop, uColorCrest, sheen * 0.62 + 0.14);
    // Faint sky reflection glints along undulating ridges
    float glint = pow(max(0.0, sin(vUv.x * 28.0 + uTime * 1.9) * cos(vUv.y * 10.0 - uTime * 1.3)), 4.0);
    col += vec3(1.0) * (pow(sheen, 2.5) * 0.28 + glint * 0.16 + vFoam * 0.26);

    // Slight tinted darken near back edge for 3D pool perspective
    col = mix(col, uColorDeep, smoothstep(0.65, 1.0, vUv.y) * 0.22);

    float alpha = mix(0.28, 0.68, backFade) + vFoam * 0.12;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.85));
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
    float depth = pow(1.0 - vUv.y, 0.92);
    vec3 col = mix(uColorTop, uColorDeep, depth * 0.85);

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

    // Rich translucent saturation so wordmark faintly glows through flooded liquid!
    float a = (0.88 + depth * 0.08) * uAlpha;
    a = max(a, rim * uAlpha * 0.96);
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
  kind: 'ice' | 'garnish' | 'mint-leaf';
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
  const garnishTex = useMemo(() => getGarnishSliceTexture(flavor), [flavor]);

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
      // Curve backward along cylindrical arc & flare outward dramatically at the top
      const bendZ = -Math.sin(u * Math.PI * 0.9) * 0.42 - v * 0.28;
      const flareX = x + Math.pow(v, 1.65) * 0.46;
      pos.setXYZ(i, flareX, y + 0.72, bendZ);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  const mintLeafGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, -0.35);
    s.bezierCurveTo(0.28, -0.18, 0.30, 0.22, 0, 0.42);
    s.bezierCurveTo(-0.30, 0.22, -0.28, -0.18, 0, -0.35);
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: 0.025,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    geo.rotateX(0.3);
    return geo;
  }, []);

  // Deterministic hero composition: crystal ice cubes + flavor botanicals framing left/right
  const props = useMemo<FloatingProp[]>(() => {
    const list: FloatingProp[] = [
      { id: 0, x: -3.25, yOffset: 0.06, z: 0.45, scale: 0.96, rotX: 0.45, rotY: 0.62, rotZ: 0.22, speed: 1.0, phase: 0.3, kind: 'ice' },
      { id: 1, x: -1.72, yOffset: -0.02, z: 0.85, scale: 0.78, rotX: 0.52, rotY: 0.34, rotZ: -0.36, speed: 1.24, phase: 0.9, kind: 'ice' },
      { id: 2, x: 2.28, yOffset: 0.02, z: 0.82, scale: 0.88, rotX: -0.34, rotY: 0.92, rotZ: -0.28, speed: 1.15, phase: 1.7, kind: 'ice' },
      { id: 3, x: 4.05, yOffset: 0.12, z: -0.12, scale: 0.95, rotX: 0.28, rotY: -0.5, rotZ: 0.4, speed: 0.92, phase: 2.9, kind: 'ice' },
      { id: 4, x: -2.62, yOffset: 0.12, z: 0.68, scale: 1.02, rotX: 0.68, rotY: 0.42, rotZ: 0.18, speed: 1.08, phase: 1.2, kind: 'garnish' },
      { id: 5, x: -3.88, yOffset: 0.04, z: -0.05, scale: 0.88, rotX: 0.58, rotY: -0.35, rotZ: -0.22, speed: 0.95, phase: 3.1, kind: 'garnish' },
      { id: 6, x: 1.74, yOffset: 0.16, z: 0.92, scale: 0.9, rotX: 0.65, rotY: -0.38, rotZ: 0.35, speed: 1.18, phase: 2.1, kind: 'garnish' },
      { id: 7, x: 3.18, yOffset: 0.08, z: 0.48, scale: 1.04, rotX: 0.62, rotY: 0.35, rotZ: -0.18, speed: 1.05, phase: 0.6, kind: 'garnish' },
      { id: 8, x: 2.86, yOffset: -1.12, z: 1.1, scale: 0.78, rotX: 0.95, rotY: 0.18, rotZ: 0.4, speed: 0.75, phase: 4.1, kind: 'garnish' },
    ];
    if (flavor.garnishType === 'mint-lime') {
      list.push(
        { id: 9, x: -2.18, yOffset: 0.22, z: 0.88, scale: 1.18, rotX: 0.4, rotY: 0.7, rotZ: 0.45, speed: 1.2, phase: 0.5, kind: 'mint-leaf' },
        { id: 10, x: 2.68, yOffset: 0.25, z: 0.78, scale: 1.12, rotX: -0.3, rotY: -0.6, rotZ: -0.5, speed: 1.1, phase: 2.4, kind: 'mint-leaf' }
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
        sp.centerX + dir * (0.56 + p * 0.46),
        -0.64 + waveSim.sampleHeight(sp.centerX + dir * 0.5) * 0.55,
        zShift
      );
      mesh.scale.set(dir * widthMult * flare * sp.intensity, Math.max(0.05, rise * 1.72 * sp.intensity), 1);
      mesh.rotation.set(-0.08 * dir, dir * 0.32, -dir * (0.1 + p * 0.4));
      const mat = mesh.material as THREE.MeshPhysicalMaterial;
      mat.opacity = Math.max(0, Math.sin(p * Math.PI) * 0.92);
      mat.color.copy(frontUniforms.uColorTop.value).lerp(frontUniforms.uColorCrest.value, 0.42);
    };

    animateWing(wingLeftRef.current, -1, 0.45, 0.0, 1.08);
    animateWing(wingRightRef.current, 1, 0.38, 0.025, 1.16);
    animateWing(wingBackRef.current, -1, -0.35, 0.04, 1.32);

    // 4. Compact misty underwater vortex foam curls hugging tightly to submerged can flanks!
    const updateVortex = (mesh: THREE.Mesh | null, side: -1 | 1) => {
      if (!mesh) return;
      const breathe = 0.94 + Math.sin(t * 2.0 + side) * 0.06;
      const burst = 1.0 + spEnv * 0.52;
      const swayX = Math.sin(t * 1.2 + side * 0.8) * 0.035;
      mesh.position.set(
        side * (0.64 + spEnv * 0.24) + swayX,
        -1.12 + Math.cos(t * 1.4) * 0.035,
        1.52
      );
      mesh.scale.set(side * 0.82 * burst * breathe, 1.08 * burst * breathe, 1);
      mesh.rotation.z = side * (-0.04 - spEnv * 0.12 + Math.sin(t * 1.4) * 0.04);
      const mat = mesh.material as THREE.MeshBasicMaterial;
      // Subtle organic curl at rest, booms vividly on plunge/dunk
      mat.opacity = Math.min(0.84, 0.24 + spEnv * 0.6);
      mat.color.copy(frontUniforms.uColorCrest.value).lerp(new THREE.Color('#FFFFFF'), 0.72);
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
          {prop.kind === 'garnish' && (
            <group>
              <mesh>
                <cylinderGeometry args={[0.42, 0.42, 0.11, 32]} />
                <meshStandardMaterial
                  color={
                    flavor.garnishType === 'citrus-yuzu'
                      ? '#F59E0B'
                      : flavor.garnishType === 'blood-orange'
                        ? '#9F1239'
                        : flavor.garnishType === 'mint-lime'
                          ? '#0F766E'
                          : '#3B0764'
                  }
                  roughness={0.42}
                />
              </mesh>
              <mesh position={[0, 0.056, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <circleGeometry args={[0.415, 32]} />
                <meshStandardMaterial map={garnishTex} roughness={0.3} />
              </mesh>
              <mesh position={[0, -0.056, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <circleGeometry args={[0.415, 32]} />
                <meshStandardMaterial map={garnishTex} roughness={0.3} />
              </mesh>
            </group>
          )}
          {prop.kind === 'mint-leaf' && (
            <mesh geometry={mintLeafGeo}>
              <meshStandardMaterial color="#0D9488" roughness={0.38} metalness={0.05} />
            </mesh>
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

      {/* Velocity-stretched ballistic teardrop spray burst particles */}
      <instancedMesh ref={splashDropsRef} args={[undefined, undefined, splashDrops.length]}>
        <sphereGeometry args={[1, 10, 10]} />
        <meshPhysicalMaterial
          color={flavor.palette.liquidTop}
          emissive={flavor.palette.liquidCrest}
          emissiveIntensity={0.22}
          transparent
          opacity={0.9}
          roughness={0.05}
          clearcoat={1}
          envMapIntensity={1.9}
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
