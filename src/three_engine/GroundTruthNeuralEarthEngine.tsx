import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import * as THREE from "three";

/**
 * GROUNDTRUTH NEURAL EARTH ENGINE (v3)
 *
 * Full rebuild of the v2 wireframe-sphere engine per explicit rejection
 * feedback: this is not a compass/radar, it is an organic, branching,
 * multi-sensor neural structure with a satellite/region layer and stage-
 * choreographed camera motion. See
 * outputs/groundtruth_cinematic_engine_v3/three_engine/ARCHITECTURE.md for
 * exactly what is real here vs. scoped down from the full brief (thousands of
 * particles / full volumetric fog / DOF were not implemented — documented,
 * not silently skipped).
 */

export type EngineStage =
  | "dormant"
  | "mission_lock"
  | "grid"
  | "acquisition"
  | "extraction"
  | "fusion"
  | "inference"
  | "hotspots"
  | "evidence"
  | "reveal";

type SensorFamily = "optical" | "sar" | "terrain" | "thermal";

const FAMILY_COLOR: Record<SensorFamily, string> = {
  optical: "#00e5ff",
  sar: "#b026ff",
  terrain: "#d7a84a",
  thermal: "#ff5a36"
};
const FUSED_COLOR = "#fff4d6";
const FAMILIES: SensorFamily[] = ["optical", "sar", "terrain", "thermal"];

// which families are "active" (lit + carrying signal) per stage
const ACTIVE_FAMILIES: Record<EngineStage, SensorFamily[]> = {
  dormant: [],
  mission_lock: [],
  grid: ["terrain"],
  acquisition: ["optical", "sar", "terrain"],
  extraction: ["optical", "sar", "terrain", "thermal"],
  fusion: ["optical", "sar", "terrain", "thermal"],
  inference: [],
  hotspots: [],
  evidence: ["optical", "sar", "terrain"],
  reveal: []
};

const FILAMENT_COUNT = 90;
const NODES_PER_FILAMENT = 4;
const PULSES_PER_FILAMENT = 2;

function useTabVisible() {
  const [visible, setVisible] = useState(!document.hidden);
  useEffect(() => {
    const onChange = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);
  return visible;
}

function jitter(scale: number) {
  return new THREE.Vector3((Math.random() - 0.5) * scale, (Math.random() - 0.5) * scale, (Math.random() - 0.5) * scale);
}

interface Filament {
  curve: THREE.CatmullRomCurve3;
  family: SensorFamily;
  points: THREE.Vector3[];
}

function buildFilaments(count: number): Filament[] {
  const filaments: Filament[] = [];
  for (let i = 0; i < count; i++) {
    const family = FAMILIES[i % FAMILIES.length];
    const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
    const dist = 1.5 + Math.random() * 1.6;
    const p0 = new THREE.Vector3(0, 0, 0);
    const p1 = dir.clone().multiplyScalar(dist * 0.35).add(jitter(0.55));
    const p2 = dir.clone().multiplyScalar(dist * 0.7).add(jitter(0.7));
    const p3 = dir.clone().multiplyScalar(dist).add(jitter(0.35));
    const curve = new THREE.CatmullRomCurve3([p0, p1, p2, p3]);
    filaments.push({ curve, family, points: curve.getPoints(20) });
  }
  return filaments;
}

function FilamentField({ stage, stageProgress }: { stage: EngineStage; stageProgress: number }) {
  const filaments = useMemo(() => buildFilaments(FILAMENT_COUNT), []);
  const active = ACTIVE_FAMILIES[stage];
  const groupRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (groupRef.current) groupRef.current.rotation.y += delta * 0.025;
  });

  return (
    <group ref={groupRef}>
      {filaments.map((f, i) => (
        <FilamentLine key={i} filament={f} isActive={active.includes(f.family)} stageProgress={stageProgress} />
      ))}
    </group>
  );
}

function FilamentLine({ filament, isActive, stageProgress }: { filament: Filament; isActive: boolean; stageProgress: number }) {
  const lineRef = useRef<THREE.Line>(null);
  const geometry = useMemo(() => new THREE.BufferGeometry().setFromPoints(filament.points), [filament.points]);
  const color = new THREE.Color(FAMILY_COLOR[filament.family]);

  useFrame(() => {
    const mat = lineRef.current?.material as THREE.LineBasicMaterial | undefined;
    if (mat) {
      const target = isActive ? 0.55 + stageProgress * 0.25 : 0.08;
      mat.opacity += (target - mat.opacity) * 0.08;
    }
  });

  return (
    // @ts-expect-error -- primitive line via react-three-fiber intrinsic element
    <line ref={lineRef} geometry={geometry}>
      <lineBasicMaterial attach="material" color={color} transparent opacity={0.08} />
    </line>
  );
}

function SignalPulses({ stage }: { stage: EngineStage }) {
  const filaments = useMemo(() => buildFilaments(FILAMENT_COUNT), []);
  const active = ACTIVE_FAMILIES[stage];
  const activeFilaments = useMemo(() => filaments.filter((f) => active.includes(f.family)), [filaments, active]);
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const totalPulses = activeFilaments.length * PULSES_PER_FILAMENT;
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((state) => {
    if (!meshRef.current || activeFilaments.length === 0) return;
    let idx = 0;
    for (let fi = 0; fi < activeFilaments.length; fi++) {
      const f = activeFilaments[fi];
      for (let p = 0; p < PULSES_PER_FILAMENT; p++) {
        const speed = 0.18 + (fi % 3) * 0.05;
        const t = (state.clock.elapsedTime * speed + p / PULSES_PER_FILAMENT + fi * 0.13) % 1;
        const point = f.curve.getPointAt(t);
        dummy.position.copy(point);
        dummy.scale.setScalar(0.045);
        dummy.updateMatrix();
        meshRef.current.setMatrixAt(idx, dummy.matrix);
        idx++;
      }
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
    meshRef.current.count = idx;
  });

  if (totalPulses === 0) return null;

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, Math.max(1, totalPulses)]}>
      <sphereGeometry args={[1, 8, 8]} />
      <meshBasicMaterial color="#ffffff" transparent opacity={0.9} />
    </instancedMesh>
  );
}

function SynapticNodes({ stage }: { stage: EngineStage }) {
  const filaments = useMemo(() => buildFilaments(FILAMENT_COUNT), []);
  const meshRefs = useRef<Record<SensorFamily, THREE.InstancedMesh | null>>({ optical: null, sar: null, terrain: null, thermal: null });
  const active = ACTIVE_FAMILIES[stage];
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const byFamily = useMemo(() => {
    const map: Record<SensorFamily, Filament[]> = { optical: [], sar: [], terrain: [], thermal: [] };
    filaments.forEach((f) => map[f.family].push(f));
    return map;
  }, [filaments]);

  useFrame((state) => {
    FAMILIES.forEach((family) => {
      const mesh = meshRefs.current[family];
      if (!mesh) return;
      let idx = 0;
      byFamily[family].forEach((f) => {
        for (let n = 1; n <= NODES_PER_FILAMENT; n++) {
          const t = n / (NODES_PER_FILAMENT + 1);
          const point = f.curve.getPointAt(t);
          dummy.position.copy(point);
          const pulse = active.includes(family) ? 1 + Math.sin(state.clock.elapsedTime * 3 + idx) * 0.15 : 0.55;
          dummy.scale.setScalar(0.03 * pulse);
          dummy.updateMatrix();
          mesh.setMatrixAt(idx, dummy.matrix);
          idx++;
        }
      });
      mesh.instanceMatrix.needsUpdate = true;
    });
  });

  return (
    <>
      {FAMILIES.map((family) => (
        <instancedMesh
          key={family}
          ref={(m) => {
            meshRefs.current[family] = m;
          }}
          args={[undefined, undefined, byFamily[family].length * NODES_PER_FILAMENT]}
        >
          <sphereGeometry args={[1, 8, 8]} />
          <meshBasicMaterial color={FAMILY_COLOR[family]} transparent opacity={active.includes(family) ? 0.95 : 0.3} />
        </instancedMesh>
      ))}
    </>
  );
}

function InferenceNucleus({ stage, stageProgress }: { stage: EngineStage; stageProgress: number }) {
  const meshRef = useRef<THREE.Group>(null);
  const isInference = stage === "inference";
  const colorNow = useMemo(() => {
    const cold = new THREE.Color("#0b2540");
    const warm = new THREE.Color("#e8b45a");
    const t = isInference ? Math.min(1, stageProgress * 1.4) : stage === "fusion" ? stageProgress * 0.4 : 0;
    return cold.clone().lerp(warm, t);
  }, [isInference, stage, stageProgress]);

  useFrame((_, delta) => {
    if (!meshRef.current) return;
    meshRef.current.rotation.y += delta * 0.15;
    const targetScale = isInference ? 0.72 + Math.sin(Date.now() * 0.004) * 0.05 : 0.62;
    meshRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.05);
  });

  return (
    <group ref={meshRef}>
      <mesh><icosahedronGeometry args={[1, 2]} /><meshBasicMaterial color={colorNow} wireframe transparent opacity={0.8} /></mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1.15, 0.025, 6, 96]} /><meshBasicMaterial color="#e8a23d" transparent opacity={0.8} /></mesh>
    </group>
  );
}

function RegionAndSatellites({ stage }: { stage: EngineStage }) {
  const group = useRef<THREE.Group>(null);
  const active = stage === "acquisition" || stage === "extraction";
  const satellites = useMemo(
    () =>
      Array.from({ length: 5 }, (_, i) => ({
        radius: 3.0 + (i % 3) * 0.4,
        speed: 0.1 + (i % 4) * 0.04,
        offset: (i / 5) * Math.PI * 2,
        tilt: (i % 3) * 0.4,
        color: FAMILY_COLOR[FAMILIES[i % FAMILIES.length]]
      })),
    []
  );

  useFrame((state) => {
    if (!group.current) return;
    group.current.children.forEach((child, i) => {
      const sat = satellites[i];
      if (!sat) return;
      const t = state.clock.elapsedTime * sat.speed + sat.offset;
      child.position.set(Math.cos(t) * sat.radius, Math.sin(sat.tilt) * 0.5, Math.sin(t) * sat.radius);
    });
  });

  return (
    <group>
      {/* region marker: the selected AOI, a small dark disc beneath the constellation */}
      <mesh position={[0, -2.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.55, 0.62, 48]} />
        <meshBasicMaterial color="#d7a84a" transparent opacity={active ? 0.8 : 0.25} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, -2.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.5, 48]} />
        <meshBasicMaterial color="#04121a" transparent opacity={0.85} side={THREE.DoubleSide} />
      </mesh>
      <group ref={group}>
        {satellites.map((sat, i) => (
          <mesh key={i} position={[0, -2.2, 0]}>
            <boxGeometry args={[0.05, 0.05, 0.05]} />
            <meshBasicMaterial color={sat.color} transparent opacity={active ? 0.95 : 0.3} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

const CAMERA_TARGETS: Record<EngineStage, { pos: [number, number, number]; look: [number, number, number] }> = {
  dormant: { pos: [0, 0.4, 5.2], look: [0, 0, 0] },
  mission_lock: { pos: [0, 1.1, 6.2], look: [0, -0.6, 0] },
  grid: { pos: [0.4, 1.5, 5.5], look: [0, -0.8, 0] },
  acquisition: { pos: [1.6, 0.2, 4.4], look: [0, -1.2, 0] },
  extraction: { pos: [-1.4, 0.6, 3.2], look: [0, 0, 0] },
  fusion: { pos: [0.8, 0.3, 2.4], look: [0, 0, 0] },
  inference: { pos: [0, 0.1, 1.9], look: [0, 0, 0] },
  hotspots: { pos: [0.6, -0.4, 3.6], look: [0, -1.6, 0] },
  evidence: { pos: [0.3, 0.2, 2.8], look: [0, -0.4, 0] },
  reveal: { pos: [0, -0.8, 4.8], look: [0, -2.0, 0] }
};

function CameraRig({ stage }: { stage: EngineStage }) {
  const { camera } = useThree();
  const lookTarget = useRef(new THREE.Vector3(0, 0, 0));

  useFrame(() => {
    const target = CAMERA_TARGETS[stage];
    camera.position.lerp(new THREE.Vector3(...target.pos), 0.02);
    lookTarget.current.lerp(new THREE.Vector3(...target.look), 0.02);
    camera.lookAt(lookTarget.current);
  });

  return null;
}

function ConfigurationStage({ progress }: { progress: number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => { if (ref.current) ref.current.rotation.y = state.clock.elapsedTime * 0.16; });
  return <group ref={ref}><mesh rotation={[0.3, 0.2, 0]}><icosahedronGeometry args={[1.25, 2]} /><meshBasicMaterial color="#00e5ff" wireframe transparent opacity={0.32 + progress * 0.3} /></mesh><mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.3, 0]}><ringGeometry args={[1.3, 1.36, 64]} /><meshBasicMaterial color="#e8a23d" transparent opacity={0.9} side={THREE.DoubleSide} /></mesh><RegionAndSatellites stage="mission_lock" /></group>;
}

function SensorContractStage({ progress }: { progress: number }) {
  const families: [string, string, number][] = [["#00e5ff", "OPT", 0], ["#b026ff", "SAR", 1], ["#d7a84a", "DEM", 2], ["#ff5a36", "THERM", 3]];
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => { if (ref.current) ref.current.rotation.y = state.clock.elapsedTime * 0.12; });
  return <group ref={ref}>{families.map(([color, _name, index]) => <group key={color} rotation={[0, index * Math.PI / 2, 0]}><mesh position={[0, 0.8, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.72 + index * 0.16, 0.035, 8, 72]} /><meshBasicMaterial color={color} transparent opacity={0.45 + Math.min(0.4, progress)} /></mesh><mesh position={[Math.cos(index * 1.57) * 1.65, 0, Math.sin(index * 1.57) * 1.65]}><octahedronGeometry args={[0.17, 0]} /><meshBasicMaterial color={color} wireframe transparent opacity={0.9} /></mesh></group>)}</group>;
}

function CandidateGridStage({ progress }: { progress: number }) {
  const group = useRef<THREE.Group>(null);
  useFrame((state) => { if (group.current) group.current.rotation.y = state.clock.elapsedTime * 0.08; });
  return <group ref={group} rotation={[0.55, 0, 0]}>{Array.from({ length: 144 }, (_, i) => { const x = (i % 12) - 5.5; const z = Math.floor(i / 12) - 5.5; const active = i / 144 < progress; return <mesh key={i} position={[x * 0.23, active ? 0.08 + Math.sin(i) * 0.05 : -0.02, z * 0.23]}><boxGeometry args={[0.19, active ? 0.12 : 0.025, 0.19]} /><meshBasicMaterial color={active ? (i % 9 === 0 ? "#e8a23d" : "#00e5ff") : "#18303b"} transparent opacity={active ? 0.9 : 0.25} /></mesh>; })}</group>;
}

function ExtractionStage({ progress }: { progress: number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => { if (ref.current) ref.current.rotation.y = state.clock.elapsedTime * 0.1; });
  return <group ref={ref}>{[0, 1, 2, 3].map((i) => <group key={i} rotation={[0, i * Math.PI / 2, 0]}><mesh position={[0, -0.4, 1]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[1.2, 0.8]} /><meshBasicMaterial color={i === 0 ? "#00e5ff" : i === 1 ? "#b026ff" : i === 2 ? "#d7a84a" : "#ff5a36"} wireframe transparent opacity={0.28 + progress * 0.5} side={THREE.DoubleSide} /></mesh><mesh position={[0, 0.8, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.025, 0.025, 2.5, 8]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.6} /></mesh></group>)}</group>;
}

function ModelVaultStage({ progress }: { progress: number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => { if (ref.current) { ref.current.rotation.y = state.clock.elapsedTime * 0.16; ref.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.35) * 0.04; } });
  return <group ref={ref}><mesh><icosahedronGeometry args={[0.75, 1]} /><meshBasicMaterial color="#b026ff" wireframe transparent opacity={0.8} /></mesh>{Array.from({ length: 8 }, (_, i) => <mesh key={i} rotation={[0, 0, i * Math.PI / 4]}><torusGeometry args={[1.12 + (i % 2) * 0.22, 0.014, 5, 80]} /><meshBasicMaterial color={i / 8 < progress ? "#e8a23d" : "#3c3156"} transparent opacity={0.85} /></mesh>)}</group>;
}

function HotspotStage({ progress }: { progress: number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => { if (ref.current) ref.current.rotation.y = state.clock.elapsedTime * 0.09; });
  return <group ref={ref} rotation={[0.45, 0, 0]}>{Array.from({ length: 42 }, (_, i) => { const a = i * 2.399; const radius = 0.45 + (i % 7) * 0.19; const scale = i / 42 < progress ? 0.035 + (i % 5) * 0.01 : 0.012; return <mesh key={i} position={[Math.cos(a) * radius, Math.sin(i * 1.7) * 0.25, Math.sin(a) * radius]} scale={scale}><sphereGeometry args={[1, 8, 8]} /><meshBasicMaterial color={i < 5 ? "#ff5a36" : "#e8a23d"} /></mesh>; })}<mesh position={[0, 0.5, 0]}><sphereGeometry args={[0.15 + progress * 0.18, 16, 16]} /><meshBasicMaterial color="#ff5a36" transparent opacity={0.8} /></mesh></group>;
}

function EvidenceOrbitStage({ progress }: { progress: number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => { if (ref.current) ref.current.rotation.y = state.clock.elapsedTime * 0.11; });
  return <group ref={ref}>{Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[Math.cos(i * 0.7) * 1.3, Math.sin(i * 0.9) * 0.55, Math.sin(i * 0.7) * 1.3]} rotation={[0.2, i, 0]}><boxGeometry args={[0.28, 0.22, 0.04]} /><meshBasicMaterial color={i / 9 < progress ? "#00e5ff" : "#2b4750"} transparent opacity={0.9} /></mesh>)}<mesh><torusGeometry args={[1.8, 0.022, 6, 100]} /><meshBasicMaterial color="#00e5ff" transparent opacity={0.65} /></mesh></group>;
}

function RevealStage({ progress }: { progress: number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => { if (ref.current) { ref.current.rotation.y = state.clock.elapsedTime * 0.18; ref.current.scale.setScalar(0.85 + progress * 0.2); } });
  return <group ref={ref} rotation={[0.4, 0, 0]}><mesh position={[0, -0.55, 0]}><planeGeometry args={[3.8, 3.8, 16, 16]} /><meshBasicMaterial color="#d7a84a" wireframe transparent opacity={0.22} side={THREE.DoubleSide} /></mesh><mesh position={[0, 0.35, 0]}><ringGeometry args={[0.2, 0.28, 48]} /><meshBasicMaterial color="#ff5a36" transparent opacity={0.9} side={THREE.DoubleSide} /></mesh><mesh position={[0, 0.35, 0]}><ringGeometry args={[0.6, 0.62, 48]} /><meshBasicMaterial color="#e8a23d" transparent opacity={0.5} side={THREE.DoubleSide} /></mesh></group>;
}

function Scene({ stage, stageProgress }: { stage: EngineStage; stageProgress: number }) {
  return <><ambientLight intensity={0.24} /><pointLight position={[2, 2, 3]} intensity={0.8} color="#00e5ff" /><pointLight position={[-2, -1, -2]} intensity={0.5} color="#b026ff" /><CameraRig stage={stage} />{stage === "mission_lock" && <ConfigurationStage progress={stageProgress} />}{stage === "acquisition" && <SensorContractStage progress={stageProgress} />}{stage === "grid" && <CandidateGridStage progress={stageProgress} />}{stage === "extraction" && <ExtractionStage progress={stageProgress} />}{stage === "fusion" && <ModelVaultStage progress={stageProgress} />}{stage === "inference" && <><FilamentField stage={stage} stageProgress={stageProgress} /><SignalPulses stage={stage} /><InferenceNucleus stage={stage} stageProgress={stageProgress} /></>}{stage === "hotspots" && <HotspotStage progress={stageProgress} />}{stage === "evidence" && <EvidenceOrbitStage progress={stageProgress} />}{stage === "reveal" && <RevealStage progress={stageProgress} />}<EffectComposer><Bloom luminanceThreshold={0.15} luminanceSmoothing={0.9} intensity={0.72} mipmapBlur /></EffectComposer></>;
}

function Fallback2D() {
  return (
    <div className="gt-neural-fallback" aria-hidden="true">
      <div className="gt-scanline" />
      <div className="gt-neural-fallback-ring" />
      <div className="gt-neural-fallback-ring gt-neural-fallback-ring--2" />
    </div>
  );
}

export function GroundTruthNeuralEarthEngine({ stage = "dormant", stageProgress = 0 }: { stage?: EngineStage; stageProgress?: number }) {
  const tabVisible = useTabVisible();
  const [webglOk, setWebglOk] = useState(true);

  if (!webglOk) return <Fallback2D />;

  return (
    <div className="gt-neural-engine gt-neural-engine--v3" aria-hidden="true">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0.4, 5.2], fov: 45 }}
        frameloop={tabVisible ? "always" : "never"}
        onCreated={({ gl }) => {
          if (!gl.getContext()) setWebglOk(false);
        }}
        onError={() => setWebglOk(false)}
      >
        <Suspense fallback={null}>
          <Scene stage={stage} stageProgress={stageProgress} />
        </Suspense>
      </Canvas>
    </div>
  );
}
