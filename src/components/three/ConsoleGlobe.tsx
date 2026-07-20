/**
 * ConsoleGlobe — Mission Console AOI-selection globe (console.md §2).
 * Console variant of the Intelligence Core (design.md §8.1): point-cloud
 * Earth (~9k pts, dim base, cyan rim), graticule, 2 teal filament toruses,
 * scan ring sweeping every 10s (tintable per detection mode), dust field.
 *
 * Interactions: slow autorotate until drag (inertia, resumes after 4s idle),
 * wheel zoom (clamped), click AOI marker to select (globe flies the marker
 * to face camera, 900ms ease-neural), click open ocean to deselect (ease
 * back, 800ms). The selected marker is projected into `markerScreenRef`
 * every frame so HTML lock brackets / synaptic fire can track it. `diving`
 * drives the 1200ms camera dive into the AOI before routing to /scan.
 */
import { useEffect, useMemo, useRef } from 'react';
import type { MutableRefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import type { ThreeEvent } from '@react-three/fiber';
import { Billboard } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';
import type { ConsoleAOI } from '@/components/console/aois';
import { useRenderBudget } from '@/hooks/use-render-budget';

const DIM = new THREE.Color('#45566C');
const CYAN = new THREE.Color('#37E6FF');
const TEAL = new THREE.Color('#17D4C0');
const GOLD = new THREE.Color('#D9B45B');

export interface MarkerScreen {
  x: number;
  y: number;
  visible: boolean;
  id: string | null;
}

/* exact cubic-bezier(0.65,0,0.35,1) — --ease-neural */
function bezierNeural(t: number) {
  const x1 = 0.65;
  const x2 = 0.35;
  let s = t;
  for (let i = 0; i < 5; i++) {
    const u = 1 - s;
    const cx = 3 * u * u * s * x1 + 3 * u * s * s * x2 + s * s * s - t;
    const dx = 3 * u * u * x1 + 6 * u * s * (x2 - x1) + 3 * s * s * (1 - x2);
    if (Math.abs(dx) < 1e-5) break;
    s -= cx / dx;
  }
  const u = 1 - s;
  return 3 * u * s * s + s * s * s; // y1 = 0, y2 = 1
}
function easeOutExpo(t: number) {
  return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

function latLngToVec3(lat: number, lng: number, r = 1) {
  const phi = THREE.MathUtils.degToRad(lat);
  const theta = THREE.MathUtils.degToRad(lng);
  return new THREE.Vector3(
    r * Math.cos(phi) * Math.sin(theta),
    r * Math.sin(phi),
    r * Math.cos(phi) * Math.cos(theta),
  );
}

/* ── point-cloud sphere (console density, 10s scan sweep) ──────────────── */
function PointSphere() {
  const { geometry } = useMemo(() => {
    const N = 9000;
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
            float lon = atan(position.z, position.x);
            float d = abs(mod(lon - uScan + 3.14159265, 6.2831853) - 3.14159265);
            vScan = smoothstep(0.55, 0.0, d);
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * mv;
            float twinkle = 0.75 + 0.25 * sin(uTime * (0.6 + aRnd) + aRnd * 40.0);
            gl_PointSize = clamp((1.7 + 2.1 * vRim + 2.4 * vScan) * twinkle * (7.0 / -mv.z), 1.0, 7.0);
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
    material.uniforms.uScan.value = state.clock.elapsedTime * ((Math.PI * 2) / 10);
  });

  return <points geometry={geometry} material={material} />;
}

function Graticule() {
  return (
    <mesh>
      <sphereGeometry args={[0.995, 28, 18]} />
      <meshBasicMaterial color="#45566C" wireframe transparent opacity={0.12} />
    </mesh>
  );
}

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

/* scan ring — sweeps every 10s, tints toward the hovered/selected mode */
function ScanRing({ tint }: { tint: string }) {
  const ref = useRef<THREE.Group>(null);
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  const color = useMemo(() => new THREE.Color(tint), [tint]);
  useFrame((state) => {
    if (ref.current) ref.current.rotation.y = (state.clock.elapsedTime / 10) * Math.PI * 2;
    if (mat.current) mat.current.color.lerp(color, 0.06);
  });
  return (
    <group ref={ref} rotation={[0.28, 0, 0]}>
      <mesh position={[0, 0.32, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.945, 0.0022, 8, 180]} />
        <meshBasicMaterial ref={mat} color={CYAN} transparent opacity={0.85} />
      </mesh>
    </group>
  );
}

function Dust() {
  const geometry = useMemo(() => {
    const N = 320;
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

/* ── single AOI pulse marker (3D, billboarded rings) ───────────────────── */
function AoiMarker({
  aoi,
  index,
  selected,
  onPick,
  groupRef,
}: {
  aoi: ConsoleAOI;
  index: number;
  selected: boolean;
  onPick: (id: string) => void;
  groupRef: (id: string, g: THREE.Group | null) => void;
}) {
  const pos = useMemo(() => latLngToVec3(aoi.lat, aoi.lng, 1.01), [aoi]);
  const ring1 = useRef<THREE.Mesh>(null);
  const ring2 = useRef<THREE.Mesh>(null);
  const core = useRef<THREE.Mesh>(null);
  const flashAt = useRef(-1);
  const wasSelected = useRef(false);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    // drop-pin entry, staggered 120ms
    const pin = easeOutExpo(Math.min(1, Math.max(0, (t - 0.35 - index * 0.12) / 0.45)));
    // selection flash 1→1.35→1 (500ms)
    if (selected && !wasSelected.current) flashAt.current = t;
    wasSelected.current = selected;
    let flash = 1;
    if (flashAt.current >= 0) {
      const k = (t - flashAt.current) / 0.5;
      flash = k < 1 ? 1 + 0.35 * Math.sin(Math.min(1, k) * Math.PI) : 1;
      if (k >= 1) flashAt.current = -1;
    }
    if (core.current) {
      core.current.scale.setScalar(Math.max(0.0001, pin * flash));
      const m = core.current.material as THREE.MeshBasicMaterial;
      m.color.lerp(selected ? GOLD : CYAN, 0.2);
    }
    // two expanding rings, staggered 1.2s (fade at 70% scale)
    [ring1.current, ring2.current].forEach((r, i) => {
      if (!r) return;
      const k = ((t + i * 1.2) % 2.4) / 2.4;
      const s = 0.55 + k * 1.35;
      r.scale.setScalar(Math.max(0.0001, s * pin));
      const m = r.material as THREE.MeshBasicMaterial;
      m.opacity = (k < 0.7 ? 0.9 * (1 - k / 0.7) : 0) * pin;
      m.color.lerp(selected ? GOLD : CYAN, 0.2);
    });
  });

  return (
    <group position={pos} ref={(g) => groupRef(aoi.id, g)}>
      <Billboard>
        <mesh ref={ring1}>
          <ringGeometry args={[0.028, 0.031, 40]} />
          <meshBasicMaterial color={CYAN} transparent opacity={0} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
        <mesh ref={ring2}>
          <ringGeometry args={[0.028, 0.031, 40]} />
          <meshBasicMaterial color={CYAN} transparent opacity={0} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
        {/* 4-direction tick marks */}
        {[0, 90, 180, 270].map((deg) => {
          const a = THREE.MathUtils.degToRad(deg);
          return (
            <mesh
              key={deg}
              rotation={[0, 0, a]}
              position={[Math.sin(a) * 0.042, Math.cos(a) * 0.042, 0]}
            >
              <planeGeometry args={[0.0016, 0.011]} />
              <meshBasicMaterial
                color={selected ? GOLD : CYAN}
                transparent
                opacity={0.75}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
          );
        })}
        <mesh ref={core}>
          <circleGeometry args={[0.0085, 24]} />
          <meshBasicMaterial color={CYAN} transparent opacity={0.95} depthWrite={false} />
        </mesh>
      </Billboard>
      {/* generous invisible hit sphere */}
      <mesh
        onClick={(e: ThreeEvent<MouseEvent>) => {
          if (e.delta > 6) return;
          e.stopPropagation();
          onPick(aoi.id);
        }}
      >
        <sphereGeometry args={[0.06, 10, 10]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

/* ── rig: autorotate / drag inertia / fly-to / zoom / dive ─────────────── */
interface RigProps {
  aois: ConsoleAOI[];
  selectedId: string | null;
  diving: boolean;
  scanTint: string;
  zoomRef: MutableRefObject<number>;
  markerScreenRef: MutableRefObject<MarkerScreen>;
  onPick: (id: string) => void;
}

const BASE_TILT = 0.32;

function Rig({ aois, selectedId, diving, scanTint, zoomRef, markerScreenRef, onPick }: RigProps) {
  const parallax = useRef<THREE.Group>(null);
  const tilt = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const entryScale = useRef<THREE.Group>(null);
  const markerGroups = useRef(new Map<string, THREE.Group>());
  const bornAt = useRef(-1);
  const vel = useRef(0);
  const dragging = useRef(false);
  const lastX = useRef(0);
  const idleAt = useRef(0);
  const reduced = useRef(false);
  const { camera, size } = useThree();

  const tween = useRef<{
    t0: number;
    dur: number;
    fromRot: number;
    toRot: number;
    fromTilt: number;
    toTilt: number;
  } | null>(null);
  const dive = useRef<{ t0: number; from: THREE.Vector3; to: THREE.Vector3 } | null>(null);
  const diveStarted = useRef(false);
  const projVec = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    reduced.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  // fly-to on selection change (900ms), ease back on deselect (800ms)
  useEffect(() => {
    const g = spin.current;
    const tg = tilt.current;
    if (!g || !tg) return;
    const now = performance.now();
    if (selectedId) {
      const aoi = aois.find((a) => a.id === selectedId);
      if (!aoi) return;
      const p = latLngToVec3(aoi.lat, aoi.lng, 1);
      let target = -Math.atan2(p.x, p.z);
      const cur = g.rotation.y;
      target += Math.round((cur - target) / (Math.PI * 2)) * Math.PI * 2;
      tween.current = {
        t0: now,
        dur: 900,
        fromRot: cur,
        toRot: target,
        fromTilt: tg.rotation.x,
        toTilt: BASE_TILT - THREE.MathUtils.degToRad(aoi.lat) * 0.45,
      };
    } else if (!diveStarted.current) {
      tween.current = {
        t0: now,
        dur: 800,
        fromRot: g.rotation.y,
        toRot: g.rotation.y,
        fromTilt: tg.rotation.x,
        toTilt: BASE_TILT,
      };
      idleAt.current = now + 800;
    }
  }, [selectedId, aois]);

  // camera dive on launch (1200ms)
  useEffect(() => {
    if (!diving || diveStarted.current) return;
    diveStarted.current = true;
    const g = spin.current;
    const tg = tilt.current;
    const aoi = aois.find((a) => a.id === selectedId) ?? aois[0];
    if (g && tg && aoi) {
      const dir = latLngToVec3(aoi.lat, aoi.lng, 1)
        .applyMatrix4(new THREE.Matrix4().makeRotationY(g.rotation.y))
        .applyMatrix4(new THREE.Matrix4().makeRotationX(tg.rotation.x))
        .normalize();
      dive.current = {
        t0: performance.now(),
        from: camera.position.clone(),
        to: dir.multiplyScalar(1.45),
      };
    }
  }, [diving, aois, selectedId, camera]);

  useFrame((state, delta) => {
    const g = spin.current;
    const p = parallax.current;
    const tg = tilt.current;
    const es = entryScale.current;
    if (!g || !p || !tg || !es) return;
    const t = state.clock.elapsedTime;
    if (bornAt.current < 0) bornAt.current = t;

    // entry scale 0.9→1 (1000ms ease-out-expo)
    const e = easeOutExpo(Math.min(1, (t - bornAt.current) / 1.0));
    es.scale.setScalar(0.9 + 0.1 * e);

    const now = performance.now();

    // fly-to / restore tween
    if (tween.current) {
      const k = Math.min(1, (now - tween.current.t0) / tween.current.dur);
      const ez = bezierNeural(k);
      g.rotation.y = tween.current.fromRot + (tween.current.toRot - tween.current.fromRot) * ez;
      tg.rotation.x = tween.current.fromTilt + (tween.current.toTilt - tween.current.fromTilt) * ez;
      if (k >= 1) tween.current = null;
    } else if (!dragging.current && !selectedId && !dive.current) {
      g.rotation.y += vel.current;
      vel.current *= 0.95;
      if (!reduced.current && now > idleAt.current) {
        g.rotation.y += THREE.MathUtils.degToRad(5) * delta; // slow autorotate
      }
    }

    // camera dive / wheel zoom
    if (dive.current) {
      const k = Math.min(1, (now - dive.current.t0) / 1200);
      const ez = bezierNeural(k);
      camera.position.lerpVectors(dive.current.from, dive.current.to, ez);
      camera.lookAt(0, 0, 0);
      if (k >= 1) dive.current = null;
    } else {
      const target = THREE.MathUtils.clamp(zoomRef.current, 2.4, 4.4);
      camera.position.z += (target - camera.position.z) * 0.08;
      camera.lookAt(0, 0, 0);
    }

    // cursor parallax ±2°
    if (!diveStarted.current) {
      const nx = (state.pointer.x * Math.PI * 2) / 180;
      const ny = (state.pointer.y * Math.PI * 2) / 180;
      p.rotation.x += (ny - p.rotation.x) * 0.05;
      p.rotation.z += (-nx - p.rotation.z) * 0.05;
    }

    // project the selected marker to screen space for HTML overlays
    if (selectedId && markerGroups.current.has(selectedId)) {
      const mg = markerGroups.current.get(selectedId)!;
      mg.getWorldPosition(projVec);
      const dist = projVec.length();
      const facing = projVec.clone().normalize().dot(camera.position.clone().normalize());
      projVec.project(camera);
      markerScreenRef.current = {
        x: ((projVec.x + 1) / 2) * size.width,
        y: ((1 - projVec.y) / 2) * size.height,
        visible: facing > 0.1 && dist > 0.5,
        id: selectedId,
      };
    } else {
      markerScreenRef.current = { x: 0, y: 0, visible: false, id: null };
    }
  });

  return (
    <>
      <group
        ref={parallax}
        onPointerDown={(e) => {
          if (diveStarted.current) return;
          dragging.current = true;
          lastX.current = e.clientX;
          (e.target as Element).setPointerCapture?.(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!dragging.current || !spin.current || diveStarted.current) return;
          const dx = e.clientX - lastX.current;
          lastX.current = e.clientX;
          const dv = dx * 0.005;
          spin.current.rotation.y += dv;
          vel.current = dv;
          idleAt.current = performance.now() + 4000;
          tween.current = null;
        }}
        onPointerUp={() => {
          dragging.current = false;
          idleAt.current = performance.now() + 4000;
        }}
        onPointerLeave={() => {
          dragging.current = false;
        }}
      >
        <group ref={entryScale}>
          <group ref={tilt} rotation={[BASE_TILT, 0, 0]}>
            <group ref={spin}>
              <PointSphere />
              <Graticule />
              {aois.map((a, i) => (
                <AoiMarker
                  key={a.id}
                  aoi={a}
                  index={i}
                  selected={a.id === selectedId}
                  onPick={onPick}
                  groupRef={(id, grp) => {
                    if (grp) markerGroups.current.set(id, grp);
                    else markerGroups.current.delete(id);
                  }}
                />
              ))}
            </group>
          </group>
          <FilamentTorus radius={1.22} tilt={[0.42, 0.2]} period={26} />
          <FilamentTorus radius={1.34} tilt={[-0.3, 0.55]} period={38} opacity={0.4} />
          <ScanRing tint={scanTint} />
          <Dust />
        </group>
      </group>
    </>
  );
}

export interface ConsoleGlobeProps {
  aois: ConsoleAOI[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  /** Scan-ring tint (hex) — follows hovered/selected detection mode. */
  scanTint: string;
  /** Launch camera-dive trigger. */
  diving: boolean;
  /** Live projection of the selected marker (updated every frame). */
  markerScreenRef: MutableRefObject<MarkerScreen>;
}

export default function ConsoleGlobe({
  aois,
  selectedId,
  onSelect,
  scanTint,
  diving,
  markerScreenRef,
}: ConsoleGlobeProps) {
  const budget = useRenderBudget();
  const dragDist = useRef(0);
  const downAt = useRef<{ x: number; y: number } | null>(null);
  const zoomRef = useRef(3.3);

  if (!budget.webglAvailable) {
    return <img src="/core-fallback.png" alt="Static globe fallback" className="absolute inset-0 h-full w-full object-contain opacity-70" />;
  }

  return (
    <div
      className="absolute inset-0"
      data-cursor="scan"
      onPointerDown={(e) => {
        downAt.current = { x: e.clientX, y: e.clientY };
        dragDist.current = 0;
      }}
      onPointerMove={(e) => {
        if (downAt.current) {
          dragDist.current = Math.max(
            dragDist.current,
            Math.hypot(e.clientX - downAt.current.x, e.clientY - downAt.current.y),
          );
        }
      }}
      onPointerUp={() => {
        downAt.current = null;
      }}
      onWheel={(e) => {
        zoomRef.current = THREE.MathUtils.clamp(zoomRef.current + Math.sign(e.deltaY) * 0.22, 2.4, 4.4);
      }}
    >
      <Canvas
        camera={{ position: [0, 0, 3.3], fov: 42 }}
        dpr={budget.dpr}
        frameloop={budget.frameloop}
        gl={{ antialias: !budget.lowPower, alpha: true, powerPreference: budget.lowPower ? 'low-power' : 'high-performance' }}
        style={{ background: 'transparent' }}
        onPointerMissed={() => {
          if (dragDist.current <= 6) onSelect(null);
        }}
      >
        <Rig
          aois={aois}
          selectedId={selectedId}
          diving={diving}
          scanTint={scanTint}
          zoomRef={zoomRef}
          markerScreenRef={markerScreenRef}
          onPick={(id) => onSelect(id)}
        />
        {budget.bloomEnabled && <EffectComposer>
          <Bloom intensity={0.55} luminanceThreshold={0.72} luminanceSmoothing={0.18} mipmapBlur />
        </EffectComposer>}
      </Canvas>
    </div>
  );
}
