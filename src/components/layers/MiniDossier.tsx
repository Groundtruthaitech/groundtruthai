/**
 * MiniDossier — map popover opened from anomaly polygons / evidence cards
 * (layers.md §1 + §5). Candidates: designation, confidence, OPEN DOSSIER →
 * /viewer with that candidate selected. Rejected traces: dismissal
 * rationale (scientific honesty — the engine shows what it dismissed).
 * Rendered inside the map plane so it rides pan/zoom.
 */
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { X, ArrowUpRight } from 'lucide-react';
import { useMission } from '@/store/mission';
import type { AnomalyCandidate } from '@/store/mission';
import { CANDIDATE_EXTRA } from '@/components/viewer/missionData';
import { REJECTED_TRACES } from '@/components/layers/layerModel';

interface MiniDossierProps {
  forId: string;
  candidates: AnomalyCandidate[];
  onClose: () => void;
}

export default function MiniDossier({ forId, candidates, onClose }: MiniDossierProps) {
  const navigate = useNavigate();
  const selectCandidate = useMission((s) => s.selectCandidate);

  const cand = candidates.find((c) => c.id === forId) ?? null;
  const rej = cand ? null : REJECTED_TRACES.find((r) => r.id === forId) ?? null;
  if (!cand && !rej) return null;

  const pos: [number, number] = cand
    ? (CANDIDATE_EXTRA[cand.designation]?.map ?? [0.5, 0.5])
    : rej!.map;

  return (
    <motion.div
      className="pointer-events-auto absolute z-50 w-[210px]"
      style={{ left: `${pos[0] * 100}%`, top: `${pos[1] * 100}%` }}
      initial={{ opacity: 0, y: 8, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 6, scale: 0.97, transition: { duration: 0.2 } }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="holo-surface clip-notch -translate-x-1/2 -translate-y-[calc(100%+18px)] px-4 py-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className={`font-mono text-[11px] font-medium tracking-[0.14em] ${cand ? 'text-gt-gold' : 'text-gt-dim line-through'}`}>
              {cand ? cand.designation : rej!.designation}
            </div>
            <div className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.16em] text-gt-mist">
              {cand
                ? `${CANDIDATE_EXTRA[cand.designation]?.shortType ?? cand.type} · ${cand.confidence.toFixed(1)}%`
                : `REJECTED · ${rej!.confidence.toFixed(1)}%`}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close popover"
            className="text-gt-dim transition-colors duration-micro hover:text-gt-cyan"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
        {cand ? (
          <button
            type="button"
            onClick={() => {
              selectCandidate(cand.id);
              navigate('/viewer');
            }}
            className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-chip border border-gt-line px-2 py-1.5 font-mono text-[9px] uppercase tracking-[0.18em] text-gt-mist transition-colors duration-300 hover:border-gt-line-glow hover:text-gt-cyan"
          >
            OPEN DOSSIER
            <ArrowUpRight className="h-3 w-3" />
          </button>
        ) : (
          <p className="mt-2 border-l-2 border-gt-dim/50 pl-2 text-[11px] leading-snug text-gt-mist/80">{rej!.rationale}</p>
        )}
      </div>
    </motion.div>
  );
}
