export type RuntimeMode = 'demo' | 'imported' | 'live';

export type DataClassification =
  | 'REAL_FUNCTIONAL'
  | 'FRONTEND_SIMULATION'
  | 'PLACEHOLDER_DATA'
  | 'DECORATIVE_VISUAL'
  | 'BACKEND_REQUIRED'
  | 'BROKEN_OR_INCOMPLETE';

export type JobStatus =
  | 'pending'
  | 'running'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'partial'
  | 'abstained';

export type AnalysisPhaseName =
  | 'aoi_validation'
  | 'sensor_check'
  | 'feature_extraction'
  | 'preprocessing'
  | 'inference'
  | 'calibration'
  | 'ood_analysis'
  | 'candidate_ranking'
  | 'evidence_packaging'
  | 'completion';

export interface Coordinate {
  latitude: number;
  longitude: number;
}

export interface GeoJsonPolygon {
  type: 'Polygon';
  coordinates: number[][][];
}

export interface GeoJsonMultiPolygon {
  type: 'MultiPolygon';
  coordinates: number[][][][];
}

export interface AoiContract {
  id: string;
  name: string;
  center: Coordinate;
  radiusKm?: number;
  polygon?: GeoJsonPolygon | GeoJsonMultiPolygon;
  crs: 'EPSG:4326';
}

export interface SensorAvailability {
  sensor: 'sentinel_1_sar' | 'sentinel_2_optical' | 'landsat_thermal' | 'dem' | 'other';
  status: 'available' | 'partial' | 'unavailable' | 'unchecked';
  coveragePercent?: number;
  acquiredAt?: string;
  reason?: string;
}

export interface ModelIdentity {
  name: string;
  version: string;
  registryUri?: string;
  artifactHashSha256?: string | null;
  isSimulated: boolean;
}

export interface PreprocessorIdentity {
  name: string;
  version: string;
  artifactHashSha256?: string | null;
}

export interface UncertaintyContract {
  method: string;
  score: number;
  lowerBound?: number;
  upperBound?: number;
  unit?: string;
}

export interface OodAssessment {
  status: 'in_domain' | 'borderline' | 'out_of_domain' | 'unknown';
  score?: number;
  environmentalDomainMatch?: number;
  reason?: string;
}

export interface CandidateContract {
  id: string;
  rank: number;
  targetClass: string;
  coordinate?: Coordinate;
  probability: number;
  confidence: number;
  uncertainty: UncertaintyContract;
  ood: OodAssessment;
  depthM?: number;
  areaSqm?: number;
  evidenceLayerIds: string[];
  reviewState: 'unreviewed' | 'priority_review' | 'accepted_for_field_review' | 'rejected' | 'abstained';
}

export interface EvidenceLayer {
  id: string;
  family: 'optical' | 'sar' | 'thermal' | 'terrain' | 'temporal' | 'annotation';
  title: string;
  uri?: string;
  mimeType?: string;
  capturedAt?: string;
  classification: DataClassification;
  available: boolean;
}

export interface ExecutionLogEntry {
  timestamp: string;
  level: 'debug' | 'info' | 'warning' | 'error';
  phase?: AnalysisPhaseName;
  message: string;
}

export interface ExportArtifact {
  id: string;
  format: 'csv' | 'geojson' | 'kml' | 'pdf' | 'json' | 'log';
  fileName: string;
  uri?: string;
  hashSha256?: string | null;
  byteSize?: number;
  available: boolean;
}

export interface IntegrityContract {
  manifestHashSha256?: string | null;
  files: Array<{
    path: string;
    hashSha256?: string | null;
    verified: boolean;
  }>;
  verificationStatus: 'verified' | 'partial' | 'unverified' | 'failed';
}

export interface MissionResultPackage {
  schemaVersion: '1.0.0';
  generatedAt: string;
  mode: RuntimeMode;
  classification: DataClassification;
  mission: {
    id: string;
    name: string;
    status: JobStatus;
    aoi: AoiContract;
    startedAt?: string;
    completedAt?: string;
    scientificDisposition: 'candidate_for_review' | 'abstain_insufficient_domain_support';
  };
  sensors: SensorAvailability[];
  model: ModelIdentity;
  preprocessor: PreprocessorIdentity;
  candidates: CandidateContract[];
  evidenceLayers: EvidenceLayer[];
  logs: ExecutionLogEntry[];
  exports: ExportArtifact[];
  integrity: IntegrityContract;
  limitations: string[];
}

export interface MissionCreateRequest {
  name: string;
  aoi: AoiContract;
  detectionMode: 'STANDARD' | 'DEEP' | 'RAPID' | 'SPECTRAL';
  targetClasses: string[];
}

export interface MissionCreateResponse {
  missionId: string;
  status: JobStatus;
  acceptedAt: string;
}

export interface AnalysisProgressEvent {
  missionId: string;
  phase: AnalysisPhaseName;
  phaseIndex: number;
  phaseCount: number;
  progress: number;
  status: JobStatus;
  elapsedSeconds: number;
  message: string;
  timestamp: string;
  errorCode?:
    | 'MISSING_SATELLITE_COVERAGE'
    | 'BACKEND_TIMEOUT'
    | 'MODEL_UNAVAILABLE'
    | 'INVALID_AOI'
    | 'CORRUPT_RESULT_PACKAGE'
    | 'INCOMPLETE_SENSOR_LAYER'
    | 'OOD_REGION'
    | 'LOW_EVIDENCE_CONFIDENCE'
    | 'EXPORT_FAILURE';
}

export interface ResultPackageValidationIssue {
  path: string;
  code: string;
  message: string;
}

export interface ResultPackageValidationResult {
  valid: boolean;
  issues: ResultPackageValidationIssue[];
  package?: MissionResultPackage;
}

export interface AnalysisSessionCallbacks {
  onProgress: (event: AnalysisProgressEvent) => void;
  onResult: (result: MissionResultPackage) => void;
  onError: (error: Error) => void;
}

export interface AnalysisSession {
  completion: Promise<MissionResultPackage>;
  cancel: () => void;
  fastForward?: () => void;
}

export interface GroundTruthApiAdapter {
  readonly mode: RuntimeMode;
  createMission: (request: MissionCreateRequest) => Promise<MissionCreateResponse>;
  startAnalysis: (
    request: MissionCreateRequest,
    callbacks: AnalysisSessionCallbacks,
  ) => AnalysisSession;
  cancelMission: (missionId: string) => Promise<void>;
  getResultPackage: (missionId: string) => Promise<MissionResultPackage>;
}
