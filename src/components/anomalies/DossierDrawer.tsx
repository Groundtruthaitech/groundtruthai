/**
 * DossierDrawer — candidate dossier overlaying the ranking column
 * (anomalies.md §4). Slides in from the right (450ms ease-out-expo);
 * content staggers 50ms; spectral chart draws on; confidence meter fills
 * with overshoot. Switching candidates crossfades content (300ms) and swaps
 * the hero thumb with a scanline wipe (400ms).
 */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, X, Box, Layers3, FileDown } from 'lucide-react';
import LiquidConfidenceMeter from '@/components/LiquidConfidenceMeter';
import SpectralChart from '@/components/anomalies/SpectralChart';
import type { Candidate } from '@/components/anomalies/data';
import { downloadGeoJSON, tierOf, TIER_HEX, TIER_LABEL } from '@/components/anomalies/data';
import { cn } from '@/lib/utils';
import { useMission } from '@/store/mission';

interface DossierDrawerProps {
  candidate: Candidate;
  /** 1-based rank in the current sort order. */
  rank: number;
  includeInReport: boolean;
  onToggleInclude: (id: string) => void;
  onClose: () => void;
}

const item = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] } },
};

export default function DossierDrawer({ candidate: c, rank, includeInReport, onToggleInclude, onClose }: DossierDrawerProps) {
  const navigate = useNavigate();
  const selectCandidate = useMission((s) => s.selectCandidate);
  const [meterVal, setMeterVal] = useState(0);
  const tier = tierOf(c);
  const hex = TIER_HEX[tier];

  // confidence meter refills from 0 with overshoot on every candidate switch
  // (state adjusted during render per react.dev "you might not need an effect")
  const [meterOwner, setMeterOwner] = useState(c.id);
  if (meterOwner !== c.id) {
    setMeterOwner(c.id);
    setMeterVal(0);
  }
  useEffect(() => {
    const t = window.setTimeout(() => setMeterVal(c.confidence), 120);
    return () => window.clearTimeout(t);
  }, [c.id, c.confidence]);

  const go = (path: string) => {
    selectCandidate(c.id);
    navigate(path);
  };

  return (
    <motion.div
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="absolute inset-0 z-30 flex flex-col border-l border-gt-line bg-gt-abyss/95 backdrop-blur-md max-xl:fixed max-xl:z-[80]"
      role="dialog"
      aria-label={`dossier ${c.designation}`}
    >
      {/* header */}
      <div className="flex items-center justify-between border-b border-gt-line px-4 py-3">
        <button
          type="button"
          onClick={onClose}
          className="flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-label text-gt-mist transition-colors duration-micro hover:text-gt-cyan"
        >
          <ArrowLeft size={12} /> RANK {String(rank).padStart(2, '0')}
        </button>
        <span className="font-mono text-[10px] font-medium uppercase tracking-label text-gt-mist">
          {'// CANDIDATE DOSSIER'}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="close dossier"
          className="text-gt-dim transition-colors duration-micro hover:text-gt-platinum"
        >
          <X size={14} />
        </button>
      </div>

      {/* crossfading content per candidate */}
      <AnimatePresence mode="wait">
        <motion.div
          key={c.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="flex min-h-0 flex-1 flex-col overflow-y-auto"
        >
          <motion.div
            variants={{ hidden: {}, show: { transition: { staggerChildren: 0.05, delayChildren: 0.08 } } }}
            initial="hidden"
            animate="show"
            className="flex flex-col gap-4 px-4 py-4"
          >
            {/* hero thumb + gold dashed polygon + scanline wipe */}
            <motion.div variants={item} className="relative aspect-[4/3] overflow-hidden rounded-panel border border-gt-line">
              <img src={c.thumb} alt={`${c.designation} site crop`} className="h-full w-full object-cover" />
              <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 75" preserveAspectRatio="none" aria-hidden>
                <polygon
                  points="24,18 72,12 82,52 34,60"
                  fill="rgba(217,180,91,0.07)"
                  stroke="#D9B45B"
                  strokeWidth="1"
                  strokeDasharray="4 3"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
              <motion.span
                key={`wipe-${c.id}`}
                aria-hidden
                className="absolute inset-x-0 top-0 h-[2px]"
                style={{ background: 'linear-gradient(90deg, transparent, var(--gt-cyan), transparent)' }}
                initial={{ top: '0%', opacity: 1 }}
                animate={{ top: '100%', opacity: 0.2 }}
                transition={{ duration: 0.4, ease: [0.65, 0, 0.35, 1] }}
              />
            </motion.div>

            {/* designation + type + tier chip */}
            <motion.div variants={item} className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[15px] font-medium tracking-[0.1em] text-gt-gold">{c.designation}</span>
              <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-gt-dim">{c.type}</span>
              <span
                className="ml-auto rounded-chip border px-1.5 py-0.5 font-mono text-[9px] font-medium uppercase tracking-[0.16em]"
                style={{ borderColor: hex, color: hex }}
              >
                {TIER_LABEL[tier]}
              </span>
            </motion.div>

            {/* confidence + uncertainty */}
            <motion.div variants={item}>
              <div className="mb-1 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.18em] text-gt-dim">
                <span>MODEL CONFIDENCE</span>
                <span>±{c.uncertaintyM.toFixed(1)} M VERTICAL</span>
              </div>
              <LiquidConfidenceMeter value={meterVal} />
            </motion.div>

            {/* metric grid 2×2 */}
            <motion.div variants={item} className="grid grid-cols-2 border border-gt-line">
              {[
                { l: 'DEPTH', v: `−${Math.abs(c.depthM)} M` },
                { l: 'VOLUME', v: `${c.volumeM3} M³` },
                { l: 'THERMAL Δ', v: `${c.thermalDeltaC.toFixed(1)}°C` },
                { l: 'SAR σ', v: c.sarSigma.toFixed(3) },
              ].map((m, i) => (
                <div
                  key={m.l}
                  className={cn(
                    'flex flex-col gap-0.5 px-3 py-2.5',
                    i % 2 === 0 && 'border-r border-gt-line',
                    i < 2 && 'border-b border-gt-line',
                  )}
                >
                  <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-gt-dim">{m.l}</span>
                  <span className="font-mono text-[13px] tabular-nums text-gt-platinum">{m.v}</span>
                </div>
              ))}
            </motion.div>

            {/* spectral signature */}
            <motion.div variants={item}>
              <div className="mb-1.5 font-mono text-[9px] uppercase tracking-[0.18em] text-gt-dim">
                SPECTRAL SIGNATURE
              </div>
              <SpectralChart candidate={c} drawKey={c.id} height={64} />
            </motion.div>

            {/* model rationale */}
            <motion.div variants={item}>
              <div className="mb-1.5 font-mono text-[9px] uppercase tracking-[0.18em] text-gt-dim">
                MODEL RATIONALE
              </div>
              <p className="text-[12.5px] leading-relaxed text-gt-mist">{c.rationale}</p>
            </motion.div>

            {/* actions */}
            <motion.div variants={item} className="flex flex-col gap-2 pb-2">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => go('/viewer')}
                  className="flex h-9 items-center justify-center gap-1.5 rounded-chip border border-gt-line font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-gt-mist transition-colors duration-micro hover:border-gt-cyan/60 hover:text-gt-cyan"
                >
                  <Box size={12} /> VIEW IN 3D
                </button>
                <button
                  type="button"
                  onClick={() => go('/layers')}
                  className="flex h-9 items-center justify-center gap-1.5 rounded-chip border border-gt-line font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-gt-mist transition-colors duration-micro hover:border-gt-cyan/60 hover:text-gt-cyan"
                >
                  <Layers3 size={12} /> OPEN IN LAYERS
                </button>
              </div>
              <button
                type="button"
                onClick={() => onToggleInclude(c.id)}
                aria-pressed={includeInReport}
                className="flex h-9 items-center gap-2.5 rounded-chip border border-gt-line px-3 transition-colors duration-micro hover:border-gt-gold/60"
              >
                <span
                  className={cn(
                    'flex h-3.5 w-3.5 items-center justify-center rounded-[2px] border transition-colors duration-micro',
                    includeInReport ? 'border-gt-gold bg-gt-gold/20' : 'border-gt-dim',
                  )}
                >
                  <span className={cn('block h-1.5 w-1.5 rounded-[1px]', includeInReport ? 'bg-gt-gold shadow-gold-glow' : 'bg-transparent')} />
                </span>
                <span
                  className={cn(
                    'font-mono text-[10px] font-medium uppercase tracking-[0.16em] transition-colors duration-micro',
                    includeInReport ? 'text-gt-gold' : 'text-gt-mist',
                  )}
                >
                  INCLUDE IN REPORT
                </span>
              </button>
              <button
                type="button"
                onClick={() => downloadGeoJSON([c], `${c.designation}.geojson`)}
                className="flex h-9 items-center justify-center gap-1.5 rounded-chip border border-gt-line font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-gt-mist transition-colors duration-micro hover:border-gt-cyan/60 hover:text-gt-cyan"
              >
                <FileDown size={12} /> EXPORT GEOJSON
              </button>
            </motion.div>
          </motion.div>
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}
