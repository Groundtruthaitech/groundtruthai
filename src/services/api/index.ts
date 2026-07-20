import type { GroundTruthApiAdapter, MissionResultPackage, RuntimeMode } from '@/contracts/API_TYPES';
import { DemoApiAdapter } from './demoAdapter';
import { ImportedPackageAdapter } from './importedAdapter';
import { LiveApiAdapter } from './liveAdapter';

export function createApiAdapter(mode: RuntimeMode, importedPackage?: MissionResultPackage | null): GroundTruthApiAdapter {
  if (mode === 'imported') {
    if (!importedPackage) throw new Error('Imported mode requires a validated result package.');
    return new ImportedPackageAdapter(importedPackage);
  }
  if (mode === 'live') {
    const baseUrl = String(import.meta.env.VITE_GT_API_BASE_URL ?? '').replace(/\/$/, '');
    if (!baseUrl) throw new Error('Live mode requires VITE_GT_API_BASE_URL.');
    return new LiveApiAdapter(baseUrl);
  }
  return new DemoApiAdapter();
}
