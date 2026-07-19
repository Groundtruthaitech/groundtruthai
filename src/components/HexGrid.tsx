import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { getGenericElevationProfile, jetColor } from "../lib/terrainProfile";
import { useMissionStore } from "../store/useMissionStore";
import type { GeoPatch } from "../types";

const CELL_WIDTH = 1.55;
const CELL_DEPTH = 1.35;

export function patchPosition(patch: GeoPatch): [number, number, number] {
  const spacingX = 1.72;
  const spacingZ = 1.5;
  const x = (patch.gridX - 6.5) * spacingX;
  const z = (patch.gridY - 5.5) * spacingZ;
  return [x, 0, z];
}

export function HexGrid({ patches }: { patches: GeoPatch[] }) {
  const selectedHexId = useMissionStore((state) => state.selectedHexId);
  const focusedPatchIds = useMissionStore((state) => state.focusedPatchIds);
  const terrainProfileHeights = useMissionStore((state) => state.terrainProfileHeights);
  const selectHex = useMissionStore((state) => state.selectHex);
  const focusedSet = useMemo(() => new Set(focusedPatchIds), [focusedPatchIds]);
  const focusActive = focusedSet.size > 0;
  const rows = useMemo(() => Math.max(...patches.map((patch) => patch.gridY)) + 1, [patches]);
  const cols = useMemo(() => Math.max(...patches.map((patch) => patch.gridX)) + 1, [patches]);
  const genericProfile = useMemo(() => getGenericElevationProfile(rows, cols).heights, [rows, cols]);
  const activeProfile = terrainProfileHeights.length === rows * cols ? terrainProfileHeights : genericProfile;

  return (
    <group position={[0, -0.18, 0]}>
      {patches.map((patch) => {
        const profileIndex = patch.gridY * cols + patch.gridX;
        return (
          <TerrainCell
            key={patch.id}
            patch={patch}
            profileHeight={activeProfile[profileIndex] ?? 0.35}
            selected={selectedHexId === patch.id}
            focused={focusedSet.has(patch.id)}
            dimmed={focusActive && !focusedSet.has(patch.id)}
            onSelect={() => selectHex(patch.id)}
          />
        );
      })}
    </group>
  );
}

function TerrainCell({
  patch,
  profileHeight,
  selected,
  focused,
  dimmed,
  onSelect
}: {
  patch: GeoPatch;
  profileHeight: number;
  selected: boolean;
  focused: boolean;
  dimmed: boolean;
  onSelect: () => void;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const edgeRef = useRef<THREE.LineSegments>(null);
  const markerRef = useRef<THREE.Group>(null);
  const currentHeight = useRef(0.4 + profileHeight);
  const position = useMemo(() => patchPosition(patch), [patch]);
  const targetHeight = 0.24 + profileHeight * 1.42 + patch.confidence * 0.85;
  const color = useMemo(() => jetColor((patch.confidence - 0.12) / 0.88), [patch.confidence]);
  const highlighted = selected || focused;
  const opacity = dimmed ? 0.42 : highlighted ? 1 : 0.9;
  const marker = patch.severity === "hotspot" || patch.severity === "critical";

  useFrame((_, delta) => {
    currentHeight.current = THREE.MathUtils.lerp(
      currentHeight.current,
      targetHeight,
      1 - Math.pow(0.001, delta)
    );

    const height = currentHeight.current;
    if (meshRef.current) {
      meshRef.current.scale.y = height;
      meshRef.current.position.y = height / 2;
    }
    if (edgeRef.current) {
      edgeRef.current.scale.y = height;
      edgeRef.current.position.y = height / 2;
    }
    if (markerRef.current) {
      markerRef.current.position.y = height + 0.42;
    }
  });

  return (
    <group position={position}>
      <mesh
        ref={meshRef}
        onClick={(event) => {
          event.stopPropagation();
          onSelect();
        }}
      >
        <boxGeometry args={[CELL_WIDTH, 1, CELL_DEPTH]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={highlighted ? 0.28 : 0.12}
          roughness={0.72}
          metalness={0.12}
          transparent
          opacity={opacity}
        />
      </mesh>
      <lineSegments ref={edgeRef}>
        <edgesGeometry args={[new THREE.BoxGeometry(CELL_WIDTH, 1, CELL_DEPTH)]} />
        <lineBasicMaterial
          color={highlighted ? "#BEE1FF" : "#061014"}
          transparent
          opacity={dimmed ? 0.18 : highlighted ? 0.88 : 0.28}
        />
      </lineSegments>
      {marker && <AnomalyMarker refObject={markerRef} />}
    </group>
  );
}

function AnomalyMarker({ refObject }: { refObject: RefObject<THREE.Group> }) {
  return (
    <group ref={refObject} rotation={[0, 0.2, -0.58]}>
      <mesh position={[0, 0.34, 0]}>
        <cylinderGeometry args={[0.022, 0.022, 0.82, 8]} />
        <meshBasicMaterial color="#E8B45A" transparent opacity={0.92} />
      </mesh>
      <mesh position={[0, 0.82, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.14, 0.28, 16]} />
        <meshBasicMaterial color="#E8B45A" />
      </mesh>
      <pointLight color="#E8B45A" intensity={0.16} distance={2.3} />
    </group>
  );
}
