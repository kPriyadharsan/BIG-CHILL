import { useEffect, useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { BeverageProduct } from '../../types/beverage';
import {
  getBrushedLidTexture,
  getCanWrapTexture,
  getCondensationBumpMap,
  getCondensationRoughnessMap,
} from './canTextures';

interface BeverageCanMeshProps {
  flavor: BeverageProduct;
  openProgress?: number; // 0 = closed, 1 = popped open
  wetFilmRef?: React.MutableRefObject<number>; // 0 = dry, 1 = dripping liquid sheet right after plunge
  onTabClick?: () => void;
  showDroplets?: boolean;
  scale?: number;
}

/**
 * Precision sleek 330 ml aluminum beverage can built with LatheGeometry,
 * separate metallic shoulders/chimes, recessed aperture, animated pull-tab,
 * procedural condensation droplets, wet plunge film, and high-DPI canvas wrap label.
 */
export function BeverageCanMesh({
  flavor,
  openProgress = 0,
  wetFilmRef,
  onTabClick,
  showDroplets = true,
  scale = 1,
}: BeverageCanMeshProps) {
  const tabGroupRef = useRef<THREE.Group>(null);
  const flapRef = useRef<THREE.Mesh>(null);
  const dropletsRef = useRef<THREE.InstancedMesh>(null);
  const wetBandRef = useRef<THREE.Mesh>(null);
  const currentOpen = useRef(0);

  const labelTex = useMemo(() => getCanWrapTexture(flavor), [flavor]);
  const bumpMap = useMemo(() => getCondensationBumpMap(), []);
  const roughMap = useMemo(() => getCondensationRoughnessMap(), []);
  const lidTex = useMemo(() => getBrushedLidTexture(), []);

  // Body sleeve cylinder mapped cleanly so front art faces +Z
  const { bodyGeo, shoulderGeo, bottomChimeGeo, topLipGeo, tabGeo, dropletMatrices } = useMemo(() => {
    const r = 0.56;
    const h = 2.18;

    // Straight cylindrical sleeve — u=0.5 faces -Z in Three.js, so rotateY(PI) puts front label at +Z!
    const bGeo = new THREE.CylinderGeometry(r, r, h, 56, 1, true);
    bGeo.rotateY(Math.PI);

    // Tapered metallic top neck shoulder
    const sPoints: THREE.Vector2[] = [
      new THREE.Vector2(r, 1.08),
      new THREE.Vector2(r * 0.99, 1.15),
      new THREE.Vector2(r * 0.92, 1.28),
      new THREE.Vector2(r * 0.84, 1.38),
      new THREE.Vector2(r * 0.80, 1.42),
      new THREE.Vector2(r * 0.835, 1.455),
      new THREE.Vector2(r * 0.77, 1.465),
      new THREE.Vector2(r * 0.745, 1.40),
    ];
    const sGeo = new THREE.LatheGeometry(sPoints, 56);

    // Rolled bottom chime tapering into recessed dome
    const bcPoints: THREE.Vector2[] = [
      new THREE.Vector2(r, -1.08),
      new THREE.Vector2(r * 0.985, -1.16),
      new THREE.Vector2(r * 0.89, -1.28),
      new THREE.Vector2(r * 0.82, -1.34),
      new THREE.Vector2(r * 0.74, -1.34),
      new THREE.Vector2(r * 0.65, -1.24),
      new THREE.Vector2(0.0, -1.19),
    ];
    const bcGeo = new THREE.LatheGeometry(bcPoints, 56);

    // Crisp double-seam top rim torus
    const lipGeo = new THREE.TorusGeometry(r * 0.8, 0.032, 16, 56);
    lipGeo.rotateX(Math.PI / 2);

    // Pull tab extruded loop
    const shape = new THREE.Shape();
    shape.moveTo(-0.085, -0.05);
    shape.lineTo(0.085, -0.05);
    shape.quadraticCurveTo(0.115, 0.14, 0.075, 0.25);
    shape.quadraticCurveTo(0, 0.30, -0.075, 0.25);
    shape.quadraticCurveTo(-0.115, 0.14, -0.085, -0.05);

    const hole = new THREE.Path();
    hole.absellipse(0, 0.155, 0.048, 0.068, 0, Math.PI * 2, false, 0);
    shape.holes.push(hole);

    const tGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    });
    tGeo.rotateX(Math.PI / 2);

    // Fine glistening 3D condensation water beads around upper body
    const matrices: THREE.Matrix4[] = [];
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 96; i++) {
      const theta = ((i * 2.39996) % (Math.PI * 2));
      const yy = -0.92 + ((i * 0.0618 * 2.2) % 1.88);
      const sx = 0.008 + (i % 5) * 0.0032;
      dummy.position.set(Math.sin(theta) * (r + 0.001), yy, Math.cos(theta) * (r + 0.001));
      dummy.lookAt(Math.sin(theta) * 2, yy, Math.cos(theta) * 2);
      dummy.scale.set(sx, sx * 1.28, sx * 0.42);
      dummy.updateMatrix();
      matrices.push(dummy.matrix.clone());
    }

    return {
      bodyGeo: bGeo,
      shoulderGeo: sGeo,
      bottomChimeGeo: bcGeo,
      topLipGeo: lipGeo,
      tabGeo: tGeo,
      dropletMatrices: matrices,
    };
  }, []);

  useEffect(() => {
    if (!dropletsRef.current) return;
    dropletMatrices.forEach((m, idx) => dropletsRef.current!.setMatrixAt(idx, m));
    dropletsRef.current.instanceMatrix.needsUpdate = true;
  }, [dropletMatrices]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    currentOpen.current = THREE.MathUtils.lerp(currentOpen.current, openProgress, 1 - Math.exp(-dt * 12));
    if (tabGroupRef.current) {
      // Hinge pull-tab upward crisply on open
      tabGroupRef.current.rotation.x = -currentOpen.current * 0.62;
    }
    if (flapRef.current) {
      // Depress score flap downward into can
      flapRef.current.rotation.x = currentOpen.current * 1.05;
      flapRef.current.position.y = 1.402 - currentOpen.current * 0.035;
    }
    if (wetBandRef.current) {
      const wet = wetFilmRef ? Math.max(0, Math.min(1, wetFilmRef.current)) : 0;
      wetBandRef.current.visible = wet > 0.015;
      if (wetBandRef.current.visible) {
        wetBandRef.current.scale.set(1, 0.35 + wet * 0.68, 1);
        wetBandRef.current.position.y = -0.35 + (wet - 0.5) * 1.15;
        const mat = wetBandRef.current.material as THREE.MeshPhysicalMaterial;
        mat.opacity = Math.min(0.84, wet * 0.88);
        mat.color.set(flavor.palette.liquidTop);
      }
    }
  });

  const handleLidClick = (e: ThreeEvent<MouseEvent>) => {
    if (!onTabClick) return;
    e.stopPropagation();
    onTabClick();
  };

  return (
    <group scale={scale}>
      {/* Main printed & condensation-coated sleeve */}
      <mesh geometry={bodyGeo} castShadow receiveShadow>
        <meshPhysicalMaterial
          map={labelTex}
          metalness={0.28}
          roughness={0.44}
          roughnessMap={roughMap}
          bumpMap={bumpMap}
          bumpScale={0.012}
          clearcoat={0.68}
          clearcoatRoughness={0.14}
          envMapIntensity={1.15}
        />
      </mesh>

      {/* Top brushed aluminum shoulder */}
      <mesh geometry={shoulderGeo} castShadow receiveShadow onClick={handleLidClick}>
        <meshStandardMaterial
          color="#EDF1F6"
          metalness={0.88}
          roughness={0.2}
          envMapIntensity={1.35}
        />
      </mesh>

      {/* Top double seam rim */}
      <mesh geometry={topLipGeo} position={[0, 1.45, 0]} onClick={handleLidClick}>
        <meshStandardMaterial color="#F6F8FB" metalness={0.92} roughness={0.15} envMapIntensity={1.45} />
      </mesh>

      {/* Bottom metallic chime */}
      <mesh geometry={bottomChimeGeo} castShadow receiveShadow>
        <meshStandardMaterial color="#DCE2EB" metalness={0.88} roughness={0.24} envMapIntensity={1.2} />
      </mesh>

      {/* Flat recessed top lid */}
      <mesh position={[0, 1.402, 0]} rotation={[-Math.PI / 2, 0, 0]} onClick={handleLidClick}>
        <circleGeometry args={[0.425, 48]} />
        <meshStandardMaterial
          map={lidTex}
          color="#ECEFF5"
          metalness={0.88}
          roughness={0.22}
          envMapIntensity={1.3}
        />
      </mesh>

      {/* Dark recessed pour opening underneath score flap */}
      <mesh position={[0, 1.404, 0.16]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.095, 24]} />
        <meshStandardMaterial color="#181214" roughness={0.9} metalness={0.1} />
      </mesh>

      {/* Depressible score flap */}
      <mesh
        ref={flapRef}
        position={[0, 1.402, 0.16]}
        rotation={[0, 0, 0]}
        onClick={handleLidClick}
      >
        <cylinderGeometry args={[0.092, 0.092, 0.014, 24]} />
        <meshStandardMaterial color="#CFD6E0" metalness={0.9} roughness={0.22} />
      </mesh>

      {/* Center rivet pin */}
      <mesh position={[0, 1.416, 0]} onClick={handleLidClick}>
        <cylinderGeometry args={[0.032, 0.032, 0.022, 18]} />
        <meshStandardMaterial color="#B1BAC7" metalness={0.92} roughness={0.22} />
      </mesh>

      {/* Animated pull-tab group hinged around center rivet */}
      <group
        ref={tabGroupRef}
        position={[0, 1.425, 0]}
        onClick={handleLidClick}
      >
        <mesh geometry={tabGeo} position={[0, 0.012, -0.05]}>
          <meshStandardMaterial
            color="#F2F5FA"
            metalness={0.92}
            roughness={0.16}
            envMapIntensity={1.45}
          />
        </mesh>
      </group>

      {/* Draining wet liquid film sleeve clinging briefly to can right after plunge rebound */}
      <mesh ref={wetBandRef} visible={false} renderOrder={2}>
        <cylinderGeometry args={[0.574, 0.574, 1.38, 48, 1, true]} />
        <meshPhysicalMaterial
          color={flavor.palette.liquidTop}
          transparent
          opacity={0.5}
          roughness={0.05}
          metalness={0.02}
          clearcoat={1}
          clearcoatRoughness={0.04}
          depthWrite={false}
        />
      </mesh>

      {/* Subtle fine 3D glistening condensation beads */}
      {showDroplets && (
        <instancedMesh ref={dropletsRef} args={[undefined, undefined, dropletMatrices.length]}>
          <sphereGeometry args={[1, 8, 8]} />
          <meshPhysicalMaterial
            color="#FFFFFF"
            transparent
            opacity={0.44}
            roughness={0.04}
            metalness={0.0}
            clearcoat={1}
            envMapIntensity={2.0}
          />
        </instancedMesh>
      )}
    </group>
  );
}
