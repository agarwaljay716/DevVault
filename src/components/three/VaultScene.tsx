import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const ACCENT = {
  emerald: '#10B981',
  mint: '#34D399',
  teal: '#2DD4BF',
  pale: '#A7F3D0',
  silver: '#C9D4CE',
} as const;

/** Studio reflections so the gunmetal reads as real machined metal. */
function StudioEnvironment() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const texture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = texture;
    scene.environmentIntensity = 0.38;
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
    const targetX = state.pointer.x * 0.55 + Math.sin(time * 0.16) * 0.1;
    const targetY = state.pointer.y * 0.3 + Math.cos(time * 0.2) * 0.06;
    state.camera.position.x = THREE.MathUtils.damp(state.camera.position.x, targetX, 2.4, delta);
    state.camera.position.y = THREE.MathUtils.damp(state.camera.position.y, 0.25 + targetY, 2.4, delta);
    state.camera.position.z = THREE.MathUtils.damp(
      state.camera.position.z,
      6.15 + Math.sin(time * 0.14) * 0.2,
      1.2,
      delta,
    );
    state.camera.lookAt(0, 0.25, 0);
  });
  return null;
}

/** Tilted orbit ring with a glowing satellite riding it. */
function OrbitRing({
  radius,
  tilt,
  color,
  speed,
  satelliteScale = 0.06,
  opacity = 0.7,
  phase = 0,
}: {
  radius: number;
  tilt: [number, number, number];
  color: string;
  speed: number;
  satelliteScale?: number;
  opacity?: number;
  phase?: number;
}) {
  const spinRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (spinRef.current) spinRef.current.rotation.z += delta * speed;
  });
  return (
    <group rotation={tilt}>
      <mesh>
        <torusGeometry args={[radius, 0.012, 10, 140]} />
        <meshBasicMaterial color={color} transparent opacity={opacity} toneMapped={false} />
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

const METAL_TONES = ['#262B29', '#1E2321', '#2C322F', '#232826'] as const;
const LIGHT_METAL_TONES = ['#B6C2BC', '#A3B0A9', '#C5D0CA', '#9EACA5'] as const;

/** Tracks the active theme so the 3D vault adapts to graphite or off-white stages. */
function useVaultTheme(): 'dark' | 'light' {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setTheme(root.classList.contains('dark') ? 'dark' : 'light');
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ['class', 'data-theme'] });
    return () => observer.disconnect();
  }, []);
  return theme;
}

/** 2×2×2 gunmetal cube cluster with a glowing emerald core in the seams. */
function CubeCluster({ lightTheme }: { lightTheme: boolean }) {
  const clusterRef = useRef<THREE.Group>(null);
  const coreRef = useRef<THREE.Group>(null);
  const coreMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const topCubeRef = useRef<THREE.Group>(null);

  // One shared geometry for every cube and halo, and one material per tone.
  // Reusing resources cuts GPU uploads and keeps the look identical.
  const cubeGeometry = useMemo(() => new THREE.BoxGeometry(0.8, 0.8, 0.8), []);
  const coreGeometry = useMemo(() => new THREE.BoxGeometry(0.56, 0.56, 0.56), []);
  const toneMaterials = useMemo(
    () =>
      new Map<string, THREE.MeshPhysicalMaterial>(
        (lightTheme ? LIGHT_METAL_TONES : METAL_TONES).map((tone) => [
          tone,
          new THREE.MeshPhysicalMaterial({ color: tone, metalness: 0.88, roughness: 0.36, clearcoat: 0.55, clearcoatRoughness: 0.42 }),
        ]),
      ),
    [lightTheme],
  );
  const centreMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: lightTheme ? '#CFD9D3' : '#39413D',
        metalness: 0.9,
        roughness: 0.3,
        clearcoat: 0.7,
        clearcoatRoughness: 0.35,
      }),
    [lightTheme],
  );
  const edgeMaterial = useMemo(
    () => new THREE.MeshBasicMaterial({ color: ACCENT.mint, wireframe: true, transparent: true, opacity: 0.1, toneMapped: false }),
    [],
  );
  useEffect(
    () => () => {
      toneMaterials.forEach((m) => m.dispose());
      centreMaterial.dispose();
    },
    [toneMaterials, centreMaterial],
  );
  useEffect(
    () => () => {
      cubeGeometry.dispose();
      coreGeometry.dispose();
      edgeMaterial.dispose();
    },
    [cubeGeometry, coreGeometry, edgeMaterial],
  );

  const cornerCubes = useMemo(() => {
    const cubes: { pos: [number, number, number]; tone: string }[] = [];
    let i = 0;
    for (const x of [-0.58, 0.58]) {
      for (const y of [-0.58, 0.58]) {
        for (const z of [-0.58, 0.58]) {
          cubes.push({ pos: [x, y, z], tone: (lightTheme ? LIGHT_METAL_TONES : METAL_TONES)[i % 4] });
          i += 1;
        }
      }
    }
    return cubes;
  }, [lightTheme]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (clusterRef.current) {
      clusterRef.current.rotation.y += delta * 0.14;
      clusterRef.current.rotation.x = Math.sin(t * 0.18) * 0.1;
    }
    if (coreRef.current) {
      coreRef.current.rotation.y -= delta * 0.3;
      coreRef.current.rotation.x += delta * 0.12;
    }
    if (coreMatRef.current) {
      coreMatRef.current.emissiveIntensity = (lightTheme ? 1.15 : 1.55) + Math.sin(t * 1.3) * 0.35;
    }
    if (topCubeRef.current) {
      topCubeRef.current.rotation.y += delta * 0.22;
      topCubeRef.current.position.y = 1.82 + Math.sin(t * 0.9) * 0.09;
    }
  });

  return (
    <group position={[0, 0.1, 0]}>
      {/* The vault: eight machined cubes around a living core */}
      <group ref={clusterRef}>
        {cornerCubes.map((cube) => (
          <mesh key={cube.pos.join(',')} position={cube.pos} geometry={cubeGeometry} material={toneMaterials.get(cube.tone)} />
        ))}
        {/* Protruding centre cube on the front face */}
        <mesh position={[0, 0, 0.8]} geometry={coreGeometry} material={centreMaterial} />
        {/* Emerald seams: faint wireframe halos on the corner cubes */}
        {cornerCubes.map((cube) => (
          <mesh key={`edge-${cube.pos.join(',')}`} position={cube.pos} scale={1.012} geometry={cubeGeometry} material={edgeMaterial} />
        ))}
      </group>

      {/* Energy core — light spills through the seams */}
      <group ref={coreRef}>
        <mesh scale={0.62}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial
            ref={coreMatRef}
            color="#04241B"
            metalness={0.2}
            roughness={0.4}
            emissive={ACCENT.emerald}
            emissiveIntensity={lightTheme ? 1.2 : 1.6}
          />
        </mesh>
        <mesh scale={0.85} rotation={[0.4, 0.4, 0]}>
          <octahedronGeometry args={[0.62, 0]} />
          <meshBasicMaterial color={ACCENT.teal} wireframe transparent opacity={0.35} toneMapped={false} />
        </mesh>
      </group>
      <pointLight position={[0, 0, 0]} intensity={lightTheme ? 2.5 : 3.5} color={ACCENT.mint} distance={3.6} decay={2} />

      {/* Detached cube hovering above, lit from below by the core */}
      <group ref={topCubeRef} position={[0, 1.82, 0]} rotation={[0.22, 0.5, 0.08]}>
        <mesh>
          <boxGeometry args={[0.62, 0.62, 0.62]} />
          <meshPhysicalMaterial color={lightTheme ? "#BCC8C1" : "#2A302D"} metalness={0.88} roughness={0.34} clearcoat={0.6} clearcoatRoughness={0.4} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.32, 0]}>
          <planeGeometry args={[0.5, 0.5]} />
          <meshBasicMaterial color={ACCENT.mint} transparent opacity={0.4} toneMapped={false} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}

const FLOATING_CUBES = [
  { pos: [2.6, 0.7, 0.3], rot: [0.4, 0.6, 0.2], scale: 0.3, tone: '#262B29', lightTone: '#B6C2BC' },
  { pos: [-2.5, -0.4, 0.7], rot: [0.8, -0.4, 0.5], scale: 0.25, tone: '#1E2321', lightTone: '#A3B0A9' },
  { pos: [1.1, -1.8, -1], rot: [0.2, 0.9, 0.1], scale: 0.21, tone: '#2C322F', lightTone: '#C5D0CA' },
  { pos: [-1.3, 1.7, -0.8], rot: [0.5, 0.2, 0.8], scale: 0.23, tone: ACCENT.emerald, lightTone: ACCENT.emerald },
] as const;

function VaultCore({ lightTheme }: { lightTheme: boolean }) {
  const outerRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (outerRef.current) {
      outerRef.current.rotation.y -= delta * 0.05;
      outerRef.current.rotation.z += delta * 0.02;
    }
  });

  return (
    <group scale={1.08}>
      <FloatGroup speed={0.8} floatIntensity={0.85} rotationIntensity={0.45}>
        <CubeCluster lightTheme={lightTheme} />
        <OrbitRing radius={2.35} tilt={[Math.PI / 2.3, 0.2, 0.25]} color={ACCENT.mint} speed={0.5} phase={0.7} />
        <OrbitRing radius={2.7} tilt={[Math.PI / 1.95, -0.45, -0.2]} color={ACCENT.silver} speed={-0.3} phase={2.6} satelliteScale={0.05} opacity={0.45} />
      </FloatGroup>

      {/* Volumetric-feel light shaft descending on the vault */}
      <mesh position={[0, 3.1, 0]} renderOrder={2}>
        <coneGeometry args={[2.05, 5, 48, 1, true]} />
        <meshBasicMaterial
          color={ACCENT.pale}
          transparent
          opacity={0.05}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>

      <group ref={outerRef}>
        {FLOATING_CUBES.map((item, i) => (
          <FloatGroup key={item.tone + i} speed={0.75 + i * 0.09} floatIntensity={1.1} rotationIntensity={1.1} phase={i * 1.3}>
            <group position={item.pos as unknown as [number, number, number]} rotation={item.rot as unknown as [number, number, number]}>
              <mesh scale={item.scale}>
                <boxGeometry args={[1, 1, 1]} />
                <meshPhysicalMaterial
                  color={lightTheme ? item.lightTone : item.tone}
                  metalness={0.85}
                  roughness={0.35}
                  clearcoat={0.5}
                  emissive={item.tone === ACCENT.emerald ? ACCENT.emerald : '#000000'}
                  emissiveIntensity={item.tone === ACCENT.emerald ? (lightTheme ? 0.3 : 0.45) : 0}
                />
              </mesh>
              <mesh scale={item.scale * 1.015}>
                <boxGeometry args={[1, 1, 1]} />
                <meshBasicMaterial color={ACCENT.mint} wireframe transparent opacity={0.28} toneMapped={false} />
              </mesh>
            </group>
          </FloatGroup>
        ))}
      </group>

      {/* Pool of emerald light the vault hovers above */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.05, 0]}>
        <circleGeometry args={[2.3, 48]} />
        <meshBasicMaterial color={ACCENT.emerald} transparent opacity={0.09} depthWrite={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.04, 0]}>
        <ringGeometry args={[2.28, 2.34, 64]} />
        <meshBasicMaterial color={ACCENT.silver} transparent opacity={0.3} toneMapped={false} depthWrite={false} />
      </mesh>
    </group>
  );
}

function ParticleField() {
  const ref = useRef<THREE.Points>(null);
  const { positions, colors } = useMemo(() => {
    const count = 150;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const palette = [
      new THREE.Color(ACCENT.silver),
      new THREE.Color(ACCENT.mint),
      new THREE.Color(ACCENT.teal),
      new THREE.Color('#EDF5F0'),
    ];
    for (let i = 0; i < count; i += 1) {
      const radius = 3 + Math.random() * 3.4;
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
    ref.current.rotation.y += delta * 0.018;
    ref.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.06) * 0.05;
  });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.028} vertexColors transparent opacity={0.75} sizeAttenuation depthWrite={false} />
    </points>
  );
}

function Lights({ lightTheme }: { lightTheme: boolean }) {
  const key = useRef<THREE.PointLight>(null);
  const fill = useRef<THREE.PointLight>(null);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (key.current) {
      key.current.position.x = 3.2 + Math.sin(t * 0.32) * 0.9;
      key.current.position.y = 2.4 + Math.cos(t * 0.24) * 0.6;
    }
    if (fill.current) {
      fill.current.position.x = -3.4 + Math.cos(t * 0.28) * 0.8;
      fill.current.position.y = -1.2 + Math.sin(t * 0.32) * 0.6;
    }
  });
  return (
    <>
      <ambientLight intensity={0.45} color="#A8BDB2" />
      {/* Overhead key light — the shaft in the reference artwork */}
      <directionalLight position={[0.5, 6, 2.5]} intensity={lightTheme ? 2 : 2.4} color="#F2FFF8" />
      <pointLight ref={key} position={[3, 2.4, 3]} intensity={lightTheme ? 12 : 15} color={ACCENT.emerald} distance={16} decay={2} />
      <pointLight ref={fill} position={[-3.4, -1.2, 2.5]} intensity={lightTheme ? 7 : 8} color={ACCENT.silver} distance={16} decay={2} />
    </>
  );
}

const DPR_MIN = 1;
const DPR_MAX = 1.75;
const DPR_STEP = 0.25;

/**
 * Adaptive resolution governor (after drei's PerformanceMonitor). It averages
 * frame rate over short windows, steps DPR down when the scene runs slow and
 * back up when there is headroom, and gives up after repeated flip-flops.
 * Changes are reported through a callback, so no per-frame React work happens.
 */
function AdaptiveQuality({ dpr, onDpr }: { dpr: number; onDpr: (next: number) => void }) {
  const s = useRef({ window: 0, frames: 0, flips: 0, lastDir: 0, fallback: false });
  useFrame((_, delta) => {
    const g = s.current;
    if (g.fallback) return;
    g.window += delta;
    g.frames += 1;
    if (g.window < 2) return;
    const fps = g.frames / g.window;
    g.window = 0;
    g.frames = 0;
    const dir = fps < 42 ? -1 : fps > 58 ? 1 : 0;
    if (dir === 0) return;
    const next = Math.min(DPR_MAX, Math.max(DPR_MIN, dpr + dir * DPR_STEP));
    if (next === dpr) return;
    if (g.lastDir !== 0 && dir !== g.lastDir) {
      g.flips += 1;
      if (g.flips >= 3) {
        g.fallback = true;
        onDpr(DPR_MIN);
        return;
      }
    }
    g.lastDir = dir;
    onDpr(next);
  });
  return null;
}

export default function VaultScene() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);
  const [pageVisible, setPageVisible] = useState(true);
  const [dpr, setDpr] = useState(DPR_MAX);
  const lightTheme = useVaultTheme() === 'light';

  useEffect(() => {
    const sync = () => setPageVisible(document.visibilityState !== 'hidden');
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, []);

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
        camera={{ position: [0, 0.25, 6.15], fov: 44 }}
        dpr={dpr}
        frameloop={inView && pageVisible ? 'always' : 'never'}
        gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
      >
        <AdaptiveQuality dpr={dpr} onDpr={setDpr} />
        <StudioEnvironment />
        <CameraRig />
        <Lights lightTheme={lightTheme} />
        <VaultCore lightTheme={lightTheme} />
        <ParticleField />
      </Canvas>
    </div>
  );
}
