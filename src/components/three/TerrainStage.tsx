/**
 * TerrainStage — the /viewer Terrain Stage (design.md §8.2, viewer.md §1).
 *
 * A floating cross-section block: 256×256 displaced slab built from
 * /tex-elevation.png (CPU-displaced so raycast hover + normals stay true),
 * custom shader with graphite surface + cyan elevation contours + fresnel
 * rim, stratified translucent side walls with gold sediment seams, 4 gold
 * emissive subsurface anomaly volumes breathing 0.55→1.0, depth shells at
 * −10/−25/−45 m, a volumetric scan cone on a 14 s ceremonial sweep, two
 * sensor-orbit satellites with cyan trails, and a luminous platform ring.
 *
 * The Depth Lens (shared mutable `lens` ref, metres 0–60) drives a
 * cross-section plane: terrain above the plane ghosts to 12 %, intersected
 * volumes flash gold and project their cross-section outline onto the plane.
 *
 * Lazy-loaded by src/pages/Viewer.tsx — one heavy WebGL scene per viewport.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import type { ThreeEvent } from '@react-three/fiber';
import { Html, OrbitControls, Trail } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';
import type { MutableRefObject } from 'react';
import type { AnomalyCandidate } from '@/store/mission';
import { CANDIDATE_EXTRA, M2U, SLAB } from '@/components/viewer/missionData';
import type { CandidateExtra } from '@/components/viewer/missionData';
import { useRenderBudget } from '@/hooks/use-render-budget';

const GOLD = new THREE.Color('#D9B45B');
const CYAN = new THREE.Color('#37E6FF');
const SLAB_HALF = SLAB / 2;
const RELIEF = 8; // max relief height in world units (EXAGG ×1.5 baked in)
const BLOCK_BOTTOM = -24; // −60 m in world units

/* ── easing ─────────────────────────────────────────────────────────────── */
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeOutExpo = (x: number) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));

/** Tiny cubic-bezier solver for the design's ease-neural token. */
function makeCubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const sample = (a1: number, a2: number, t: number) =>
    ((1 - 3 * a2 + 3 * a1) * t + (3 * a2 - 6 * a1)) * t * t + 3 * a1 * t;
  return (x: number) => {
    let t = x;
    for (let i = 0; i < 6; i++) {
      const err = sample(x1, x2, t) - x;
      if (Math.abs(err) < 1e-4) break;
      const d = (sample(x1, x2, t + 1e-4) - sample(x1, x2, t - 1e-4)) / 2e-4;
      if (Math.abs(d) < 1e-6) break;
      t = clamp01(t - err / d);
    }
    return sample(y1, y2, t);
  };
}
const easeNeural = makeCubicBezier(0.65, 0, 0.35, 1);

/* ── shared lens state (metres 0–60, written by the Depth Lens rail) ────── */
export interface LensState {
  depth: number;
}

export interface TerrainStageProps {
  candidates: AnomalyCandidate[];
  lens: MutableRefObject<LensState>;
  shells: { surface: boolean; m10: boolean; m25: boolean; m45: boolean };
  sensorOrbits: boolean;
  strataLabels: boolean;
  selectedId: string | null;
  hoveredId: string | null;
  onSelect: (id: string | null) => void;
  onGround: (lat: number, lng: number, elv: number) => void;
  onGroundLeave: () => void;
  onAzimuth: (deg: number) => void;
}

/* ── camera poses ───────────────────────────────────────────────────────── */
interface Pose {
  target: THREE.Vector3;
  radius: number;
  theta: number;
  phi: number;
}
const HOME_POSE: Pose = { target: new THREE.Vector3(0, -4.5, 0), radius: 66, theta: -0.62, phi: 1.04 };
const ENTRY_POSE: Pose = { target: new THREE.Vector3(0, -4.5, 0), radius: 30, theta: -0.62 - 1.75, phi: 0.82 };

/** Entry pull-back + 100° orbit, selection dives, compass azimuth reports. */
function CameraDirector({
  selectedId,
  focusMap,
  controls,
  onAzimuth,
}: {
  selectedId: string | null;
  focusMap: Record<string, { pos: THREE.Vector3; diag: number }>;
  controls: MutableRefObject<OrbitControlsImpl | null>;
  onAzimuth: (deg: number) => void;
}) {
  const { camera } = useThree();
  const pose = useRef<Pose>({ ...ENTRY_POSE, target: ENTRY_POSE.target.clone() });
  const anim = useRef<{ start: number; dur: number; from: Pose; to: Pose; ease: (x: number) => number } | null>(null);
  const mounted = useRef(false);
  const pendingDive = useRef(false);
  const lastAz = useRef(0);

  const diveTo = (id: string | null) => {
    const from = { ...pose.current, target: pose.current.target.clone() };
    let to: Pose;
    if (id && focusMap[id]) {
      const f = focusMap[id];
      to = {
        target: f.pos.clone(),
        radius: THREE.MathUtils.clamp(f.diag * 1.6 + 4, 9.5, 19),
        theta: pose.current.theta,
        phi: 1.0,
      };
    } else {
      to = { target: HOME_POSE.target.clone(), radius: HOME_POSE.radius, theta: pose.current.theta, phi: HOME_POSE.phi };
    }
    anim.current = { start: performance.now(), dur: id ? 900 : 800, from, to, ease: easeNeural };
  };

  // entry: camera is already inside the scene, pulls back and orbits 100°
  useEffect(() => {
    anim.current = {
      start: performance.now(),
      dur: 1400,
      from: { ...pose.current, target: pose.current.target.clone() },
      to: { ...HOME_POSE, target: HOME_POSE.target.clone() },
      ease: easeNeural,
    };
  }, []);

  // selection dive / ease home
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      // arrived with a pre-selection (e.g. OPEN DOSSIER from /layers):
      // queue the dive to run right after the entry orbit completes
      if (selectedId) pendingDive.current = true;
      return;
    }
    diveTo(selectedId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  useFrame((state) => {
    const c = controls.current;
    const a = anim.current;
    if (a) {
      const k = clamp01((performance.now() - a.start) / a.dur);
      const e = a.ease(k);
      pose.current.radius = lerp(a.from.radius, a.to.radius, e);
      pose.current.theta = lerp(a.from.theta, a.to.theta, e);
      pose.current.phi = lerp(a.from.phi, a.to.phi, e);
      pose.current.target.lerpVectors(a.from.target, a.to.target, e);
      if (k >= 1) {
        anim.current = null;
        if (pendingDive.current) {
          pendingDive.current = false;
          diveTo(selectedId);
        }
      }
      const p = pose.current;
      camera.position.set(
        p.target.x + p.radius * Math.sin(p.phi) * Math.sin(p.theta),
        p.target.y + p.radius * Math.cos(p.phi),
        p.target.z + p.radius * Math.sin(p.phi) * Math.cos(p.theta),
      );
      if (c) {
        c.enabled = false;
        c.target.copy(p.target);
        c.update();
      } else {
        camera.lookAt(p.target);
      }
    } else if (c) {
      if (!c.enabled) c.enabled = true;
      c.target.x = THREE.MathUtils.clamp(c.target.x, -20, 20);
      c.target.y = THREE.MathUtils.clamp(c.target.y, -16, 8);
      c.target.z = THREE.MathUtils.clamp(c.target.z, -20, 20);
      const off = camera.position.clone().sub(c.target);
      const r = off.length() || 1;
      pose.current.radius = r;
      pose.current.phi = Math.acos(THREE.MathUtils.clamp(off.y / r, -1, 1));
      pose.current.theta = Math.atan2(off.x, off.z);
      pose.current.target.copy(c.target);
    }
    const t = state.clock.elapsedTime;
    if (t - lastAz.current > 0.12) {
      lastAz.current = t;
      const tgt = c ? c.target : pose.current.target;
      onAzimuth((Math.atan2(camera.position.x - tgt.x, camera.position.z - tgt.z) * 180) / Math.PI);
    }
  });
  return null;
}

/* ── terrain surface: CPU-displaced slab, contour + fresnel shader ──────── */
const terrainVertex = /* glsl */ `
  attribute float aElev;
  varying float vElev;
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  void main() {
    vElev = aElev;
    vNormal = normalize(normalMatrix * normal);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;
const terrainFragment = /* glsl */ `
  uniform float uTime;
  uniform float uLensY;
  uniform float uLensOn;
  uniform float uAlpha;
  uniform vec3 uCyan;
  varying float vElev;
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  float contour(float f, float w) {
    float d = min(fract(f), 1.0 - fract(f));
    return 1.0 - smoothstep(0.0, w, d);
  }
  void main() {
    vec3 base = mix(vec3(0.024, 0.038, 0.070), vec3(0.075, 0.115, 0.180), vElev);
    base += vec3(0.012, 0.020, 0.028) * sin(vElev * 21.0);
    float minor = contour(vElev * 18.0, 0.055);
    float major = contour(vElev * 6.0, 0.085);
    vec3 col = mix(base, uCyan, minor * 0.22 + major * 0.55);
    // faint graticule
    float gx = contour(vWorldPos.x * 0.2, 0.012);
    float gz = contour(vWorldPos.z * 0.2, 0.012);
    col += uCyan * max(gx, gz) * 0.05;
    // fresnel rim
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float fres = pow(1.0 - abs(dot(viewDir, normalize(vNormal))), 2.2);
    col += uCyan * fres * 0.45;
    // slow ceremonial light band
    float sweep = exp(-pow((vWorldPos.x - (mod(uTime * 5.0, 140.0) - 70.0)), 2.0) / 90.0);
    col += uCyan * sweep * 0.05;
    // depth-lens ghosting: above the plane fades to 12 %
    float ghost = mix(1.0, 0.12, uLensOn * step(uLensY, vWorldPos.y));
    gl_FragColor = vec4(col, uAlpha * ghost);
  }
`;

function TerrainSurface({
  lens,
  visible,
  onGround,
  onGroundLeave,
  onSelectEmpty,
}: {
  lens: MutableRefObject<LensState>;
  visible: boolean;
  onGround: (lat: number, lng: number, elv: number) => void;
  onGroundLeave: () => void;
  onSelectEmpty: () => void;
}) {
  const [geometry, setGeometry] = useState<THREE.BufferGeometry | null>(null);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uLensY: { value: 999 },
          uLensOn: { value: 0 },
          uAlpha: { value: 0 },
          uCyan: { value: CYAN },
        },
        vertexShader: terrainVertex,
        fragmentShader: terrainFragment,
      }),
    [],
  );
  const alphaTarget = useRef(1);

  // Build the 256×256 displaced plane from the elevation heightmap (CPU-side
  // so pointer raycasts return true ground positions for the HUD readout).
  useEffect(() => {
    let alive = true;
    let geo: THREE.BufferGeometry | null = null;
    const img = new Image();
    img.src = '/tex-elevation.png';
    img.onload = () => {
      const cv = document.createElement('canvas');
      const N = 256;
      cv.width = N;
      cv.height = N;
      const ctx = cv.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, N, N);
      const data = ctx.getImageData(0, 0, N, N).data;
      geo = new THREE.PlaneGeometry(SLAB, SLAB, N - 1, N - 1);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position as THREE.BufferAttribute;
      const elev = new Float32Array(pos.count);
      for (let i = 0; i < pos.count; i++) {
        // plane local: x ∈ [-30,30], z ∈ [-30,30]; image: u → x, v (top=1) → −z
        const ix = Math.round(((pos.getX(i) + SLAB_HALF) / SLAB) * (N - 1));
        const iz = Math.round(((pos.getZ(i) + SLAB_HALF) / SLAB) * (N - 1));
        const px = data[(iz * N + ix) * 4] / 255;
        elev[i] = px;
        pos.setY(i, px * RELIEF);
      }
      geo.setAttribute('aElev', new THREE.BufferAttribute(elev, 1));
      geo.computeVertexNormals();
      if (alive) setGeometry(geo);
      else geo.dispose();
    };
    return () => {
      alive = false;
      geo?.dispose();
    };
  }, []);

  useEffect(() => {
    alphaTarget.current = visible ? 1 : 0;
  }, [visible]);

  useFrame((state) => {
    material.uniforms.uTime.value = state.clock.elapsedTime;
    const d = lens.current.depth;
    const on = d > 0.3;
    material.uniforms.uLensOn.value = lerp(material.uniforms.uLensOn.value, on ? 1 : 0, 0.12);
    material.uniforms.uLensY.value = on ? -d * M2U : 999;
    // entry fade + surface-shell toggle fade
    const intro = easeOutExpo(clamp01((state.clock.elapsedTime - 0.1) / 0.9));
    material.uniforms.uAlpha.value = lerp(material.uniforms.uAlpha.value, intro * alphaTarget.current, 0.08);
    material.depthWrite = material.uniforms.uLensOn.value < 0.5;
  });

  const handleMove = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    const p = e.point;
    const nx = THREE.MathUtils.clamp((p.x + SLAB_HALF) / SLAB, 0, 1);
    const nz = THREE.MathUtils.clamp((p.z + SLAB_HALF) / SLAB, 0, 1);
    const lng = 10 + (nx - 0.5) * 0.03;
    const lat = 10 + (0.5 - nz) * 0.03;
    const elv = 158 + (p.y / RELIEF) * 58;
    onGround(lat, lng, elv);
  };

  if (!geometry) return null;
  return (
    <mesh
      geometry={geometry}
      material={material}
      renderOrder={3}
      onPointerMove={handleMove}
      onPointerOut={onGroundLeave}
      onClick={(e) => {
        if (e.delta > 6) return; // ignore drag-end clicks (camera orbits)
        // while the lens ghosts the surface, let clicks fall through to volumes
        if (lens.current.depth > 0.3) return;
        e.stopPropagation();
        onSelectEmpty();
      }}
    />
  );
}

/* ── stratified side walls ──────────────────────────────────────────────── */
const wallVertex = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;
const wallFragment = /* glsl */ `
  uniform float uTime;
  uniform float uLensY;
  uniform float uLensOn;
  uniform float uAlpha;
  uniform float uSelY;
  uniform float uSelOn;
  uniform vec3 uCyan;
  uniform vec3 uGold;
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  void main() {
    float bandPos = (vWorldPos.y - ${BLOCK_BOTTOM.toFixed(1)}) / 3.2;
    float band = floor(bandPos);
    vec3 col = mix(vec3(0.052, 0.082, 0.135), vec3(0.028, 0.047, 0.085), mod(band, 2.0));
    // faint gold sediment seams on every ~3rd band boundary
    float seam = 1.0 - smoothstep(0.0, 0.055, fract(bandPos));
    float goldish = step(0.62, fract(band * 0.618));
    col = mix(col, uGold, seam * goldish * 0.4);
    // subtle light sweep travelling down the strata every 11 s
    float sweepY = 2.0 - mod(uTime * (26.0 / 11.0), 26.0);
    col += uCyan * exp(-pow(vWorldPos.y - sweepY, 2.0) / 1.6) * 0.06;
    // strata around the selected volume brighten
    col += uGold * uSelOn * exp(-pow(vWorldPos.y - uSelY, 2.0) / 8.0) * 0.10;
    // view-dependent translucency — the face you're looking at opens up
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float facing = abs(dot(viewDir, normalize(vNormal)));
    float alpha = 0.24 + 0.42 * (1.0 - facing);
    alpha *= 0.75 + 0.25 * smoothstep(${BLOCK_BOTTOM.toFixed(1)}, 2.0, vWorldPos.y);
    // depth-lens ghosting above the plane
    alpha *= mix(1.0, 0.12, uLensOn * step(uLensY, vWorldPos.y));
    gl_FragColor = vec4(col, alpha * uAlpha);
  }
`;

function SideWalls({ lens, selectedY }: { lens: MutableRefObject<LensState>; selectedY: number | null }) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uLensY: { value: 999 },
          uLensOn: { value: 0 },
          uAlpha: { value: 0 },
          uSelY: { value: 0 },
          uSelOn: { value: 0 },
          uCyan: { value: CYAN },
          uGold: { value: GOLD },
        },
        vertexShader: wallVertex,
        fragmentShader: wallFragment,
      }),
    [],
  );
  const geometry = useMemo(() => new THREE.PlaneGeometry(SLAB, 26), []);
  useFrame((state) => {
    material.uniforms.uTime.value = state.clock.elapsedTime;
    const d = lens.current.depth;
    const on = d > 0.3;
    material.uniforms.uLensOn.value = lerp(material.uniforms.uLensOn.value, on ? 1 : 0, 0.12);
    material.uniforms.uLensY.value = on ? -d * M2U : 999;
    material.uniforms.uAlpha.value = lerp(
      material.uniforms.uAlpha.value,
      easeOutExpo(clamp01((state.clock.elapsedTime - 0.2) / 1.0)),
      0.1,
    );
    material.uniforms.uSelOn.value = lerp(material.uniforms.uSelOn.value, selectedY !== null ? 1 : 0, 0.08);
    if (selectedY !== null) material.uniforms.uSelY.value = lerp(material.uniforms.uSelY.value, selectedY, 0.1);
  });
  const faces: { pos: [number, number, number]; rotY: number }[] = [
    { pos: [0, -11, SLAB_HALF], rotY: 0 },
    { pos: [0, -11, -SLAB_HALF], rotY: Math.PI },
    { pos: [SLAB_HALF, -11, 0], rotY: -Math.PI / 2 },
    { pos: [-SLAB_HALF, -11, 0], rotY: Math.PI / 2 },
  ];
  return (
    <group renderOrder={5}>
      {faces.map((f, i) => (
        <mesh key={i} geometry={geometry} material={material} position={f.pos} rotation={[0, f.rotY, 0]} />
      ))}
    </group>
  );
}

/* ── luminous platform ring ─────────────────────────────────────────────── */
const ringFragment = /* glsl */ `
  uniform float uTime;
  uniform float uReveal;
  uniform vec3 uCyan;
  varying vec2 vUv;
  void main() {
    vec2 c = vUv - 0.5;
    float theta = atan(c.y, c.x) / 6.2831853 + 0.5;
    float reveal = step(theta, uReveal);
    float lead = smoothstep(uReveal - 0.03, uReveal, theta) * step(uReveal, 0.999);
    float pulse = 0.62 + 0.28 * sin(uTime * 0.9);
    vec3 col = uCyan * (0.85 + lead * 2.2);
    gl_FragColor = vec4(col, reveal * pulse * 0.85);
  }
`;
const discFragment = /* glsl */ `
  uniform float uTime;
  uniform float uReveal;
  uniform vec3 uCyan;
  varying vec2 vUv;
  void main() {
    float r = length(vUv - 0.5) * 2.0;
    float rings = 1.0 - smoothstep(0.0, 0.03, abs(fract(r * 8.0) - 0.5) - 0.46);
    float spokes = 1.0 - smoothstep(0.0, 0.02, abs(fract(atan(vUv.y - 0.5, vUv.x - 0.5) / 6.2831853 * 24.0) - 0.5) - 0.47);
    float fade = pow(max(0.0, 1.0 - r), 1.4);
    float a = (0.05 + rings * 0.10 + spokes * 0.05) * fade * uReveal;
    gl_FragColor = vec4(uCyan, a);
  }
`;
const flatVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

function PlatformRing() {
  const ringMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: { uTime: { value: 0 }, uReveal: { value: 0 }, uCyan: { value: CYAN } },
        vertexShader: flatVertex,
        fragmentShader: ringFragment,
      }),
    [],
  );
  const discMat = useMemo(() => {
    const m = ringMat.clone();
    m.fragmentShader = discFragment;
    m.uniforms = { uTime: { value: 0 }, uReveal: { value: 0 }, uCyan: { value: CYAN } };
    return m;
  }, [ringMat]);
  const ringGeo = useMemo(() => new THREE.RingGeometry(42.5, 45.5, 160), []);
  const ring2Geo = useMemo(() => new THREE.RingGeometry(38.6, 39.1, 140), []);
  const discGeo = useMemo(() => new THREE.CircleGeometry(42.5, 72), []);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const reveal = easeNeural(clamp01((t - 0.15) / 1.3));
    for (const m of [ringMat, discMat]) {
      m.uniforms.uTime.value = t;
      m.uniforms.uReveal.value = reveal;
    }
  });
  return (
    <group position={[0, BLOCK_BOTTOM - 2.2, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
      <mesh geometry={discGeo} material={discMat} />
      <mesh geometry={ringGeo} material={ringMat} />
      <mesh geometry={ring2Geo} material={ringMat} />
    </group>
  );
}

/* ── depth shells at −10 / −25 / −45 m ──────────────────────────────────── */
const shellFragment = /* glsl */ `
  uniform float uTime;
  uniform float uOn;
  uniform float uEdge; // leading-edge x position in world units
  uniform vec3 uCyan;
  varying vec3 vWorldPos;
  varying vec2 vUv;
  void main() {
    float grid = 1.0 - smoothstep(0.0, 0.014, min(abs(fract(vWorldPos.x * 0.1) - 0.5), abs(fract(vWorldPos.z * 0.1) - 0.5)) * 2.0);
    float fill = 0.055;
    float a = fill + grid * 0.10;
    // cyan leading edge glow while the shell sweeps into place
    float edge = exp(-pow(vWorldPos.x - uEdge, 2.0) / 3.0);
    a += edge * 0.5;
    gl_FragColor = vec4(uCyan, a * uOn);
  }
`;

function DepthShell({
  depthM,
  label,
  on,
}: {
  depthM: number;
  label: string;
  on: boolean;
}) {
  const y = -depthM * M2U;
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uOn: { value: 0 },
          uEdge: { value: -SLAB_HALF },
          uCyan: { value: CYAN },
        },
        vertexShader: wallVertex,
        fragmentShader: shellFragment,
      }),
    [],
  );
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(SLAB * 0.985, SLAB * 0.985);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  const target = useRef(0);
  useEffect(() => {
    target.current = on ? 1 : 0;
  }, [on]);
  useFrame((state) => {
    material.uniforms.uTime.value = state.clock.elapsedTime;
    const prev = material.uniforms.uOn.value;
    const next = lerp(prev, target.current, 0.09);
    material.uniforms.uOn.value = next;
    // leading edge sweeps across while materialising / dematerialising
    const p = on ? next : 1 - next;
    material.uniforms.uEdge.value = -SLAB_HALF + p * SLAB;
  });
  return (
    <group renderOrder={2}>
      <mesh geometry={geometry} material={material} position={[0, y, 0]} />
      {on && (
        <Html position={[-SLAB_HALF - 1.2, y, 0]} center zIndexRange={[6, 0]} style={{ pointerEvents: 'none' }}>
          <div className="whitespace-nowrap rounded-chip border border-gt-line bg-gt-void/80 px-1.5 py-0.5 font-mono text-[9px] tracking-widest text-gt-dim">
            {label}
          </div>
        </Html>
      )}
    </group>
  );
}

/* ── volumetric scan cone — ceremonial sweep every 14 s ─────────────────── */
const coneFragment = /* glsl */ `
  uniform float uAmp;
  uniform vec3 uCyan;
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying vec2 vUv;
  void main() {
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float rim = pow(1.0 - abs(dot(viewDir, normalize(vNormal))), 1.1);
    float grad = pow(vUv.y, 1.6); // bright toward apex (top)
    float a = (0.05 + rim * 0.30) * grad * uAmp;
    gl_FragColor = vec4(uCyan, a);
  }
`;

function ScanCone() {
  const group = useRef<THREE.Group>(null);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: { uAmp: { value: 0 }, uCyan: { value: CYAN } },
        vertexShader: wallVertex,
        fragmentShader: coneFragment,
      }),
    [],
  );
  const geometry = useMemo(() => new THREE.ConeGeometry(9.5, 19, 48, 1, true), []);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const cycle = t % 14;
    const g = group.current;
    if (!g) return;
    if (cycle < 6.5) {
      const p = cycle / 6.5;
      g.position.x = -38 + 76 * p;
      g.position.z = Math.sin(p * Math.PI * 2) * 6;
      material.uniforms.uAmp.value = Math.sin(p * Math.PI) * 0.9;
    } else {
      material.uniforms.uAmp.value = lerp(material.uniforms.uAmp.value, 0, 0.2);
    }
  });
  return (
    <group ref={group} position={[-38, 0, 0]} renderOrder={7}>
      <mesh geometry={geometry} material={material} position={[0, 12, 0]} />
    </group>
  );
}

/* ── sensor orbit satellites (60 s / 90 s periods, cyan trails) ─────────── */
function Satellite({
  radius,
  y,
  period,
  tilt,
  reverse,
  visible,
}: {
  radius: number;
  y: number;
  period: number;
  tilt: number;
  reverse?: boolean;
  visible: boolean;
}) {
  const orbit = useRef<THREE.Group>(null);
  const sat = useRef<THREE.Group>(null);
  const vis = useRef(1);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (orbit.current) orbit.current.rotation.y = (t / period) * Math.PI * 2 * (reverse ? -1 : 1);
    vis.current = lerp(vis.current, visible ? 1 : 0, 0.08);
    if (sat.current) {
      sat.current.visible = vis.current > 0.04;
      const s = 0.6 + 0.4 * vis.current;
      sat.current.scale.setScalar(s);
    }
  });
  return (
    <group rotation={[tilt, 0, 0]}>
      {/* faint orbit arc */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius, 0.02, 6, 180]} />
        <meshBasicMaterial color={CYAN} transparent opacity={0.12} />
      </mesh>
      <group ref={orbit}>
        <group ref={sat} position={[radius, y, 0]}>
          <Trail width={1.6} length={5.5} color="#37E6FF" attenuation={(w) => w * 0.4}>
            <mesh>
              <octahedronGeometry args={[0.55, 0]} />
              <meshBasicMaterial color={CYAN} transparent opacity={0.9} />
            </mesh>
          </Trail>
          <mesh position={[0.9, 0, 0]}>
            <boxGeometry args={[1.1, 0.04, 0.5]} />
            <meshBasicMaterial color="#7DA5CD" transparent opacity={0.7} />
          </mesh>
          <mesh position={[-0.9, 0, 0]}>
            <boxGeometry args={[1.1, 0.04, 0.5]} />
            <meshBasicMaterial color="#7DA5CD" transparent opacity={0.7} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/* ── subsurface anomaly volume ──────────────────────────────────────────── */
function MeasurementTicks({ radius, halfH }: { radius: number; halfH: number }) {
  const g1 = useRef<THREE.Group>(null);
  const g2 = useRef<THREE.Group>(null);
  const angles = useMemo(() => Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2), []);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (g1.current) g1.current.rotation.y = t * 0.6;
    if (g2.current) g2.current.rotation.y = -t * 0.42;
  });
  const ring = (y: number) =>
    angles.map((a) => (
      <mesh key={a} position={[Math.cos(a) * radius, y, Math.sin(a) * radius]}>
        <boxGeometry args={[0.07, 0.5, 0.07]} />
        <meshBasicMaterial color={GOLD} transparent opacity={0.85} />
      </mesh>
    ));
  return (
    <>
      <group ref={g1}>{ring(halfH + 0.9)}</group>
      <group ref={g2}>{ring(-halfH - 0.9)}</group>
    </>
  );
}

function AnomalyVolume({
  cand,
  extra,
  index,
  selected,
  hovered,
  lens,
  onSelect,
}: {
  cand: AnomalyCandidate;
  extra: CandidateExtra;
  index: number;
  selected: boolean;
  hovered: boolean;
  lens: MutableRefObject<LensState>;
  onSelect: (id: string) => void;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#2A1F0A'),
        emissive: GOLD,
        emissiveIntensity: 0,
        transparent: true,
        opacity: 0.94,
        roughness: 0.55,
        metalness: 0.1,
      }),
    [],
  );
  const geometry = useMemo(
    () =>
      extra.shape === 'cistern'
        ? new THREE.CylinderGeometry(extra.dims[0] / 2, extra.dims[0] / 2, extra.dims[1], 28)
        : new THREE.BoxGeometry(extra.dims[0], extra.dims[1], extra.dims[2]),
    [extra],
  );
  const baseR = Math.max(extra.dims[0], extra.dims[2]) * 0.75;
  const ringGeo = useMemo(() => new THREE.RingGeometry(baseR * 0.92, baseR, 48), [baseR]);
  const ringMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: GOLD,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );
  const cageGeo = useMemo(
    () =>
      new THREE.EdgesGeometry(
        extra.shape === 'cistern'
          ? new THREE.CylinderGeometry(extra.dims[0] / 2 + 0.4, extra.dims[0] / 2 + 0.4, extra.dims[1] + 0.8, 12)
          : new THREE.BoxGeometry(extra.dims[0] + 0.8, extra.dims[1] + 0.8, extra.dims[2] + 0.8),
      ),
    [extra],
  );

  // selection dim factor: selected volume boosts, others fall to 20 %
  const selDim = useRef(1);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    selDim.current = lerp(selDim.current, selected ? 1.25 : selActiveGlobal.current && !selected ? 0.2 : 1, 0.1);
    // entry: volumes fade up one by one (stagger 250 ms, emissive 0→0.55)
    const intro = easeOutExpo(clamp01((t - 0.9 - index * 0.25) / 0.8));
    const rate = hovered ? 2 : 1; // linked hover: pulse rate doubles
    let em = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin((t * Math.PI * 2 * rate) / 2.4 + index * 1.7));
    if (hovered) em *= 1.35;
    // depth-lens intersection flash
    const d = lens.current.depth;
    if (d > 0.3 && meshRef.current) {
      meshRef.current.getWorldPosition(tmp);
      const ly = -d * M2U;
      if (Math.abs(ly - tmp.y) <= extra.dims[1] / 2 + 0.35) {
        em += 0.9 * (0.5 + 0.5 * Math.sin(t * 9));
      }
    }
    material.emissiveIntensity = em * 1.5 * intro * selDim.current;
    material.opacity = 0.94 * intro * (selDim.current < 1 ? 0.45 : 1);
    if (meshRef.current) meshRef.current.visible = intro > 0.02;
    // soft pulse ring through the strata every 6 s
    const p = (t / 6 + index * 0.31) % 1;
    if (ringRef.current) {
      ringRef.current.scale.setScalar(0.7 + p * 2.1);
      ringMat.opacity = (1 - p) * 0.45 * intro * selDim.current;
    }
  });

  return (
    <group position={extra.world} rotation={[0, extra.yaw, 0]} renderOrder={4}>
      <mesh
        ref={meshRef}
        geometry={geometry}
        material={material}
        onClick={(e) => {
          if (e.delta > 6) return; // ignore drag-end clicks (camera orbits)
          e.stopPropagation();
          onSelect(cand.id);
        }}
        onDoubleClick={(e) => {
          e.stopPropagation();
          onSelect(cand.id);
        }}
      />
      <mesh ref={ringRef} geometry={ringGeo} material={ringMat} rotation={[-Math.PI / 2, 0, 0]} />
      {selected && (
        <>
          <lineSegments geometry={cageGeo}>
            <lineBasicMaterial color={GOLD} transparent opacity={0.8} />
          </lineSegments>
          <MeasurementTicks radius={baseR + 1.4} halfH={extra.dims[1] / 2} />
          <Html position={[0, extra.dims[1] / 2 + 2.2, 0]} center zIndexRange={[6, 0]} style={{ pointerEvents: 'none' }}>
            <div className="whitespace-nowrap rounded-chip border border-gt-gold/40 bg-gt-void/85 px-2 py-0.5 font-mono text-[10px] tracking-[0.18em] text-gt-gold">
              {cand.designation} · {cand.confidence.toFixed(1)}%
            </div>
          </Html>
        </>
      )}
    </group>
  );
}

/** Shared flag: is any volume selected (drives dimming of the others). */
const selActiveGlobal = { current: false };

/* ── depth-lens cross-section plane + volume outlines ───────────────────── */
const lensFragment = /* glsl */ `
  uniform float uTime;
  uniform float uOn;
  uniform vec3 uCyan;
  varying vec2 vUv;
  varying vec3 vWorldPos;
  void main() {
    float border = smoothstep(0.025, 0.0, min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y)));
    float grid = 1.0 - smoothstep(0.0, 0.016, min(abs(fract(vWorldPos.x * 0.1) - 0.5), abs(fract(vWorldPos.z * 0.1) - 0.5)) * 2.0);
    float scan = exp(-pow(vUv.x - fract(uTime * 0.23), 2.0) / 0.004);
    float a = 0.05 + border * 0.5 + grid * 0.10 + scan * 0.10;
    gl_FragColor = vec4(uCyan, a * uOn);
  }
`;

function LensPlane({
  lens,
  candidates,
}: {
  lens: MutableRefObject<LensState>;
  candidates: AnomalyCandidate[];
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: { uTime: { value: 0 }, uOn: { value: 0 }, uCyan: { value: CYAN } },
        vertexShader: wallVertex,
        fragmentShader: lensFragment,
      }),
    [],
  );
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(SLAB, SLAB);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  const outlines = useMemo(
    () =>
      candidates
        .map((c) => ({ cand: c, extra: CANDIDATE_EXTRA[c.designation] }))
        .filter((x): x is { cand: AnomalyCandidate; extra: CandidateExtra } => Boolean(x.extra))
        .map(({ cand, extra }) => {
          const pts: THREE.Vector3[] = [];
          if (extra.shape === 'cistern') {
            for (let i = 0; i < 36; i++) {
              const a = (i / 36) * Math.PI * 2;
              pts.push(new THREE.Vector3(Math.cos(a) * (extra.dims[0] / 2), 0, Math.sin(a) * (extra.dims[0] / 2)));
            }
          } else {
            const w = extra.dims[0] / 2;
            const d = extra.dims[2] / 2;
            pts.push(
              new THREE.Vector3(-w, 0, -d),
              new THREE.Vector3(w, 0, -d),
              new THREE.Vector3(w, 0, d),
              new THREE.Vector3(-w, 0, d),
            );
          }
          return { cand, extra, geo: new THREE.BufferGeometry().setFromPoints(pts) };
        }),
    [candidates],
  );
  const lineRefs = useRef<(THREE.LineLoop | null)[]>([]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const d = lens.current.depth;
    const on = d > 0.3;
    material.uniforms.uTime.value = t;
    material.uniforms.uOn.value = lerp(material.uniforms.uOn.value, on ? 1 : 0, 0.14);
    const ly = -d * M2U;
    if (meshRef.current) {
      meshRef.current.visible = material.uniforms.uOn.value > 0.02;
      meshRef.current.position.y = ly;
    }
    outlines.forEach(({ extra }, i) => {
      const line = lineRefs.current[i];
      if (!line) return;
      const hit = on && Math.abs(ly - extra.world[1]) <= extra.dims[1] / 2 + 0.35;
      line.visible = hit;
      if (hit) {
        line.position.set(extra.world[0], ly + 0.03, extra.world[2]);
        const m = line.material as THREE.LineBasicMaterial;
        m.opacity = 0.55 + 0.45 * Math.sin(t * 9);
      }
    });
  });

  return (
    <group renderOrder={6}>
      <mesh ref={meshRef} geometry={geometry} material={material} />
      {outlines.map(({ cand, extra, geo }, i) => (
        <lineLoop
          key={cand.id}
          ref={(el) => {
            lineRefs.current[i] = el;
          }}
          geometry={geo}
          rotation={[0, extra.yaw, 0]}
          visible={false}
        >
          <lineBasicMaterial color="#FFD98A" transparent opacity={0.8} depthWrite={false} />
        </lineLoop>
      ))}
    </group>
  );
}

/* ── formation labels on the side walls (STRATA LABELS toggle) ──────────── */
function StrataLabels() {
  const rows: { name: string; y: number }[] = [
    { name: 'ALLUVIUM', y: -3 },
    { name: 'MARLS', y: -11 },
    { name: 'BEDROCK', y: -19.5 },
  ];
  return (
    <>
      {rows.map((r) => (
        <Html key={r.name} position={[-16, r.y, SLAB_HALF + 0.4]} center zIndexRange={[6, 0]} style={{ pointerEvents: 'none' }}>
          <div className="flex items-center gap-1.5 whitespace-nowrap font-mono text-[9px] tracking-[0.22em] text-gt-mist/80">
            <span className="inline-block h-px w-4 bg-gt-dim" />
            {r.name}
          </div>
        </Html>
      ))}
    </>
  );
}

/* ── micro float rig (±4 px, 7 s) ───────────────────────────────────────── */
function FloatRig({ children }: { children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const reduced = useRef(false);
  useEffect(() => {
    reduced.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);
  useFrame((state) => {
    if (ref.current && !reduced.current) {
      ref.current.position.y = Math.sin((state.clock.elapsedTime * Math.PI * 2) / 7) * 0.5;
    }
  });
  return <group ref={ref}>{children}</group>;
}

/* ── scene root ─────────────────────────────────────────────────────────── */
export default function TerrainStage({
  candidates,
  lens,
  shells,
  sensorOrbits,
  strataLabels,
  selectedId,
  hoveredId,
  onSelect,
  onGround,
  onGroundLeave,
  onAzimuth,
}: TerrainStageProps) {
  const budget = useRenderBudget();
  const controls = useRef<OrbitControlsImpl | null>(null);
  const [awake, setAwake] = useState(true);

  useEffect(() => {
    const onVis = () => setAwake(!document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const focusMap = useMemo(() => {
    const m: Record<string, { pos: THREE.Vector3; diag: number }> = {};
    for (const c of candidates) {
      const ex = CANDIDATE_EXTRA[c.designation];
      if (ex) m[c.id] = { pos: new THREE.Vector3(...ex.world), diag: Math.hypot(...ex.dims) };
    }
    return m;
  }, [candidates]);

  selActiveGlobal.current = Boolean(selectedId);
  const downPos = useRef<[number, number]>([0, 0]);

  if (!budget.webglAvailable) {
    return <img src="/core-fallback.png" alt="Static terrain viewer fallback" className="h-full w-full object-cover opacity-65" />;
  }

  return (
    <Canvas
      camera={{ position: [-16, 20, 24], fov: 40, near: 0.5, far: 420 }}
      dpr={budget.dpr}
      gl={{ antialias: !budget.lowPower, alpha: true, powerPreference: budget.lowPower ? 'low-power' : 'high-performance' }}
      frameloop={awake ? budget.frameloop : 'never'}
      onPointerDown={(e) => {
        downPos.current = [e.clientX, e.clientY];
      }}
      onPointerMissed={(e) => {
        // ignore drag-end "clicks" from camera orbits
        if (Math.hypot(e.clientX - downPos.current[0], e.clientY - downPos.current[1]) > 6) return;
        onSelect(null);
      }}
      style={{ background: 'transparent' }}
    >
      <ambientLight intensity={0.5} color="#9DB8D6" />
      <directionalLight position={[28, 46, 18]} intensity={1.2} color="#CFE4FF" />
      <directionalLight position={[-20, 12, -26]} intensity={0.35} color="#17D4C0" />
      <CameraDirector selectedId={selectedId} focusMap={focusMap} controls={controls} onAzimuth={onAzimuth} />
      <OrbitControls
        ref={controls}
        makeDefault
        enableDamping
        dampingFactor={0.08}
        rotateSpeed={0.55}
        minDistance={9}
        maxDistance={110}
        minPolarAngle={0.32}
        maxPolarAngle={1.32}
        panSpeed={0.6}
        zoomSpeed={0.7}
      />
      <FloatRig>
        <TerrainSurface
          lens={lens}
          visible={shells.surface}
          onGround={onGround}
          onGroundLeave={onGroundLeave}
          onSelectEmpty={() => onSelect(null)}
        />
        <SideWalls lens={lens} selectedY={selectedId && focusMap[selectedId] ? focusMap[selectedId].pos.y : null} />
        <DepthShell depthM={10} label="−10 M" on={shells.m10} />
        <DepthShell depthM={25} label="−25 M" on={shells.m25} />
        <DepthShell depthM={45} label="−45 M" on={shells.m45} />
        {candidates.map((c, i) => {
          const extra = CANDIDATE_EXTRA[c.designation];
          if (!extra) return null;
          return (
            <AnomalyVolume
              key={c.id}
              cand={c}
              extra={extra}
              index={i}
              selected={selectedId === c.id}
              hovered={hoveredId === c.id}
              lens={lens}
              onSelect={onSelect}
            />
          );
        })}
        {strataLabels && <StrataLabels />}
      </FloatRig>
      <LensPlane lens={lens} candidates={candidates} />
      <PlatformRing />
      <ScanCone />
      <Satellite radius={41} y={10} period={60} tilt={0.12} visible={sensorOrbits} />
      <Satellite radius={47} y={16} period={90} tilt={-0.2} reverse visible={sensorOrbits} />
      {budget.bloomEnabled && <EffectComposer>
        <Bloom intensity={0.55} luminanceThreshold={0.72} luminanceSmoothing={0.18} mipmapBlur />
      </EffectComposer>}
    </Canvas>
  );
}
