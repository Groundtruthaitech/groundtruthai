import type { Expert, GeoPatch, MissionData, ModelMetrics } from "../types";

export interface GeoBounds {
  minLat: number;
  maxLat: number;
  minLon: number;
  maxLon: number;
}

export interface DataProvider {
  getMissionData(): Promise<MissionData>;
  getGeoPatches(): Promise<GeoPatch[]>;
  getGeoPatchesInBounds(bounds: GeoBounds): Promise<GeoPatch[]>;
  getExperts(): Promise<Expert[]>;
  getModelMetrics(): Promise<ModelMetrics>;
}
