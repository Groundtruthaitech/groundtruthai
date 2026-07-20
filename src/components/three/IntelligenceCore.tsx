/**
 * IntelligenceCore — 3D point-cloud Earth intelligence object (design.md §8.1).
 * ~14k points (dim base, cyan rim), graticule wireframe (0.12), 3 orbiting
 * teal filament toruses (26/38/54s), cyan scan ring sweep (8s) brightening
 * points it crosses, 400-particle dust field. Autorotate 0.4°/frame,
 * drag-to-rotate with inertia, cursor parallax ±2°. Subtle bloom
 * (strength 0.55, threshold 0.72). Loaded lazily by the home hero.
 */
import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';
import { useRenderBudget } from '@/hooks/use-render-budget';

const DIM = new THREE.Color('#45566C');
const CYAN = new THREE.Color('#37E6FF');
const TEAL = new THREE.Color('#17D4C0');

/* ── point-cloud sphere with rim + scan-arc brightening shader ─────────── */
function PointSphere() {
  const { geometry } = useMemo(() => {
    const N = 14000;
    const pos = new Float32Array(N * 3);
    const rnd = new Float32Array(N);
    const golden = Math.PI * (1 + Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / N);
      const theta = golden * i;
      pos[i * 3] = Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = Math.cos(phi);
      pos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta);
      rnd[i] = Math.random();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 1));
    return { geometry: g };
  }, []);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uScan: { value: 0 },
          uDim: { value: DIM },
          uCyan: { value: CYAN },
        },
        vertexShader: /* glsl */ `
          attribute float aRnd;
          uniform float uTime;
          uniform float uScan;
          varying float vRim;
          varying float vScan;
          varying float vRnd;
          void main() {
            vRnd = aRnd;
            vec3 n = normalize(normalMatrix * position);
            vRim = pow(1.0 - abs(n.z), 1.6);
            // scan arc: longitude distance to the sweeping meridian
            float lon = atan(position.z, position.x);
            float d = abs(mod(lon - uScan + 3.14159265, 6.2831853) - 3.14159265);
            vScan = smoothstep(0.55, 0.0, d);
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * mv;
            float twinkle = 0.75 + 0.25 * sin(uTime * (0.6 + aRnd) + aRnd * 40.0);
            gl_PointSize = (1.7 + 2.1 * vRim + 2.4 * vScan) * twinkle * (140.0 / -mv.z);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uDim;
          uniform vec3 uCyan;
          varying float vRim;
          varying float vScan;
          varying float vRnd;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            if (d > 0.5) discard;
            float soft = smoothstep(0.5, 0.12, d);
            vec3 col = mix(uDim, uCyan, clamp(vRim * 0.9 + vScan, 0.0, 1.0));
            float alpha = (0.28 + 0.5 * vRim + 0.65 * vScan) * soft;
            gl_FragColor = vec4(col, alpha);
          }
        `,
      }),
    [],
  );

  useFrame((state) => {
    material.uniforms.uTime.value = state.clock.elapsedTime;
    material.uniforms.uScan.value = state.clock.elapsedTime * ((Math.PI * 2) / 8);
  });

  return <points geometry={geometry} material={material} />;
}

/* ── graticule wireframe ───────────────────────────────────────────────── */
function Graticule() {
  return (
    <mesh>
      <sphereGeometry args={[0.995, 28, 18]} />
      <meshBasicMaterial color="#45566C" wireframe transparent opacity={0.12} />
    </mesh>
  );
}

/* ── teal filament toruses ─────────────────────────────────────────────── */
function FilamentTorus({ radius, tilt, period, opacity = 0.5 }: { radius: number; tilt: [number, number]; period: number; opacity?: number }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (ref.current) ref.current.rotation.z = (state.clock.elapsedTime / period) * Math.PI * 2;
  });
  return (
    <group rotation={[tilt[0], 0, tilt[1]]}>
      <mesh ref={ref}>
        <torusGeometry args={[radius, 0.0035, 8, 220]} />
        <meshBasicMaterial color={TEAL} transparent opacity={opacity} />
      </mesh>
    </group>
  );
}

/* ── cyan scan ring at a latitude, sweeping every 8s ───────────────────── */
function ScanRing() {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (ref.current) ref.current.rotation.y = (state.clock.elapsedTime / 8) * Math.PI * 2;
  });
  return (
    <group ref={ref} rotation={[0.28, 0, 0]}>
      <mesh position={[0, 0.32, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.945, 0.0022, 8, 180]} />
        <meshBasicMaterial color={CYAN} transparent opacity={0.85} />
      </mesh>
    </group>
  );
}

/* ── dust field ────────────────────────────────────────────────────────── */
function Dust() {
  const geometry = useMemo(() => {
    const N = 400;
    const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const r = 1.5 + Math.random() * 1.4;
      const phi = Math.acos(2 * Math.random() - 1);
      const theta = Math.random() * Math.PI * 2;
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi);
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);
  return (
    <points geometry={geometry}>
      <pointsMaterial color="#7DA5CD" size={0.012} transparent opacity={0.35} sizeAttenuation />
    </points>
  );
}

/* ── rig: autorotate + drag inertia + cursor parallax ±2° ──────────────── */
function Rig({ children }: { children: React.ReactNode }) {
  const group = useRef<THREE.Group>(null);
  const parallax = useRef<THREE.Group>(null);
  const vel = useRef(0);
  const dragging = useRef(false);
  const lastX = useRef(0);
  const reduced = useRef(false);

  useEffect(() => {
    reduced.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  useFrame((state, delta) => {
    const g = group.current;
    const p = parallax.current;
    if (!g || !p) return;
    if (!dragging.current) {
      // inertia decay + autorotate 0.4°/frame (≈24°/s)
      g.rotation.y += vel.current;
      vel.current *= 0.95;
      if (!reduced.current) g.rotation.y += THREE.MathUtils.degToRad(24) * delta;
    }
    // cursor parallax ±2°
    const nx = (state.pointer.x * Math.PI * 2) / 180;
    const ny = (state.pointer.y * Math.PI * 2) / 180;
    p.rotation.x += (ny - p.rotation.x) * 0.05;
    p.rotation.z += (-nx - p.rotation.z) * 0.05;
  });

  return (
    <group
      ref={parallax}
      onPointerDown={(e) => {
        dragging.current = true;
        lastX.current = e.clientX;
        (e.target as Element).setPointerCapture?.(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!dragging.current || !group.current) return;
        const dx = e.clientX - lastX.current;
        lastX.current = e.clientX;
        const dv = dx * 0.005;
        group.current.rotation.y += dv;
        vel.current = dv;
      }}
      onPointerUp={() => { dragging.current = false; }}
      onPointerLeave={() => { dragging.current = false; }}
    >
      <group ref={group}>{children}</group>
    </group>
  );
}

function SceneContent() {
  return (
    <Rig>
      <PointSphere />
      <Graticule />
      <FilamentTorus radius={1.22} tilt={[0.42, 0.2]} period={26} />
      <FilamentTorus radius={1.34} tilt={[-0.3, 0.55]} period={38} opacity={0.4} />
      <FilamentTorus radius={1.14} tilt={[1.1, -0.4]} period={54} opacity={0.32} />
      <ScanRing />
      <Dust />
    </Rig>
  );
}

/**
 * Full-bleed canvas. Parent controls size/position via wrapper div.
 */
export default function IntelligenceCore() {
  const budget = useRenderBudget();
  if (!budget.webglAvailable) {
    return <img src="/core-fallback.png" alt="Static intelligence core fallback" className="h-full w-full object-contain opacity-80" />;
  }
  return (
    <Canvas
      camera={{ position: [0, 0, 3.1], fov: 42 }}
      dpr={budget.dpr}
      frameloop={budget.frameloop}
      gl={{ antialias: !budget.lowPower, alpha: true, powerPreference: budget.lowPower ? 'low-power' : 'high-performance' }}
      style={{ background: 'transparent' }}
    >
      <SceneContent />
      {budget.bloomEnabled && <EffectComposer>
        <Bloom intensity={0.55} luminanceThreshold={0.72} luminanceSmoothing={0.18} mipmapBlur />
      </EffectComposer>}
    </Canvas>
  );
}
