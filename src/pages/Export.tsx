/**
 * Export — /export (export.md). The artifact dispatch bay: Bundle Composer
 * (left/center, max 760px), Format & Destination matrix (right 340px),
 * Assembly Sequence overlay on charge complete, Export History strip.
 * Bundle state survives the overlay; the button becomes RE-ASSEMBLE.
 */
import { useCallback, useMemo, useRef, useState } from 'react';
import BundleComposer from '@/components/export/BundleComposer';
import FormatPanel from '@/components/export/FormatPanel';
import AssemblyOverlay from '@/components/export/AssemblyOverlay';
import ExportHistory from '@/components/export/ExportHistory';
import { ARTIFACTS, INITIAL_HISTORY } from '@/components/export/exportData';
import type { BundleRecord } from '@/components/export/exportData';
import PackageModeNotice from '@/components/PackageModeNotice';
import { useMission } from '@/store/mission';

function utcNowShort() {
  const d = new Date();
  const p = (x: number) => String(x).padStart(2, '0');
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}Z`;
}

export default function Export() {
  const resultPackage = useMission((state) => state.resultPackage);
  const [selected, setSelected] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(ARTIFACTS.map((a) => [a.id, a.defaultOn])),
  );
  const [assembling, setAssembling] = useState(false);
  const [assembledOnce, setAssembledOnce] = useState(false);
  const [history, setHistory] = useState<BundleRecord[]>(INITIAL_HISTORY);
  const [freshId, setFreshId] = useState<string | null>(null);
  const historyRef = useRef<HTMLDivElement>(null);
  const runId = useRef(0);

  const toggle = useCallback((id: string) => {
    setSelected((s) => ({ ...s, [id]: !s[id] }));
  }, []);

  const selectedArtifacts = useMemo(() => ARTIFACTS.filter((a) => selected[a.id]), [selected]);
  const sizeMb = useMemo(
    () => selectedArtifacts.reduce((sum, a) => sum + a.sizeMb, 0),
    [selectedArtifacts],
  );

  const onAssemble = useCallback(() => {
    if (selectedArtifacts.length === 0) return;
    setAssembling(true);
  }, [selectedArtifacts.length]);

  const onComplete = useCallback((sizeLabel: string) => {
    runId.current += 1;
    const id = `run-${runId.current}`;
    setHistory((h) => [
      { id, designation: 'GT-OP-7741', size: sizeLabel, date: utcNowShort(), current: true },
      ...h.map((r) => ({ ...r, current: false })),
    ]);
    setFreshId(id);
    setAssembledOnce(true);
  }, []);

  const onViewHistory = useCallback(() => {
    setAssembling(false);
    historyRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, []);

  return (
    <div className="h-[calc(100dvh-44px-30px)] overflow-y-auto">
      <div className="mx-auto flex max-w-[1240px] flex-col gap-6 p-6">
        <PackageModeNotice context="Bundle assembly, history, hashes and destination telemetry" />
        {resultPackage && resultPackage.exports.length > 0 && (
          <section className="border border-gt-line bg-gt-abyss/70 p-4" aria-labelledby="package-exports">
            <h2 id="package-exports" className="font-mono text-[10px] uppercase tracking-label text-gt-cyan">PACKAGE EXPORTS</h2>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {resultPackage.exports.map((artifact) => (
                <div key={artifact.id} className="flex items-center justify-between border-b border-gt-line/60 py-2 text-xs text-gt-mist">
                  <span>{artifact.fileName}</span>
                  {artifact.available && artifact.uri ? <a className="font-mono text-gt-gold hover:underline" href={artifact.uri} download>DOWNLOAD</a> : <span className="font-mono text-gt-dim">UNAVAILABLE</span>}
                </div>
              ))}
            </div>
          </section>
        )}
        <div className="flex flex-col gap-6 min-[1200px]:flex-row min-[1200px]:items-start">
          <BundleComposer selected={selected} onToggle={toggle} className="w-full max-w-[760px] flex-1" />
          <FormatPanel
            onAssemble={onAssemble}
            assembledOnce={assembledOnce}
            assembling={assembling}
            className="w-full shrink-0 min-[1200px]:w-[340px]"
          />
        </div>
        <div ref={historyRef}>
          <ExportHistory records={history} freshId={freshId} />
        </div>
      </div>

      <AssemblyOverlay
        open={assembling}
        artifacts={selectedArtifacts}
        sizeMb={sizeMb}
        onClose={() => setAssembling(false)}
        onComplete={onComplete}
        onViewHistory={onViewHistory}
      />
    </div>
  );
}
