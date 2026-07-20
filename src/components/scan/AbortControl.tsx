/**
 * AbortControl — /scan floating abort (scan.md §6 failure path).
 * Ghost ABORT chip top-right of the stage (alert on hover) → confirmation
 * micro-dialog (`Abort mission GT-OP-XXXX? Transcript and partial artifacts
 * are preserved.`) with an alert-colored HOLD TO ABORT charge button and a
 * CANCEL ghost. Full charge → onAbort (streams collapse, stage dims, route
 * back to /console).
 */
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import ChargeButton from '@/components/ChargeButton';

interface AbortControlProps {
  missionId: string;
  onAbort: () => void;
}

export default function AbortControl({ missionId, onAbort }: AbortControlProps) {
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="absolute right-4 top-4 z-30 flex flex-col items-end">
      <button
        type="button"
        onClick={() => setConfirming((c) => !c)}
        className="rounded-chip border border-gt-line bg-gt-void/50 px-3 py-1.5 font-mono text-[10px] font-medium uppercase tracking-label text-gt-mist backdrop-blur-sm transition-colors duration-micro hover:border-gt-alert/70 hover:text-gt-alert"
      >
        ABORT
      </button>
      <AnimatePresence>
        {confirming && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="clip-notch holo-surface mt-2 w-[300px] p-4"
          >
            <p className="font-mono text-[10.5px] leading-relaxed text-gt-mist">
              Abort mission <span className="text-gt-gold">{missionId}</span>? Transcript and partial artifacts
              are preserved.
            </p>
            <div className="mt-3 flex items-center gap-2">
              <ChargeButton
                label="HOLD TO ABORT"
                duration={900}
                className="border-gt-alert/70 text-gt-alert hover:text-gt-alert"
                onCharge={() => {
                  setConfirming(false);
                  onAbort();
                }}
              />
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="font-mono text-[9px] uppercase tracking-label text-gt-dim transition-colors hover:text-gt-mist"
              >
                CANCEL
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
