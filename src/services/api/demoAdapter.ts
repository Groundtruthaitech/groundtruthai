import type {
  AnalysisPhaseName,
  AnalysisSession,
  AnalysisSessionCallbacks,
  GroundTruthApiAdapter,
  MissionCreateRequest,
  MissionCreateResponse,
  MissionResultPackage,
} from '@/contracts/API_TYPES';
import { createDemoResultPackage } from './demoPackage';

const PHASES: Array<{ name: AnalysisPhaseName; message: string }> = [
  { name: 'aoi_validation', message: 'Demo AOI contract validated.' },
  { name: 'sensor_check', message: 'Simulated sensor availability checked.' },
  { name: 'feature_extraction', message: 'Synthetic feature extraction event.' },
  { name: 'preprocessing', message: 'Synthetic preprocessing event.' },
  { name: 'inference', message: 'Simulated inference event.' },
  { name: 'calibration', message: 'Simulated calibration event.' },
  { name: 'ood_analysis', message: 'OOD unavailable in demo mode; status remains unknown.' },
  { name: 'candidate_ranking', message: 'Synthetic candidate ranking event.' },
  { name: 'evidence_packaging', message: 'Demo evidence package assembled.' },
  { name: 'completion', message: 'Demo sequence complete. No real analysis was executed.' },
];

export class DemoApiAdapter implements GroundTruthApiAdapter {
  readonly mode = 'demo' as const;
  private results = new Map<string, MissionResultPackage>();

  async createMission(request: MissionCreateRequest): Promise<MissionCreateResponse> {
    return { missionId: `demo-${request.aoi.id}`, status: 'pending', acceptedAt: new Date().toISOString() };
  }

  startAnalysis(request: MissionCreateRequest, callbacks: AnalysisSessionCallbacks): AnalysisSession {
    const missionId = `demo-${request.aoi.id}`;
    const durationSeconds = 45;
    let startedAt = performance.now();
    let timer = 0;
    let cancelled = false;
    let settled = false;

    const completion = new Promise<MissionResultPackage>((resolve, reject) => {
      const tick = () => {
        if (cancelled) {
          if (!settled) reject(new DOMException('Demo analysis cancelled.', 'AbortError'));
          settled = true;
          return;
        }
        const elapsedSeconds = Math.min(durationSeconds, (performance.now() - startedAt) / 1000);
        const progress = elapsedSeconds / durationSeconds;
        const phaseIndex = Math.min(PHASES.length - 1, Math.floor(progress * PHASES.length));
        const phase = PHASES[phaseIndex];
        callbacks.onProgress({
          missionId,
          phase: phase.name,
          phaseIndex,
          phaseCount: PHASES.length,
          progress,
          status: progress >= 1 ? 'completed' : 'running',
          elapsedSeconds,
          message: phase.message,
          timestamp: new Date().toISOString(),
        });
        if (progress >= 1) {
          const result = createDemoResultPackage(missionId, request.aoi);
          this.results.set(missionId, result);
          callbacks.onResult(result);
          settled = true;
          resolve(result);
          return;
        }
        timer = window.setTimeout(tick, 100);
      };
      tick();
    });

    return {
      completion,
      cancel: () => {
        cancelled = true;
        window.clearTimeout(timer);
        void this.cancelMission(missionId);
      },
      fastForward: () => {
        startedAt = performance.now() - durationSeconds * 0.92 * 1000;
      },
    };
  }

  async cancelMission(missionId: string): Promise<void> {
    void missionId;
  }

  async getResultPackage(missionId: string): Promise<MissionResultPackage> {
    const result = this.results.get(missionId);
    if (!result) throw new Error(`No demo result package exists for ${missionId}.`);
    return result;
  }
}
