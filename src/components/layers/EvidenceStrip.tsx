/**
 * EvidenceStrip — bottom trace rail on the map stage (layers.md §5).
 * `// EVIDENCE TRACES` + horizontal scroll of six 150×64 cards: thumbnail,
 * designation, spectral-fingerprint sparkline (draws on hover, linked
 * polygon flash on the map). Four ranked candidates plus two REJECTED
 * traces (dimmed, strikethrough — the engine shows what it dismissed).
 */
import { useState } from 'react';
import { motion } from 'framer-motion';
import type { AnomalyCandidate } from '@/store/mission';
import { REJECTED_TRACES } from '@/components/layers/layerModel';
import { cn } from '@/lib/utils';

interface EvidenceStripProps {
  candidates: AnomalyCandidate[];
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
}

function Sparkline({ data, hovered, dim }: { data: number[]; hovered: boolean; dim?: boolean }) {
  const pts = data.map((v, i) => `${((i / (data.length - 1)) * 40).toFixed(1)},${(14 - v * 13 - 0.5).toFixed(1)}`).join(' ');
  return (
    <svg width="40" height="14" viewBox="0 0 40 14" aria-hidden>
      <motion.polyline
        key={String(hovered)}
        points={pts}
        fill="none"
        stroke={dim ? 'var(--gt-dim)' : 'var(--gt-gold)'}
        strokeWidth="1"
        initial={{ pathLength: hovered ? 0 : 1 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: hovered ? 0.4 : 0.01, ease: 'easeOut' }}
      />
    </svg>
  );
}

const THUMBS = ['/anomaly-thumb-1.jpg', '/anomaly-thumb-2.jpg', '/anomaly-thumb-3.jpg'];

export default function EvidenceStrip({ candidates, onHover, onSelect }: EvidenceStripProps) {
  const [hovered, setHovered] = useState<string | null>(null);

  const enter = (id: string | null) => {
    setHovered(id);
    onHover(id && !id.startsWith('rej-') ? id : null);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
      className="pointer-events-auto absolute bottom-4 left-5 right-5 z-40"
    >
      <div className="mb-1.5 font-mono text-[9px] uppercase tracking-[0.22em] text-gt-dim">{'// EVIDENCE TRACES'}</div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {candidates.map((c, i) => (
          <motion.button
            key={c.id}
            type="button"
            onClick={() => onSelect(c.id)}
            onPointerEnter={() => enter(c.id)}
            onPointerLeave={() => enter(null)}
            whileHover={{ y: -4 }}
            transition={{ duration: 0.2 }}
            className="holo-surface rounded-panel flex h-16 w-[150px] shrink-0 items-center gap-2 overflow-hidden px-2 text-left transition-[border-color] duration-300 hover:border-gt-line-glow"
          >
            <img
              src={THUMBS[i % THUMBS.length]}
              alt=""
              draggable={false}
              className="h-12 w-11 shrink-0 rounded-chip border border-gt-line object-cover"
            />
            <div className="min-w-0">
              <div className="truncate font-mono text-[9px] tracking-[0.1em] text-gt-gold">{c.designation}</div>
              <div className="font-mono text-[8px] tabular-nums text-gt-dim">{c.confidence.toFixed(1)}%</div>
              <Sparkline data={c.signature} hovered={hovered === c.id} />
            </div>
          </motion.button>
        ))}
        {REJECTED_TRACES.map((r) => (
          <motion.button
            key={r.id}
            type="button"
            onClick={() => onSelect(r.id)}
            onPointerEnter={() => enter(r.id)}
            onPointerLeave={() => enter(null)}
            whileHover={{ y: -4 }}
            transition={{ duration: 0.2 }}
            className="holo-surface rounded-panel flex h-16 w-[150px] shrink-0 items-center gap-2 overflow-hidden px-2 text-left opacity-45 transition-all duration-300 hover:border-gt-line-glow hover:opacity-70"
          >
            <img
              src={r.thumb}
              alt=""
              draggable={false}
              className="h-12 w-11 shrink-0 rounded-chip border border-gt-line object-cover grayscale"
            />
            <div className="min-w-0">
              <div className={cn('truncate font-mono text-[9px] tracking-[0.1em] text-gt-dim line-through')}>{r.designation}</div>
              <div className="font-mono text-[8px] uppercase tracking-[0.14em] text-gt-dim">REJECTED · {r.confidence.toFixed(0)}%</div>
              <Sparkline data={r.signature} hovered={hovered === r.id} dim />
            </div>
          </motion.button>
        ))}
      </div>
    </motion.div>
  );
}
