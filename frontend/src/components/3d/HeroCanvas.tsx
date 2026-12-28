import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import type { BeverageProduct } from '../../types/beverage';
import { BeverageCanMesh } from './BeverageCanMesh';
import {
  LiquidSurfaceScene,
  type FloodStateRef,
  type SplashEventState,
} from './LiquidSurfaceScene';
import { LiquidWaveSimulation } from './wavePhysics';
import { StaticCanFallback, WebGLBoundary } from './WebGLBoundary';

interface HeroSceneContentProps {
  flavor: BeverageProduct;
  pendingFlavor: BeverageProduct | null;
  switchVersion: number;
  reducedMotion: boolean;
  onCommitFlavor: () => void;
  onSubmergedChange: (submerged: boolean) => void;
  onSplashImpact?: () => void;
  onTabPop?: () => void;
}

function HeroSceneContent({
  flavor,
  pendingFlavor,
  switchVersion,
  reducedMotion,
  onCommitFlavor,
  onSubmergedChange,
  onSplashImpact,
  onTabPop,
}: HeroSceneContentProps) {
  const canGroupRef = useRef<THREE.Group>(null);
  const wetFilmRef = useRef(0);
  const waveSim = useMemo(() => new LiquidWaveSimulation(96, 18), []);

  const splashEventRef = useRef<SplashEventState>({ age: 10, intensity: 0, centerX: 0 });
  const floodRef = useRef<FloodStateRef>({
    level: -1,
    phase: 'idle',
    progress: 0,
    incoming: null,
  });
  const propModeRef = useRef<'float' | 'exit-up' | 'rain-in'>('float');

  // Can vertical spring physics state
  const canYRef = useRef(4.8);
  const canVyRef = useRef(0);
  const canTiltRef = useRef(-0.24);
  const dropActiveRef = useRef(true);
  const impactDoneRef = useRef(false);
  const dropAgeRef = useRef(0);

  // Interactive spin + vertical grab-and-dunk state
  const dragSpinRef = useRef(0);
  const dragVelRef = useRef(0);
  const dragOffsetYRef = useRef(0);
  const isDraggingRef = useRef(false);
  const lastXRef = useRef(0);
  const lastYRef = useRef(0);
  const lastSubmergedRef = useRef(false);
  const shakeTimerRef = useRef(0);
  const commitFiredRef = useRef(false);
  const lastSwitchRef = useRef(0);
  const [opened, setOpened] = useState(false);

  const { size, camera } = useThree();

  useEffect(() => {
    return () => {
      waveSim.dispose();
    };
  }, [waveSim]);

  // Adapt camera framing cleanly across mobile portrait, tablet, and widescreen desktop
  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    if (aspect < 0.72) {
      camera.position.set(0, 0.12, 9.6);
    } else if (aspect < 1.15) {
      camera.position.set(0, 0.2, 7.4);
    } else {
      camera.position.set(0, 0.25, 6.2);
    }
    camera.updateProjectionMatrix();
  }, [size.width, size.height, camera]);

  // Initial dramatic entrance drop on first mount
  useEffect(() => {
    if (reducedMotion) {
      canYRef.current = -0.22;
      canTiltRef.current = -0.08;
      dropActiveRef.current = false;
      impactDoneRef.current = true;
      return;
    }
    canYRef.current = 4.9;
    canVyRef.current = -1.6;
    canTiltRef.current = -0.22;
    dropActiveRef.current = true;
    impactDoneRef.current = false;
    dropAgeRef.current = 0;
  }, [reducedMotion]);

  // Trigger real 3D rising-liquid flood transition whenever a new flavor is requested!
  useEffect(() => {
    if (switchVersion === lastSwitchRef.current) return;
    lastSwitchRef.current = switchVersion;

    if (reducedMotion || !pendingFlavor) {
      onCommitFlavor();
      setOpened(false);
      return;
    }

    floodRef.current = {
      level: 0.04,
      phase: 'rising',
      progress: 0,
      incoming: pendingFlavor,
    };
    propModeRef.current = 'exit-up';
    commitFiredRef.current = false;
    setOpened(false);
    // Keep old liquid calmly submerged while the NEW flavor's liquid wall swallows it cleanly!
    waveSim.splash(0, 2.2, 0.06, 0.25);
  }, [switchVersion, pendingFlavor, reducedMotion, onCommitFlavor, waveSim]);

  const setHeaderSubmerged = (val: boolean) => {
    if (lastSubmergedRef.current !== val) {
      lastSubmergedRef.current = val;
      onSubmergedChange(val);
    }
  };

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.045);
    const t = reducedMotion ? 0 : state.clock.elapsedTime;

    // 1. Advance 4-phase rising liquid flood state machine (exact match to reference video!)
    const flood = floodRef.current;
    if (flood.phase === 'rising') {
      flood.progress += dt;
      // Slightly fuller lush timing matching original video rhythm
      const p = Math.min(1, flood.progress / 0.52);
      const eased = 1 - Math.pow(1 - p, 2.5);
      flood.level = eased;
      setHeaderSubmerged(flood.level > 0.78);

      if (p >= 1) {
        flood.phase = 'full';
        flood.progress = 0;
        if (!commitFiredRef.current) {
          commitFiredRef.current = true;
          onCommitFlavor();
          // Stage new can high above viewport facing forward, ready for dramatic tilted plunge!
          canYRef.current = 5.4;
          canVyRef.current = -1.2;
          canTiltRef.current = -0.22;
          dragSpinRef.current = 0;
          dragVelRef.current = 0;
          dragOffsetYRef.current = 0;
          wetFilmRef.current = 0;
          dropActiveRef.current = false;
          impactDoneRef.current = false;
          dropAgeRef.current = 0;
        }
      }
    } else if (flood.phase === 'full') {
      flood.progress += dt;
      flood.level = 1.02;
      setHeaderSubmerged(true);
      if (flood.progress >= 0.36) {
        flood.phase = 'draining';
        flood.progress = 0;
        propModeRef.current = 'rain-in';
      }
    } else if (flood.phase === 'draining') {
      flood.progress += dt;
      const p = Math.min(1, flood.progress / 0.58);
      // Smooth weighted drain down to resting waterline (~0.36 level)
      const eased = 1 - Math.pow(p, 1.75);
      flood.level = eased;
      setHeaderSubmerged(flood.level > 0.78);

      // Release tilted can plunge right as waterline crosses midpoint (00:00.250, 00:02.250, 00:04.500!)
      if (p >= 0.35 && !dropActiveRef.current && !impactDoneRef.current) {
        dropActiveRef.current = true;
        dropAgeRef.current = 0;
      }

      if (p >= 1) {
        flood.phase = 'idle';
        flood.level = -1;
        flood.incoming = null;
        setHeaderSubmerged(false);
        // Settle props onto live wave tank after rain-in finishes
        window.setTimeout(() => {
          if (floodRef.current.phase === 'idle') {
            propModeRef.current = 'float';
          }
        }, 700);
      }
    }

    // 2. Can physics: Gravity plunge -> Deep 88% underwater sink -> Elastic buoyancy rebound!
    if (reducedMotion) {
      canYRef.current = -0.22;
      canTiltRef.current = -0.08;
    } else if (dropActiveRef.current && !impactDoneRef.current) {
      dropAgeRef.current += dt;
      canVyRef.current -= 24.5 * dt; // Crisp heavy fall acceleration
      canYRef.current += canVyRef.current * dt;
      canTiltRef.current = THREE.MathUtils.lerp(canTiltRef.current, -0.18, 1 - Math.exp(-dt * 5));

      // Waterline crossing! Fire massive real crater + splash wings + spray + vortex plumes!
      if (canYRef.current <= -0.12) {
        impactDoneRef.current = true;
        dropActiveRef.current = false;
        waveSim.triggerCanPlunge(0, 1.15);
        splashEventRef.current = { age: 0, intensity: 1.08, centerX: 0 };
        wetFilmRef.current = 1.0; // Coat upper sleeve in draining wet film
        canVyRef.current = -7.8; // Punch deep down (~88% submerged, matching 00:00.750!)
        onSplashImpact?.();
      }
    } else if (!isDraggingRef.current) {
      const waveY = waveSim.sampleHeight(0);
      const waveSlope = waveSim.sampleSlope(0);
      const idleBob = Math.sin(t * 1.45) * 0.05;
      const targetY = -0.24 + waveY * 0.54 + idleBob;

      // Buoyant spring (underdamped so can shoots UP past resting waterline then settles!)
      const stiffness = 21.0;
      const damping = 3.25;
      const force = (targetY - canYRef.current) * stiffness - canVyRef.current * damping;
      canVyRef.current += force * dt;
      canYRef.current += canVyRef.current * dt;
      canYRef.current = Math.max(-1.62, canYRef.current);

      const targetTilt = -0.095 + waveSlope * 0.28 + Math.sin(t * 1.05) * 0.025;
      canTiltRef.current = THREE.MathUtils.lerp(
        canTiltRef.current,
        targetTilt,
        1 - Math.exp(-dt * 6.5)
      );
    }

    // Drain wet clinging liquid film downward off the can sleeve after plunge rebound
    if (wetFilmRef.current > 0) {
      wetFilmRef.current = Math.max(0, wetFilmRef.current - dt * 0.85);
    }

    // Optional shake impulse (double click)
    let shakeX = 0;
    if (shakeTimerRef.current > 0) {
      shakeTimerRef.current = Math.max(0, shakeTimerRef.current - dt);
      shakeX = Math.sin(t * 54) * 0.14 * (shakeTimerRef.current / 0.45);
    }

    // Smooth spin inertia & subtle pointer parallax
    const px = reducedMotion ? 0 : state.pointer.x;
    const py = reducedMotion ? 0 : state.pointer.y;
    if (!isDraggingRef.current) {
      dragVelRef.current *= Math.pow(0.06, dt);
      dragSpinRef.current += dragVelRef.current * dt * 5.0;
    }

    if (canGroupRef.current) {
      canGroupRef.current.position.set(
        THREE.MathUtils.lerp(
          canGroupRef.current.position.x,
          px * 0.18 + shakeX,
          1 - Math.exp(-dt * 8)
        ),
        canYRef.current + dragOffsetYRef.current,
        0
      );
      canGroupRef.current.rotation.set(
        THREE.MathUtils.lerp(canGroupRef.current.rotation.x, -py * 0.1 + 0.06, 1 - Math.exp(-dt * 7)),
        dragSpinRef.current + px * 0.18,
        canTiltRef.current
      );
    }
  });

  // Interactive 360° spin (horizontal drag) AND real grab-and-dunk (vertical drag)!
  const handlePointerDown = (e: { stopPropagation: () => void; clientX: number; clientY: number }) => {
    e.stopPropagation();
    isDraggingRef.current = true;
    lastXRef.current = e.clientX;
    lastYRef.current = e.clientY;
    dragVelRef.current = 0;
    let lastDunkSplash = 0;

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - lastXRef.current;
      const dy = ev.clientY - lastYRef.current;
      lastXRef.current = ev.clientX;
      lastYRef.current = ev.clientY;

      dragSpinRef.current += dx * 0.012;
      dragVelRef.current = dx * 0.018;

      // Vertical drag pushes the can into/out of the liquid tank
      dragOffsetYRef.current = Math.max(-1.45, Math.min(0.95, dragOffsetYRef.current - dy * 0.008));

      const now = performance.now();
      if (Math.abs(dy) > 3 && now - lastDunkSplash > 95) {
        lastDunkSplash = now;
        const impulse = dy > 0 ? -0.18 : 0.14;
        waveSim.splash(0, 1.25, impulse, 0.52);
        if (dy > 8 && dragOffsetYRef.current < -0.25) {
          splashEventRef.current = { age: 0, intensity: 0.58, centerX: 0 };
          wetFilmRef.current = 0.85;
        }
      }
    };

    const onUp = () => {
      isDraggingRef.current = false;
      const releaseOffset = dragOffsetYRef.current;
      if (Math.abs(releaseOffset) > 0.15) {
        canYRef.current += releaseOffset;
        canVyRef.current = -releaseOffset * 2.4;
        if (releaseOffset > 0.35) {
          // Dropped from above! Fire a splash!
          waveSim.triggerCanPlunge(0, 0.82);
          splashEventRef.current = { age: 0, intensity: 0.78, centerX: 0 };
          wetFilmRef.current = 0.9;
          onSplashImpact?.();
        }
      }
      dragOffsetYRef.current = 0;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return (
    <>
      <ambientLight intensity={0.82} />
      <directionalLight position={[4, 6, 5]} intensity={1.75} castShadow />
      <directionalLight position={[-5, 2, 3]} intensity={0.9} color={flavor.palette.liquidCrest} />
      <pointLight position={[0, -1.2, 2.2]} intensity={1.2} color={flavor.palette.liquidTop} distance={8} />

      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={2.8} position={[0, 3, 6]} rotation={[0, 0, 0]} scale={[14, 10, 1]} color="#FFFFFF" />
        <Lightformer form="rect" intensity={3.2} position={[5, 4, 4]} rotation={[0, -0.6, 0]} scale={[5, 9, 1]} color="#FFFFFF" />
        <Lightformer form="rect" intensity={2.4} position={[-5, 3, 3]} rotation={[0, 0.7, 0]} scale={[4, 8, 1]} color="#FFF9EE" />
        <Lightformer form="ring" intensity={1.5} position={[0, 7, 0]} rotation={[Math.PI / 2, 0, 0]} scale={10} color="#FFFFFF" />
        <Lightformer form="rect" intensity={1.2} position={[0, -3, 4]} rotation={[-0.5, 0, 0]} scale={[12, 3, 1]} color={flavor.palette.liquidCrest} />
      </Environment>

      {/* Main Hero 3D Can */}
      <group
        ref={canGroupRef}
        position={[0, 4.9, 0]}
        onPointerDown={handlePointerDown}
        onDoubleClick={(e) => {
          e.stopPropagation();
          shakeTimerRef.current = 0.45;
          waveSim.triggerCanPlunge(0, 0.92);
          splashEventRef.current = { age: 0, intensity: 0.92, centerX: 0 };
          wetFilmRef.current = 0.95;
          onSplashImpact?.();
        }}
      >
        <BeverageCanMesh
          flavor={flavor}
          scale={1.06}
          wetFilmRef={wetFilmRef}
          openProgress={opened ? 1 : 0}
          onTabClick={() => {
            setOpened((prev) => !prev);
            onTabPop?.();
          }}
        />
      </group>

      {/* Coupled 1D spring-wave cutaway liquid tank + 3D splash wings + vortex foam + rising flood wave */}
      <LiquidSurfaceScene
        flavor={flavor}
        waveSim={waveSim}
        splashEventRef={splashEventRef}
        floodRef={floodRef}
        propModeRef={propModeRef}
        reducedMotion={reducedMotion}
      />
    </>
  );
}

interface HeroCanvasProps {
  flavor: BeverageProduct;
  pendingFlavor: BeverageProduct | null;
  switchVersion: number;
  webglSupported: boolean;
  reducedMotion: boolean;
  onCommitFlavor: () => void;
  onSubmergedChange: (submerged: boolean) => void;
  onSplashImpact?: () => void;
  onTabPop?: () => void;
}

export function HeroCanvas({
  flavor,
  pendingFlavor,
  switchVersion,
  webglSupported,
  reducedMotion,
  onCommitFlavor,
  onSubmergedChange,
  onSplashImpact,
  onTabPop,
}: HeroCanvasProps) {
  const [contextLost, setContextLost] = useState(false);

  if (!webglSupported || contextLost) {
    return <StaticCanFallback flavor={flavor} label="Interactive 2D preview" />;
  }

  return (
    <WebGLBoundary fallback={<StaticCanFallback flavor={flavor} label="Interactive 2D preview" />}>
      <div className="w-full h-full cursor-grab active:cursor-grabbing touch-pan-y">
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [0, 0.25, 6.2], fov: 38 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener('webglcontextlost', (e) => {
              e.preventDefault();
              setContextLost(true);
            });
          }}
        >
          <HeroSceneContent
            flavor={flavor}
            pendingFlavor={pendingFlavor}
            switchVersion={switchVersion}
            reducedMotion={reducedMotion}
            onCommitFlavor={onCommitFlavor}
            onSubmergedChange={onSubmergedChange}
            onSplashImpact={onSplashImpact}
            onTabPop={onTabPop}
          />
        </Canvas>
      </div>
    </WebGLBoundary>
  );
}
