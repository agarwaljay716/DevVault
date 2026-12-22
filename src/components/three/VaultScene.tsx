import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const NODES = [
  { angle: 0, radius: 2.5, y: 0.85, color: '#38bdf8', speed: 0.9 },
  { angle: 1.05, radius: 2.75, y: -0.6, color: '#818cf8', speed: 1.15 },
  { angle: 2.1, radius: 2.35, y: 0.45, color: '#c084fc', speed: 1.0 },
  { angle: 3.14, radius: 2.65, y: -0.95, color: '#34d399', speed: 0.85 },
  { angle: 4.2, radius: 2.4, y: 0.95, color: '#fbbf24', speed: 1.2 },
  { angle: 5.25, radius: 2.8, y: -0.25, color: '#60a5fa', speed: 1.05 },
];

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
    const targetX = state.pointer.x * 0.55 + Math.sin(time * 0.24) * 0.12;
    const targetY = state.pointer.y * 0.32 + Math.cos(time * 0.3) * 0.08;
    state.camera.position.x = THREE.MathUtils.damp(state.camera.position.x, targetX, 2.4, delta);
    state.camera.position.y = THREE.MathUtils.damp(
      state.camera.position.y,
      0.1 + targetY,
      2.4,
      delta
    );
    state.camera.lookAt(0, 0.05, 0);
  });
  return null;
}

function VaultCore() {
  const coreRef = useRef<THREE.Group>(null);
  const orbitRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (coreRef.current) {
      coreRef.current.rotation.y += delta * 0.2;
      coreRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.28) * 0.12;
    }
    if (orbitRef.current) {
      orbitRef.current.rotation.y -= delta * 0.12;
    }
  });

  return (
    <group>
      <FloatGroup speed={1.1} floatIntensity={0.9} rotationIntensity={0.6}>
        <group ref={coreRef}>
          <mesh>
            <icosahedronGeometry args={[1.28, 1]} />
            <meshStandardMaterial
              color="#0b1838"
              metalness={0.82}
              roughness={0.2}
              emissive="#1d4ed8"
              emissiveIntensity={0.24}
              flatShading
            />
          </mesh>
          <mesh scale={1.004}>
            <icosahedronGeometry args={[1.28, 1]} />
            <meshBasicMaterial
              color="#67e8f9"
              wireframe
              transparent
              opacity={0.42}
              toneMapped={false}
            />
          </mesh>
          <mesh scale={0.55}>
            <octahedronGeometry args={[1, 0]} />
            <meshStandardMaterial
              color="#22d3ee"
              emissive="#22d3ee"
              emissiveIntensity={2.4}
              roughness={0.15}
              metalness={0.3}
            />
          </mesh>
          <mesh scale={0.64}>
            <octahedronGeometry args={[1, 0]} />
            <meshBasicMaterial color="#e0f2fe" wireframe toneMapped={false} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[1.72, 0.012, 8, 96]} />
            <meshBasicMaterial color="#22d3ee" transparent opacity={0.65} toneMapped={false} />
          </mesh>
          <mesh rotation={[Math.PI / 2.5, 0.5, 0]}>
            <torusGeometry args={[2.02, 0.009, 8, 96]} />
            <meshBasicMaterial color="#818cf8" transparent opacity={0.45} toneMapped={false} />
          </mesh>
          <mesh rotation={[Math.PI / 1.7, -0.6, 0.4]}>
            <torusGeometry args={[2.3, 0.007, 8, 96]} />
            <meshBasicMaterial color="#c084fc" transparent opacity={0.32} toneMapped={false} />
          </mesh>
        </group>
      </FloatGroup>

      <group ref={orbitRef}>
        {NODES.map((node, index) => {
          const x = Math.cos(node.angle) * node.radius;
          const z = Math.sin(node.angle) * node.radius;
          return (
            <FloatGroup
              key={node.color + index}
              speed={node.speed}
              floatIntensity={1.3}
              rotationIntensity={1.4}
              phase={index * 1.3}
            >
              <group position={[x, node.y, z]} rotation={[0, -node.angle, 0]}>
                <mesh>
                  <boxGeometry args={[0.4, 0.28, 0.07]} />
                  <meshStandardMaterial
                    color="#0a1329"
                    metalness={0.6}
                    roughness={0.28}
                    emissive={node.color}
                    emissiveIntensity={0.42}
                  />
                </mesh>
                <mesh scale={[1.02, 1.03, 1.02]}>
                  <boxGeometry args={[0.4, 0.28, 0.07]} />
                  <meshBasicMaterial color={node.color} wireframe transparent opacity={0.75} toneMapped={false} />
                </mesh>
                <mesh position={[0, 0, 0.041]}>
                  <planeGeometry args={[0.13, 0.02]} />
                  <meshBasicMaterial color={node.color} toneMapped={false} />
                </mesh>
                <mesh position={[0, -0.055, 0.041]}>
                  <planeGeometry args={[0.2, 0.014]} />
                  <meshBasicMaterial color="#94a3b8" transparent opacity={0.7} />
                </mesh>
              </group>
            </FloatGroup>
          );
        })}
      </group>
    </group>
  );
}

function ParticleField() {
  const groupRef = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const count = 220;
    const array = new Float32Array(count * 3);
    for (let index = 0; index < count; index += 1) {
      const radius = 2.6 + Math.random() * 3.4;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      array[index * 3] = radius * Math.sin(phi) * Math.cos(theta);
      array[index * 3 + 1] = radius * Math.cos(phi) * 0.62;
      array[index * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    }
    return array;
  }, []);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y += delta * 0.03;
    groupRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.08) * 0.08;
  });

  return (
    <points ref={groupRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.028}
        color="#7dd3fc"
        transparent
        opacity={0.62}
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

function MovingLights() {
  const cyanRef = useRef<THREE.PointLight>(null);
  const violetRef = useRef<THREE.PointLight>(null);

  useFrame((state) => {
    const time = state.clock.elapsedTime;
    if (cyanRef.current) {
      cyanRef.current.position.x = 2.8 + Math.sin(time * 0.45) * 1.1;
      cyanRef.current.position.y = 1.8 + Math.cos(time * 0.35) * 0.8;
    }
    if (violetRef.current) {
      violetRef.current.position.x = -2.8 + Math.cos(time * 0.38) * 1.0;
      violetRef.current.position.y = -1.4 + Math.sin(time * 0.42) * 0.8;
    }
  });

  return (
    <>
      <ambientLight intensity={0.65} color="#c7d2fe" />
      <directionalLight position={[4, 6, 5]} intensity={2.2} color="#e0f2fe" />
      <pointLight ref={cyanRef} position={[2.8, 1.8, 2.4]} intensity={34} color="#22d3ee" distance={12} decay={2} />
      <pointLight ref={violetRef} position={[-2.8, -1.4, 2]} intensity={28} color="#8b5cf6" distance={12} decay={2} />
    </>
  );
}

export default function VaultScene() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const element = containerRef.current;
    if (!element || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: '120px' }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={containerRef} className="h-full w-full" aria-hidden="true">
      <Canvas
        camera={{ position: [0, 0.1, 6.4], fov: 42 }}
        dpr={[1, 1.5]}
        frameloop={inView ? 'always' : 'never'}
        gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
        performance={{ min: 0.6 }}
        onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
      >
        <CameraRig />
        <MovingLights />
        <VaultCore />
        <ParticleField />
      </Canvas>
    </div>
  );
}
