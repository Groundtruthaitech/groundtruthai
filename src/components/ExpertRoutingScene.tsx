import { Canvas, type ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, PointMaterial, Points } from "@react-three/drei";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import { useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import * as THREE from "three";
import { useLanguage } from "../i18n/LanguageContext";
import type { Expert, GeoPatch } from "../types";
import { useMissionStore } from "../store/useMissionStore";
import { HexGrid, patchPosition } from "./HexGrid";

const expertPositions: Record<string, [number, number, number]> = {
  expert_mountain: [-10.8, 7.4, -7.2],
  expert_karst: [-4.8, 8.0, -8.7],
  expert_coastal: [-10.6, 7.2, 6.7],
  expert_wadi: [0.8, 8.1, 8.4],
  expert_desert: [10.8, 7.8, -6.6],
  expert_urban: [10.2, 7.5, 5.9]
};

const TOKENS = {
  void: "#0A0E11",
  surface: "#121A1E",
  surfaceLine: "#1E2A2E",
  signal: "#4FD8C4",
  thermal: "#E8A23D",
  alert: "#D14B3F",
  netDeep: "#18305C",
  netMid: "#4696E6",
  netBright: "#BEE1FF",
  netGold: "#E8B45A"
};

const COLOR_NET_DEEP = new THREE.Color(TOKENS.netDeep);
const COLOR_NET_MID = new THREE.Color(TOKENS.netMid);
const COLOR_NET_BRIGHT = new THREE.Color(TOKENS.netBright);
const COLOR_NET_GOLD = new THREE.Color(TOKENS.netGold);
const COLOR_SURFACE_LINE = new THREE.Color(TOKENS.surfaceLine);
const SINGLE_POINT = new Float32Array([0, 0, 0]);
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

interface NetworkPoint {
  position: THREE.Vector3;
  heat: number;
  color: THREE.Color;
  anomaly: boolean;
  halo: boolean;
  sizeTier: "cool" | "warm" | "hot";
}

interface PointBin {
  tier: NetworkPoint["sizeTier"];
  size: number;
  basePositions: Float32Array;
  positions: Float32Array;
  scatterPositions: Float32Array;
  colors: Float32Array;
}

interface ExpertNetwork {
  radius: number;
  points: NetworkPoint[];
  pointBins: PointBin[];
  edgeGeometry: THREE.BufferGeometry;
  edgeMaterial: THREE.ShaderMaterial;
}

interface HoverPoint {
  position: THREE.Vector3;
  heat: number;
  color: THREE.Color;
}

export function ExpertRoutingScene({
  patches,
  experts
}: {
  patches: GeoPatch[];
  experts: Expert[];
}) {
  const controlsRef = useRef<any>(null);
  const { t } = useLanguage();
  const terrainProfileLabel = useMissionStore((state) => state.terrainProfileLabel);
  const anomalyCount = patches.filter((patch) => patch.severity === "hotspot" || patch.severity === "critical").length;

  return (
    <div className="relative h-[560px] overflow-hidden">
      <div className="pointer-events-none absolute left-4 right-4 top-3 z-10">
        <div className="h-2 border border-surface-line bg-[linear-gradient(90deg,#0015d9_0%,#0095ff_28%,#22f4ff_45%,#efff45_66%,#ff9d00_82%,#d40000_100%)] shadow-signal" />
        <div className="mt-2 flex items-center justify-between gap-4 font-mono text-[11px] uppercase tracking-[0.08em]">
          <span className="text-ash">{t("overview.confidenceField")}</span>
          <span className="text-thermal">
            <span dir="ltr" style={{ unicodeBidi: "isolate" }}>{anomalyCount}</span> {t("overview.anomalyMarkers")}
          </span>
        </div>
        <div className="mt-1 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.08em] text-ash/70">
          <span>{t("overview.lowConfidence")}</span>
          <span>{t("overview.highConfidence")}</span>
        </div>
      </div>
      <div className="pointer-events-none absolute bottom-4 left-4 z-10 border border-surface-line bg-void/80 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.08em] text-ash backdrop-blur">
        {t("overview.terrainProfile")} / <span dir="ltr" style={{ unicodeBidi: "isolate" }}>{terrainProfileLabel}</span>
      </div>
      <Canvas camera={{ position: [0, 10, 22], fov: 46 }} gl={{ antialias: true }}>
        <color attach="background" args={[TOKENS.void]} />
        <fog attach="fog" args={[TOKENS.void, 18, 42]} />
        <ambientLight intensity={0.34} />
        <directionalLight position={[4, 10, 8]} intensity={0.9} color="#BEE1FF" />
        <pointLight position={[0, 8, 0]} intensity={0.34} color={TOKENS.netMid} />
        <GridFloor />
        <HexGrid patches={patches} />
        <RoutingBeams patches={patches} experts={experts} />
        {experts.map((expert) => (
          <ExpertNetworkSphere
            key={expert.id}
            expert={expert}
            position={expertPositions[expert.id]}
          />
        ))}
        <CameraFocus patches={patches} controlsRef={controlsRef} />
        <EffectComposer>
          <Bloom luminanceThreshold={0.2} luminanceSmoothing={0.9} intensity={0.8} />
        </EffectComposer>
        <OrbitControls
          ref={controlsRef}
          enablePan={false}
          minDistance={8}
          maxDistance={36}
          maxPolarAngle={Math.PI / 2.1}
        />
      </Canvas>
    </div>
  );
}

function CameraFocus({
  patches,
  controlsRef
}: {
  patches: GeoPatch[];
  controlsRef: MutableRefObject<any>;
}) {
  const focusedPatchIds = useMissionStore((state) => state.focusedPatchIds);
  const focusSequence = useMissionStore((state) => state.focusSequence);
  const { camera } = useThree();
  const animation = useRef<{
    startedAt: number;
    startPosition: THREE.Vector3;
    endPosition: THREE.Vector3;
    startTarget: THREE.Vector3;
    endTarget: THREE.Vector3;
  } | null>(null);

  useEffect(() => {
    if (focusedPatchIds.length === 0) return;
    const focused = patches.filter((patch) => focusedPatchIds.includes(patch.id));
    if (focused.length === 0) return;

    const center = focused.reduce(
      (acc, patch) => {
        const position = patchPosition(patch);
        acc.x += position[0];
        acc.y += position[1];
        acc.z += position[2];
        return acc;
      },
      new THREE.Vector3()
    ).divideScalar(focused.length);

    const target = new THREE.Vector3(center.x, 1.05, center.z);
    animation.current = {
      startedAt: performance.now(),
      startPosition: camera.position.clone(),
      endPosition: new THREE.Vector3(target.x + 4.8, 7.8, target.z + 10.2),
      startTarget: controlsRef.current?.target?.clone?.() ?? new THREE.Vector3(0, 0, 0),
      endTarget: target
    };
  }, [camera, controlsRef, focusSequence, focusedPatchIds, patches]);

  useFrame(() => {
    if (!animation.current) return;
    const progress = THREE.MathUtils.clamp((performance.now() - animation.current.startedAt) / 800, 0, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    camera.position.copy(animation.current.startPosition).lerp(animation.current.endPosition, eased);
    const target = animation.current.startTarget.clone().lerp(animation.current.endTarget, eased);
    if (controlsRef.current?.target) {
      controlsRef.current.target.copy(target);
      controlsRef.current.update();
    } else {
      camera.lookAt(target);
    }
    if (progress >= 1) animation.current = null;
  });

  return null;
}

function GridFloor() {
  return (
    <group>
      <gridHelper args={[32, 32, TOKENS.surfaceLine, TOKENS.surfaceLine]} position={[0, -0.09, 0]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.12, 0]}>
        <planeGeometry args={[32, 24]} />
        <meshBasicMaterial color={TOKENS.surface} transparent opacity={0.34} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function ExpertNetworkSphere({
  expert,
  position
}: {
  expert: Expert;
  position: [number, number, number];
}) {
  const groupRef = useRef<THREE.Group>(null);
  const selectExpert = useMissionStore((state) => state.selectExpert);
  const selectedExpertId = useMissionStore((state) => state.selectedExpertId);
  const shatteredExpertId = useMissionStore((state) => state.shatteredExpertId);
  const setShatteredExpert = useMissionStore((state) => state.setShatteredExpert);
  const selected = selectedExpertId === expert.id;
  const shattering = shatteredExpertId === expert.id;
  const [hovered, setHovered] = useState<HoverPoint | null>(null);

  const network = useMemo(() => createExpertNetwork(expert), [expert.id, expert.trafficShare]);
  const ringGeometry = useMemo(
    () => createTrafficRingGeometry(2.34, expert.trafficShare),
    [expert.trafficShare, network.radius]
  );
  const ringObjects = useMemo(() => createTrafficRingObjects(ringGeometry), [ringGeometry]);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y += delta * 0.05;
    const opacityTarget = shattering ? 0.02 : 1;
    network.edgeMaterial.uniforms.uOpacity.value = THREE.MathUtils.lerp(
      network.edgeMaterial.uniforms.uOpacity.value,
      opacityTarget,
      1 - Math.pow(0.00003, delta)
    );
  });

  function handlePointHover(event: ThreeEvent<PointerEvent>, bin: PointBin) {
    event.stopPropagation();
    const index = event.index;
    if (index === undefined) return;
    const offset = index * 3;
    const point = new THREE.Vector3(
      bin.positions[offset],
      bin.positions[offset + 1],
      bin.positions[offset + 2]
    );
    const color = new THREE.Color(
      bin.colors[offset],
      bin.colors[offset + 1],
      bin.colors[offset + 2]
    );
    const heat = colorHeatApproximation(color);
    setHovered({ position: point, heat, color });
  }

  return (
    <group position={position}>
      <group ref={groupRef}>
        <lineSegments geometry={network.edgeGeometry} material={network.edgeMaterial} />
        {network.pointBins.map((bin) => (
          <AnimatedPointCloud
            key={bin.tier}
            bin={bin}
            shattering={shattering}
            onClick={(event) => {
              event.stopPropagation();
              selectExpert(expert.id);
              setShatteredExpert(expert.id);
            }}
            onPointerMove={(event) => handlePointHover(event, bin)}
            onPointerOut={() => setHovered(null)}
          />
        ))}
        <HoverPulse hovered={hovered} />
        {selected && (
          <>
            <primitive object={ringObjects.primary} />
            <primitive object={ringObjects.secondary} />
          </>
        )}
      </group>
      <pointLight color={TOKENS.netMid} intensity={0.75 + expert.trafficShare * 1.4} distance={11} />
    </group>
  );
}

function AnimatedPointCloud({
  bin,
  shattering,
  onClick,
  onPointerMove,
  onPointerOut
}: {
  bin: PointBin;
  shattering: boolean;
  onClick: (event: ThreeEvent<MouseEvent>) => void;
  onPointerMove: (event: ThreeEvent<PointerEvent>) => void;
  onPointerOut: () => void;
}) {
  const geometryRef = useRef<THREE.BufferGeometry>(null);
  const materialRef = useRef<THREE.PointsMaterial>(null);
  const progress = useRef(0);

  useFrame((_, delta) => {
    progress.current = THREE.MathUtils.lerp(
      progress.current,
      shattering ? 1 : 0,
      1 - Math.pow(0.003, delta)
    );
    const eased = 1 - Math.pow(1 - progress.current, 3);

    for (let index = 0; index < bin.positions.length; index += 3) {
      bin.positions[index] = THREE.MathUtils.lerp(bin.basePositions[index], bin.scatterPositions[index], eased);
      bin.positions[index + 1] = THREE.MathUtils.lerp(bin.basePositions[index + 1], bin.scatterPositions[index + 1], eased);
      bin.positions[index + 2] = THREE.MathUtils.lerp(bin.basePositions[index + 2], bin.scatterPositions[index + 2], eased);
    }

    const attribute = geometryRef.current?.getAttribute("position");
    if (attribute) attribute.needsUpdate = true;
    if (materialRef.current) {
      materialRef.current.opacity = 1 - eased * 0.85;
      materialRef.current.size = bin.size * (1 - eased * 0.24);
    }
  });

  return (
    <points
      frustumCulled={false}
      onClick={onClick}
      onPointerMove={onPointerMove}
      onPointerOut={onPointerOut}
    >
      <bufferGeometry ref={geometryRef}>
        <bufferAttribute attach="attributes-position" args={[bin.positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[bin.colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        ref={materialRef}
        vertexColors
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        size={bin.size}
        sizeAttenuation
      />
    </points>
  );
}

function HoverPulse({ hovered }: { hovered: HoverPoint | null }) {
  const groupRef = useRef<THREE.Group>(null);
  const materialRef = useRef<THREE.PointsMaterial>(null);
  const sizeRef = useRef(0.18);

  useFrame((_, delta) => {
    if (!hovered || !groupRef.current || !materialRef.current) return;
    groupRef.current.position.lerp(hovered.position, 1 - Math.pow(0.001, delta));
    const pulse = 0.5 + Math.sin(performance.now() * 0.01) * 0.5;
    const targetSize = 0.22 + hovered.heat * 0.18 + pulse * 0.07;
    sizeRef.current = THREE.MathUtils.lerp(sizeRef.current, targetSize, 0.18);
    materialRef.current.size = sizeRef.current;
    materialRef.current.opacity = THREE.MathUtils.lerp(materialRef.current.opacity, 0.92, 0.18);
  });

  if (!hovered) return null;

  return (
    <group ref={groupRef} position={hovered.position}>
      <Points positions={SINGLE_POINT} stride={3} frustumCulled={false}>
        <PointMaterial
          ref={materialRef}
          color={hovered.color}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          size={sizeRef.current}
          sizeAttenuation
        />
      </Points>
    </group>
  );
}

function RoutingBeams({ patches, experts }: { patches: GeoPatch[]; experts: Expert[] }) {
  const grouped = useMemo(() => {
    return experts.map((expert) => ({
      expert,
      patches: patches.filter((patch) => patch.expertId === expert.id)
    }));
  }, [experts, patches]);

  return (
    <group>
      {grouped.map(({ expert, patches: routedPatches }) => {
        const centroid = routedPatches.reduce<[number, number, number]>(
          (acc, patch) => {
            const pos = patchPosition(patch);
            return [acc[0] + pos[0], acc[1] + pos[1], acc[2] + pos[2]];
          },
          [0, 0, 0]
        );
        const count = Math.max(1, routedPatches.length);
        const start: [number, number, number] = [
          centroid[0] / count,
          1.15,
          centroid[2] / count
        ];
        const end = expertPositions[expert.id];
        return (
          <Beam
            key={expert.id}
            start={start}
            end={end}
            trafficShare={expert.trafficShare}
          />
        );
      })}
    </group>
  );
}

function Beam({
  start,
  end,
  trafficShare
}: {
  start: [number, number, number];
  end: [number, number, number];
  trafficShare: number;
}) {
  const particleRef = useRef<THREE.Group>(null);
  const line = useMemo(() => {
    const geometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(...start),
      new THREE.Vector3(...end)
    ]);
    const material = new THREE.LineDashedMaterial({
      color: TOKENS.surfaceLine,
      dashSize: 0.34,
      gapSize: 0.28,
      transparent: true,
      opacity: 0.78
    });
    const dashed = new THREE.Line(geometry, material);
    dashed.computeLineDistances();
    return dashed;
  }, [start, end]);

  useFrame(({ clock }) => {
    const elapsed = clock.getElapsedTime();
    const phase = (elapsed * (0.18 + trafficShare * 0.5)) % 1;
    if (particleRef.current) {
      particleRef.current.position.set(
        THREE.MathUtils.lerp(start[0], end[0], phase),
        THREE.MathUtils.lerp(start[1], end[1], phase),
        THREE.MathUtils.lerp(start[2], end[2], phase)
      );
      const scale = 0.08 + trafficShare * 0.12;
      particleRef.current.scale.setScalar(scale);
    }
  });

  return (
    <group>
      <primitive object={line} />
      <group ref={particleRef}>
        <Points positions={SINGLE_POINT} stride={3} frustumCulled={false}>
          <PointMaterial
          color={TOKENS.signal}
          transparent
          opacity={0.88}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
            size={1}
            sizeAttenuation
          />
        </Points>
      </group>
    </group>
  );
}

function createExpertNetwork(expert: Expert): ExpertNetwork {
  const radius = 1;
  const seed = stringSeed(expert.id);
  const points = createNetworkPoints(260, radius, expert.trafficShare, seed);
  const pointBins = createPointBins(points);
  const { edgeGeometry, edgeMaterial } = createEdgeNetwork(points);

  return {
    radius,
    points,
    pointBins,
    edgeGeometry,
    edgeMaterial
  };
}

function createNetworkPoints(
  count: number,
  radius: number,
  trafficShare: number,
  seed: number
): NetworkPoint[] {
  const anomalyIndexes = new Set<number>();
  const anomalyCount = Math.max(3, Math.round(count * 0.03));
  let cursor = seed;
  while (anomalyIndexes.size < anomalyCount) {
    cursor += 19;
    anomalyIndexes.add(Math.floor(deterministicNoise(cursor) * count));
  }

  const core = Array.from({ length: count }, (_, index) => {
    const y = 1 - (index / Math.max(1, count - 1)) * 2;
    const radial = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = index * GOLDEN_ANGLE;
    const unit = new THREE.Vector3(Math.cos(theta) * radial, y, Math.sin(theta) * radial);
    const jitter = deterministicNoise(seed + index * 31);
    const anomaly = anomalyIndexes.has(index);
    const baseHeat = THREE.MathUtils.clamp(trafficShare * 0.92 + jitter * 0.28, 0.1, 0.86);
    const heat = anomaly ? 1 : baseHeat;
    const sizeTier: NetworkPoint["sizeTier"] =
      anomaly || heat > 0.78 ? "hot" : heat > 0.5 ? "warm" : "cool";

    return {
      position: unit.multiplyScalar(radius),
      heat,
      color: anomaly ? COLOR_NET_GOLD.clone() : heatToColor(heat),
      anomaly,
      halo: false,
      sizeTier
    };
  });

  const halo = Array.from({ length: 34 }, (_, index) => {
    const y = 1 - (index / 33) * 2;
    const radial = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = index * GOLDEN_ANGLE;
    const heat = THREE.MathUtils.clamp(0.08 + deterministicNoise(seed + index * 41) * 0.22, 0.08, 0.3);
    const unit = new THREE.Vector3(Math.cos(theta) * radial, y, Math.sin(theta) * radial);

    return {
      position: unit.multiplyScalar(1.85),
      heat,
      color: COLOR_NET_DEEP.clone().lerp(COLOR_NET_MID, heat / 0.3),
      anomaly: false,
      halo: true,
      sizeTier: "cool" as const
    };
  });

  return [...core, ...halo];
}

function createPointBins(points: NetworkPoint[]): PointBin[] {
  const sizes: Record<NetworkPoint["sizeTier"], number> = {
    cool: 0.075,
    warm: 0.105,
    hot: 0.16
  };

  return (["cool", "warm", "hot"] as const).map((tier) => {
    const tierPoints = points.filter((point) => point.sizeTier === tier);
    const basePositions = new Float32Array(tierPoints.length * 3);
    const positions = new Float32Array(tierPoints.length * 3);
    const scatterPositions = new Float32Array(tierPoints.length * 3);
    const colors = new Float32Array(tierPoints.length * 3);

    tierPoints.forEach((point, index) => {
      const offset = index * 3;
      const haloOpacity = point.halo ? 0.62 : 1;
      const scatterScale = point.halo
        ? 1.18 + deterministicNoise(point.position.x * 97 + point.position.y * 41 + index) * 0.28
        : 2 + deterministicNoise(point.position.x * 113 + point.position.z * 59 + index) * 2;
      const scatter = point.position.clone().normalize().multiplyScalar(point.position.length() * scatterScale);
      basePositions[offset] = point.position.x;
      basePositions[offset + 1] = point.position.y;
      basePositions[offset + 2] = point.position.z;
      positions[offset] = point.position.x;
      positions[offset + 1] = point.position.y;
      positions[offset + 2] = point.position.z;
      scatterPositions[offset] = scatter.x;
      scatterPositions[offset + 1] = scatter.y;
      scatterPositions[offset + 2] = scatter.z;
      colors[offset] = point.color.r * haloOpacity;
      colors[offset + 1] = point.color.g * haloOpacity;
      colors[offset + 2] = point.color.b * haloOpacity;
    });

    return {
      tier,
      size: sizes[tier],
      basePositions,
      positions,
      scatterPositions,
      colors
    };
  });
}

function createEdgeNetwork(points: NetworkPoint[]) {
  const positions: number[] = [];
  const colors: number[] = [];
  const alphas: number[] = [];
  const corePoints = points.slice(0, 260);
  const haloPoints = points.slice(260);

  for (let i = 0; i < corePoints.length; i += 1) {
    for (let j = i + 1; j < corePoints.length; j += 1) {
      const a = corePoints[i];
      const b = corePoints[j];
      const distance = a.position.distanceTo(b.position);
      if (distance > 0.3) continue;

      const averageHeat = (a.heat + b.heat) / 2;
      const anomaly = a.anomaly || b.anomaly;
      const edgeColor = anomaly ? COLOR_NET_GOLD.clone() : heatToColor(averageHeat);
      const alpha = anomaly ? 0.46 : 0.11 + averageHeat * 0.28;

      positions.push(a.position.x, a.position.y, a.position.z);
      positions.push(b.position.x, b.position.y, b.position.z);
      colors.push(edgeColor.r, edgeColor.g, edgeColor.b);
      colors.push(edgeColor.r, edgeColor.g, edgeColor.b);
      alphas.push(alpha, alpha);
    }
  }

  haloPoints.forEach((halo) => {
    const direction = halo.position.clone().normalize();
    let best = corePoints[0];
    let bestDot = -Infinity;
    corePoints.forEach((core) => {
      const dot = direction.dot(core.position);
      if (dot > bestDot) {
        bestDot = dot;
        best = core;
      }
    });
    const edgeColor = COLOR_NET_DEEP.clone().lerp(COLOR_NET_MID, 0.26);
    positions.push(halo.position.x, halo.position.y, halo.position.z);
    positions.push(best.position.x, best.position.y, best.position.z);
    colors.push(edgeColor.r, edgeColor.g, edgeColor.b);
    colors.push(edgeColor.r, edgeColor.g, edgeColor.b);
    alphas.push(0.1, 0.16);
  });

  const edgeGeometry = new THREE.BufferGeometry();
  edgeGeometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  edgeGeometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  edgeGeometry.setAttribute("alpha", new THREE.Float32BufferAttribute(alphas, 1));

  const edgeMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uOpacity: { value: 1 }
    },
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute float alpha;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vColor = color;
        vAlpha = alpha;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;
      uniform float uOpacity;
      void main() {
        gl_FragColor = vec4(vColor, vAlpha * uOpacity);
      }
    `
  });

  return { edgeGeometry, edgeMaterial };
}

function createTrafficRingGeometry(radius: number, trafficShare: number) {
  const arc = Math.max(0.08, trafficShare) * Math.PI * 2;
  const segments = Math.max(10, Math.round(96 * Math.max(0.12, trafficShare)));
  const points = Array.from({ length: segments + 1 }, (_, index) => {
    const theta = (index / segments) * arc;
    return new THREE.Vector3(Math.cos(theta) * radius, Math.sin(theta) * radius, 0);
  });

  return new THREE.BufferGeometry().setFromPoints(points);
}

function createTrafficRingObjects(geometry: THREE.BufferGeometry) {
  const primary = new THREE.Line(
    geometry,
    new THREE.LineBasicMaterial({
      color: TOKENS.signal,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  primary.rotation.set(Math.PI / 2.15, 0, 0);

  const secondary = new THREE.Line(
    geometry,
    new THREE.LineBasicMaterial({
      color: TOKENS.signal,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  secondary.rotation.set(Math.PI / 2.15, 0, 0.34);

  return { primary, secondary };
}

function heatToColor(heat: number) {
  const clamped = THREE.MathUtils.clamp(heat, 0, 1);
  if (clamped < 0.6) {
    return COLOR_NET_DEEP.clone().lerp(COLOR_NET_MID, clamped / 0.6);
  }
  return COLOR_NET_MID.clone().lerp(COLOR_NET_BRIGHT, (clamped - 0.6) / 0.4);
}

function colorHeatApproximation(color: THREE.Color) {
  const hotDistance = colorDistance(color, COLOR_NET_GOLD);
  const coolDistance = colorDistance(color, COLOR_NET_DEEP);
  return THREE.MathUtils.clamp(coolDistance / Math.max(0.001, coolDistance + hotDistance), 0, 1);
}

function colorDistance(a: THREE.Color, b: THREE.Color) {
  const r = a.r - b.r;
  const g = a.g - b.g;
  const blue = a.b - b.b;
  return Math.sqrt(r * r + g * g + blue * blue);
}

function deterministicNoise(seed: number) {
  const value = Math.sin(seed * 12.9898) * 43758.5453123;
  return value - Math.floor(value);
}

function stringSeed(value: string) {
  return Array.from(value).reduce((acc, char) => acc + char.charCodeAt(0) * 17, 19);
}
