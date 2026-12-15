import { Suspense, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Bounds, Center, ContactShadows, OrbitControls, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { useRef } from "react";

function ContinuousRotation({ children }: { children: React.ReactNode }) {
  const group = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (group.current) {
      group.current.rotation.y += delta * 0.22;
    }
  });

  return <group ref={group}>{children}</group>;
}

function SportSedan() {
  const { scene } = useGLTF("/models/sport-sedan.glb");
  const zoomGroup = useRef<THREE.Group>(null);
  const targetScale = useRef(1);

  useFrame((_, delta) => {
    if (zoomGroup.current) {
      const next = THREE.MathUtils.damp(zoomGroup.current.scale.x, targetScale.current, 5, delta);
      zoomGroup.current.scale.setScalar(next);
    }
  });
  const model = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });
    return clone;
  }, [scene]);

  return (
    <Bounds fit clip observe margin={1.05}>
      <Center top>
        <group
          ref={zoomGroup}
          onPointerOver={() => { targetScale.current = 1.12; }}
          onPointerOut={() => { targetScale.current = 1; }}
        >
          <ContinuousRotation><primitive object={model} /></ContinuousRotation>
        </group>
      </Center>
    </Bounds>
  );
}

useGLTF.preload("/models/sport-sedan.glb");

function Scene() {
  return (
    <>
      <color attach="background" args={["#091321"]} />
      <ambientLight intensity={1.35} />
      <directionalLight position={[4, 7, 5]} intensity={2.4} castShadow />
      <pointLight position={[-4, 2, -3]} color="#168dff" intensity={28} distance={9} />
      <pointLight position={[3, 2, 3]} color="#70e2ff" intensity={18} distance={8} />
      <SportSedan />
      <ContactShadows position={[0, 0.015, 0]} opacity={0.48} scale={8} blur={2.6} far={3} />
      <OrbitControls makeDefault enablePan={false} enableZoom={false} enableDamping dampingFactor={0.07} autoRotate={false} minPolarAngle={Math.PI / 3.2} maxPolarAngle={Math.PI / 2.05} />
    </>
  );
}

export function InteractiveCarScene() {
  return (
    <div className="fr-3d-canvas" role="img" aria-label="Interactive three-dimensional sport sedan. Drag to rotate the vehicle.">
      <Canvas shadows dpr={[1, 1.6]} camera={{ position: [6, 3.4, 7], fov: 35 }}>
        <Suspense fallback={null}>
          <Scene />
        </Suspense>
      </Canvas>
      <div className="fr-3d-hint"><span className="fr-3d-hint__dot" /> DRAG TO EXPLORE <span>·</span> AUTO ROTATION</div>
    </div>
  );
}
