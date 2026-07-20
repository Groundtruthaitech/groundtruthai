import { ANOMALIES } from '@/components/scan/scanData';
import type { AoiContract, MissionResultPackage } from '@/contracts/API_TYPES';

export function createDemoResultPackage(missionId: string, aoi: AoiContract): MissionResultPackage {
  const now = new Date().toISOString();
  const candidates = ANOMALIES.map((candidate, index) => ({
    id: `demo-${index + 1}`,
    rank: index + 1,
    targetClass: candidate.type,
    coordinate: {
      latitude: Number((aoi.center.latitude + candidate.pos[0] / 220).toFixed(5)),
      longitude: Number((aoi.center.longitude + candidate.pos[2] / 220).toFixed(5)),
    },
    probability: candidate.conf / 100,
    confidence: candidate.conf / 100,
    uncertainty: { method: 'simulated_demo_interval', score: 0.12 + index * 0.03 },
    ood: {
      status: 'unknown' as const,
      reason: 'Demo mode does not execute a real OOD model.',
    },
    depthM: candidate.depthM,
    areaSqm: candidate.areaSqm,
    evidenceLayerIds: ['demo-optical', 'demo-sar', 'demo-thermal', 'demo-terrain'],
    reviewState: 'unreviewed' as const,
  }));

  return {
    schemaVersion: '1.0.0',
    generatedAt: now,
    mode: 'demo',
    classification: 'FRONTEND_SIMULATION',
    mission: {
      id: missionId,
      name: aoi.name,
      status: 'completed',
      aoi,
      startedAt: now,
      completedAt: now,
      scientificDisposition: 'candidate_for_review',
    },
    sensors: [
      { sensor: 'sentinel_1_sar', status: 'unchecked', reason: 'Simulated availability in demo mode.' },
      { sensor: 'sentinel_2_optical', status: 'unchecked', reason: 'Simulated availability in demo mode.' },
      { sensor: 'landsat_thermal', status: 'unchecked', reason: 'Simulated availability in demo mode.' },
      { sensor: 'dem', status: 'unchecked', reason: 'Simulated availability in demo mode.' },
    ],
    model: {
      name: 'GT-NEXUS DEMO',
      version: '82850b7-simulation',
      artifactHashSha256: null,
      isSimulated: true,
    },
    preprocessor: {
      name: 'DEMO PREPROCESSOR',
      version: '82850b7-simulation',
      artifactHashSha256: null,
    },
    candidates,
    evidenceLayers: [
      { id: 'demo-optical', family: 'optical', title: 'Synthetic optical texture', classification: 'PLACEHOLDER_DATA', available: true },
      { id: 'demo-sar', family: 'sar', title: 'Synthetic SAR texture', classification: 'PLACEHOLDER_DATA', available: true },
      { id: 'demo-thermal', family: 'thermal', title: 'Synthetic thermal texture', classification: 'PLACEHOLDER_DATA', available: true },
      { id: 'demo-terrain', family: 'terrain', title: 'Procedural terrain', classification: 'DECORATIVE_VISUAL', available: true },
    ],
    logs: [],
    exports: [],
    integrity: { files: [], verificationStatus: 'unverified', manifestHashSha256: null },
    limitations: [
      'All candidate scores, sensor states, coordinates and evidence layers in demo mode are simulated.',
      'Demo output is not an archaeological finding and must not be used for field decisions.',
      'Connect a validated backend or import a signed result package for real-result mode.',
    ],
  };
}
