/**
 * CandidateDock — bottom overlay on the Terrain Stage (viewer.md §4).
 * Four Holographic-Anomaly-Card mini chips (220×64) sorted by confidence
 * desc: rank numeral, gold designation, type + depth, mini liquid
 * confidence bar. Hover links to the 3D volume (pulse doubles), click
 * dives the camera and opens the dossier. FULL RANKING → /anomalies.
 */
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import type { AnomalyCandidate } from '@/store/mission';
import { CANDIDATE_EXTRA, tierColor } from '@/components/viewer/missionData';
import LiquidConfidenceMeter from '@/components/LiquidConfidenceMeter';
import { cn } from '@/lib/utils';

interface CandidateDockProps {
  candidates: AnomalyCandidate[]; // already ranked desc
  selectedId: string | null;
  hoveredId: string | null;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
}

export default function CandidateDock({ candidates, selectedId, hoveredId, onSelect, onHover }: CandidateDockProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: 0.4 }}
      className="pointer-events-auto flex items-end gap-2.5"
    >
      {candidates.map((c, i) => {
        const extra = CANDIDATE_EXTRA[c.designation];
        const active = selectedId === c.id;
        const hovered = hoveredId === c.id;
        return (
          <motion.button
            key={c.id}
            type="button"
            onClick={() => onSelect(c.id)}
            onPointerEnter={() => onHover(c.id)}
            onPointerLeave={() => onHover(null)}
            animate={{ y: hovered && !active ? -4 : 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className={cn(
              'holo-surface rounded-panel group relative h-16 w-[220px] overflow-hidden px-3 py-2 text-left transition-[border-color,box-shadow] duration-300',
              active ? 'border-gt-cyan/70 shadow-cyan-glow' : 'hover:border-gt-line-glow hover:shadow-holo-glow',
            )}
          >
            {/* confidence tier accent bar */}
            <span className="absolute inset-y-0 left-0 w-[2px]" style={{ background: tierColor(c.confidence) }} />
            <div className="flex items-baseline justify-between gap-2 pl-1.5">
              <span className="font-display text-[13px] text-gt-platinum/40">{String(i + 1).padStart(2, '0')}</span>
              <span className={cn('font-mono text-[11px] font-medium tracking-[0.12em]', active || hovered ? 'text-gt-gold' : 'text-gt-gold/85')}>
                {c.designation}
              </span>
              <span className="font-mono text-[10px] tabular-nums text-gt-platinum/70">{c.confidence.toFixed(1)}%</span>
            </div>
            <div className="mt-0.5 pl-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-gt-dim">
              {extra?.shortType ?? c.type} · −{c.depthM}M
            </div>
            <div className="mt-1.5 pl-1.5">
              <LiquidConfidenceMeter value={c.confidence} showValue={false} />
            </div>
          </motion.button>
        );
      })}
      <Link
        to="/anomalies"
        className="group mb-1 ml-2 flex items-center gap-1.5 whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.2em] text-gt-mist transition-colors duration-micro hover:text-gt-cyan"
      >
        FULL RANKING
        <ArrowRight className="h-3 w-3 transition-transform duration-micro group-hover:translate-x-0.5" />
      </Link>
    </motion.div>
  );
}
