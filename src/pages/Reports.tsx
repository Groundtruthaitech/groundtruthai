/**
 * Reports — Evidence & Reports module `/reports` (reports.md).
 * Document column (max 880px, internal scroll): sealed header, executive
 * summary, evidence grid, scroll-scrubbed timeline rail, method/integrity.
 * Right 320px sticky composer: sections/format/classification, hold-to-
 * charge compile → LAYOUT→SIGN→SEAL→DONE overlay, seal stamps the header,
 * then gold DOWNLOAD (real dossier file) + Export Center link.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import SynapticProgressLine from '@/components/SynapticProgressLine';
import Composer from '@/components/reports/Composer';
import EvidenceGrid from '@/components/reports/EvidenceGrid';
import ExecutiveSummary from '@/components/reports/ExecutiveSummary';
import MethodIntegrity from '@/components/reports/MethodIntegrity';
import ReportHeader from '@/components/reports/ReportHeader';
import TimelineRail from '@/components/reports/TimelineRail';
import type { Classification, CompileState, FormatKey } from '@/components/reports/compile';
import { COMPILE_PHASES, estimate, SECTIONS } from '@/components/reports/compile';
import { EVIDENCE_CANDIDATES, ensureStoreSeeded, tierOf, TIER_LABEL } from '@/components/anomalies/data';
import PackageModeNotice from '@/components/PackageModeNotice';
import { useMission } from '@/store/mission';

function buildDossierText(classification: Classification, pages: number, mb: number): string {
  const line = '─'.repeat(64);
  const rows = EVIDENCE_CANDIDATES.map((c, i) => {
    const rank = String(i + 1).padStart(2, '0');
    return [
      `[${rank}] ${c.designation} — ${c.type} — ${TIER_LABEL[tierOf(c)]}`,
      `     confidence ${c.confidence.toFixed(1)}% · depth −${Math.abs(c.depthM)} m · volume ${c.volumeM3} m³ · uncertainty ±${c.uncertaintyM.toFixed(1)} m`,
      `     ${c.rationale}`,
      `     demo hash fragment ${c.hashFrag} · NOT A CRYPTOGRAPHIC VERIFICATION`,
    ].join('\n');
  });
  return [
    'GROUNDTRUTH AI — SIMULATED EVIDENCE DOSSIER',
    'DEMO MODE — FRONTEND SIMULATION — NOT A SCIENTIFIC OR ARCHAEOLOGICAL RESULT',
    line,
    'Simulated Subsurface Anomaly Assessment — Demo Sector Alpha',
    `MISSION GT-OP-7741 · SYNTHETIC AOI 10.00°N 10.00°E · 214 KM²`,
    'SCAN 2025-07-18 04:12–04:53 UTC · MODEL GT-NEXUS v4.2.1',
    `CLASS: ${classification} · SEAL 0x8F3A…C21D ◈`,
    `EST. ${pages} PAGES · ${(mb + 0.2).toFixed(1)} MB`,
    line,
    '',
    '// EXECUTIVE SUMMARY',
    'The demo interface simulated 14 spectral layers across a synthetic 214 km² sector. No satellite or model processing was executed.',
    '',
    'Four subsurface candidates exceed the Tier-1/Tier-2 evidence threshold, including a 24 m linear void consistent with a bored or cut tunnel at −18 m, and a 384 m³ rectilinear chamber at −24 m whose thermal inertia signature implies deliberate enclosure.',
    '',
    'Two further candidates were evaluated and dismissed with documented rationale. All artifacts referenced herein are hash-sealed and reproducible from the attached audit ledger.',
    '',
    '// EVIDENCE — RANKED CANDIDATES',
    ...rows.flatMap((r) => [r, '']),
    '// MISSION TIMELINE',
    '04:12 INGEST LOCK → 04:19 CALIBRATION σ0.021 → 04:26 FUSION 99.1% → 04:31 FIRST VOID SIGNATURE → 04:38 4 CANDIDATES RANKED → 04:45 EVIDENCE COMPILED → 04:53 SEALED 0x8F3A…',
    '',
    '// INTEGRITY',
    'calibration drift 0.003 · source certificates 5/5 VALID · chain-of-custody UNBROKEN SINCE GENESIS',
    'Uncertainty is reported as vertical RMSE per candidate; no candidate is presented without a confidence interval.',
    '',
    'END OF DOSSIER — 0x8F3A…C21D ◈',
  ].join('\n');
}

export default function Reports() {
  const runtimeMode = useMission((state) => state.runtimeMode);
  const resultPackage = useMission((state) => state.resultPackage);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [sections, setSections] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(SECTIONS.map((s) => [s.key, s.defaultOn])),
  );
  const [format, setFormat] = useState<FormatKey>('pdf');
  const [classification, setClassification] = useState<Classification>('SCIENTIFIC REVIEW');
  const [compileState, setCompileState] = useState<CompileState>('idle');
  const [compilePhase, setCompilePhase] = useState(0);
  const [stampSignal, setStampSignal] = useState(0);

  useEffect(() => {
    ensureStoreSeeded();
  }, []);

  const est = useMemo(() => estimate(sections, format), [sections, format]);

  const onCompile = () => {
    if (compileState !== 'idle') return;
    setCompileState('compiling');
    setCompilePhase(0);
    let phase = 0;
    const id = window.setInterval(() => {
      phase += 1;
      if (phase === 2) setStampSignal((s) => s + 1); // SEAL stage stamps the header seal
      setCompilePhase(Math.min(phase, COMPILE_PHASES.length - 1));
      if (phase >= COMPILE_PHASES.length) {
        window.clearInterval(id);
        window.setTimeout(() => setCompileState('done'), 400);
      }
    }, 500);
  };

  const onDownload = () => {
    if (runtimeMode !== 'demo') {
      const report = resultPackage?.exports.find((artifact) => artifact.format === 'pdf' && artifact.available && artifact.uri);
      if (report?.uri) window.open(report.uri, '_blank', 'noopener,noreferrer');
      return;
    }
    const blob = new Blob([buildDossierText(classification, est.pages, est.mb)], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'GT-OP-7741_evidence-dossier.txt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const composerProps = {
    sections,
    onToggleSection: (key: string) => setSections((s) => ({ ...s, [key]: !s[key] })),
    format,
    onFormat: setFormat,
    classification,
    onClassification: setClassification,
    estimate: est,
    compileState,
    onCompile,
    onDownload,
  };

  return (
    <div className="relative flex h-[calc(100dvh-44px-30px)] overflow-hidden">
      {/* ── document column ── */}
      <div className="relative min-w-0 flex-1">
        <div ref={scrollRef} className="h-full overflow-y-auto">
          <article className="mx-auto w-full max-w-[880px] px-5 py-6 sm:px-8">
            <PackageModeNotice context="Report metrics, hashes, timeline and compilation" />
            <ReportHeader scrollRef={scrollRef} classification={classification} stampSignal={stampSignal} />
            <ExecutiveSummary scrollRef={scrollRef} />
            <EvidenceGrid scrollRef={scrollRef} />
            <TimelineRail scrollRef={scrollRef} />
            <MethodIntegrity scrollRef={scrollRef} />
            <div className="mt-12 border-t border-gt-line pt-4 pb-8 text-center font-mono text-[9px] uppercase tracking-[0.18em] text-gt-dim">
              END OF DOSSIER — 0x8F3A…C21D ◈
            </div>
            {/* composer below document on small screens */}
            <div className="pb-8 xl:hidden">
              <Composer {...composerProps} />
            </div>
          </article>
        </div>

        {/* compile overlay (on the document) */}
        <AnimatePresence>
          {compileState === 'compiling' && (
            <motion.div
              key="compile-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="absolute inset-0 z-30 flex items-center justify-center bg-gt-void/70 backdrop-blur-[2px]"
            >
              <motion.div
                initial={{ scale: 0.96, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.98, opacity: 0 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className="clip-notch w-[min(90%,420px)] border border-gt-line bg-gt-graphite/95 px-6 py-6 backdrop-blur-md"
              >
                <div className="mb-5 flex items-center justify-between">
                  <span className="font-mono text-[10px] font-medium uppercase tracking-label text-gt-mist">
                    {'// COMPILING DOSSIER'}
                  </span>
                  <span className="font-mono text-[10px] tracking-[0.14em] text-gt-cyan">
                    {COMPILE_PHASES[compilePhase]}
                  </span>
                </div>
                <SynapticProgressLine phases={COMPILE_PHASES} current={compilePhase} />
                <div className="mt-5 font-mono text-[9px] uppercase tracking-[0.16em] text-gt-dim">
                  {compilePhase <= 1 && 'laying out evidence artifacts…'}
                  {compilePhase === 2 && 'signing hash chain · stamping seal…'}
                  {compilePhase === 3 && 'seal verified · finalizing bundle…'}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── composer rail (desktop) ── */}
      <aside className="hidden w-[320px] shrink-0 overflow-y-auto border-l border-gt-line bg-gt-abyss/40 p-4 xl:block">
        <div className="sticky top-4">
          <Composer {...composerProps} />
        </div>
      </aside>
    </div>
  );
}
