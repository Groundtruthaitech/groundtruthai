export type ViewId = "overview" | "live" | "geospatial" | "performance" | "provenance" | "about";

export type ScanState = "idle" | "scanning" | "complete";

export type Severity = "none" | "watch" | "hotspot" | "critical";

export interface FeatureWeight {
  name: string;
  weight: number;
}

export interface Expert {
  id: string;
  name: string;
  domain: string;
  trafficShare: number;
  sampleSize: number;
  specialization: string;
  dominantBands: string[];
  featureSignature: FeatureWeight[];
  color: string;
  asOf: string;
}

export interface GeoPatch {
  id: string;
  gridX: number;
  gridY: number;
  gridCell: string;
  lat: number;
  lon: number;
  maskedLat: number;
  maskedLon: number;
  confidence: number;
  terrainDomain: string;
  dominantSignal: string;
  provenanceGrade: string;
  siteCategory: string;
  isSensitive: boolean;
  expertId: string;
  severity: Severity;
  timestamp: string;
}

export interface ModelMetrics {
  version: string;
  trainedOn: string;
  asOf: string;
  logoMacroAUC: number;
  palestineHoldoutAUC: number;
  integrityBadge: string;
  thresholdNote: string;
  evalProtocolNotes: string;
  regionAuc: Array<{ region: string; auc: number }>;
  rocCurve: Array<{ fpr: number; tpr: number }>;
  confusionMatrix: {
    threshold: number;
    truePositive: number;
    falsePositive: number;
    trueNegative: number;
    falseNegative: number;
  };
  knownLimitations: string[];
}

export interface MissionData {
  geoPatches: GeoPatch[];
  experts: Expert[];
  metrics: ModelMetrics;
  asOf: string;
  source: "mock" | "api";
  secureGridKm: number;
}

export interface DisplayCoordinate {
  lat: number;
  lon: number;
  precise: boolean;
  reason: string;
}
