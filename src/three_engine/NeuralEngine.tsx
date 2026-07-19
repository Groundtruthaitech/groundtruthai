import { Suspense, useMemo, useRef, useState, useEffect } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

/**
 * GroundTruth Neural Engine — a real WebGL scene (Three.js via React Three
 * Fiber), not a static image. Scoped implementation: one terrain/earth core,
 * an orbiting satellite constellation, and a node-lattice ("brain") that
 * illuminates progressively as `stageProgress` advances. This is a visual
 * representation of the processing workflow, not a literal claim about the
 * model's architecture (see PUBLIC_SAFE_CINEMATIC_DEMO_AUDIT.md).
 *
 * Performance: capped device pixel ratio, animation paused when the tab is
 * hidden, a single quality tier scoped for 1920x1080 recording rather than
 * the full HIGH/BALANCED/SAFE tier system described in the original brief —
 * see reports/FINAL_CINEMATIC_FRONTEND_RECOVERY_v2.md for that scope note.
 */

const SATELLITE_COUNT = 6;
const NODE_COUNT = 140;

function useTabVisible() {
  const [visible, setVisible] = useState(!document.hidden);
  useEffect(() => {
    const onChange = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);
  return visible;
}

function TerrainCore() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 0.06;
  });
  return (
    <group>
      <mesh ref={ref}>
        <sphereGeometry args={[1.4, 48, 48]} />
        <meshStandardMaterial color="#0b0f10" metalness={0.6} roughness={0.35} emissive="#0a2f2a" emissiveIntensity={0.25} wireframe={false} />
      </mesh>
      <mesh>
        <sphereGeometry args={[1.42, 24, 24]} />
        <meshBasicMaterial color="#00c2a8" wireframe transparent opacity={0.12} />
      </mesh>
      <mesh>
        <sphereGeometry args={[1.62, 32, 32]} />
        <meshBasicMaterial color="#00f0ff" transparent opacity={0.035} side={THREE.BackSide} />
      </mesh>
    </group>
  );
}

function SatelliteConstellation({ stageProgress }: { stageProgress: number }) {
  const group = useRef<THREE.Group>(null);
  const satellites = useMemo(
    () =>
      Array.from({ length: SATELLITE_COUNT }, (_, i) => ({
        radius: 2.1 + (i % 3) * 0.35,
        speed: 0.12 + (i % 4) * 0.05,
        offset: (i / SATELLITE_COUNT) * Math.PI * 2,
        tilt: (i % 3) * 0.5,
        color: ["#00f0ff", "#00c2a8", "#d7a84a"][i % 3]
      })),
    []
  );

  useFrame((state) => {
    if (!group.current) return;
    group.current.children.forEach((child, i) => {
      const sat = satellites[i];
      if (!sat) return;
      const t = state.clock.elapsedTime * sat.speed + sat.offset;
      child.position.set(Math.cos(t) * sat.radius, Math.sin(sat.tilt) * 0.6, Math.sin(t) * sat.radius);
    });
  });

  const active = stageProgress > 0.05;

  return (
    <group ref={group}>
      {satellites.map((sat, i) => (
        <mesh key={i}>
          <boxGeometry args={[0.06, 0.06, 0.06]} />
          <meshBasicMaterial color={sat.color} transparent opacity={active ? 0.9 : 0.35} />
        </mesh>
      ))}
    </group>
  );
}

function NeuralLattice({ stageProgress }: { stageProgress: number }) {
  const pointsRef = useRef<THREE.Points>(null);
  const linesRef = useRef<THREE.LineSegments>(null);

  const { positions, lineGeometry } = useMemo(() => {
    const pts: number[] = [];
    for (let i = 0; i < NODE_COUNT; i++) {
      // distribute on a sphere shell (fibonacci sphere) to read as a 3D lattice, not a random cloud
      const phi = Math.acos(1 - (2 * (i + 0.5)) / NODE_COUNT);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const r = 0.85;
      pts.push(r * Math.sin(phi) * Math.cos(theta), r * Math.sin(phi) * Math.sin(theta), r * Math.cos(phi));
    }
    const positions = new Float32Array(pts);

    // connect each node to its nearest few neighbours for a lattice look (cheap O(n^2) at n=140, done once)
    const lineVerts: number[] = [];
    const vecAt = (i: number) => new THREE.Vector3(positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]);
    for (let i = 0; i < NODE_COUNT; i++) {
      const a = vecAt(i);
      const dists: Array<[number, number]> = [];
      for (let j = 0; j < NODE_COUNT; j++) {
        if (i === j) continue;
        dists.push([j, a.distanceTo(vecAt(j))]);
      }
      dists.sort((x, y) => x[1] - y[1]);
      for (const [j] of dists.slice(0, 2)) {
        if (j > i) {
          const b = vecAt(j);
          lineVerts.push(a.x, a.y, a.z, b.x, b.y, b.z);
        }
      }
    }
    const lineGeometry = new Float32Array(lineVerts);
    return { positions, lineGeometry };
  }, []);

  useFrame((state) => {
    if (pointsRef.current) pointsRef.current.rotation.y = state.clock.elapsedTime * 0.05;
    if (linesRef.current) linesRef.current.rotation.y = state.clock.elapsedTime * 0.05;
  });

  const litFraction = Math.min(1, Math.max(0, stageProgress));
  const color = new THREE.Color().lerpColors(new THREE.Color("#0d3b3a"), new THREE.Color("#00f0ff"), litFraction);

  return (
    <group>
      <lineSegments ref={linesRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[lineGeometry, 3]} />
        </bufferGeometry>
        <lineBasicMaterial color={color} transparent opacity={0.25 + litFraction * 0.35} />
      </lineSegments>
      <points ref={pointsRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <pointsMaterial size={0.035} color={color} transparent opacity={0.6 + litFraction * 0.4} sizeAttenuation />
      </points>
    </group>
  );
}

function Scene({ stageProgress }: { stageProgress: number }) {
  return (
    <>
      <ambientLight intensity={0.4} />
      <pointLight position={[3, 3, 3]} intensity={1.1} color="#00f0ff" />
      <TerrainCore />
      <SatelliteConstellation stageProgress={stageProgress} />
      <NeuralLattice stageProgress={stageProgress} />
    </>
  );
}

function Fallback2D() {
  // Non-WebGL fallback: real, visible, animated (CSS), never a blank background.
  return (
    <div className="gt-neural-fallback" aria-hidden="true">
      <div className="gt-scanline" />
      <div className="gt-neural-fallback-ring" />
      <div className="gt-neural-fallback-ring gt-neural-fallback-ring--2" />
    </div>
  );
}

export function NeuralEngine({ stageProgress = 0 }: { stageProgress?: number }) {
  const tabVisible = useTabVisible();
  const [webglOk, setWebglOk] = useState(true);

  if (!webglOk) return <Fallback2D />;

  return (
    <div className="gt-neural-engine" aria-hidden="true">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0.6, 4.2], fov: 42 }}
        frameloop={tabVisible ? "always" : "never"}
        onCreated={({ gl }) => {
          if (!gl.getContext()) setWebglOk(false);
        }}
        onError={() => setWebglOk(false)}
      >
        <Suspense fallback={null}>
          <Scene stageProgress={stageProgress} />
        </Suspense>
      </Canvas>
    </div>
  );
}
