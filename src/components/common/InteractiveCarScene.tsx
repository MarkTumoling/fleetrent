import { Suspense, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, OrbitControls, RoundedBox } from "@react-three/drei";
import * as THREE from "three";

function Wheel({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0.43, z]} rotation={[0, 0, Math.PI / 2]}>
      <mesh castShadow>
        <cylinderGeometry args={[0.34, 0.34, 0.22, 32]} />
        <meshStandardMaterial color="#101722" roughness={0.82} metalness={0.12} />
      </mesh>
      <mesh position={[0, 0.116, 0]}>
        <cylinderGeometry args={[0.19, 0.19, 0.018, 32]} />
        <meshStandardMaterial color="#8fa7bf" metalness={0.88} roughness={0.24} />
      </mesh>
      <mesh position={[0, 0.128, 0]}>
        <cylinderGeometry args={[0.075, 0.075, 0.02, 24]} />
        <meshStandardMaterial color="#263b55" metalness={0.7} roughness={0.3} />
      </mesh>
    </group>
  );
}

function ConceptCar() {
  const car = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (car.current) car.current.rotation.y += delta * 0.12;
  });

  return (
    <group ref={car} rotation={[0, -0.45, 0]} position={[0, -0.05, 0]}>
      <RoundedBox args={[3.15, 0.48, 1.38]} radius={0.16} smoothness={5} position={[0, 0.72, 0]} castShadow receiveShadow>
        <meshPhysicalMaterial color="#d9e7f5" metalness={0.78} roughness={0.2} clearcoat={1} clearcoatRoughness={0.12} />
      </RoundedBox>
      <RoundedBox args={[1.55, 0.64, 1.12]} radius={0.2} smoothness={6} position={[-0.22, 1.19, 0]} castShadow>
        <meshPhysicalMaterial color="#152a43" metalness={0.68} roughness={0.22} clearcoat={0.9} />
      </RoundedBox>
      <RoundedBox args={[1.15, 0.08, 1.08]} radius={0.06} smoothness={4} position={[-0.2, 1.54, 0]} castShadow>
        <meshStandardMaterial color="#b9cde0" metalness={0.72} roughness={0.2} />
      </RoundedBox>
      <RoundedBox args={[0.68, 0.24, 1.34]} radius={0.08} smoothness={4} position={[1.12, 0.79, 0]} castShadow>
        <meshStandardMaterial color="#d9e7f5" metalness={0.72} roughness={0.2} />
      </RoundedBox>
      <RoundedBox args={[0.48, 0.2, 1.34]} radius={0.07} smoothness={4} position={[-1.28, 0.76, 0]} castShadow>
        <meshStandardMaterial color="#b7cce0" metalness={0.72} roughness={0.22} />
      </RoundedBox>
      {[-0.94, 0.98].map((x) => (
        <group key={x}>
          <Wheel x={x} z={-0.68} />
          <Wheel x={x} z={0.68} />
        </group>
      ))}
      {[-0.43, 0.43].map((z) => (
        <mesh key={z} position={[1.48, 0.83, z]}>
          <boxGeometry args={[0.045, 0.11, 0.22]} />
          <meshStandardMaterial color="#8ceaff" emissive="#28bfff" emissiveIntensity={2.2} />
        </mesh>
      ))}
      {[-0.43, 0.43].map((z) => (
        <mesh key={z} position={[-1.53, 0.84, z]}>
          <boxGeometry args={[0.045, 0.1, 0.22]} />
          <meshStandardMaterial color="#ff4c67" emissive="#ff2448" emissiveIntensity={1.2} />
        </mesh>
      ))}
      <mesh position={[0, 0.52, 0]}>
        <boxGeometry args={[2.9, 0.12, 1.18]} />
        <meshStandardMaterial color="#17283d" metalness={0.55} roughness={0.35} />
      </mesh>
    </group>
  );
}

function Scene() {
  return (
    <>
      <color attach="background" args={["#091321"]} />
      <ambientLight intensity={1.15} />
      <directionalLight position={[4, 7, 5]} intensity={2.2} castShadow />
      <pointLight position={[-4, 2, -3]} color="#168dff" intensity={28} distance={9} />
      <pointLight position={[3, 2, 3]} color="#70e2ff" intensity={18} distance={8} />
      <ConceptCar />
      <ContactShadows position={[0, 0.02, 0]} opacity={0.48} scale={7} blur={2.6} far={3} />
      <OrbitControls enablePan={false} enableZoom={false} enableDamping dampingFactor={0.07} autoRotate autoRotateSpeed={0.45} minPolarAngle={Math.PI / 3.2} maxPolarAngle={Math.PI / 2.05} />
    </>
  );
}

export function InteractiveCarScene() {
  return (
    <div className="fr-3d-canvas" role="img" aria-label="Interactive three-dimensional concept car. Drag to rotate the vehicle.">
      <Canvas shadows dpr={[1, 1.6]} camera={{ position: [4.6, 2.6, 5.4], fov: 34 }}>
        <Suspense fallback={null}>
          <Scene />
        </Suspense>
      </Canvas>
      <div className="fr-3d-hint"><span className="fr-3d-hint__dot" /> DRAG TO EXPLORE <span>·</span> AUTO ROTATION</div>
    </div>
  );
}
