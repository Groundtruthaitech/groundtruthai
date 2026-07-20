/**
 * TerrainChamber — /scan 3D analysis chamber (scan.md §2, design.md §8.2).
 * Displaced terrain mesh from /tex-elevation.png (graphite shader, cyan
 * elevation contours, fresnel rim) floating above a teal platform ring.
 * Volumetric scan cone sweeps lawn-mower passes (surface ignites cyan);
 * 5 sensor orbs feed curved teal fusion streams into the terrain (FUSE+),
 * converging into a core orb (COMPILE) that overcharges and releases a gold
 * shockwave → Revelation. 4 gold subsurface anomaly volumes bloom beneath
 * the translucent surface during INFER and gain designation tags in RANK.
 *
 * Driven by `clockRef` ({t, progress, phase 0–6}) from the page master
 * timeline — all motion reads it inside useFrame (no re-render churn).
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { MutableRefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import type { ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import { motion } from 'framer-motion';
import * as THREE from 'three';
import { ANOMALIES, STREAMS } from '@/components/scan/scanData';
import { useRenderBudget } from '@/hooks/use-render-budget';

export interface ScanClock {
  /** Scan seconds (0 → SCAN_DURATION). */
  t: number;
  /** 0–1 overall progress. */
  progress: number;
  /** Phase index 0–5; 6 = COMPILE complete (charged silence / shockwave). */
  phase: number;
}

interface Shared {
  clock: MutableRefObject<ScanClock>;
  /** Lawn-mower sweep position (world x/z) + active flag. */
  sweep: { x: number; z: number; active: boolean };
  /** 0–1 collapse of all streams/stage on abort. */
  collapse: number;
  /** 0–1 stage slow-down (charged silence). */
  slow: number;
  aborting: boolean;
  hoverStream: number | null;
  reveal: boolean;
}

const CYAN = new THREE.Color('#37E6FF');
const TEAL = new THREE.Color('#17D4C0');
const GOLD = new THREE.Color('#D9B45B');

function smoothstep(a: number, b: number, x: number) {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
}

/* ── elevation sampler (JS mirror of the displacement texture) ─────────── */
function useElevationSampler() {
  const [sampler, setSampler] = useState<((x: number, z: number) => number) | null>(null);
  useEffect(() => {
    let alive = true;
    const img = new Image();
    img.src = '/tex-elevation.png';
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, 256, 256);
      const data = ctx.getImageData(0, 0, 256, 256).data;
      if (!alive) return;
      setSampler(() => (x: number, z: number) => {
        // plane local → uv (world x = local x, world z = −local y)
        const u = Math.min(1, Math.max(0, x / 2.6 + 0.5));
        const v = Math.min(1, Math.max(0, 0.5 - z / 2.6));
        // three.js textures are flipY: v=1 → image row 0
        const px = Math.min(255, Math.floor(u * 256));
        const py = Math.min(255, Math.floor((1 - v) * 256));
        return data[(py * 256 + px) * 4] / 255;
      });
    };
    return () => {
      alive = false;
    };
  }, []);
  return sampler;
}

/* ── terrain mesh (graphite + cyan contours + scan ignite) ─────────────── */
function TerrainMesh({ shared }: { shared: Shared }) {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  const prevPhase = useRef(0);
  const bumpUntil = useRef(-1);

  useEffect(() => {
    let alive = true;
    new THREE.TextureLoader().load('/tex-elevation.png', (t) => {
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
      t.minFilter = THREE.LinearFilter;
      if (alive) setTex(t);
    });
    return () => {
      alive = false;
    };
  }, []);

  const material = useMemo(() => {
    if (!tex) return null;
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uElevation: { value: tex },
        uEntry: { value: 0 },
        uCyan: { value: CYAN },
        uScan: { value: new THREE.Vector2(0, 0) },
        uScanActive: { value: 0 },
        uOpacity: { value: 0.96 },
        uDim: { value: 1 },
      },
      vertexShader: /* glsl */ `
        uniform sampler2D uElevation;
        uniform float uEntry;
        varying float vElev;
        varying vec2 vLocal;
        varying vec3 vNormalW;
        varying vec3 vPosW;
        void main() {
          vec3 p = position;
          float e = texture2D(uElevation, uv).r;
          vElev = e;
          // rows cascade in from the back (stagger via uv.y window)
          float row = smoothstep(0.0, 1.0, clamp(uEntry * 1.35 - (1.0 - uv.y) * 0.35, 0.0, 1.0));
          p.z += e * 0.30 * row;
          p.z -= (1.0 - row) * 0.45;
          vLocal = position.xy;
          float texel = 1.0 / 256.0;
          float ex = texture2D(uElevation, uv + vec2(texel, 0.0)).r - texture2D(uElevation, uv - vec2(texel, 0.0)).r;
          float ey = texture2D(uElevation, uv + vec2(0.0, texel)).r - texture2D(uElevation, uv - vec2(0.0, texel)).r;
          vec3 n = normalize(vec3(-ex * 0.30 * row / (2.0 * texel * 2.6), -ey * 0.30 * row / (2.0 * texel * 2.6), 1.0));
          vNormalW = normalize(normalMatrix * n);
          vec4 wp = modelMatrix * vec4(p, 1.0);
          vPosW = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uCyan;
        uniform vec2 uScan;
        uniform float uScanActive;
        uniform float uOpacity;
        uniform float uDim;
        varying float vElev;
        varying vec2 vLocal;
        varying vec3 vNormalW;
        varying vec3 vPosW;
        void main() {
          vec3 graphite = mix(vec3(0.032, 0.053, 0.094), vec3(0.067, 0.102, 0.169), vElev);
          float bands = vElev * 9.0;
          float g = abs(fract(bands) - 0.5);
          float aa = fwidth(bands) * 1.4 + 0.03;
          float line = 1.0 - smoothstep(0.0, aa, g);
          vec3 col = graphite + uCyan * line * (0.16 + 0.38 * vElev);
          vec3 vdir = normalize(cameraPosition - vPosW);
          float fres = pow(1.0 - abs(dot(normalize(vNormalW), vdir)), 2.2);
          col += uCyan * fres * 0.30;
          float ig = smoothstep(0.30, 0.0, distance(vLocal, uScan)) * uScanActive;
          col += uCyan * ig * 1.25;
          col *= uDim;
          gl_FragColor = vec4(col, uOpacity);
        }
      `,
    });
  }, [tex]);

  useFrame((state, delta) => {
    const m = material;
    if (!m) return;
    const { phase, t } = shared.clock.current;
    // entry cascade 1200ms
    m.uniforms.uEntry.value = Math.min(1, m.uniforms.uEntry.value + delta / 1.2);
    // scan sweep position (world x/z → plane local: x, −z)
    m.uniforms.uScan.value.set(shared.sweep.x, -shared.sweep.z);
    m.uniforms.uScanActive.value +=
      ((shared.sweep.active ? 1 : 0) - m.uniforms.uScanActive.value) * Math.min(1, delta * 3);
    // revelation: 40% more translucent
    const targetOpacity = shared.reveal ? 0.58 : 0.96;
    m.uniforms.uOpacity.value += (targetOpacity - m.uniforms.uOpacity.value) * Math.min(1, delta * 2.5);
    if (shared.collapse > 0) m.uniforms.uOpacity.value = Math.max(0.12, m.uniforms.uOpacity.value - shared.collapse * delta * 1.4);
    // phase transition: chamber flash-reacts (+6% light for 300ms)
    if (phase !== prevPhase.current) {
      prevPhase.current = phase;
      bumpUntil.current = state.clock.elapsedTime + 0.3;
    }
    const bump = state.clock.elapsedTime < bumpUntil.current ? 1.06 : 1;
    // discovery heartbeat: chamber dims −10% for 600ms at first bloom (26.75s)
    const hb = t - 26.75;
    const dim = hb > 0 && hb < 0.6 ? 1 - 0.1 * Math.sin((hb / 0.6) * Math.PI) : 1;
    m.uniforms.uDim.value = dim * bump;
  });

  if (!material) return null;
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} material={material} renderOrder={1}>
      <planeGeometry args={[2.6, 2.6, 150, 150]} />
    </mesh>
  );
}

/* ── platform ring (1px teal orbit + ticks, 40s rotation, draw-on) ─────── */
function PlatformRing({ shared }: { shared: Shared }) {
  const group = useRef<THREE.Group>(null);
  const born = useRef(-1);
  const ticks = useMemo(() => Array.from({ length: 60 }, (_, i) => (i / 60) * Math.PI * 2), []);
  useFrame((state, delta) => {
    const g = group.current;
    if (!g) return;
    if (born.current < 0) born.current = state.clock.elapsedTime;
    const slow = 1 - shared.slow * 0.5;
    g.rotation.y += ((Math.PI * 2) / 40) * delta * slow * (1 - shared.collapse);
    const e = smoothstep(0, 0.8, state.clock.elapsedTime - born.current);
    g.scale.setScalar(Math.max(0.001, e));
  });
  return (
    <group ref={group} position={[0, -0.3, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.75, 0.0035, 8, 180]} />
        <meshBasicMaterial color={TEAL} transparent opacity={0.55} />
      </mesh>
      {ticks.map((a) => (
        <mesh key={a} position={[Math.cos(a) * 1.75, 0, Math.sin(a) * 1.75]} rotation={[0, -a, 0]}>
          <boxGeometry args={[0.0035, 0.02, 0.012]} />
          <meshBasicMaterial color={TEAL} transparent opacity={0.4} />
        </mesh>
      ))}
    </group>
  );
}

/* ── scan cone + satellite glyph (lawn-mower sweeps) ───────────────────── */
function ScanCone({ shared }: { shared: Shared }) {
  const cone = useRef<THREE.Mesh>(null);
  const coneMat = useRef<THREE.MeshBasicMaterial>(null);
  const sat = useRef<THREE.Group>(null);
  const splash = useRef<THREE.Mesh>(null);
  const splashMat = useRef<THREE.MeshBasicMaterial>(null);

  useFrame((state) => {
    const { t, progress } = shared.clock.current;
    const active = progress >= 0.3 && shared.collapse < 0.9;
    shared.sweep.active = active;
    if (active) {
      const fuseT = Math.max(0, t - 13.5);
      const passDur = 3.2;
      const k = Math.floor(fuseT / passDur);
      const lt = (fuseT % passDur) / passDur;
      const z = -1.05 + (k % 9) * 0.26;
      const x = k % 2 === 0 ? -1.15 + 2.3 * lt : 1.15 - 2.3 * lt;
      shared.sweep.x = x;
      shared.sweep.z = z;
    }
    const el = state.clock.elapsedTime;
    const sway = { x: Math.cos(el * 0.5) * 0.22, z: Math.sin(el * 0.5) * 0.22 };
    const sx = shared.sweep.x + sway.x;
    const sz = shared.sweep.z + sway.z;
    const sy = 1.55;
    if (sat.current) {
      sat.current.position.set(sx, sy, sz);
      sat.current.rotation.y = el * 0.8;
    }
    if (cone.current) {
      cone.current.position.set(sx, sy - 0.72, sz);
      cone.current.visible = active;
    }
    if (coneMat.current) coneMat.current.opacity = active ? 0.075 : 0;
    if (splash.current) {
      splash.current.position.set(shared.sweep.x, 0.012, shared.sweep.z);
      splash.current.visible = active;
    }
    if (splashMat.current && active) {
      splashMat.current.opacity = 0.16 + 0.1 * Math.sin(el * 6);
    }
  });

  return (
    <>
      {/* satellite glyph */}
      <group ref={sat}>
        <mesh>
          <octahedronGeometry args={[0.045, 0]} />
          <meshBasicMaterial color={CYAN} transparent opacity={0.9} />
        </mesh>
        <mesh rotation={[Math.PI / 2.4, 0, 0]}>
          <torusGeometry args={[0.075, 0.002, 6, 40]} />
          <meshBasicMaterial color={CYAN} transparent opacity={0.5} />
        </mesh>
      </group>
      {/* volumetric cone (apex at satellite) */}
      <mesh ref={cone} renderOrder={4}>
        <coneGeometry args={[0.36, 1.44, 24, 1, true]} />
        <meshBasicMaterial
          ref={coneMat}
          color={CYAN}
          transparent
          opacity={0}
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      {/* ground splash */}
      <mesh ref={splash} rotation={[-Math.PI / 2, 0, 0]} renderOrder={3}>
        <circleGeometry args={[0.3, 32]} />
        <meshBasicMaterial
          ref={splashMat}
          color={CYAN}
          transparent
          opacity={0.15}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </>
  );
}

/* ── sensor source orb (lights during INGEST, hover links to stream) ───── */
function SensorOrb({
  index,
  shared,
  onHover,
}: {
  index: number;
  shared: Shared;
  onHover: (i: number | null) => void;
}) {
  const def = STREAMS[index];
  const mesh = useRef<THREE.Mesh>(null);
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  const halo = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = shared.clock.current.t;
    const litAt = 0.8 + index * 0.4; // INGEST stagger 400ms
    const lit = smoothstep(litAt, litAt + 0.3, t);
    // test pulse on light-up
    const pk = (t - litAt) / 0.5;
    const pulse = pk > 0 && pk < 1 ? 1 + 0.6 * Math.sin(pk * Math.PI) : 1;
    const hovered = shared.hoverStream === index;
    const dimmed = shared.hoverStream !== null && !hovered;
    const collapse = 1 - shared.collapse;
    if (mesh.current) mesh.current.scale.setScalar(Math.max(0.001, lit * pulse * collapse * (hovered ? 1.3 : 1)));
    if (mat.current) {
      mat.current.opacity = (0.25 + 0.7 * lit) * (dimmed ? 0.5 : 1) * collapse;
      mat.current.color.lerp(hovered ? GOLD : CYAN, 0.15);
    }
    if (halo.current) {
      halo.current.scale.setScalar(1 + 0.18 * Math.sin(state.clock.elapsedTime * 2 + index));
      const hm = halo.current.material as THREE.MeshBasicMaterial;
      hm.opacity = 0.14 * lit * collapse * (hovered ? 2 : 1);
    }
  });

  return (
    <group position={def.orb}>
      <mesh
        ref={mesh}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHover(index);
        }}
        onPointerOut={() => onHover(null)}
      >
        <sphereGeometry args={[0.045, 18, 18]} />
        <meshBasicMaterial ref={mat} color={CYAN} transparent opacity={0.25} />
      </mesh>
      <mesh ref={halo}>
        <sphereGeometry args={[0.085, 14, 14]} />
        <meshBasicMaterial color={CYAN} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <Html center distanceFactor={6} position={[0, 0.12, 0]} className="pointer-events-none" zIndexRange={[10, 0]}>
        <div
          className="whitespace-nowrap font-mono text-[9px] font-medium uppercase tracking-label"
          style={{ color: 'rgba(132,152,176,0.85)', textShadow: '0 0 8px rgba(2,4,8,0.9)' }}
        >
          {def.name}
        </div>
      </Html>
    </group>
  );
}

/* ── curved fusion particle stream (orb → terrain / core orb) ──────────── */
const STREAM_PARTICLES = 46;

function FusionStream({ index, shared }: { index: number; shared: Shared }) {
  const def = STREAMS[index];
  const points = useRef<THREE.Points>(null);
  const curve = useMemo(
    () =>
      new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(...def.orb),
        new THREE.Vector3(def.orb[0] * 0.35, 1.45, def.orb[2] * 0.35),
        new THREE.Vector3(0, 0.22, 0),
      ),
    [def],
  );
  const { geometry, material } = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(STREAM_PARTICLES * 3), 3));
    const m = new THREE.PointsMaterial({
      color: TEAL,
      size: 0.024,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    return { geometry: g, material: m };
  }, []);

  useFrame((state) => {
    const { progress } = shared.clock.current;
    const pts = points.current;
    if (!pts) return;
    // streams ramp in during FUSE (0→full over ~1.5s)
    let strength = smoothstep(0.3, 0.333, progress);
    // converge into the core orb during COMPILE
    const conv = smoothstep(0.955, 1.0, progress);
    curve.v2.set(0, 0.22 + conv * 0.73, 0);
    // hover linking: own stream brightens, others dim 40%
    const hovered = shared.hoverStream === index;
    const dimmed = shared.hoverStream !== null && !hovered;
    if (dimmed) strength *= 0.6;
    if (hovered) strength = Math.min(1.25, strength * 1.6 + 0.1);
    strength *= 1 - shared.collapse;
    material.opacity = strength * 0.85;

    const speed = 0.32 * (1 - shared.slow * 0.5);
    const attr = pts.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < STREAM_PARTICLES; i++) {
      const k = (state.clock.elapsedTime * speed + i / STREAM_PARTICLES) % 1;
      const p = curve.getPoint(k);
      attr.setXYZ(i, p.x, p.y, p.z);
    }
    attr.needsUpdate = true;
  });

  return <points ref={points} geometry={geometry} material={material} renderOrder={5} />;
}

/* ── subsurface anomaly volume + surface ring + RANK tag ───────────────── */
function AnomalyVolume({
  index,
  shared,
  surfaceY,
  onTip,
}: {
  index: number;
  shared: Shared;
  surfaceY: number;
  onTip: (i: number | null, e: ThreeEvent<MouseEvent>) => void;
}) {
  const def = ANOMALIES[index];
  const glow = useRef<THREE.Mesh>(null);
  const core = useRef<THREE.Mesh>(null);
  const ring = useRef<THREE.Mesh>(null);
  const [tagIn, setTagIn] = useState(false);

  useFrame((_, delta) => {
    const { t, progress } = shared.clock.current;
    const bloom = smoothstep(def.bloomAt, def.bloomAt + 2, t); // emissive 0→1 over 2s
    const pulse = 0.8 + 0.2 * Math.sin((t * Math.PI * 2) / 2.4);
    const revealBoost = shared.reveal ? 1.45 : 1;
    const collapse = 1 - shared.collapse;
    const o = bloom * pulse * revealBoost * collapse;
    if (glow.current) {
      const m = glow.current.material as THREE.MeshBasicMaterial;
      m.opacity = 0.5 * o;
      glow.current.scale.set(1 + 0.12 * pulse, 1 + 0.12 * pulse, 1 + 0.12 * pulse);
    }
    if (core.current) {
      const m = core.current.material as THREE.MeshBasicMaterial;
      m.opacity = 0.85 * o;
    }
    if (ring.current) {
      const m = ring.current.material as THREE.MeshBasicMaterial;
      m.opacity = 0.3 * bloom * collapse;
      ring.current.rotation.z += delta * 0.2;
    }
    // RANK: designation tags fade in (stagger 300ms)
    if (!tagIn && progress >= 0.8 + index * 0.006) setTagIn(true);
  });

  return (
    <>
      <group position={def.pos}>
        <mesh
          ref={glow}
          scale={def.scale}
          onClick={(e) => {
            if (e.delta > 6) return;
            e.stopPropagation();
            onTip(index, e);
          }}
          onPointerOver={(e) => e.stopPropagation()}
        >
          <sphereGeometry args={[1, 20, 20]} />
          <meshBasicMaterial color={GOLD} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
        <mesh ref={core} scale={[def.scale[0] * 0.45, def.scale[1] * 0.45, def.scale[2] * 0.45]}>
          <sphereGeometry args={[1, 14, 14]} />
          <meshBasicMaterial color={GOLD} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
        {/* RANK designation tag with leader line */}
        {tagIn && (
          <Html
            center
            distanceFactor={6}
            position={[0, def.scale[1] + 0.32, 0]}
            className="pointer-events-none"
            zIndexRange={[10, 0]}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col items-center"
            >
              <div
                className="whitespace-nowrap border border-gt-gold/50 bg-gt-void/80 px-1.5 py-0.5 font-mono text-[9px] font-medium tracking-label text-gt-gold"
                style={{ boxShadow: '0 0 14px rgba(217,180,91,0.3)' }}
              >
                {def.designation}
              </div>
              <div className="h-5 w-px bg-gt-gold/50" />
            </motion.div>
          </Html>
        )}
      </group>
      {/* faint gold contour ring on the surface above */}
      <mesh ref={ring} position={[def.pos[0], surfaceY + 0.012, def.pos[2]]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}>
        <ringGeometry args={[def.scale[0] * 1.25, def.scale[0] * 1.35, 40]} />
        <meshBasicMaterial color={GOLD} transparent opacity={0} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
    </>
  );
}

/* ── live-confidence tooltip (INFER/RANK click) ────────────────────────── */
function ConfidenceTip({ index, onClose }: { index: number; onClose: () => void }) {
  const def = ANOMALIES[index];
  const [val, setVal] = useState(def.conf - 2.3);
  useEffect(() => {
    const id = window.setInterval(() => {
      setVal((v) => {
        const next = v + (def.conf - v) * 0.16 + (Math.random() - 0.42) * 0.22;
        return next > def.conf ? def.conf + (Math.random() - 0.5) * 0.05 : next;
      });
    }, 90);
    const stop = window.setTimeout(onClose, 5200);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(stop);
    };
  }, [def.conf, onClose]);

  return (
    <Html center distanceFactor={6} position={[def.pos[0], def.pos[1] + def.scale[1] + 0.55, def.pos[2]]} zIndexRange={[20, 0]}>
      <motion.div
        initial={{ opacity: 0, y: 6, scale: 0.92 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="clip-notch holo-surface pointer-events-none whitespace-nowrap px-3 py-2"
      >
        <div className="font-mono text-[10px] font-medium tracking-label text-gt-gold">{def.designation}</div>
        <div className="mt-0.5 font-mono text-[12px] tabular-nums text-gt-platinum">
          {val.toFixed(1)}% <span className="text-gt-teal">▲</span>
        </div>
      </motion.div>
    </Html>
  );
}

/* ── core orb (streams converge) + gold shockwave (COMPILE → Revelation) ─ */
function CoreOrb({ shared, onShockwave }: { shared: Shared; onShockwave: () => void }) {
  const orb = useRef<THREE.Mesh>(null);
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  const ring1 = useRef<THREE.Mesh>(null);
  const ring2 = useRef<THREE.Mesh>(null);
  const fired = useRef(false);
  const shockT = useRef(-1);

  useFrame((state) => {
    const { progress, phase } = shared.clock.current;
    const el = state.clock.elapsedTime;
    // orb powers up from FUSE, overcharges through COMPILE
    const power = smoothstep(0.3, 0.36, progress);
    const over = smoothstep(0.95, 1.0, progress);
    const collapse = 1 - shared.collapse;
    if (orb.current) {
      const s = (0.55 + 0.45 * power + 0.6 * over) * collapse;
      orb.current.scale.setScalar(Math.max(0.001, s));
      orb.current.position.y = 0.95 + Math.sin(el * 1.4) * 0.03;
    }
    if (mat.current) {
      mat.current.opacity = (0.35 + 0.6 * power) * collapse;
      mat.current.color.lerp(over > 0.5 || phase >= 6 ? GOLD : TEAL, 0.08);
    }
    // fire the shockwave once when COMPILE completes
    if (phase >= 6 && !fired.current) {
      fired.current = true;
      shockT.current = el;
      onShockwave();
    }
    if (shockT.current >= 0) {
      const k = Math.min(1, (el - shockT.current) / 1.6);
      const ez = 1 - Math.pow(1 - k, 3);
      [ring1.current, ring2.current].forEach((r, i) => {
        if (!r) return;
        const kk = Math.min(1, Math.max(0, k - i * 0.12));
        const e2 = 1 - Math.pow(1 - kk, 3);
        r.scale.setScalar(Math.max(0.001, 0.05 + e2 * 2.2));
        const m = r.material as THREE.MeshBasicMaterial;
        m.opacity = (1 - kk) * 0.85;
      });
      if (k >= 1) shockT.current = -1;
      void ez;
    }
  });

  return (
    <>
      <mesh ref={orb} position={[0, 0.95, 0]}>
        <sphereGeometry args={[0.06, 20, 20]} />
        <meshBasicMaterial ref={mat} color={TEAL} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      {/* gold shockwave rings (scale 0→2.2, fade 1.6s) */}
      <mesh ref={ring1} position={[0, 0.14, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={6}>
        <ringGeometry args={[0.94, 1, 72]} />
        <meshBasicMaterial color={GOLD} transparent opacity={0} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh ref={ring2} position={[0, 0.14, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={6}>
        <ringGeometry args={[0.9, 0.98, 72]} />
        <meshBasicMaterial color={GOLD} transparent opacity={0} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
    </>
  );
}

/* ── volumetric haze plane + rising dust ───────────────────────────────── */
function HazeAndDust({ shared }: { shared: Shared }) {
  const hazeTex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
    g.addColorStop(0, 'rgba(55,230,255,0.10)');
    g.addColorStop(0.55, 'rgba(55,230,255,0.04)');
    g.addColorStop(1, 'rgba(55,230,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }, []);
  const haze = useRef<THREE.Mesh>(null);
  const dust = useRef<THREE.Points>(null);
  const dustGeo = useMemo(() => {
    const N = 130;
    const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const r = Math.sqrt(Math.random()) * 1.6;
      const a = Math.random() * Math.PI * 2;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = Math.random() * 1.3;
      pos[i * 3 + 2] = Math.sin(a) * r;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);

  useFrame((_, delta) => {
    const collapse = 1 - shared.collapse;
    if (haze.current) {
      haze.current.rotation.z += delta * 0.02;
      const m = haze.current.material as THREE.MeshBasicMaterial;
      m.opacity = 0.5 * collapse;
    }
    const d = dust.current;
    if (d) {
      const attr = d.geometry.getAttribute('position') as THREE.BufferAttribute;
      const slow = 1 - shared.slow * 0.5;
      for (let i = 0; i < attr.count; i++) {
        let y = attr.getY(i) + delta * 0.055 * slow;
        if (y > 1.3) y = 0;
        attr.setY(i, y);
      }
      attr.needsUpdate = true;
      (d.material as THREE.PointsMaterial).opacity = 0.28 * collapse;
    }
  });

  return (
    <>
      <mesh ref={haze} position={[0, 0.42, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={7}>
        <circleGeometry args={[2.0, 40]} />
        <meshBasicMaterial map={hazeTex} transparent opacity={0.5} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <points ref={dust} geometry={dustGeo} renderOrder={7}>
        <pointsMaterial color="#7DA5CD" size={0.012} transparent opacity={0.28} depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation />
      </points>
    </>
  );
}

/* ── camera rig: drag orbit (pitch clamped ±30°), wheel zoom ───────────── */
function CameraRig({ shared, dragRef }: { shared: Shared; dragRef: MutableRefObject<{ az: number; pol: number; r: number }> }) {
  const { camera } = useThree();
  const cur = useRef({ az: 0.62, pol: 1.02, r: 4.1 });
  useFrame((_, delta) => {
    const slow = 1 - shared.slow * 0.5;
    // idle drift
    if (!shared.aborting && shared.clock.current.phase < 6) {
      dragRef.current.az += delta * 0.02 * slow;
    }
    const k = Math.min(1, delta * 5);
    cur.current.az += (dragRef.current.az - cur.current.az) * k;
    cur.current.pol += (dragRef.current.pol - cur.current.pol) * k;
    cur.current.r += (dragRef.current.r - cur.current.r) * k;
    const { az, pol, r } = cur.current;
    camera.position.set(
      r * Math.sin(pol) * Math.sin(az),
      0.1 + r * Math.cos(pol),
      r * Math.sin(pol) * Math.cos(az),
    );
    camera.lookAt(0, 0.1, 0);
  });
  return null;
}

/* ── scene composition ─────────────────────────────────────────────────── */
function Scene({
  clockRef,
  hoverStream,
  reveal,
  aborting,
  dragRef,
  bloomEnabled,
}: {
  clockRef: MutableRefObject<ScanClock>;
  hoverStream: number | null;
  reveal: boolean;
  aborting: boolean;
  dragRef: MutableRefObject<{ az: number; pol: number; r: number }>;
  bloomEnabled: boolean;
}) {
  const sampler = useElevationSampler();
  const [bloomBoost, setBloomBoost] = useState(false);
  const [tip, setTip] = useState<number | null>(null);

  const shared = useMemo<Shared>(
    () => ({
      clock: clockRef,
      sweep: { x: 0, z: 0, active: false },
      collapse: 0,
      slow: 0,
      aborting: false,
      hoverStream: null,
      reveal: false,
    }),
    [clockRef],
  );

  // mirror props into the shared frame-state
  useEffect(() => {
    shared.hoverStream = hoverStream;
  }, [hoverStream, shared]);
  useEffect(() => {
    shared.reveal = reveal;
  }, [reveal, shared]);

  useFrame((_, delta) => {
    shared.collapse += ((aborting ? 1 : 0) - shared.collapse) * Math.min(1, delta * 2.6);
    shared.slow += ((clockRef.current.phase >= 6 ? 1 : 0) - shared.slow) * Math.min(1, delta * 3);
    shared.aborting = aborting;
  });

  return (
    <>
      <CameraRig shared={shared} dragRef={dragRef} />
      <TerrainMesh shared={shared} />
      <PlatformRing shared={shared} />
      <ScanCone shared={shared} />
      {STREAMS.map((s, i) => (
        <SensorOrb key={s.name} index={i} shared={shared} onHover={(h) => (shared.hoverStream = h ?? hoverStream)} />
      ))}
      {STREAMS.map((s, i) => (
        <FusionStream key={`stream-${s.name}`} index={i} shared={shared} />
      ))}
      {ANOMALIES.map((a, i) => (
        <AnomalyVolume
          key={a.designation}
          index={i}
          shared={shared}
          surfaceY={sampler ? sampler(a.pos[0], a.pos[2]) * 0.3 : 0.12}
          onTip={(idx) => setTip((cur) => (cur === idx ? null : idx))}
        />
      ))}
      {tip !== null && <ConfidenceTip index={tip} onClose={() => setTip(null)} />}
      <CoreOrb shared={shared} onShockwave={() => setBloomBoost(true)} />
      <HazeAndDust shared={shared} />
      {bloomEnabled && <EffectComposer>
        <Bloom
          intensity={bloomBoost ? 0.55 * 1.6 : 0.55}
          luminanceThreshold={0.72}
          luminanceSmoothing={0.18}
          mipmapBlur
        />
      </EffectComposer>}
    </>
  );
}

export interface TerrainChamberProps {
  /** Master scan clock owned by the page (mutated per frame). */
  clockRef: MutableRefObject<ScanClock>;
  /** Hovered fusion-stream index (from the Sensor Fusion panel), else null. */
  hoverStream: number | null;
  /** Revelation state — terrain turns 40% more translucent. */
  reveal: boolean;
  /** Abort sequence — streams collapse, stage dims to void. */
  aborting: boolean;
}

export default function TerrainChamber({ clockRef, hoverStream, reveal, aborting }: TerrainChamberProps) {
  const budget = useRenderBudget();
  const dragRef = useRef({ az: 0.62, pol: 1.02, r: 4.1 });
  const dragging = useRef(false);
  const last = useRef({ x: 0, y: 0 });

  if (!budget.webglAvailable) {
    return <img src="/core-fallback.png" alt="Static terrain chamber fallback" className="absolute inset-0 h-full w-full object-cover opacity-65" />;
  }

  return (
    <div
      className="absolute inset-0"
      data-cursor="scan"
      onPointerDown={(e) => {
        dragging.current = true;
        last.current = { x: e.clientX, y: e.clientY };
        (e.target as Element).setPointerCapture?.(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!dragging.current) return;
        const dx = e.clientX - last.current.x;
        const dy = e.clientY - last.current.y;
        last.current = { x: e.clientX, y: e.clientY };
        dragRef.current.az -= dx * 0.004;
        dragRef.current.pol = THREE.MathUtils.clamp(dragRef.current.pol + dy * 0.003, 0.72, 1.32);
      }}
      onPointerUp={() => {
        dragging.current = false;
      }}
      onPointerLeave={() => {
        dragging.current = false;
      }}
      onWheel={(e) => {
        dragRef.current.r = THREE.MathUtils.clamp(dragRef.current.r + Math.sign(e.deltaY) * 0.3, 2.7, 5.4);
      }}
    >
      <Canvas
        camera={{ position: [2.03, 2.24, 2.89], fov: 40 }}
        dpr={budget.dpr}
        frameloop={budget.frameloop}
        gl={{ antialias: !budget.lowPower, alpha: true, powerPreference: budget.lowPower ? 'low-power' : 'high-performance' }}
        style={{ background: 'transparent' }}
      >
        <Scene clockRef={clockRef} hoverStream={hoverStream} reveal={reveal} aborting={aborting} dragRef={dragRef} bloomEnabled={budget.bloomEnabled} />
      </Canvas>
    </div>
  );
}
