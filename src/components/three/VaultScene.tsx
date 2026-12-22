import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function FloatGroup({
  children,
  speed = 1,
  floatIntensity = 1,
  rotationIntensity = 0.3,
  phase = 0,
}: {
  children: ReactNode;
  speed?: number;
  floatIntensity?: number;
  rotationIntensity?: number;
  phase?: number;
}) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime * speed + phase;
    ref.current.position.y = Math.sin(t) * 0.14 * floatIntensity;
    ref.current.rotation.x = Math.sin(t * 0.72) * 0.07 * rotationIntensity;
    ref.current.rotation.z = Math.cos(t * 0.65) * 0.05 * rotationIntensity;
  });
  return <group ref={ref}>{children}</group>;
}

function CameraRig() {
  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;
    const targetX = state.pointer.x * 0.55 + Math.sin(time * 0.2) * 0.08;
    const targetY = state.pointer.y * 0.32 + Math.cos(time * 0.24) * 0.06;
    state.camera.position.x = THREE.MathUtils.damp(state.camera.position.x, targetX, 2.2, delta);
    state.camera.position.y = THREE.MathUtils.damp(state.camera.position.y, 0.1 + targetY, 2.2, delta);
    state.camera.lookAt(0, 0, 0);
  });
  return null;
}

function VaultCore() {
  const coreRef = useRef<THREE.Group>(null);
  const outerRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (coreRef.current) {
      coreRef.current.rotation.y += delta * 0.18;
      coreRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.22) * 0.12;
    }
    if (outerRef.current) {
      outerRef.current.rotation.y -= delta * 0.09;
      outerRef.current.rotation.z += delta * 0.04;
    }
  });

  return (
    <group>
      <FloatGroup speed={0.9} floatIntensity={0.8} rotationIntensity={0.5}>
        <group ref={coreRef}>
          <mesh>
            <icosahedronGeometry args={[1.25, 0]} />
            <meshStandardMaterial color="#2A2F36" metalness={0.9} roughness={0.18} emissive="#9CA3AF" emissiveIntensity={0.08} flatShading />
          </mesh>
          <mesh scale={1.005}>
            <icosahedronGeometry args={[1.25, 0]} />
            <meshBasicMaterial color="#F3F4F6" wireframe transparent opacity={0.55} toneMapped={false} />
          </mesh>
          <mesh scale={0.72}>
            <octahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color="#111318" metalness={0.85} roughness={0.22} emissive="#D1D5DB" emissiveIntensity={0.12} />
          </mesh>
          <mesh scale={0.725}>
            <octahedronGeometry args={[1, 0]} />
            <meshBasicMaterial color="#D1D5DB" wireframe transparent opacity={0.7} toneMapped={false} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[1.75, 0.012, 10, 120]} />
            <meshBasicMaterial color="#D1D5DB" transparent opacity={0.55} toneMapped={false} />
          </mesh>
          <mesh rotation={[Math.PI / 2.35, 0.55, 0]}>
            <torusGeometry args={[2.05, 0.008, 10, 120]} />
            <meshBasicMaterial color="#9CA3AF" transparent opacity={0.35} toneMapped={false} />
          </mesh>
        </group>
      </FloatGroup>

      <group ref={outerRef}>
        {[
          { pos: [2.45, 0.75, 0.4], rot: [0.4, 0.6, 0.2], scale: 0.34 },
          { pos: [-2.35, -0.55, 0.8], rot: [0.8, -0.4, 0.5], scale: 0.28 },
          { pos: [0.9, -1.8, -1.2], rot: [0.2, 0.9, 0.1], scale: 0.24 },
          { pos: [-1.1, 1.75, -0.9], rot: [0.5, 0.2, 0.8], scale: 0.26 },
          { pos: [2.0, -1.1, -1.4], rot: [0.3, 0.3, 0.3], scale: 0.2 },
        ].map((item, i) => (
          <FloatGroup key={i} speed={0.8 + i * 0.08} floatIntensity={1.1} rotationIntensity={1.1} phase={i * 1.2}>
            <group position={item.pos as [number, number, number]} rotation={item.rot as [number, number, number]}>
              <mesh scale={item.scale}>
                <boxGeometry args={[1, 1, 1]} />
                <meshStandardMaterial color="#1A1E24" metalness={0.85} roughness={0.25} />
              </mesh>
              <mesh scale={item.scale * 1.01}>
                <boxGeometry args={[1, 1, 1]} />
                <meshBasicMaterial color="#F3F4F6" wireframe transparent opacity={0.45} toneMapped={false} />
              </mesh>
            </group>
          </FloatGroup>
        ))}
      </group>
    </group>
  );
}

function ParticleField() {
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const count = 180;
    const array = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const radius = 2.8 + Math.random() * 3.2;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      array[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      array[i * 3 + 1] = radius * Math.cos(phi) * 0.65;
      array[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    }
    return array;
  }, []);
  useFrame((state, delta) => {
    if (!ref.current) return;
    ref.current.rotation.y += delta * 0.02;
    ref.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.06) * 0.05;
  });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.022} color="#D1D5DB" transparent opacity={0.45} sizeAttenuation depthWrite={false} />
    </points>
  );
}

function Lights() {
  const key = useRef<THREE.PointLight>(null);
  const fill = useRef<THREE.PointLight>(null);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (key.current) { key.current.position.x = 3 + Math.sin(t * 0.35) * 0.8; key.current.position.y = 2 + Math.cos(t * 0.25) * 0.5; }
    if (fill.current) { fill.current.position.x = -3 + Math.cos(t * 0.3) * 0.7; fill.current.position.y = -1.2 + Math.sin(t * 0.35) * 0.5; }
  });
  return (
    <>
      <ambientLight intensity={0.45} color="#D1D5DB" />
      <directionalLight position={[4, 6, 5]} intensity={1.8} color="#F3F4F6" />
      <pointLight ref={key} position={[3, 2, 3]} intensity={28} color="#F3F4F6" distance={14} decay={2} />
      <pointLight ref={fill} position={[-3, -1.2, 2.5]} intensity={16} color="#9CA3AF" distance={14} decay={2} />
    </>
  );
}

export default function VaultScene() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin: '120px' });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={containerRef} className="h-full w-full" aria-hidden="true">
      <Canvas
        camera={{ position: [0, 0.1, 6.5], fov: 42 }}
        dpr={[1, 1.5]}
        frameloop={inView ? 'always' : 'never'}
        gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
      >
        <CameraRig />
        <Lights />
        <VaultCore />
        <ParticleField />
      </Canvas>
    </div>
  );
}
