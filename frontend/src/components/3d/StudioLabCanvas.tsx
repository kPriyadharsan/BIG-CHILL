import { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { BeverageProduct } from '../../types/beverage';
import { BeverageCanMesh } from './BeverageCanMesh';
import { StaticCanFallback, WebGLBoundary } from './WebGLBoundary';

interface StudioSceneProps {
  flavor: BeverageProduct;
  isOpen: boolean;
  shakePulseRef: React.MutableRefObject<number>;
  sprayBurstRef: React.MutableRefObject<number>;
  fizzPressure: number;
  reducedMotion: boolean;
  onTabToggle: () => void;
}

interface MistParticle {
  vx: number;
  vy: number;
  vz: number;
  size: number;
  delay: number;
}

function StudioLabScene({
  flavor,
  isOpen,
  shakePulseRef,
  sprayBurstRef,
  fizzPressure,
  reducedMotion,
  onTabToggle,
}: StudioSceneProps) {
  const canRef = useRef<THREE.Group>(null);
  const sprayRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const particles = useMemo<MistParticle[]>(
    () =>
      Array.from({ length: 68 }, (_, i) => {
        const a = (i * 2.3999) % (Math.PI * 2);
        const spread = 0.25 + (i % 7) * 0.14;
        return {
          vx: Math.cos(a) * spread,
          vy: 2.1 + (i % 9) * 0.42,
          vz: Math.sin(a) * spread + 0.15,
          size: 0.032 + (i % 4) * 0.018,
          delay: (i % 10) * 0.035,
        };
      }),
    []
  );

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = reducedMotion ? 0 : state.clock.elapsedTime;

    if (shakePulseRef.current > 0) {
      shakePulseRef.current = Math.max(0, shakePulseRef.current - dt);
    }
    if (sprayBurstRef.current < 3.5) {
      sprayBurstRef.current += dt;
    }

    if (canRef.current) {
      const shakeAmt = reducedMotion ? 0 : shakePulseRef.current;
      canRef.current.position.x = Math.sin(t * 58) * 0.16 * shakeAmt;
      canRef.current.position.y = Math.cos(t * 46) * 0.06 * shakeAmt + (reducedMotion ? 0 : Math.sin(t * 1.6) * 0.04);
      canRef.current.rotation.z = Math.sin(t * 42) * 0.18 * shakeAmt;
    }

    if (sprayRef.current) {
      const burstAge = sprayBurstRef.current;
      const boost = 1 + (fizzPressure / 100) * 0.85;
      for (let i = 0; i < particles.length; i++) {
        const pt = particles[i];
        // Continuous gentle fizz loop once opened, strong initial fountain right on pop!
        const loopAge = isOpen ? ((burstAge + pt.delay * 3.5) % 1.4) : 99;
        const activeAge = burstAge < 1.3 ? burstAge - pt.delay : loopAge;

        if (!isOpen || activeAge <= 0 || activeAge > 1.25 || reducedMotion) {
          dummy.scale.setScalar(0.0001);
          dummy.position.set(0, -10, 0);
        } else {
          const strength = burstAge < 1.3 ? boost : 0.45;
          const x = pt.vx * activeAge * strength;
          const y = 1.38 + pt.vy * activeAge * strength - 2.9 * activeAge * activeAge;
          const z = 0.2 + pt.vz * activeAge * strength;
          const fade = Math.sin((activeAge / 1.25) * Math.PI);
          dummy.position.set(x, y, z);
          dummy.scale.setScalar(pt.size * fade * (burstAge < 1.3 ? 1.45 : 0.85));
        }
        dummy.updateMatrix();
        sprayRef.current.setMatrixAt(i, dummy.matrix);
      }
      sprayRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <>
      <ambientLight intensity={0.85} />
      <directionalLight position={[5, 6, 4]} intensity={1.75} castShadow />
      <directionalLight position={[-4, 2, 3]} intensity={0.95} color={flavor.palette.liquidCrest} />
      <pointLight position={[0, 3, 2]} intensity={0.8} color="#FFFFFF" />

      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2.8} position={[0, 3, 6]} scale={[12, 10, 1]} color="#FFFFFF" />
        <Lightformer form="rect" intensity={3.0} position={[4, 4, 4]} rotation={[0, -0.6, 0]} scale={[4, 8, 1]} color="#FFFFFF" />
        <Lightformer form="rect" intensity={2.2} position={[-5, 3, 2]} rotation={[0, 0.7, 0]} scale={[4, 6, 1]} color="#FFF9EE" />
        <Lightformer form="ring" intensity={1.5} position={[0, 7, 0]} rotation={[Math.PI / 2, 0, 0]} scale={9} color="#FFFFFF" />
        <Lightformer form="rect" intensity={1.2} position={[0, -3, 2]} scale={[10, 3, 1]} color={flavor.palette.liquidCrest} />
      </Environment>

      <group ref={canRef}>
        <BeverageCanMesh
          flavor={flavor}
          openProgress={isOpen ? 1 : 0}
          scale={0.94}
          showDroplets
          onTabClick={onTabToggle}
        />

        {/* Carbonation mist spray fountain */}
        <instancedMesh ref={sprayRef} args={[undefined, undefined, particles.length]}>
          <sphereGeometry args={[1, 8, 8]} />
          <meshPhysicalMaterial
            color={flavor.palette.liquidCrest}
            transparent
            opacity={0.8}
            roughness={0.08}
            clearcoat={1}
          />
        </instancedMesh>
      </group>

      {/* Minimal circular studio pedestal shadow ring */}
      <mesh position={[0, -1.62, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.72, 1.08, 64]} />
        <meshBasicMaterial color={flavor.palette.wordmark} transparent opacity={0.22} />
      </mesh>
      <mesh position={[0, -1.63, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.92, 48]} />
        <meshBasicMaterial color={flavor.palette.ink} transparent opacity={0.1} />
      </mesh>

      <OrbitControls
        enablePan={false}
        enableZoom={false}
        rotateSpeed={0.85}
        dampingFactor={0.08}
        enableDamping
        minPolarAngle={Math.PI * 0.16}
        maxPolarAngle={Math.PI * 0.78}
        autoRotate={!reducedMotion && !isOpen}
        autoRotateSpeed={0.8}
      />
    </>
  );
}

interface StudioLabCanvasProps {
  flavor: BeverageProduct;
  isOpen: boolean;
  shakePulseRef: React.MutableRefObject<number>;
  sprayBurstRef: React.MutableRefObject<number>;
  fizzPressure: number;
  webglSupported: boolean;
  reducedMotion: boolean;
  onTabToggle: () => void;
}

export function StudioLabCanvas({
  flavor,
  isOpen,
  shakePulseRef,
  sprayBurstRef,
  fizzPressure,
  webglSupported,
  reducedMotion,
  onTabToggle,
}: StudioLabCanvasProps) {
  const [contextLost, setContextLost] = useState(false);

  if (!webglSupported || contextLost) {
    return <StaticCanFallback flavor={flavor} label="360° Can Studio 2D view" />;
  }

  return (
    <WebGLBoundary fallback={<StaticCanFallback flavor={flavor} label="360° Can Studio 2D view" />}>
      <div className="w-full h-full cursor-grab active:cursor-grabbing">
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [0, 0.42, 7.1], fov: 36 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener('webglcontextlost', (e) => {
              e.preventDefault();
              setContextLost(true);
            });
          }}
        >
          <StudioLabScene
            flavor={flavor}
            isOpen={isOpen}
            shakePulseRef={shakePulseRef}
            sprayBurstRef={sprayBurstRef}
            fizzPressure={fizzPressure}
            reducedMotion={reducedMotion}
            onTabToggle={onTabToggle}
          />
        </Canvas>
      </div>
    </WebGLBoundary>
  );
}
