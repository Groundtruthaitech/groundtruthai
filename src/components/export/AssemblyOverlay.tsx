/**
 * AssemblyOverlay — export.md §3: the signature 4-stage assembly sequence.
 * GATHER (artifact glyphs orbit into the container ring, 900ms stagger 80ms)
 * → COMPRESS (ring contracts 400ms, size spins 327→298 MB)
 * → SEAL (integrity seal stamps 1.5→1 + gold ripple, hash line types out)
 * → DISPATCH (DOWNLOAD gold / COPY SECURE LINK / VIEW IN HISTORY).
 * Stage labels crossfade at top; container idle-floats ±6px after completion.
 */
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Box, Database, FileText, Layers, Link2, ScrollText, Shapes } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import IntegritySeal from '@/components/IntegritySeal';
import { GhostButton } from '@/components/settings/controls';
import { COMPRESSION_RATIO, formatSize } from '@/components/export/exportData';
import type { Artifact } from '@/components/export/exportData';
import { cn } from '@/lib/utils';

const GLYPHS: Record<string, LucideIcon> = {
  polygons: Shapes,
  rasters: Layers,
  terrain3d: Box,
  dossier: FileText,
  ledger: Link2,
  raw: Database,
  transcript: ScrollText,
};

const STAGE_LABELS = ['GATHER', 'COMPRESS', 'SEAL', 'DISPATCH'] as const;
const SEAL_LINE = 'manifest sealed — 0xB27E…4A09';

interface AssemblyOverlayProps {
  open: boolean;
  artifacts: Artifact[];
  sizeMb: number;
  onClose: () => void;
  onComplete: (sizeLabel: string) => void;
  onViewHistory: () => void;
}

export default function AssemblyOverlay({ open, artifacts, sizeMb, onClose, onComplete, onViewHistory }: AssemblyOverlayProps) {
  const [stage, setStage] = useState(0);
  const [shownMb, setShownMb] = useState(sizeMb);
  const [typed, setTyped] = useState('');
  const [linkCopied, setLinkCopied] = useState(false);
  const compressedMb = Math.round(sizeMb * COMPRESSION_RATIO);
  const completeFired = useRef(false);

  /* stage timeline: GATHER 1600ms → COMPRESS 1100ms → SEAL 1500ms → DISPATCH */
  useEffect(() => {
    if (!open) return;
    setStage(0);
    setShownMb(sizeMb);
    setTyped('');
    setLinkCopied(false);
    completeFired.current = false;
    const t1 = window.setTimeout(() => setStage(1), 1600);
    const t2 = window.setTimeout(() => setStage(2), 2700);
    const t3 = window.setTimeout(() => setStage(3), 4200);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [open, sizeMb]);

  /* COMPRESS — size counter spins down over 900ms */
  useEffect(() => {
    if (!open || stage !== 1) return;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 900);
      const ease = 1 - Math.pow(2, -10 * t);
      setShownMb(Math.round(sizeMb + (compressedMb - sizeMb) * ease));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [open, stage, sizeMb, compressedMb]);

  /* SEAL — hash line types out */
  useEffect(() => {
    if (!open || stage !== 2) return;
    let i = 0;
    const id = window.setInterval(() => {
      i++;
      setTyped(SEAL_LINE.slice(0, i));
      if (i >= SEAL_LINE.length) window.clearInterval(id);
    }, 30);
    return () => window.clearInterval(id);
  }, [open, stage]);

  /* DISPATCH — fire onComplete once (prepends history card) */
  useEffect(() => {
    if (!open || stage !== 3 || completeFired.current) return;
    completeFired.current = true;
    onComplete(`${formatSize(compressedMb)}`);
  }, [open, stage, compressedMb, onComplete]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText('https://groundtruth.ai/x/GT-OP-7741?seal=0xB27E4A09&exp=72h');
    } catch {
      /* clipboard unavailable */
    }
    setLinkCopied(true);
    window.setTimeout(() => setLinkCopied(false), 1800);
  };

  /* real manifest download so DISPATCH is a functional action */
  const download = () => {
    const lines = [
      'GROUNDTRUTH AI — SEALED EXPORT BUNDLE',
      `designation: GT-OP-7741`,
      `artifacts: ${artifacts.map((a) => a.name).join(', ')}`,
      `payload: ${formatSize(compressedMb)} (compressed from ${formatSize(sizeMb)})`,
      SEAL_LINE,
      'chain: verified · 2,847 blocks',
    ].join('\n');
    const url = URL.createObjectURL(new Blob([lines], { type: 'text/plain' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'gt-op-7741-manifest.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-gt-void/80 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, y: 22, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.985 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="clip-notch holo-surface relative w-[min(520px,94vw)] px-6 pb-6 pt-5"
            role="dialog"
            aria-label="bundle assembly sequence"
          >
            {/* close */}
            <button
              type="button"
              onClick={onClose}
              aria-label="close assembly"
              className="absolute right-4 top-4 z-10 font-mono text-[13px] text-gt-dim transition-colors duration-micro hover:text-gt-platinum"
            >
              ✕
            </button>

            {/* stage label crossfade */}
            <div className="flex h-5 items-center justify-center">
              <AnimatePresence mode="wait">
                <motion.span
                  key={stage}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.3 }}
                  className="font-mono text-[10px] font-medium uppercase tracking-label text-gt-mist"
                >
                  {'// STAGE '}{stage + 1}/4 —{' '}
                  <span className={stage === 3 ? 'text-gt-gold' : 'text-gt-cyan'}>{STAGE_LABELS[stage]}</span>
                </motion.span>
              </AnimatePresence>
            </div>

            {/* container ring stage */}
            <div className="relative mx-auto mt-2 flex h-[240px] w-[240px] items-center justify-center">
              <motion.div
                animate={{ scale: stage >= 1 ? 0.85 : 1 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className={cn('relative flex h-full w-full items-center justify-center', stage >= 3 && 'animate-[gtFloat_6s_ease-in-out_infinite]')}
              >
                {/* container ring with slow conic sweep */}
                <div className="absolute inset-[22px] rounded-full border border-gt-line" />
                <div
                  aria-hidden
                  className="absolute inset-[22px] animate-orbit-rotate rounded-full [animation-duration:9s]"
                  style={{
                    background: 'conic-gradient(from 0deg, rgba(55,230,255,0.35), transparent 22%, transparent)',
                    WebkitMask: 'radial-gradient(circle, transparent 66%, black 70%)',
                    mask: 'radial-gradient(circle, transparent 66%, black 70%)',
                  }}
                />
                {/* compress particle shimmer */}
                {stage === 1 &&
                  [0, 1, 2, 3, 4, 5].map((i) => (
                    <span
                      key={i}
                      aria-hidden
                      className="absolute h-1 w-1 animate-ping rounded-full bg-gt-cyan"
                      style={{
                        left: `${30 + ((i * 37) % 40)}%`,
                        top: `${28 + ((i * 53) % 44)}%`,
                        animationDelay: `${i * 130}ms`,
                      }}
                    />
                  ))}

                {/* artifact glyphs orbit into the ring */}
                {artifacts.map((a, i) => {
                  const Icon = GLYPHS[a.id];
                  const scatterA = (i * 137.5 * Math.PI) / 180;
                  const ringA = (i / artifacts.length) * Math.PI * 2 - Math.PI / 2;
                  const R = 82;
                  return (
                    <motion.div
                      key={a.id}
                      initial={{ x: Math.cos(scatterA) * 190, y: Math.sin(scatterA) * 190, opacity: 0, scale: 0.5 }}
                      animate={{ x: Math.cos(ringA) * R, y: Math.sin(ringA) * R, opacity: 1, scale: 1 }}
                      transition={{ duration: 0.9, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute flex h-7 w-7 items-center justify-center rounded-full border border-gt-teal/60 bg-gt-graphite text-gt-teal shadow-teal-glow"
                    >
                      <Icon size={12} strokeWidth={1.5} />
                    </motion.div>
                  );
                })}

                {/* center content per stage */}
                <div className="relative z-10 flex flex-col items-center gap-2">
                  {stage < 2 && (
                    <span className="font-mono text-[13px] font-medium tabular-nums text-gt-platinum">
                      {formatSize(shownMb)}
                    </span>
                  )}
                  {stage >= 2 && (
                    <motion.div
                      initial={{ scale: 1.5, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ duration: 0.5, ease: [0.34, 1.4, 0.44, 1] }}
                      className="relative"
                    >
                      <IntegritySeal size={56} state="verified" hashFragment="0xB27E…4A09" />
                      <span aria-hidden className="absolute inset-0 animate-pulse-ring rounded-full border border-gt-gold" />
                    </motion.div>
                  )}
                </div>
              </motion.div>
            </div>

            {/* seal hash line */}
            <div className="flex h-5 items-center justify-center">
              {stage >= 2 && (
                <span className="font-mono text-[10.5px] tracking-wider text-gt-gold">
                  {typed}
                  {stage === 2 && <span className="animate-caret-blink">▌</span>}
                </span>
              )}
            </div>

            {/* dispatch actions */}
            <div className="mt-3 flex h-11 items-center justify-center gap-2.5">
              {stage >= 3 && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  className="flex items-center gap-2.5"
                >
                  <button
                    type="button"
                    onClick={download}
                    className="clip-notch inline-flex h-10 items-center gap-2 border border-gt-gold/80 bg-gt-gold/10 px-5 font-mono text-[11px] font-medium uppercase tracking-label text-gt-gold shadow-gold-glow transition-colors duration-micro hover:bg-gt-gold/20"
                  >
                    DOWNLOAD {formatSize(compressedMb)} ⭳
                  </button>
                  <GhostButton onClick={copyLink}>{linkCopied ? 'LINK COPIED ✓' : 'COPY SECURE LINK'}</GhostButton>
                  <GhostButton onClick={onViewHistory}>VIEW IN HISTORY ↓</GhostButton>
                </motion.div>
              )}
            </div>
          </motion.div>
          <style>{`@keyframes gtFloat { 0%,100% { transform: translateY(-6px) } 50% { transform: translateY(6px) } }`}</style>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
