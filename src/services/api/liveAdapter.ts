import type {
  AnalysisProgressEvent,
  AnalysisSession,
  AnalysisSessionCallbacks,
  GroundTruthApiAdapter,
  MissionCreateRequest,
  MissionCreateResponse,
  MissionResultPackage,
} from '@/contracts/API_TYPES';

function apiError(response: Response, operation: string): Error {
  return new Error(`${operation} failed with HTTP ${response.status}.`);
}

export class LiveApiAdapter implements GroundTruthApiAdapter {
  readonly mode = 'live' as const;
  private readonly baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  async createMission(request: MissionCreateRequest): Promise<MissionCreateResponse> {
    const response = await fetch(`${this.baseUrl}/api/v1/missions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(request),
    });
    if (!response.ok) throw apiError(response, 'Mission creation');
    return response.json() as Promise<MissionCreateResponse>;
  }

  startAnalysis(request: MissionCreateRequest, callbacks: AnalysisSessionCallbacks): AnalysisSession {
    const controller = new AbortController();
    let missionId = '';
    const completion = this.createMission(request).then(async (created) => {
      missionId = created.missionId;
      const start = await fetch(`${this.baseUrl}/api/v1/missions/${missionId}/analysis`, {
        method: 'POST',
        credentials: 'include',
        signal: controller.signal,
      });
      if (!start.ok) throw apiError(start, 'Analysis start');

      while (!controller.signal.aborted) {
        const progressResponse = await fetch(`${this.baseUrl}/api/v1/missions/${missionId}/progress`, {
          credentials: 'include',
          signal: controller.signal,
        });
        if (!progressResponse.ok) throw apiError(progressResponse, 'Progress polling');
        const event = (await progressResponse.json()) as AnalysisProgressEvent;
        callbacks.onProgress(event);
        if (['completed', 'partial', 'abstained'].includes(event.status)) {
          const result = await this.getResultPackage(missionId);
          callbacks.onResult(result);
          return result;
        }
        if (['failed', 'cancelled'].includes(event.status)) throw new Error(event.message || `Analysis ${event.status}.`);
        await new Promise((resolve) => window.setTimeout(resolve, 1000));
      }
      throw new DOMException('Live analysis cancelled.', 'AbortError');
    }).catch((error: unknown) => {
      if (!(error instanceof DOMException && error.name === 'AbortError')) callbacks.onError(error instanceof Error ? error : new Error(String(error)));
      throw error;
    });

    return {
      completion,
      cancel: () => {
        controller.abort();
        if (missionId) void this.cancelMission(missionId);
      },
    };
  }

  async cancelMission(missionId: string): Promise<void> {
    await fetch(`${this.baseUrl}/api/v1/missions/${missionId}/cancel`, { method: 'POST', credentials: 'include' });
  }

  async getResultPackage(missionId: string): Promise<MissionResultPackage> {
    const response = await fetch(`${this.baseUrl}/api/v1/missions/${missionId}/result-package`, { credentials: 'include' });
    if (!response.ok) throw apiError(response, 'Result package retrieval');
    return response.json() as Promise<MissionResultPackage>;
  }
}
