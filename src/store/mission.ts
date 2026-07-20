/**
 * mission.ts — GROUNDTRUTH mission state store (zustand).
 * Single source of truth for the mission flow:
 * AOI selection → detection mode → live scan progress → ranked candidates.
 * Page agents: import { useMission } from '@/store/mission'.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  AnalysisProgressEvent,
  JobStatus,
  MissionResultPackage,
  ResultPackageValidationIssue,
  RuntimeMode,
} from '@/contracts/API_TYPES';

/** Detection modes offered by the console (GT-NEXUS engine profiles). */
export type DetectionMode = 'STANDARD' | 'DEEP' | 'RAPID' | 'SPECTRAL';

/** Phases of the mission flow, mirroring design.md §9. */
export type MissionPhase =
  | 'IDLE'        // nothing designated
  | 'DESIGNATE'   // AOI chosen, parameters being set (/console)
  | 'SCAN'        // engine fusing / inferring (/scan)
  | 'REVEAL'      // anomalies surfaced (/viewer, /layers, /anomalies)
  | 'EVIDENCE';   // reports / export (/reports, /export)

/** Area of interest on the globe. */
export interface AOI {
  id: string;
  name: string;
  /** [latitude, longitude] in degrees. */
  center: [number, number];
  radiusKm: number;
  region: string;
}

/** Target classes from the detection spectrum (home §3). */
export type AnomalyType =
  | 'TUNNELS'
  | 'TOMBS & CHAMBERS'
  | 'CAVES & CAVITIES'
  | 'CISTERNS & WELLS'
  | 'BURIED STRUCTURES';

/** A ranked subsurface anomaly candidate. */
export interface AnomalyCandidate {
  id: string;
  /** Mono gold designation code, e.g. ANM-T3-011. */
  designation: string;
  type: AnomalyType;
  /** 0–100 model confidence. */
  confidence: number;
  depthM: number;
  areaSqm: number;
  rank: number;
  /** [lat, lng] within the AOI. */
  position: [number, number];
  /** Normalized signature sparkline samples (0..1). */
  signature: number[];
}

/** Live scan telemetry used by /scan. */
export interface ScanTelemetry {
  /** 0–1 overall progress. */
  progress: number;
  /** Current engine phase index (INGEST 0 → RANK 4). */
  phaseIndex: number;
  /** Rolling mono log lines. */
  log: string[];
}

interface MissionState {
  missionId: string;
  aoi: AOI | null;
  mode: DetectionMode;
  phase: MissionPhase;
  scan: ScanTelemetry;
  candidates: AnomalyCandidate[];
  selectedCandidateId: string | null;
  runtimeMode: RuntimeMode;
  resultPackage: MissionResultPackage | null;
  validationIssues: ResultPackageValidationIssue[];
  jobStatus: JobStatus;
  lastProgressEvent: AnalysisProgressEvent | null;
  lastError: string | null;

  setAOI: (aoi: AOI | null) => void;
  setMode: (mode: DetectionMode) => void;
  setPhase: (phase: MissionPhase) => void;
  setScanProgress: (progress: number, phaseIndex?: number) => void;
  pushLog: (line: string) => void;
  clearLog: () => void;
  setCandidates: (candidates: AnomalyCandidate[]) => void;
  selectCandidate: (id: string | null) => void;
  resetMission: () => void;
  setRuntimeMode: (mode: RuntimeMode) => void;
  setResultPackage: (result: MissionResultPackage | null) => void;
  setValidationIssues: (issues: ResultPackageValidationIssue[]) => void;
  setJobStatus: (status: JobStatus) => void;
  setProgressEvent: (event: AnalysisProgressEvent) => void;
  setLastError: (error: string | null) => void;
}

const initialScan: ScanTelemetry = { progress: 0, phaseIndex: 0, log: [] };

export const useMission = create<MissionState>()(persist((set) => ({
  missionId: 'GT-OP-7741',
  aoi: null,
  mode: 'STANDARD',
  phase: 'IDLE',
  scan: initialScan,
  candidates: [],
  selectedCandidateId: null,
  runtimeMode: 'demo',
  resultPackage: null,
  validationIssues: [],
  jobStatus: 'pending',
  lastProgressEvent: null,
  lastError: null,

  setAOI: (aoi) => set({ aoi, phase: aoi ? 'DESIGNATE' : 'IDLE' }),
  setMode: (mode) => set({ mode }),
  setPhase: (phase) => set({ phase }),
  setScanProgress: (progress, phaseIndex) =>
    set((s) => ({
      scan: {
        ...s.scan,
        progress: Math.min(1, Math.max(0, progress)),
        phaseIndex: phaseIndex ?? s.scan.phaseIndex,
      },
    })),
  pushLog: (line) =>
    set((s) => ({ scan: { ...s.scan, log: [...s.scan.log.slice(-47), line] } })),
  clearLog: () => set((s) => ({ scan: { ...s.scan, log: [] } })),
  setCandidates: (candidates) => set({ candidates }),
  selectCandidate: (id) => set({ selectedCandidateId: id }),
  setRuntimeMode: (runtimeMode) => set({ runtimeMode, lastError: null }),
  setResultPackage: (resultPackage) =>
    set({
      resultPackage,
      runtimeMode: resultPackage?.mode ?? 'demo',
      candidates: resultPackage
        ? resultPackage.candidates.map((candidate) => ({
            id: candidate.id,
            designation: candidate.id,
            type: (['TUNNELS', 'TOMBS & CHAMBERS', 'CAVES & CAVITIES', 'CISTERNS & WELLS', 'BURIED STRUCTURES'].includes(candidate.targetClass)
              ? candidate.targetClass
              : 'BURIED STRUCTURES') as AnomalyType,
            confidence: candidate.confidence * 100,
            depthM: candidate.depthM ?? 0,
            areaSqm: candidate.areaSqm ?? 0,
            rank: candidate.rank,
            position: candidate.coordinate
              ? [candidate.coordinate.latitude, candidate.coordinate.longitude]
              : [0, 0],
            signature: [],
          }))
        : [],
      jobStatus: resultPackage?.mission.status ?? 'pending',
      validationIssues: [],
      lastError: null,
    }),
  setValidationIssues: (validationIssues) => set({ validationIssues }),
  setJobStatus: (jobStatus) => set({ jobStatus }),
  setProgressEvent: (lastProgressEvent) => set({ lastProgressEvent, jobStatus: lastProgressEvent.status }),
  setLastError: (lastError) => set({ lastError }),
  resetMission: () =>
    set({
      aoi: null,
      mode: 'STANDARD',
      phase: 'IDLE',
      scan: initialScan,
      candidates: [],
      selectedCandidateId: null,
      resultPackage: null,
      validationIssues: [],
      jobStatus: 'pending',
      lastProgressEvent: null,
      lastError: null,
    }),
}), {
  name: 'groundtruth-mission-v82850b7',
  partialize: (state) => ({
    missionId: state.missionId,
    aoi: state.aoi,
    mode: state.mode,
    runtimeMode: state.runtimeMode,
    resultPackage: state.resultPackage,
    candidates: state.candidates,
    selectedCandidateId: state.selectedCandidateId,
  }),
}));

/** Scan engine phase labels (home §4 / scan page phase rail). */
export const SCAN_PHASES = ['INGEST', 'CALIBRATE', 'FUSE', 'INFER', 'RANK'] as const;
