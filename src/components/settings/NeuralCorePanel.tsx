/**
 * NeuralCorePanel — settings.md §2: inference sensitivity dial, uncertainty
 * threshold with live mini-distribution, parallel streams stepper, auto-promote
 * toggle, and the RESET CORE danger zone (hold-to-charge + confirm dialog).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import HoloPanel from '@/components/HoloPanel';
import { ControlRow, GhostButton, RailSlider, RotaryDial, SynapticFlash, ToggleNode } from '@/components/settings/controls';
import { useSynapticFlash } from '@/components/settings/useSynapticFlash';
import { useSystem } from '@/components/settings/systemStore';
import type { Sensitivity } from '@/components/settings/systemStore';
import { cn } from '@/lib/utils';

const SENSITIVITY_OPTIONS: readonly Sensitivity[] = ['CONSERVATIVE', 'BALANCED', 'AGGRESSIVE'];

/* ── live mini-distribution: bars inside tolerance tint gold, out tint dim ── */
function DistributionCurve({ thresholdM }: { thresholdM: number }) {
  const BARS = 26;
  const heights = [3, 4, 5, 7, 9, 12, 15, 18, 21, 23, 25, 26, 26, 25, 23, 21, 18, 15, 12, 9, 7, 6, 5, 4, 3, 3];
  // tolerance band: ±threshold over a ±5.5M span
  const half = thresholdM / 5.5;
  return (
    <div className="mt-2 flex h-8 items-end justify-between gap-[3px]" aria-hidden>
      {Array.from({ length: BARS }).map((_, i) => {
        const f = i / (BARS - 1); // 0..1 across span
        const inside = Math.abs(f - 0.5) * 2 <= half * 2;
        return (
          <span
            key={i}
            className={cn('w-full rounded-[1px] transition-colors duration-200', inside ? 'bg-gt-gold/80' : 'bg-gt-dim/40')}
            style={{ height: `${(heights[i] / 26) * 100}%` }}
          />
        );
      })}
    </div>
  );
}

/* ── hold-to-charge alert button (RESET CORE) ──────────────────────────── */
function AlertCharge({ onCharged }: { onCharged: () => void }) {
  const [charge, setCharge] = useState(0);
  const holding = useRef(false);
  const raf = useRef(0);
  const level = useRef(0);
  const fired = useRef(false);

  const loop = useCallback(function tick(now: number, last: number) {
    const dt = now - last;
    level.current = Math.min(1, Math.max(0, level.current + (holding.current ? dt / 900 : -dt / 360)));
    setCharge(level.current);
    if (level.current >= 1 && !fired.current) {
      fired.current = true;
      onCharged();
      window.setTimeout(() => {
        fired.current = false;
        level.current = 0;
        setCharge(0);
      }, 400);
      return;
    }
    if (level.current > 0 || holding.current) raf.current = requestAnimationFrame((n) => tick(n, now));
  }, [onCharged]);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  return (
    <button
      type="button"
      onPointerDown={() => {
        if (fired.current) return;
        holding.current = true;
        cancelAnimationFrame(raf.current);
        raf.current = requestAnimationFrame((n) => loop(n, n));
      }}
      onPointerUp={() => { holding.current = false; }}
      onPointerLeave={() => { holding.current = false; }}
      className="relative inline-flex select-none items-center gap-2 overflow-hidden rounded-chip border border-gt-alert/60 px-3 py-1.5 font-mono text-[10px] font-medium uppercase tracking-label text-gt-alert transition-colors duration-micro hover:bg-gt-alert/5"
      style={{ touchAction: 'none' }}
    >
      <span
        aria-hidden
        className="absolute inset-y-0 left-0 bg-gt-alert/15"
        style={{ width: `${charge * 100}%` }}
      />
      <span className="relative z-10">
        RESET CORE TO FACTORY ANCHOR{charge > 0 ? ` — HOLD ${Math.round(charge * 100)}%` : ''}
      </span>
    </button>
  );
}

export default function NeuralCorePanel({ delay = 0 }: { delay?: number }) {
  const sensitivity = useSystem((s) => s.sensitivity);
  const uncertaintyM = useSystem((s) => s.uncertaintyM);
  const parallelStreams = useSystem((s) => s.parallelStreams);
  const autoPromote = useSystem((s) => s.autoPromote);
  const patch = useSystem((s) => s.patch);
  const notify = useSystem((s) => s.notify);
  const [fireKey, fire] = useSynapticFlash();
  const [confirming, setConfirming] = useState(false);

  const structural = (msg = 'CORE PARAMETERS PRESERVED ◈') => {
    fire();
    notify(msg);
  };

  return (
    <HoloPanel title="NEURAL CORE — INFERENCE" shimmer delay={delay} className="relative">
      <SynapticFlash fireKey={fireKey} />
      <div className="flex flex-col gap-5">
        <ControlRow label="INFERENCE SENSITIVITY">
          <RotaryDial
            options={SENSITIVITY_OPTIONS}
            valueIndex={SENSITIVITY_OPTIONS.indexOf(sensitivity)}
            onChange={(i) => {
              patch({ sensitivity: SENSITIVITY_OPTIONS[i] });
              structural();
            }}
          />
          <p className="mt-2 font-mono text-[9.5px] leading-relaxed text-gt-dim">
            Changes apply to future scans. Active mission unaffected.
          </p>
        </ControlRow>

        <ControlRow
          label="UNCERTAINTY THRESHOLD"
          readout={<span className="font-mono text-[11px] tabular-nums text-gt-gold">±{uncertaintyM.toFixed(1)}M</span>}
        >
          <RailSlider
            ariaLabel="uncertainty threshold"
            min={0.5}
            max={5}
            step={0.1}
            accent="gold"
            value={uncertaintyM}
            ticks={[0.25, 0.5, 0.75]}
            onChange={(v) => {
              patch({ uncertaintyM: v });
              fire();
            }}
            onCommit={() => structural()}
          />
          <DistributionCurve thresholdM={uncertaintyM} />
          <p className="mt-1.5 font-mono text-[9.5px] text-gt-dim">
            Candidates above threshold are auto-demoted.
          </p>
        </ControlRow>

        <ControlRow
          label="PARALLEL STREAMS"
          readout={<span className="font-mono text-[11px] tabular-nums text-gt-cyan">{parallelStreams}</span>}
        >
          <div className="flex items-center gap-3">
            <GhostButton
              className="px-2.5"
              disabled={parallelStreams <= 2}
              onClick={() => {
                patch({ parallelStreams: Math.max(2, parallelStreams - 1) });
                structural();
              }}
            >
              −
            </GhostButton>
            {/* micro bar visualization of stream allocation */}
            <div className="flex h-5 flex-1 items-end gap-1" aria-hidden>
              {Array.from({ length: 8 }).map((_, i) => (
                <span
                  key={i}
                  className={cn(
                    'w-full rounded-[1px] transition-all duration-200 ease-snap-soft',
                    i < parallelStreams ? 'bg-gt-teal shadow-teal-glow' : 'bg-gt-dim/40',
                  )}
                  style={{ height: i < parallelStreams ? `${55 + ((i * 13) % 45)}%` : '18%' }}
                />
              ))}
            </div>
            <GhostButton
              className="px-2.5"
              disabled={parallelStreams >= 8}
              onClick={() => {
                patch({ parallelStreams: Math.min(8, parallelStreams + 1) });
                structural();
              }}
            >
              +
            </GhostButton>
          </div>
        </ControlRow>

        <ToggleNode
          checked={autoPromote}
          onChange={(b) => {
            patch({ autoPromote: b });
            structural();
          }}
          label="AUTO-PROMOTE TIER-1"
          note="Candidates >90% confidence auto-flag as Tier-1 evidence."
        />

        {/* danger zone */}
        <div className="border-t border-gt-alert/20 pt-4">
          <div className="mb-2 font-mono text-[10px] font-medium uppercase tracking-label text-gt-alert/80">
            ▸ DANGER ZONE
          </div>
          <AlertCharge onCharged={() => setConfirming(true)} />
        </div>
      </div>

      {/* confirm dialog — recalibration cost (simulated) */}
      <AnimatePresence>
        {confirming && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-[80] flex items-center justify-center bg-gt-void/70 backdrop-blur-sm"
            onClick={() => setConfirming(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.985 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="clip-notch holo-surface w-[min(420px,90vw)] p-5"
              onClick={(e) => e.stopPropagation()}
              role="alertdialog"
              aria-label="confirm core reset"
            >
              <div className="font-mono text-[10px] font-medium uppercase tracking-label text-gt-alert">
                {'// CONFIRM CORE RESET'}
              </div>
              <p className="mt-3 text-[13px] leading-relaxed text-gt-mist">
                Resetting GT-NEXUS to factory anchor triggers a full recalibration against{' '}
                <span className="text-gt-platinum">412 ground-truth sites</span> — estimated cost{' '}
                <span className="font-mono text-gt-gold">6.5 HRS · 41 TFLOP·H</span>. Session chain remains
                intact; live inference pauses. (Simulated.)
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <GhostButton onClick={() => setConfirming(false)}>ABORT</GhostButton>
                <GhostButton
                  alert
                  onClick={() => {
                    setConfirming(false);
                    structural('CORE RESET QUEUED — SIMULATED ◈');
                  }}
                >
                  CONFIRM RESET
                </GhostButton>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </HoloPanel>
  );
}
