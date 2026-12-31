import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const BRAND = {
  indigo: '#6C7BFF',
  violet: '#A855F7',
  cyan: '#38BDF8',
  amber: '#F59E0B',
  lavender: '#A5B4FC',
} as const;

/** Studio reflections so the metals read as real chrome, not flat plastic. */
function StudioEnvironment() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const texture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = texture;
    scene.environmentIntensity = 0.5;
    return () => {
      scene.environment = null;
      texture.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
}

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
    const targetX = state.pointer.x * 0.6 + Math.sin(time * 0.18) * 0.1;
    const targetY = state.pointer.y * 0.34 + Math.cos(time * 0.22) * 0.07;
    state.camera.position.x = THREE.MathUtils.damp(state.camera.position.x, targetX, 2.4, delta);
    state.camera.position.y = THREE.MathUtils.damp(state.camera.position.y, 0.15 + targetY, 2.4, delta);
    state.camera.position.z = THREE.MathUtils.damp(
      state.camera.position.z,
      6.4 + Math.sin(time * 0.15) * 0.25,
      1.2,
      delta,
    );
    state.camera.lookAt(0, 0.05, 0);
  });
  return null;
}

/** Tilted orbit ring with a glowing satellite riding it. */
function OrbitRing({
  radius,
  tilt,
  color,
  speed,
  satelliteScale = 0.07,
  phase = 0,
}: {
  radius: number;
  tilt: [number, number, number];
  color: string;
  speed: number;
  satelliteScale?: number;
  phase?: number;
}) {
  const spinRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (spinRef.current) spinRef.current.rotation.z += delta * speed;
  });
  return (
    <group rotation={tilt}>
      <mesh>
        <torusGeometry args={[radius, 0.014, 10, 140]} />
        <meshBasicMaterial color={color} transparent opacity={0.75} toneMapped={false} />
      </mesh>
      <group ref={spinRef} rotation={[0, 0, phase]}>
        <mesh position={[radius, 0, 0]} scale={satelliteScale}>
          <sphereGeometry args={[1, 20, 20]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
        <mesh position={[radius, 0, 0]} scale={satelliteScale * 2.6}>
          <sphereGeometry args={[1, 16, 16]} />
          <meshBasicMaterial color={color} transparent opacity={0.16} toneMapped={false} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}

const FLOATING_CUBES = [
  { pos: [2.5, 0.8, 0.4], rot: [0.4, 0.6, 0.2], scale: 0.34, color: BRAND.indigo },
  { pos: [-2.4, -0.5, 0.8], rot: [0.8, -0.4, 0.5], scale: 0.28, color: BRAND.violet },
  { pos: [0.95, -1.85, -1.1], rot: [0.2, 0.9, 0.1], scale: 0.24, color: BRAND.cyan },
  { pos: [-1.15, 1.8, -0.9], rot: [0.5, 0.2, 0.8], scale: 0.26, color: BRAND.amber },
  { pos: [2.05, -1.05, -1.4], rot: [0.3, 0.3, 0.3], scale: 0.2, color: BRAND.lavender },
] as const;

function VaultCore() {
  const coreRef = useRef<THREE.Group>(null);
  const outerRef = useRef<THREE.Group>(null);
  const glowRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (coreRef.current) {
      coreRef.current.rotation.y += delta * 0.16;
      coreRef.current.rotation.x = Math.sin(t * 0.2) * 0.14;
    }
    if (outerRef.current) {
      outerRef.current.rotation.y -= delta * 0.07;
      outerRef.current.rotation.z += delta * 0.03;
    }
    // The inner crystal breathes — a slow pulse of stored energy.
    if (glowRef.current) {
      glowRef.current.emissiveIntensity = 1.15 + Math.sin(t * 1.4) * 0.35;
    }
  });

  return (
    <group>
      <FloatGroup speed={0.85} floatIntensity={0.9} rotationIntensity={0.5}>
        <group ref={coreRef}>
          {/* Chrome vault gem */}
          <mesh>
            <icosahedronGeometry args={[1.28, 0]} />
            <meshPhysicalMaterial
              color="#343a8f"
              metalness={0.9}
              roughness={0.16}
              clearcoat={1}
              clearcoatRoughness={0.22}
              emissive="#312e81"
              emissiveIntensity={0.12}
              flatShading
            />
          </mesh>
          <mesh scale={1.006}>
            <icosahedronGeometry args={[1.28, 0]} />
            <meshBasicMaterial color="#A5B4FC" wireframe transparent opacity={0.4} toneMapped={false} />
          </mesh>
          {/* Energy crystal */}
          <mesh scale={0.74}>
            <octahedronGeometry args={[1, 0]} />
            <meshStandardMaterial
              ref={glowRef}
              color="#1b1440"
              metalness={0.4}
              roughness={0.3}
              emissive="#7C3AED"
              emissiveIntensity={1.2}
              flatShading
            />
          </mesh>
          <mesh scale={0.745}>
            <octahedronGeometry args={[1, 0]} />
            <meshBasicMaterial color="#C4B5FD" wireframe transparent opacity={0.65} toneMapped={false} />
          </mesh>
        </group>

        <OrbitRing radius={1.85} tilt={[Math.PI / 2.15, 0.15, 0]} color={BRAND.cyan} speed={0.55} phase={0.6} />
        <OrbitRing radius={2.15} tilt={[Math.PI / 2.5, -0.4, 0.4]} color={BRAND.violet} speed={-0.38} phase={2.4} satelliteScale={0.06} />
        <OrbitRing radius={2.45} tilt={[Math.PI / 1.9, 0.55, -0.3]} color={BRAND.indigo} speed={0.26} phase={4.1} satelliteScale={0.055} />
      </FloatGroup>

      <group ref={outerRef}>
        {FLOATING_CUBES.map((item, i) => (
          <FloatGroup key={item.color} speed={0.8 + i * 0.09} floatIntensity={1.15} rotationIntensity={1.15} phase={i * 1.25}>
            <group position={item.pos as unknown as [number, number, number]} rotation={item.rot as unknown as [number, number, number]}>
              <mesh scale={item.scale}>
                <boxGeometry args={[1, 1, 1]} />
                <meshPhysicalMaterial
                  color={item.color}
                  metalness={0.55}
                  roughness={0.28}
                  clearcoat={0.7}
                  emissive={item.color}
                  emissiveIntensity={0.22}
                />
              </mesh>
              <mesh scale={item.scale * 1.012}>
                <boxGeometry args={[1, 1, 1]} />
                <meshBasicMaterial color="#E0E7FF" wireframe transparent opacity={0.4} toneMapped={false} />
              </mesh>
            </group>
          </FloatGroup>
        ))}
      </group>

      {/* Soft pool of light the vault hovers above — grounds the object */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.3, 0]}>
        <circleGeometry args={[2.3, 48]} />
        <meshBasicMaterial color={BRAND.indigo} transparent opacity={0.1} depthWrite={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.29, 0]}>
        <ringGeometry args={[2.28, 2.34, 64]} />
        <meshBasicMaterial color={BRAND.lavender} transparent opacity={0.35} toneMapped={false} depthWrite={false} />
      </mesh>
    </group>
  );
}

function ParticleField() {
  const ref = useRef<THREE.Points>(null);
  const { positions, colors } = useMemo(() => {
    const count = 260;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const palette = [new THREE.Color(BRAND.lavender), new THREE.Color(BRAND.cyan), new THREE.Color(BRAND.violet), new THREE.Color('#E0E7FF')];
    for (let i = 0; i < count; i += 1) {
      const radius = 2.9 + Math.random() * 3.4;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.cos(phi) * 0.62;
      positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
      const c = palette[Math.floor(Math.random() * palette.length)];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    return { positions, colors };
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
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.03} vertexColors transparent opacity={0.8} sizeAttenuation depthWrite={false} />
    </points>
  );
}

function Lights() {
  const key = useRef<THREE.PointLight>(null);
  const fill = useRef<THREE.PointLight>(null);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (key.current) {
      key.current.position.x = 3.2 + Math.sin(t * 0.35) * 0.9;
      key.current.position.y = 2.1 + Math.cos(t * 0.26) * 0.6;
    }
    if (fill.current) {
      fill.current.position.x = -3.2 + Math.cos(t * 0.3) * 0.8;
      fill.current.position.y = -1.2 + Math.sin(t * 0.34) * 0.6;
    }
  });
  return (
    <>
      <ambientLight intensity={0.5} color="#C7D2FE" />
      <directionalLight position={[4, 6, 5]} intensity={2} color="#FFFFFF" />
      <pointLight ref={key} position={[3, 2, 3]} intensity={30} color={BRAND.indigo} distance={16} decay={2} />
      <pointLight ref={fill} position={[-3, -1.2, 2.5]} intensity={18} color={BRAND.violet} distance={16} decay={2} />
      <pointLight position={[0, -3.2, 2]} intensity={10} color={BRAND.cyan} distance={12} decay={2} />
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
        camera={{ position: [0, 0.15, 6.5], fov: 42 }}
        dpr={[1, 1.75]}
        frameloop={inView ? 'always' : 'never'}
        gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
      >
        <StudioEnvironment />
        <CameraRig />
        <Lights />
        <VaultCore />
        <ParticleField />
      </Canvas>
    </div>
  );
}
