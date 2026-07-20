import type {
  AnalysisSession,
  AnalysisSessionCallbacks,
  GroundTruthApiAdapter,
  MissionCreateRequest,
  MissionCreateResponse,
  MissionResultPackage,
} from '@/contracts/API_TYPES';

export class ImportedPackageAdapter implements GroundTruthApiAdapter {
  readonly mode = 'imported' as const;
  private readonly result: MissionResultPackage;

  constructor(result: MissionResultPackage) {
    this.result = result;
  }

  async createMission(): Promise<MissionCreateResponse> {
    return { missionId: this.result.mission.id, status: this.result.mission.status, acceptedAt: this.result.generatedAt };
  }

  startAnalysis(_request: MissionCreateRequest, callbacks: AnalysisSessionCallbacks): AnalysisSession {
    const completion = Promise.resolve(this.result).then((result) => {
      callbacks.onProgress({
        missionId: result.mission.id,
        phase: 'completion',
        phaseIndex: 9,
        phaseCount: 10,
        progress: 1,
        status: result.mission.status,
        elapsedSeconds: 0,
        message: 'Validated imported result package loaded; no analysis was run in the browser.',
        timestamp: new Date().toISOString(),
      });
      callbacks.onResult(result);
      return result;
    });
    return { completion, cancel: () => undefined };
  }

  async cancelMission(missionId: string): Promise<void> {
    void missionId;
  }

  async getResultPackage(missionId: string): Promise<MissionResultPackage> {
    void missionId;
    return this.result;
  }
}
