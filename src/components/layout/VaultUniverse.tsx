'use client';

import { useEffect, useRef } from 'react';

/**
 * Self-animating DevVault background. A single fixed Canvas 2D surface draws
 * layered depth: emerald energy fields, a slow perspective grid, distant
 * wireframe structures and orbital rings, luminous waves, depth-sorted
 * particles, metallic shards and a cursor light. Everything is delta-time
 * driven, pauses while the tab is hidden, and collapses to one static frame
 * under prefers-reduced-motion. Canvas 2D is used instead of a second R3F
 * context because a full-page WebGL surface would compete with VaultScene.
 */

export type VaultAtmosphere = 'home' | 'explore' | 'projects' | 'dsa' | 'courses' | 'dashboard' | 'auth';

type Vec3 = [number, number, number];
type ShapeKind = 'cube' | 'octa' | 'ico';
interface Poly { verts: Vec3[]; edges: Array<[number, number]> }

interface Config {
  particles: number;
  shards: number;
  shapes: ShapeKind[];
  rings: number;
  waves: number;
  beams: number;
  grid: boolean;
  network: boolean;
  intensity: number;
}

const CONFIGS: Record<VaultAtmosphere, Config> = {
  home: { particles: 120, shards: 7, shapes: ['cube', 'octa', 'ico', 'cube'], rings: 2, waves: 3, beams: 2, grid: false, network: false, intensity: 1 },
  explore: { particles: 150, shards: 4, shapes: ['ico', 'octa'], rings: 1, waves: 2, beams: 1, grid: true, network: false, intensity: 0.92 },
  projects: { particles: 60, shards: 9, shapes: ['cube', 'cube', 'octa'], rings: 1, waves: 1, beams: 1, grid: true, network: false, intensity: 0.82 },
  dsa: { particles: 56, shards: 2, shapes: ['ico'], rings: 1, waves: 1, beams: 0, grid: false, network: true, intensity: 0.9 },
  courses: { particles: 70, shards: 3, shapes: ['octa', 'ico'], rings: 2, waves: 4, beams: 2, grid: false, network: false, intensity: 0.9 },
  dashboard: { particles: 48, shards: 3, shapes: ['cube'], rings: 1, waves: 1, beams: 1, grid: false, network: false, intensity: 0.7 },
  auth: { particles: 40, shards: 2, shapes: ['ico'], rings: 1, waves: 0, beams: 2, grid: false, network: false, intensity: 0.75 },
};

const PHI = (1 + Math.sqrt(5)) / 2;
const TAU = Math.PI * 2;
/** Constant focal length: depth reads the same on every viewport. */
const F = 640;
const Z_NEAR = 0.55;
const Z_FAR = 4.2;
const ACCENT = '52,211,153';
const INK_DARK = '226,240,234';
const INK_LIGHT = '14,72,58';

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smooth = (t: number) => t * t * (3 - 2 * t);
const rand = (a: number, b: number) => a + Math.random() * (b - a);

function normalise(v: Vec3): Vec3 {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

/** Builds a unit-radius polyhedron; edges are the pairs at the minimum distance. */
function buildPoly(raw: Vec3[]): Poly {
  const verts = raw.map(normalise);
  let minD = Infinity;
  for (let i = 0; i < verts.length; i++) {
    for (let j = i + 1; j < verts.length; j++) {
      const d = Math.hypot(verts[i][0] - verts[j][0], verts[i][1] - verts[j][1], verts[i][2] - verts[j][2]);
      if (d > 1e-6 && d < minD) minD = d;
    }
  }
  const edges: Array<[number, number]> = [];
  for (let i = 0; i < verts.length; i++) {
    for (let j = i + 1; j < verts.length; j++) {
      const d = Math.hypot(verts[i][0] - verts[j][0], verts[i][1] - verts[j][1], verts[i][2] - verts[j][2]);
      if (Math.abs(d - minD) < 1e-3) edges.push([i, j]);
    }
  }
  return { verts, edges };
}

const POLYS: Record<ShapeKind, Poly> = {
  cube: buildPoly([[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]),
  octa: buildPoly([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]),
  ico: buildPoly([
    [0, 1, PHI], [0, -1, PHI], [0, 1, -PHI], [0, -1, -PHI],
    [1, PHI, 0], [-1, PHI, 0], [1, -PHI, 0], [-1, -PHI, 0],
    [PHI, 0, 1], [-PHI, 0, 1], [PHI, 0, -1], [-PHI, 0, -1],
  ]),
};

const SHARD_VERTS: Vec3[] = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map((v) => normalise(v as Vec3));
const SHARD_FACES: Array<[number, number, number]> = [[0, 1, 2], [0, 1, 3], [0, 2, 3], [1, 2, 3]];
const SHARD_EDGES: Array<[number, number]> = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];

/** Rotates a vector around Y, then X. */
function rot(v: Vec3, ax: number, ay: number): Vec3 {
  const cy = Math.cos(ay), sy = Math.sin(ay);
  const x1 = v[0] * cy + v[2] * sy;
  const z1 = -v[0] * sy + v[2] * cy;
  const cx = Math.cos(ax), sx = Math.sin(ax);
  return [x1, v[1] * cx - z1 * sx, v[1] * sx + z1 * cx];
}

interface Particle { nx: number; ny: number; z: number; v: number; ph: number; silver: boolean }
interface Shard { nx: number; ny: number; z: number; v: number; s: number; ax: number; ay: number; rx: number; ry: number }
interface Obj { nx: number; ny: number; z: number; s: number; ax: number; ay: number; rx: number; ry: number; poly: Poly }
interface Ring { z: number; r: number; tilt: number; spin: number; phase: number }
interface Scene { particles: Particle[]; shards: Shard[]; objs: Obj[]; rings: Ring[] }

function respawnParticle(p: Particle, z: number) {
  p.z = z;
  p.nx = rand(-1.1, 1.1);
  p.ny = rand(-1.1, 1.1);
}

function buildScene(cfg: Config, narrow: boolean, quality: number): Scene {
  const k = (narrow ? 0.5 : 1) * quality;
  const particles: Particle[] = Array.from({ length: Math.round(cfg.particles * k) }, () => ({
    nx: rand(-1.1, 1.1), ny: rand(-1.1, 1.1), z: rand(Z_NEAR, Z_FAR),
    v: rand(0.08, 0.2), ph: rand(0, TAU), silver: Math.random() < 0.22,
  }));
  const shards: Shard[] = Array.from({ length: Math.round(cfg.shards * k) }, () => ({
    nx: rand(-0.85, 0.85), ny: rand(-0.85, 0.85), z: rand(1.4, 3.4), v: rand(0.03, 0.06),
    s: rand(0.16, 0.3), ax: rand(0, TAU), ay: rand(0, TAU), rx: rand(-0.22, 0.22), ry: rand(-0.3, 0.3),
  }));
  const shapeKinds = narrow || quality < 0.7 ? cfg.shapes.slice(0, 2) : cfg.shapes;
  const objs: Obj[] = shapeKinds.map((kind, i) => ({
    nx: (i % 2 ? 1 : -1) * rand(0.35, 0.75), ny: rand(-0.6, 0.6), z: rand(2.2, 4.6), s: rand(0.3, 0.46),
    ax: rand(0, TAU), ay: rand(0, TAU), rx: rand(-0.12, 0.12), ry: rand(-0.18, 0.18), poly: POLYS[kind],
  }));
  const ringCount = narrow || quality < 0.7 ? Math.min(1, cfg.rings) : cfg.rings;
  const rings: Ring[] = Array.from({ length: ringCount }, (_, i) => ({
    z: 4.0 + i * 0.4, r: i === 0 ? 1.15 : 1.65, tilt: 1.05 + i * 0.35, spin: i % 2 ? -0.05 : 0.07, phase: i * 2.1,
  }));
  return { particles, shards, objs, rings };
}

/** Pre-rendered glow sprite at an exact pixel size, so it can be blitted unscaled. */
const SPRITE_SIZES = [6, 10, 16] as const;
type SpriteSet = Record<(typeof SPRITE_SIZES)[number], HTMLCanvasElement | null>;

function makeSprites(rgb: string): SpriteSet {
  const make = (px: number) => {
    const c = document.createElement('canvas');
    c.width = px;
    c.height = px;
    const g = c.getContext('2d');
    if (!g) return null;
    const r = px / 2;
    const grad = g.createRadialGradient(r, r, 0, r, r, r);
    grad.addColorStop(0, `rgba(${rgb},1)`);
    grad.addColorStop(0.35, `rgba(${rgb},0.4)`);
    grad.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, px, px);
    return c;
  };
  return { 6: make(6), 10: make(10), 16: make(16) };
}

/** Picks the nearest pre-rendered sprite size for a desired on-screen diameter. */
function bucketFor(size: number): (typeof SPRITE_SIZES)[number] {
  if (size < 8) return 6;
  if (size < 13) return 10;
  return 16;
}

export function VaultUniverse({ variant, onReady }: { variant: VaultAtmosphere; onReady?: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const readyRef = useRef(onReady);
  readyRef.current = onReady;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    // Soft light (fields, fog, beams, cursor pool) is painted at quarter resolution
    // on an offscreen canvas and scaled up once per frame: far cheaper, same look.
    const GLOW = 0.25;
    const glow = document.createElement('canvas');
    const gctx = glow.getContext('2d');
    if (!gctx) return;

    const cfg = CONFIGS[variant];
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = window.matchMedia('(pointer: fine)').matches;
    const sprites = {
      emerald: makeSprites(ACCENT),
      silverDark: makeSprites(INK_DARK),
      silverLight: makeSprites(INK_LIGHT),
    };

    let W = window.innerWidth;
    let H = window.innerHeight;
    let narrow = W < 768;
    // Adaptive quality: if frames stay slow, step density down (floor 40%).
    let quality = 1;
    let slowFor = 0;
    let scene = buildScene(cfg, narrow, quality);
    let t = 0;
    let last = 0;
    let raf = 0;
    let running = false;
    let scrollTarget = window.scrollY;
    let scrollS = scrollTarget;
    let mouse = { x: 0, y: 0, active: false };
    let mxS = 0;
    let myS = 0;
    let lightX = 0;
    let lightY = 0;
    let camX = 0;
    let camY = 0;
    // Layout-derived values are cached and refreshed on events, never read per frame.
    let dark = document.documentElement.classList.contains('dark');
    let maxScroll = 1;
    const refreshMaxScroll = () => {
      maxScroll = Math.max(1, document.documentElement.scrollHeight - H);
    };

    /** Projects a point defined relative to a normalised screen anchor at depth z. */
    const P = (nx: number, ny: number, z: number, x: number, y: number, w: number): [number, number] => {
      const zz = z + w;
      const k = F / zz;
      return [W / 2 + nx * (W / 2) + x * k + camX / zz, H / 2 + ny * (H / 2) + y * k - camY / zz];
    };

    const step = (dt: number) => {
      for (const p of scene.particles) {
        p.z -= p.v * dt;
        p.nx += Math.sin(t * 0.3 + p.ph) * 0.02 * dt;
        p.ny += Math.cos(t * 0.22 + p.ph) * 0.015 * dt;
        if (p.z < Z_NEAR) respawnParticle(p, Z_FAR);
      }
      for (const s of scene.shards) {
        s.z -= s.v * dt;
        s.ax += s.rx * dt;
        s.ay += s.ry * dt;
        if (s.z < 1.0) {
          s.z = 3.4;
          s.nx = rand(-0.85, 0.85);
          s.ny = rand(-0.85, 0.85);
        }
      }
      for (const o of scene.objs) {
        o.ax += o.rx * dt;
        o.ay += o.ry * dt;
        o.nx += Math.sin(t * 0.05 + o.z) * 0.012 * dt;
      }
      const ease = 1 - Math.exp(-dt * 3);
      const easeScroll = 1 - Math.exp(-dt * 6);
      scrollS += (scrollTarget - scrollS) * easeScroll;
      mxS += ((mouse.active ? (mouse.x / W) * 2 - 1 : 0) - mxS) * ease;
      myS += ((mouse.active ? (mouse.y / H) * 2 - 1 : 0) - myS) * ease;
      const lightTargetX = mouse.active ? mouse.x : W * (0.62 + 0.08 * Math.sin(t * 0.07));
      const lightTargetY = mouse.active ? mouse.y : H * (0.34 + 0.05 * Math.cos(t * 0.05));
      lightX += (lightTargetX - lightX) * ease;
      lightY += (lightTargetY - lightY) * ease;
      camX = mxS * 34;
      camY = scrollS * 0.3 + myS * 18;
    };

    const draw = () => {
      const lum = dark ? 1 : 0.6;
      const inkRgb = dark ? INK_DARK : INK_LIGHT;
      const I = cfg.intensity * lum;
      const frac = clamp(scrollTarget / maxScroll, 0, 1);

      ctx.clearRect(0, 0, W, H);
      gctx.clearRect(0, 0, W, H);

      // Layer 2: slow-moving emerald energy fields, shifted by scroll position.
      for (let i = 0; i < 3; i++) {
        const cx = W * (0.5 + 0.3 * Math.sin(t * 0.04 + i * 2.1));
        const cy = H * (0.42 + 0.22 * Math.cos(t * 0.03 + i * 1.3)) + (frac - 0.5) * H * 0.3 * (i % 2 ? 1 : -1);
        const rad = Math.max(W, H) * (0.32 + 0.07 * Math.sin(t * 0.5 + i * 1.7));
        const a = I * (0.06 + 0.03 * Math.sin(t * 0.8 + i));
        const g = gctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
        g.addColorStop(0, `rgba(${ACCENT},${a})`);
        g.addColorStop(1, `rgba(${ACCENT},0)`);
        gctx.fillStyle = g;
        gctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
      }

      // Distant low fog drifting along the base of the viewport.
      for (let i = 0; i < 2; i++) {
        const cx = W * (0.25 + 0.5 * i) + Math.sin(t * 0.05 + i * 3) * W * 0.12;
        const cy = H * 1.02;
        const rad = W * 0.55;
        const g = gctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
        g.addColorStop(0, `rgba(${inkRgb},${0.05 * lum})`);
        g.addColorStop(1, `rgba(${inkRgb},0)`);
        gctx.fillStyle = g;
        gctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
      }

      // Perspective floor grid that flies toward the viewer (explore / projects).
      if (cfg.grid) {
        ctx.lineWidth = 1;
        const span = 6.5;
        for (let j = 0; j < 14; j++) {
          const z = 1.3 + ((((j * 0.5 - t * 0.35) % span) + span) % span);
          const a = I * 0.1 * (1 - (z - 1.3) / span);
          if (a <= 0.002) continue;
          const xr = (W / F) * z * 1.2;
          const [x1, y1] = P(0, 0, z, -xr, 0.9, 0);
          const [x2, y2] = P(0, 0, z, xr, 0.9, 0);
          ctx.strokeStyle = `rgba(${ACCENT},${a})`;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }
        for (let i = -12; i <= 12; i++) {
          const [x1, y1] = P(0, 0, 1.3, i, 0.9, 0);
          const [x2, y2] = P(0, 0, span + 1.3, i, 0.9, 0);
          ctx.strokeStyle = `rgba(${ACCENT},${I * 0.07})`;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }
      }

      // Volumetric beams sweeping slowly across the page.
      for (let i = 0; i < cfg.beams; i++) {
        const cx = W * (0.5 + 0.38 * Math.sin(t * 0.035 + i * 2.4));
        const topW = 30 + 10 * i;
        const botW = W * 0.28;
        const g = gctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, `rgba(${ACCENT},${0.09 * I})`);
        g.addColorStop(0.65, `rgba(${ACCENT},${0.02 * I})`);
        g.addColorStop(1, `rgba(${ACCENT},0)`);
        gctx.fillStyle = g;
        gctx.beginPath();
        gctx.moveTo(cx - topW / 2, 0);
        gctx.lineTo(cx + topW / 2, 0);
        gctx.lineTo(cx + botW / 2, H);
        gctx.lineTo(cx - botW / 2, H);
        gctx.closePath();
        gctx.fill();
      }

      // Cursor light joins the soft-light layer; one composite per frame.
      const cg = gctx.createRadialGradient(lightX, lightY, 0, lightX, lightY, 460);
      cg.addColorStop(0, `rgba(${ACCENT},${0.08 * I})`);
      cg.addColorStop(1, `rgba(${ACCENT},0)`);
      gctx.fillStyle = cg;
      gctx.fillRect(lightX - 460, lightY - 460, 920, 920);
      // Composite the soft-light layer beneath the crisp geometry.
      ctx.drawImage(glow, 0, 0, W, H);

      // Distant wireframe structures, slowly rotating, at the back of the depth stack.
      ctx.lineWidth = 1;
      for (const o of scene.objs) {
        const verts = o.poly.verts.map((v) => rot(v, o.ax, o.ay));
        const pts = verts.map((r) => P(o.nx, o.ny, o.z, r[0] * o.s, r[1] * o.s, r[2] * o.s));
        ctx.strokeStyle = `rgba(${inkRgb},${0.16 * I})`;
        ctx.beginPath();
        for (const [a, b] of o.poly.edges) {
          ctx.moveTo(pts[a][0], pts[a][1]);
          ctx.lineTo(pts[b][0], pts[b][1]);
        }
        ctx.stroke();
        const dotSprite = sprites.emerald[10];
        if (dotSprite) {
          ctx.globalAlpha = 0.45 * I;
          for (const [x, y] of pts) ctx.drawImage(dotSprite, x - 5, y - 5);
          ctx.globalAlpha = 1;
        }
      }

      // Orbital rings with a travelling highlight and a satellite node.
      for (const ring of scene.rings) {
        const tiltX = ring.tilt + 0.12 * Math.sin(t * 0.05 + ring.phase);
        const spinY = t * ring.spin + ring.phase;
        const N = 96;
        const pts: Array<[number, number]> = [];
        for (let j = 0; j < N; j++) {
          const th = (TAU * j) / N;
          const r = rot([Math.cos(th) * ring.r, Math.sin(th) * ring.r, 0], tiltX, spinY);
          pts.push(P(0, 0, ring.z, r[0], r[1], r[2]));
        }
        ctx.strokeStyle = `rgba(${ACCENT},${0.1 * I})`;
        ctx.beginPath();
        pts.forEach(([x, y], j) => (j === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
        ctx.closePath();
        ctx.stroke();

        const head = Math.floor((((t * 0.08 + ring.phase) % 1) + 1) % 1 * N);
        ctx.strokeStyle = `rgba(167,243,208,${0.5 * I})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let k = 0; k <= 18; k++) {
          const [x, y] = pts[(head + k) % N];
          if (k === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.lineWidth = 1;
        const sat = pts[head];
        if (sprites.emerald[16]) {
          ctx.globalAlpha = 0.9 * I;
          ctx.drawImage(sprites.emerald[16], sat[0] - 8, sat[1] - 8);
          ctx.globalAlpha = 1;
        }
      }

      // Luminous waves with light running along each line.
      for (let i = 0; i < cfg.waves; i++) {
        const y0 = H * (0.22 + (0.56 * (i + 0.5)) / cfg.waves);
        const amp = 14 + 8 * i;
        const offs = (((t * 30 + i * 220) % (W * 1.6)) + W * 1.6) % (W * 1.6) - W * 0.3;
        const g = ctx.createLinearGradient(offs, 0, offs + W * 0.8, 0);
        g.addColorStop(0, `rgba(${ACCENT},0)`);
        g.addColorStop(0.5, `rgba(${ACCENT},0.42)`);
        g.addColorStop(1, `rgba(${ACCENT},0)`);
        ctx.strokeStyle = g;
        ctx.globalAlpha = I;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (let x = 0; x <= W; x += 24) {
          const y = y0 + Math.sin(x * 0.0045 + t * 0.5 + i * 1.7) * amp + Math.sin(x * 0.0017 - t * 0.21) * amp * 0.6;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.lineWidth = 1;
      }

      // Depth-sorted particles. Nearby particles are nudged by the cursor.
      const particleScreen: Array<[number, number, number]> = [];
      for (const p of scene.particles) {
        const [px, py] = P(p.nx, p.ny, p.z, 0, 0, 0);
        particleScreen.push([px, py, p.z]);
      }

      if (cfg.network) {
        const limit = Math.min(particleScreen.length, 60);
        ctx.lineWidth = 1;
        for (let i = 0; i < limit; i++) {
          for (let j = i + 1; j < limit; j++) {
            const dx = particleScreen[i][0] - particleScreen[j][0];
            const dy = particleScreen[i][1] - particleScreen[j][1];
            const d = Math.hypot(dx, dy);
            if (d < 130) {
              ctx.strokeStyle = `rgba(${ACCENT},${0.16 * (1 - d / 130) * I})`;
              ctx.beginPath();
              ctx.moveTo(particleScreen[i][0], particleScreen[i][1]);
              ctx.lineTo(particleScreen[j][0], particleScreen[j][1]);
              ctx.stroke();
            }
          }
        }
      }

      scene.particles.forEach((p, idx) => {
        let [x, y] = particleScreen[idx];
        const z = p.z;
        const fade = smooth(clamp((z - Z_NEAR) / 0.35, 0, 1)) * smooth(clamp((Z_FAR - z) / 1.0, 0, 1));
        let a = (0.25 + 0.6 / z) * fade * I;
        if (mouse.active) {
          const dx = x - mouse.x;
          const dy = y - mouse.y;
          const d = Math.hypot(dx, dy);
          if (d < 150 && d > 0.01) {
            const k = 1 - d / 150;
            x += (dx / d) * k * 18;
            y += (dy / d) * k * 18;
            a *= 1 + k * 1.2;
          }
        }
        const set = p.silver ? (dark ? sprites.silverDark : sprites.silverLight) : sprites.emerald;
        const bucket = bucketFor(5 + 12 / z);
        const sprite = set[bucket];
        if (!sprite) return;
        ctx.globalAlpha = clamp(a, 0, 1);
        ctx.drawImage(sprite, x - bucket / 2, y - bucket / 2);
      });
      ctx.globalAlpha = 1;

      // Metallic shards: faceted tetrahedra whose lit faces catch the light.
      for (const s of scene.shards) {
        const fade = smooth(clamp((s.z - 0.9) / 0.4, 0, 1)) * smooth(clamp((3.8 - s.z) / 0.6, 0, 1));
        if (fade <= 0.01) continue;
        const rotated = SHARD_VERTS.map((v) => rot(v, s.ax, s.ay));
        const pts = rotated.map((r) => P(s.nx, s.ny, s.z, r[0] * s.s, r[1] * s.s, r[2] * s.s));
        for (const [a, b, c] of SHARD_FACES) {
          const ua = [rotated[b][0] - rotated[a][0], rotated[b][1] - rotated[a][1], rotated[b][2] - rotated[a][2]];
          const va = [rotated[c][0] - rotated[a][0], rotated[c][1] - rotated[a][1], rotated[c][2] - rotated[a][2]];
          const n = [ua[1] * va[2] - ua[2] * va[1], ua[2] * va[0] - ua[0] * va[2], ua[0] * va[1] - ua[1] * va[0]];
          if (n[2] >= 0) continue; // only camera-facing faces are filled
          const shade = clamp(0.5 + 0.5 * (-n[0] * 0.4 + -n[1] * 0.6 + -n[2] * 0.7), 0, 1);
          ctx.fillStyle = `rgba(${inkRgb},${(0.03 + 0.1 * shade) * fade * lum})`;
          ctx.beginPath();
          ctx.moveTo(pts[a][0], pts[a][1]);
          ctx.lineTo(pts[b][0], pts[b][1]);
          ctx.lineTo(pts[c][0], pts[c][1]);
          ctx.closePath();
          ctx.fill();
        }
        ctx.strokeStyle = `rgba(${inkRgb},${0.24 * fade * lum})`;
        ctx.beginPath();
        for (const [a, b] of SHARD_EDGES) {
          ctx.moveTo(pts[a][0], pts[a][1]);
          ctx.lineTo(pts[b][0], pts[b][1]);
        }
        ctx.stroke();
      }

      // Cursor light: a soft pool of emerald that follows the pointer.

    };

    const frame = (now: number) => {
      const rawDt = (now - last) / 1000;
      const dt = clamp(rawDt, 0, 0.05);
      last = now;
      t += dt;
      if (rawDt > 0.045) slowFor += rawDt;
      else slowFor = Math.max(0, slowFor - rawDt * 0.5);
      if (slowFor > 2.5 && quality > 0.4) {
        quality = Math.max(0.4, quality - 0.2);
        slowFor = 0;
        scene = buildScene(cfg, narrow, quality);
      }
      step(dt);
      draw();
      raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (running || reduce) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    const sizeCanvas = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      refreshMaxScroll();
      const dpr = Math.min(window.devicePixelRatio || 1, W < 768 ? 1.25 : 1.5);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      glow.width = Math.max(1, Math.ceil(W * GLOW));
      glow.height = Math.max(1, Math.ceil(H * GLOW));
      gctx.setTransform(GLOW, 0, 0, GLOW, 0, 0);
      const nowNarrow = W < 768;
      if (nowNarrow !== narrow) {
        narrow = nowNarrow;
        scene = buildScene(cfg, narrow, quality);
      }
      if (reduce) {
        step(0);
        draw();
      }
    };

    const themeObserver = new MutationObserver(() => {
      dark = document.documentElement.classList.contains('dark');
      if (reduce) draw();
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    const onScroll = () => {
      scrollTarget = window.scrollY;
      refreshMaxScroll();
      if (reduce) {
        scrollS = scrollTarget;
        draw();
      }
    };
    const onPointer = (e: PointerEvent) => {
      mouse = { x: e.clientX, y: e.clientY, active: true };
    };
    const onLeave = () => {
      mouse.active = false;
    };
    const onVisibility = () => {
      if (document.hidden) stop();
      else start();
    };

    sizeCanvas();
    lightX = W * 0.62;
    lightY = H * 0.34;
    scrollS = scrollTarget;
    if (reduce) {
      t = 8;
      step(0);
      draw();
    }
    readyRef.current?.();

    window.addEventListener('resize', sizeCanvas);
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    if (fine && !reduce) {
      window.addEventListener('pointermove', onPointer, { passive: true });
      document.documentElement.addEventListener('pointerleave', onLeave);
    }
    start();

    return () => {
      stop();
      window.removeEventListener('resize', sizeCanvas);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVisibility);
      themeObserver.disconnect();
      window.removeEventListener('pointermove', onPointer);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, [variant]);

  return <canvas ref={canvasRef} aria-hidden="true" className="dv-vault-canvas" />;
}
