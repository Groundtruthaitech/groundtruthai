import geoPatchSpec from "../data/mockGeoPatches.json";
import expertsJson from "../data/mockExperts.json";
import modelMetricsJson from "../data/modelMetrics.json";
import type { DataProvider, GeoBounds } from "./DataProvider";
import { snapCoordinate } from "./accessControl";
import type { Expert, GeoPatch, MissionData, ModelMetrics, Severity } from "../types";

type HotspotSeed = (typeof geoPatchSpec.hotspots)[number];

const experts = expertsJson as Expert[];
const metrics = modelMetricsJson as ModelMetrics;

function confidenceToSeverity(confidence: number): Severity {
  if (confidence >= 0.95) return "critical";
  if (confidence >= 0.88) return "hotspot";
  if (confidence >= 0.65) return "watch";
  return "none";
}

function expertForCell(gridX: number, gridY: number): Expert {
  if (Math.abs(gridX - gridY) <= 1 && gridX >= 2 && gridX <= 10) {
    return experts.find((expert) => expert.id === "expert_wadi")!;
  }
  if (gridX <= 4 && gridY >= 7) return experts.find((expert) => expert.id === "expert_karst")!;
  if (gridX <= 4) return experts.find((expert) => expert.id === "expert_mountain")!;
  if (gridX >= 10) return experts.find((expert) => expert.id === "expert_desert")!;
  if (gridX >= 6 && gridX <= 8 && gridY >= 4 && gridY <= 7) {
    return experts.find((expert) => expert.id === "expert_urban")!;
  }
  return experts.find((expert) => expert.id === "expert_coastal")!;
}

function signalForExpert(expertId: string): string {
  switch (expertId) {
    case "expert_mountain":
      return "Baseline ridge scan";
    case "expert_desert":
      return "Baseline arid-surface scan";
    case "expert_urban":
      return "Modern disturbance rejection";
    case "expert_wadi":
      return "Drainage corridor baseline";
    case "expert_karst":
      return "Subsurface void baseline";
    default:
      return "Baseline valley/coastal scan";
  }
}

function deterministicJitter(seed: number, scale: number): number {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return (value - Math.floor(value) - 0.5) * scale;
}

function expandGeoPatches(): GeoPatch[] {
  const { grid, hotspots, asOf, secureGridKm } = geoPatchSpec;
  const hotspotByCell = new Map<string, HotspotSeed>();
  hotspots.forEach((hotspot) => hotspotByCell.set(`${hotspot.gridX}:${hotspot.gridY}`, hotspot));

  const patches: GeoPatch[] = [];
  let index = 1;

  for (let y = 0; y < grid.rows; y += 1) {
    for (let x = 0; x < grid.columns; x += 1) {
      const hot = hotspotByCell.get(`${x}:${y}`);
      const expert = hot ? experts.find((item) => item.id === hot.expertId)! : expertForCell(x, y);
      const generatedLat =
        grid.originLat + (grid.rows - 1 - y) * grid.stepLat + deterministicJitter(index, 0.035);
      const generatedLon = grid.originLon + x * grid.stepLon + deterministicJitter(index + 23, 0.035);
      const confidence =
        hot?.confidence ?? Math.max(0.08, Math.min(0.72, 0.18 + (x % 5) * 0.045 + (y % 4) * 0.036));
      // Public builds use deterministic synthetic grid coordinates only.
      const lat = Number(generatedLat.toFixed(5));
      const lon = Number(generatedLon.toFixed(5));
      const timestamp = new Date(Date.parse(asOf) - index * 46_000).toISOString();

      patches.push({
        id: hot?.id ?? `GP-${String(index).padStart(3, "0")}`,
        gridX: x,
        gridY: y,
        gridCell: `LEV-${String(x).padStart(2, "0")}-${String(y).padStart(2, "0")}`,
        lat,
        lon,
        maskedLat: snapCoordinate(lat, secureGridKm),
        maskedLon: snapCoordinate(lon, secureGridKm),
        confidence,
        terrainDomain: hot?.terrainDomain ?? expert.domain,
        dominantSignal: hot?.dominantSignal ?? signalForExpert(expert.id),
        provenanceGrade: hot?.provenanceGrade ?? (confidence > 0.5 ? "B-" : "C"),
        siteCategory: hot?.siteCategory ?? "survey-negative",
        isSensitive: hot?.isSensitive ?? false,
        expertId: expert.id,
        severity: confidenceToSeverity(confidence),
        timestamp
      });

      index += 1;
    }
  }

  return patches;
}

const geoPatches = expandGeoPatches();

export const mockDataProvider: DataProvider = {
  async getMissionData(): Promise<MissionData> {
    await new Promise((resolve) => window.setTimeout(resolve, 220));
    return {
      geoPatches,
      experts,
      metrics,
      asOf: geoPatchSpec.asOf,
      source: "mock",
      secureGridKm: geoPatchSpec.secureGridKm
    };
  },

  async getGeoPatches(): Promise<GeoPatch[]> {
    return geoPatches;
  },

  async getGeoPatchesInBounds(bounds: GeoBounds): Promise<GeoPatch[]> {
    return geoPatches.filter(
      (patch) =>
        patch.lat >= bounds.minLat &&
        patch.lat <= bounds.maxLat &&
        patch.lon >= bounds.minLon &&
        patch.lon <= bounds.maxLon
    );
  },

  async getExperts(): Promise<Expert[]> {
    return experts;
  },

  async getModelMetrics(): Promise<ModelMetrics> {
    return metrics;
  }
};
