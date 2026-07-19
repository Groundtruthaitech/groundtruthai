import * as THREE from "three";
import type { AoiSize } from "./mapCrop";

export interface ElevationProfile {
  heights: number[];
  label: string;
}

const profileNames = ["hilly ridge", "flat valley", "terraced slope", "karst basin"];

export function getElevation(row: number, col: number, rows: number, cols: number, profileSeed = 0) {
  const x = col / Math.max(1, cols - 1);
  const y = row / Math.max(1, rows - 1);
  const ridge = Math.sin((x * 2.4 + y * 1.2 + profileSeed * 0.07) * Math.PI) * 0.22;
  const basin = Math.cos((x - y + profileSeed * 0.03) * Math.PI * 2) * 0.14;
  const grain = valueNoise(row, col, profileSeed) * 0.22;
  return THREE.MathUtils.clamp(0.42 + ridge + basin + grain, 0.08, 1);
}

export function getGenericElevationProfile(rows: number, cols: number): ElevationProfile {
  return {
    label: "generic mission mesh",
    heights: createProfile(rows, cols, 4, "generic")
  };
}

export function getElevationProfile(lat: number, lon: number, size: AoiSize, rows: number, cols: number): ElevationProfile {
  const hash = Math.abs(Math.floor((lat * 1021 + lon * 1879 + size.length * 97) * 1000));
  const mode = hash % profileNames.length;
  return {
    label: profileNames[mode],
    heights: createProfile(rows, cols, hash, mode)
  };
}

export function jetColor(t: number) {
  const clamped = THREE.MathUtils.clamp(t, 0, 1);
  const r = THREE.MathUtils.clamp(1.5 - Math.abs(4 * clamped - 3), 0, 1);
  const g = THREE.MathUtils.clamp(1.5 - Math.abs(4 * clamped - 2), 0, 1);
  const b = THREE.MathUtils.clamp(1.5 - Math.abs(4 * clamped - 1), 0, 1);
  return new THREE.Color(r, g, b);
}

function createProfile(rows: number, cols: number, seed: number, mode: number | "generic") {
  const heights: number[] = [];
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      heights.push(profileValue(row, col, rows, cols, seed, mode));
    }
  }
  return heights;
}

function profileValue(
  row: number,
  col: number,
  rows: number,
  cols: number,
  seed: number,
  mode: number | "generic"
) {
  const x = col / Math.max(1, cols - 1);
  const y = row / Math.max(1, rows - 1);
  const base = getElevation(row, col, rows, cols, seed);

  if (mode === 1) {
    const channel = Math.exp(-Math.pow((x - 0.52) * 4.2, 2)) * 0.36;
    return THREE.MathUtils.clamp(0.18 + channel + valueNoise(row, col, seed) * 0.18, 0.06, 0.72);
  }

  if (mode === 2) {
    const terrace = Math.floor((x + y) * 6) / 6;
    return THREE.MathUtils.clamp(0.18 + terrace * 0.72 + valueNoise(row, col, seed) * 0.1, 0.08, 1);
  }

  if (mode === 3) {
    const center = Math.hypot(x - 0.42, y - 0.56);
    const basin = 1 - THREE.MathUtils.clamp(center * 2.5, 0, 1);
    return THREE.MathUtils.clamp(0.28 + basin * 0.58 + valueNoise(row, col, seed) * 0.16, 0.08, 0.95);
  }

  return base;
}

function valueNoise(row: number, col: number, seed: number) {
  const value = Math.sin((row + 1) * 12.9898 + (col + 1) * 78.233 + seed * 0.013) * 43758.5453123;
  return value - Math.floor(value);
}
