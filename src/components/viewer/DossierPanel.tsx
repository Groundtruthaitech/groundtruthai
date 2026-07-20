/**
 * DossierPanel — contextual candidate dossier on the Terrain Stage
 * (viewer.md §5). Notched holo panel (300 px) sliding in from the left on
 * selection: designation, liquid confidence meter with tier tag, 2×2 metric
 * grid, evidence thumbnail strip, model rationale and action column
 * (ADD TO REPORT / EXPORT GEOJSON / OPEN IN LAYERS). Switching candidates
 * crossfades content while the panel holds position.
 */
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { X, FilePlus2, FileDown, Layers } from 'lucide-react';
import type { AnomalyCandidate } from '@/store/mission';
import { CANDIDATE_EXTRA } from '@/components/viewer/missionData';
import LiquidConfidenceMeter from '@/components/LiquidConfidenceMeter';

interface DossierPanelProps {
  candidate: AnomalyCandidate | null;
  onClose: () => void;
}

const THUMBS = ['/anomaly-thumb-1.jpg', '/anomaly-thumb-2.jpg', '/anomaly-thumb-3.jpg'];

function exportGeoJSON(c: AnomalyCandidate) {
  const extra = CANDIDATE_EXTRA[c.designation];
  const feature = {
    type: 'FeatureCollection',
    generator: 'GROUNDTRUTH GT-NEXUS v4.2.1',
    features: [
      {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [c.position[1], c.position[0], -c.depthM] },
        properties: {
          designation: c.designation,
          type: c.type,
          confidence: c.confidence,
          depth_m: c.depthM,
          area_sqm: c.areaSqm,
          volume_m3: extra?.volumeM3 ?? null,
          uncertainty_m: extra?.uncertaintyM ?? null,
          thermal_delta_c: extra?.thermalDeltaC ?? null,
        },
      },
    ],
  };
  const blob = new Blob([JSON.stringify(feature, null, 2)], { type: 'application/geo+json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${c.designation.toLowerCase()}.geojson`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function DossierPanel({ candidate, onClose }: DossierPanelProps) {
  const navigate = useNavigate();
  const [marked, setMarked] = useState<string | null>(null);

  return (
    <AnimatePresence>
      {candidate && (
        <motion.div
          key="dossier"
          initial={{ opacity: 0, x: -24, clipPath: 'inset(0 100% 0 0)' }}
          animate={{ opacity: 1, x: 0, clipPath: 'inset(0 0% 0 0)' }}
          exit={{ opacity: 0, x: -24, clipPath: 'inset(0 100% 0 0)', transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] } }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="holo-surface clip-notch pointer-events-auto w-[300px]"
        >
          {/* header */}
          <div className="flex items-center justify-between px-5 pt-4">
            <span className="font-mono text-[10px] font-medium uppercase tracking-label text-gt-mist">
              {'// CANDIDATE DOSSIER'}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dossier"
              className="text-gt-dim transition-colors duration-micro hover:text-gt-cyan"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="relative mx-5 mt-3 h-px bg-gt-line">
            <span className="absolute left-0 top-0 h-px w-6 bg-gt-cyan/80" />
          </div>

          {/* content crossfades on candidate switch */}
          <AnimatePresence mode="wait">
            <motion.div
              key={candidate.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="px-5 py-4"
            >
              {(() => {
                const extra = CANDIDATE_EXTRA[candidate.designation];
                return (
                  <>
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1], delay: 0.05 }}
                    >
                      <div className="font-mono text-[15px] font-medium tracking-[0.12em] text-gt-gold text-glow-gold">
                        {candidate.designation}
                      </div>
                      <div className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.2em] text-gt-mist">
                        {extra ? (extra.shape === 'structure' ? 'BURIED STRUCTURE' : `${extra.shortType} VOID`) : candidate.type}
                      </div>
                    </motion.div>

                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
                      className="mt-4"
                    >
                      <div className="mb-1.5 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.18em]">
                        <span className="text-gt-dim">CONFIDENCE</span>
                        <span className="text-gt-gold/90">{extra?.tier ?? 'TIER-2 EVIDENCE'}</span>
                      </div>
                      <LiquidConfidenceMeter value={candidate.confidence} />
                    </motion.div>

                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
                      className="mt-4 grid grid-cols-2 gap-x-3 gap-y-3"
                    >
                      {(
                        [
                          ['DEPTH', `−${candidate.depthM} M`],
                          ['VOLUME', `${extra?.volumeM3 ?? '—'} M³`],
                          ['UNCERTAINTY', `±${extra?.uncertaintyM ?? '—'} M`],
                          ['THERMAL Δ', `${extra && extra.thermalDeltaC > 0 ? '+' : ''}${extra?.thermalDeltaC ?? '—'}°C`],
                        ] as const
                      ).map(([label, value]) => (
                        <div key={label}>
                          <div className="font-mono text-[8px] uppercase tracking-[0.2em] text-gt-dim">{label}</div>
                          <div className="mt-0.5 font-mono text-[13px] font-medium tabular-nums text-gt-platinum">{value}</div>
                        </div>
                      ))}
                    </motion.div>

                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
                      className="mt-4"
                    >
                      <div className="mb-1.5 font-mono text-[8px] uppercase tracking-[0.2em] text-gt-dim">EVIDENCE</div>
                      <div className="flex gap-2">
                        {THUMBS.map((src, i) => (
                          <img
                            key={src}
                            src={src}
                            alt={`Evidence capture ${i + 1} for ${candidate.designation}`}
                            className="h-11 w-16 rounded-chip border border-gt-line object-cover transition-all duration-300 hover:scale-[1.6] hover:border-gt-line-glow hover:shadow-cyan-glow"
                          />
                        ))}
                      </div>
                    </motion.div>

                    <motion.p
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1], delay: 0.25 }}
                      className="mt-4 border-l-2 border-gt-teal/40 pl-3 text-[12.5px] leading-relaxed text-gt-mist"
                    >
                      {extra?.rationale ?? 'Subsurface geometry consistent with engineered void.'}
                    </motion.p>

                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
                      className="mt-4 flex flex-col gap-1.5"
                    >
                      <button
                        type="button"
                        onClick={() => setMarked(candidate.id)}
                        className="flex items-center gap-2 rounded-chip border border-gt-line px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.2em] text-gt-mist transition-colors duration-300 hover:border-gt-line-glow hover:text-gt-cyan"
                      >
                        <FilePlus2 className="h-3 w-3" />
                        {marked === candidate.id ? 'MARKED FOR REPORT ◈' : 'ADD TO REPORT'}
                      </button>
                      <button
                        type="button"
                        onClick={() => exportGeoJSON(candidate)}
                        className="flex items-center gap-2 rounded-chip border border-gt-line px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.2em] text-gt-mist transition-colors duration-300 hover:border-gt-line-glow hover:text-gt-cyan"
                      >
                        <FileDown className="h-3 w-3" />
                        EXPORT GEOJSON
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate('/layers')}
                        className="flex items-center gap-2 rounded-chip border border-gt-line px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.2em] text-gt-mist transition-colors duration-300 hover:border-gt-line-glow hover:text-gt-cyan"
                      >
                        <Layers className="h-3 w-3" />
                        OPEN IN LAYERS
                      </button>
                    </motion.div>
                  </>
                );
              })()}
            </motion.div>
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
