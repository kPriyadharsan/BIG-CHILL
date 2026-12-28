import { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { BeverageProduct } from '../../types/beverage';
import { BeverageCanMesh } from './BeverageCanMesh';
import { getBubbleSpriteTexture, getVortexFoamTexture } from './canTextures';
import { StaticCanFallback, WebGLBoundary } from './WebGLBoundary';

interface DiveSceneProps {
  flavor: BeverageProduct;
  scrollProgressRef: React.MutableRefObject<number>;
  reducedMotion: boolean;
}

function DiveSceneContent({ flavor, scrollProgressRef, reducedMotion }: DiveSceneProps) {
  const canRef = useRef<THREE.Group>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const dropletsRef = useRef<THREE.InstancedMesh>(null);
  const cubesRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const iceGeo = useMemo(() => new RoundedBoxGeometry(0.45, 0.42, 0.44, 3, 0.09), []);
  const bubblePlaneGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const bubbleTex = useMemo(() => getBubbleSpriteTexture(), []);
  const vortexTex = useMemo(() => getVortexFoamTexture(), []);
  const vortexLRef = useRef<THREE.Mesh>(null);
  const vortexRRef = useRef<THREE.Mesh>(null);

  const bubbles = useMemo(
    () =>
      Array.from({ length: 90 }, (_, i) => ({
        x: Math.sin(i * 1.9) * (1.8 + (i % 5) * 0.65),
        y: -3.5 + ((i * 0.61) % 7),
        z: Math.cos(i * 1.9) * (1.2 + (i % 4) * 0.55) - 0.5,
        s: 0.03 + (i % 5) * 0.02,
        speed: 0.5 + (i % 6) * 0.16,
      })),
    []
  );

  const iceCubes = useMemo(
    () =>
      Array.from({ length: 8 }, (_, i) => ({
        angle: (i / 8) * Math.PI * 2,
        radius: 2.0 + (i % 2) * 0.7,
        yOffset: (i - 3.5) * 0.52,
        speed: 0.45 + (i % 3) * 0.12,
      })),
    []
  );

  useFrame((state) => {
    const t = reducedMotion ? 0 : state.clock.elapsedTime;
    const p = scrollProgressRef.current; // 0 -> 1 through scroll section

    // Camera swoops from elevated splash angle down into orbiting underwater close-up
    const camY = THREE.MathUtils.lerp(1.4, -0.45, p);
    const camZ = THREE.MathUtils.lerp(7.5, 6.2, Math.sin(p * Math.PI));
    const camX = reducedMotion ? 0 : state.pointer.x * 0.45 + Math.sin(p * Math.PI * 1.5) * 0.8;
    state.camera.position.lerp(new THREE.Vector3(camX, camY, camZ), 0.08);
    state.camera.lookAt(0, THREE.MathUtils.lerp(0.15, -0.1, p), 0);

    if (canRef.current) {
      canRef.current.position.y =
        THREE.MathUtils.lerp(1.15, -0.25, p) + (reducedMotion ? 0 : Math.sin(t * 1.7) * 0.08);
      canRef.current.rotation.y = p * Math.PI * 2.15 + (reducedMotion ? 0 : t * 0.28);
      canRef.current.rotation.z = THREE.MathUtils.lerp(-0.22, 0.14, p) + Math.sin(t * 1.2) * 0.04;
      canRef.current.rotation.x = Math.sin(p * Math.PI) * 0.18;
    }

    if (ring1Ref.current) {
      const s1 = 1 + ((p * 2.2) % 1.8) * 1.15;
      ring1Ref.current.scale.set(s1, s1, 1);
      (ring1Ref.current.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.48 - (s1 - 1) * 0.24);
    }

    if (ring2Ref.current) {
      const s2 = 1 + (((p * 2.2) + 0.9) % 1.8) * 1.15;
      ring2Ref.current.scale.set(s2, s2, 1);
      (ring2Ref.current.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.42 - (s2 - 1) * 0.2);
    }

    if (dropletsRef.current) {
      for (let i = 0; i < bubbles.length; i++) {
        const b = bubbles[i];
        const yy = ((b.y + t * b.speed + p * 3.2 + 3.5) % 7) - 3.5;
        dummy.position.set(b.x + Math.sin(t + i) * 0.12, yy, b.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(b.s * 2.4);
        dummy.updateMatrix();
        dropletsRef.current.setMatrixAt(i, dummy.matrix);
      }
      dropletsRef.current.instanceMatrix.needsUpdate = true;
    }

    if (vortexLRef.current) {
      vortexLRef.current.rotation.z = -0.14 + Math.sin(t * 1.4) * 0.08;
      vortexLRef.current.scale.set(-1.35 - p * 0.35, 1.85 + Math.sin(p * Math.PI) * 0.4, 1);
    }
    if (vortexRRef.current) {
      vortexRRef.current.rotation.z = 0.14 - Math.sin(t * 1.4) * 0.08;
      vortexRRef.current.scale.set(1.35 + p * 0.35, 1.85 + Math.sin(p * Math.PI) * 0.4, 1);
    }

    if (cubesRef.current) {
      for (let i = 0; i < iceCubes.length; i++) {
        const c = iceCubes[i];
        const a = c.angle + p * 1.6 + t * 0.18;
        dummy.position.set(
          Math.cos(a) * c.radius,
          c.yOffset + Math.sin(t * c.speed + i) * 0.18 + (0.5 - p) * 0.6,
          Math.sin(a) * c.radius * 0.65 - 0.5
        );
        dummy.rotation.set(t * 0.3 + i, t * 0.25 + p, i * 0.5);
        dummy.scale.setScalar(0.8 + (i % 3) * 0.18);
        dummy.updateMatrix();
        cubesRef.current.setMatrixAt(i, dummy.matrix);
      }
      cubesRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <>
      <ambientLight intensity={0.75} />
      <directionalLight position={[4, 6, 5]} intensity={1.7} />
      <directionalLight position={[-4, -2, 3]} intensity={1.1} color={flavor.palette.liquidCrest} />

      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2.6} position={[0, 3, 6]} scale={[12, 9, 1]} color="#FFFFFF" />
        <Lightformer form="rect" intensity={2.8} position={[4, 4, 4]} rotation={[0, -0.6, 0]} scale={[5, 8, 1]} color="#FFFFFF" />
        <Lightformer form="rect" intensity={2.0} position={[-5, 2, 2]} rotation={[0, 0.7, 0]} scale={[4, 6, 1]} color={flavor.palette.liquidCrest} />
        <Lightformer form="ring" intensity={1.4} position={[0, 6, 0]} rotation={[Math.PI / 2, 0, 0]} scale={8} color="#FFFFFF" />
      </Environment>

      {/* Plunging hero can */}
      <group ref={canRef}>
        <BeverageCanMesh flavor={flavor} scale={0.98} showDroplets />
      </group>

      {/* Concentric splash shockwave rings */}
      <mesh ref={ring1Ref} position={[0, 0.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.82, 0.96, 64]} />
        <meshBasicMaterial color={flavor.palette.liquidCrest} transparent opacity={0.4} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={ring2Ref} position={[0, -0.45, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.05, 1.16, 64]} />
        <meshBasicMaterial color="#FFFFFF" transparent opacity={0.32} side={THREE.DoubleSide} />
      </mesh>

      {/* Orbiting crystalline translucent ice cubes */}
      <instancedMesh ref={cubesRef} args={[iceGeo, undefined, iceCubes.length]}>
        <meshPhysicalMaterial
          color="#FFFFFF"
          transparent
          opacity={0.22}
          roughness={0.04}
          metalness={0.18}
          clearcoat={1}
          clearcoatRoughness={0.02}
          ior={1.31}
          envMapIntensity={3.0}
          depthWrite={false}
        />
      </instancedMesh>

      {/* Swirling twin underwater vortex foam plumes */}
      <mesh ref={vortexLRef} position={[-1.02, -0.55, 0.8]}>
        <planeGeometry args={[1.2, 1.4]} />
        <meshBasicMaterial map={vortexTex} color={flavor.palette.liquidCrest} transparent opacity={0.42} depthWrite={false} />
      </mesh>
      <mesh ref={vortexRRef} position={[1.02, -0.55, 0.8]}>
        <planeGeometry args={[1.2, 1.4]} />
        <meshBasicMaterial map={vortexTex} color={flavor.palette.liquidCrest} transparent opacity={0.42} depthWrite={false} />
      </mesh>

      {/* Crisp glass-refracting swirling carbonation bubbles */}
      <instancedMesh ref={dropletsRef} args={[bubblePlaneGeo, undefined, bubbles.length]}>
        <meshBasicMaterial
          map={bubbleTex}
          transparent
          opacity={0.86}
          depthWrite={false}
        />
      </instancedMesh>
    </>
  );
}

interface DiveCanvasProps {
  flavor: BeverageProduct;
  scrollProgressRef: React.MutableRefObject<number>;
  webglSupported: boolean;
  reducedMotion: boolean;
}

export function DiveCanvas({
  flavor,
  scrollProgressRef,
  webglSupported,
  reducedMotion,
}: DiveCanvasProps) {
  const [contextLost, setContextLost] = useState(false);

  if (!webglSupported || contextLost) {
    return <StaticCanFallback flavor={flavor} label="Scroll dive 2D preview" />;
  }

  return (
    <WebGLBoundary fallback={<StaticCanFallback flavor={flavor} label="Scroll dive 2D preview" />}>
      <Canvas
        dpr={[1, 1.75]}
        camera={{ position: [0, 1.0, 5.8], fov: 38 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            setContextLost(true);
          });
        }}
      >
        <DiveSceneContent
          flavor={flavor}
          scrollProgressRef={scrollProgressRef}
          reducedMotion={reducedMotion}
        />
      </Canvas>
    </WebGLBoundary>
  );
}
