import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import type { EngineStage } from "./GroundTruthNeuralEarthEngine";

const COLORS = { cyan: "#00e5ff", violet: "#b026ff", gold: "#e8a23d", thermal: "#ff5a36" };

function useCursor() {
  const [cursor, setCursor] = useState({ x: 0, y: 0 });
  useEffect(() => {
    const onMove = (event: MouseEvent) => setCursor({ x: (event.clientX / window.innerWidth - 0.5) * 0.18, y: (event.clientY / window.innerHeight - 0.5) * 0.12 });
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, []);
  return cursor;
}

function Stars() {
  const positions = useMemo(() => {
    const values: number[] = [];
    for (let i = 0; i < 380; i += 1) {
      const a = i * 2.399963; const r = 6 + (i % 37) * 0.18;
      values.push(Math.cos(a) * r, ((i % 23) - 11) * 0.22, Math.sin(a) * r);
    }
    return new Float32Array(values);
  }, []);
  return <points><bufferGeometry><bufferAttribute attach="attributes-position" count={positions.length / 3} array={positions} itemSize={3} /></bufferGeometry><pointsMaterial color={COLORS.cyan} size={0.018} transparent opacity={0.7} depthWrite={false} /></points>;
}

function OrbitalTelemetry({ stage }: { stage: EngineStage }) {
  const group = useRef<THREE.Group>(null);
  const rings = useMemo(() => [2.4, 3.05, 3.7], []);
  useFrame((state) => {
    if (!group.current) return;
    group.current.rotation.y = state.clock.elapsedTime * 0.018;
    group.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.13) * 0.04;
  });
  const accent = stage === "inference" || stage === "hotspots" || stage === "reveal" ? COLORS.gold : COLORS.violet;
  return <group ref={group} rotation={[0.42, 0.1, 0.12]}>
    {rings.map((radius, index) => <mesh key={radius} rotation={[index * 0.22, index * 0.31, 0]}><torusGeometry args={[radius, 0.008, 6, 160]} /><meshBasicMaterial color={index === 1 ? accent : COLORS.cyan} transparent opacity={0.2 - index * 0.035} /></mesh>)}
    <mesh rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[1.05, 1.07, 96]} /><meshBasicMaterial color={COLORS.gold} transparent opacity={0.22} side={THREE.DoubleSide} /></mesh>
  </group>;
}

function DataPulses({ stage }: { stage: EngineStage }) {
  const group = useRef<THREE.Group>(null);
  const lines = useMemo(() => Array.from({ length: 26 }, (_, i) => ({ angle: i * 0.241, radius: 1.2 + (i % 6) * 0.4 })), []);
  useFrame((state) => { if (group.current) group.current.rotation.y = -state.clock.elapsedTime * (stage === "inference" ? 0.12 : 0.035); });
  const color = stage === "extraction" ? COLORS.cyan : stage === "fusion" ? COLORS.violet : COLORS.gold;
  return <group ref={group}>{lines.map((line, i) => <mesh key={i} position={[Math.cos(line.angle) * line.radius, Math.sin(line.angle * 1.7) * 0.8, Math.sin(line.angle) * line.radius]}><sphereGeometry args={[i % 4 === 0 ? 0.035 : 0.015, 6, 6]} /><meshBasicMaterial color={color} transparent opacity={0.5} /></mesh>)}</group>;
}

function BackgroundScene({ stage, cursor }: { stage: EngineStage; cursor: { x: number; y: number } }) {
  const root = useRef<THREE.Group>(null);
  useFrame((state) => { if (root.current) { root.current.rotation.y += (cursor.x - root.current.rotation.y) * 0.002; root.current.rotation.x += (cursor.y - root.current.rotation.x) * 0.002; root.current.position.z = Math.sin(state.clock.elapsedTime * 0.07) * 0.05; } });
  return <group ref={root}><Stars /><OrbitalTelemetry stage={stage} /><DataPulses stage={stage} /><ambientLight intensity={0.12} /><pointLight position={[0, 1, 2]} color={COLORS.cyan} intensity={0.65} /><pointLight position={[-2, -1, -2]} color={COLORS.violet} intensity={0.5} /><EffectComposer><Bloom luminanceThreshold={0.18} intensity={0.45} luminanceSmoothing={0.9} mipmapBlur /></EffectComposer></group>;
}

export function PersistentNeuralBackground({ stage = "dormant" }: { stage?: EngineStage }) {
  const cursor = useCursor();
  return <div className="gt-persistent-background" aria-hidden="true"><Canvas dpr={[1, 1.35]} camera={{ position: [0, 0, 8], fov: 48 }} gl={{ antialias: true, powerPreference: "high-performance" }}><BackgroundScene stage={stage} cursor={cursor} /></Canvas><div className="gt-persistent-vignette" /></div>;
}
