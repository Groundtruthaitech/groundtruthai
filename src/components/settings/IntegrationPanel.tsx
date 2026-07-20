import { useRef, useState } from 'react';
import { Database, FileCheck2, RadioTower, TestTube2, Upload } from 'lucide-react';
import RuntimeModeBadge from '@/components/RuntimeModeBadge';
import { loadResultPackageFiles } from '@/services/import/validateResultPackage';
import { useMission } from '@/store/mission';
import type { RuntimeMode } from '@/contracts/API_TYPES';
import { cn } from '@/lib/utils';

const MODES: Array<{ id: RuntimeMode; label: string; Icon: typeof TestTube2 }> = [
  { id: 'demo', label: 'Visual demo', Icon: TestTube2 },
  { id: 'imported', label: 'Imported result', Icon: Database },
  { id: 'live', label: 'Live backend', Icon: RadioTower },
];

export default function IntegrationPanel() {
  const inputRef = useRef<HTMLInputElement>(null);
  const runtimeMode = useMission((state) => state.runtimeMode);
  const resultPackage = useMission((state) => state.resultPackage);
  const validationIssues = useMission((state) => state.validationIssues);
  const setRuntimeMode = useMission((state) => state.setRuntimeMode);
  const setResultPackage = useMission((state) => state.setResultPackage);
  const setValidationIssues = useMission((state) => state.setValidationIssues);
  const [busy, setBusy] = useState(false);
  const liveConfigured = Boolean(import.meta.env.VITE_GT_API_BASE_URL);

  const selectMode = (mode: RuntimeMode) => {
    if (mode === 'imported' && !resultPackage) inputRef.current?.click();
    else setRuntimeMode(mode);
  };

  const importFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    const validation = await loadResultPackageFiles(Array.from(files));
    setBusy(false);
    setValidationIssues(validation.issues);
    if (validation.valid && validation.package) setResultPackage(validation.package);
  };

  return (
    <section className="rounded-panel border border-gt-line bg-gt-abyss/75 p-5" aria-labelledby="integration-title">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-mono text-[9px] uppercase tracking-label text-gt-dim">DATA CONTRACT</p>
          <h2 id="integration-title" className="mt-1 text-sm font-medium uppercase tracking-wide text-gt-platinum">Runtime integration</h2>
        </div>
        <RuntimeModeBadge />
      </div>

      <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-3" role="group" aria-label="Runtime mode">
        {MODES.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => selectMode(id)}
            aria-pressed={runtimeMode === id}
            className={cn(
              'flex min-h-11 items-center justify-center gap-2 rounded-chip border px-3 font-mono text-[9px] uppercase tracking-label transition-colors',
              runtimeMode === id ? 'border-gt-cyan bg-gt-cyan/10 text-gt-cyan' : 'border-gt-line text-gt-mist hover:border-gt-teal hover:text-gt-teal',
            )}
          >
            <Icon size={13} /> {label}
          </button>
        ))}
      </div>

      <input
        ref={inputRef}
        className="sr-only"
        type="file"
        multiple
        accept=".json,.csv,.geojson,.log,.txt,.png,.jpg,.jpeg,.tif,.tiff"
        onChange={(event) => void importFiles(event.currentTarget.files)}
      />
      <button
        type="button"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
        className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-chip border border-gt-gold/70 px-3 font-mono text-[9px] uppercase tracking-label text-gt-gold hover:bg-gt-gold/10 disabled:opacity-50"
      >
        {resultPackage ? <FileCheck2 size={13} /> : <Upload size={13} />}
        {busy ? 'VALIDATING PACKAGE…' : resultPackage ? `LOADED ${resultPackage.mission.id}` : 'IMPORT RESULT PACKAGE'}
      </button>

      {runtimeMode === 'demo' && <p className="mt-4 text-xs leading-5 text-gt-mist">Scores, telemetry and evidence are simulated. They are not GroundTruth AI scientific results.</p>}
      {runtimeMode === 'live' && !liveConfigured && <p role="alert" className="mt-4 text-xs leading-5 text-gt-gold">Live mode is not connected. Configure <code>VITE_GT_API_BASE_URL</code> before use.</p>}
      {validationIssues.length > 0 && (
        <div role="alert" className="mt-4 border-l-2 border-red-400 bg-red-500/5 p-3">
          <p className="font-mono text-[9px] uppercase tracking-label text-red-300">PACKAGE REJECTED</p>
          <ul className="mt-2 space-y-1 text-xs text-red-200">
            {validationIssues.slice(0, 8).map((entry) => <li key={`${entry.path}-${entry.code}`}>{entry.path}: {entry.message}</li>)}
          </ul>
        </div>
      )}
    </section>
  );
}
