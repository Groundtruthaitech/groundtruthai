/**
 * SecurityPanel — settings.md §4: session key rotation (scramble animation),
 * offline cache meter + purge, audit verbosity, telemetry sharing.
 */
import { useEffect, useRef, useState } from 'react';
import HoloPanel from '@/components/HoloPanel';
import { ControlRow, GhostButton, SegmentedControl, SynapticFlash, ToggleNode } from '@/components/settings/controls';
import { useSynapticFlash } from '@/components/settings/useSynapticFlash';
import { generateSessionKey, useSystem } from '@/components/settings/systemStore';
import type { AuditVerbosity } from '@/components/settings/systemStore';
import { cn } from '@/lib/utils';

const VERBOSITY_OPTIONS: readonly AuditVerbosity[] = ['STANDARD', 'FORENSIC', 'MINIMAL'];
const SCRAMBLE_CHARS = '0123456789ABCDEF·—';

export default function SecurityPanel({ delay = 0 }: { delay?: number }) {
  const sessionKey = useSystem((s) => s.sessionKey);
  const offlineCache = useSystem((s) => s.offlineCache);
  const cacheGb = useSystem((s) => s.cacheGb);
  const verbosity = useSystem((s) => s.verbosity);
  const telemetry = useSystem((s) => s.telemetry);
  const patch = useSystem((s) => s.patch);
  const notify = useSystem((s) => s.notify);
  const [fireKey, fire] = useSynapticFlash();

  /* key rotation scramble: 500ms of noise → settle on the new key */
  const [scrambleText, setScrambleText] = useState<string | null>(null);
  const [rotating, setRotating] = useState(false);
  const scrambleTimer = useRef(0);
  useEffect(() => () => window.clearInterval(scrambleTimer.current), []);

  const rotateKey = () => {
    if (rotating) return;
    setRotating(true);
    fire();
    const next = generateSessionKey();
    const started = performance.now();
    scrambleTimer.current = window.setInterval(() => {
      const t = (performance.now() - started) / 500;
      if (t >= 1) {
        window.clearInterval(scrambleTimer.current);
        patch({ sessionKey: next });
        setScrambleText(null);
        setRotating(false);
        notify('SESSION KEY ROTATED ◈');
        return;
      }
      // progressively settle characters left→right
      const settled = Math.floor(t * next.length);
      setScrambleText(
        next
          .split('')
          .map((c, i) => (i < settled || c === '-' ? c : SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)]))
          .join(''),
      );
    }, 40);
  };

  /* purge: meter drains animated 600ms, 0.0 flickers */
  const [purging, setPurging] = useState(false);
  const [purgeFlash, setPurgeFlash] = useState(false);
  const purge = () => {
    if (purging || cacheGb === 0) return;
    setPurging(true);
    fire();
    window.setTimeout(() => {
      patch({ cacheGb: 0 });
      setPurging(false);
      setPurgeFlash(true);
      notify('OFFLINE CACHE PURGED ◈');
      window.setTimeout(() => setPurgeFlash(false), 900);
    }, 620);
  };

  const cacheFrac = Math.min(1, Math.max(0, cacheGb / 8));

  return (
    <HoloPanel title="DATA & SECURITY" shimmer delay={delay} className="relative">
      <SynapticFlash fireKey={fireKey} />
      <div className="flex flex-col gap-5">
        <ControlRow label="SESSION KEY">
          <div className="flex items-center gap-3">
            <span
              className={cn(
                'flex-1 rounded-chip border border-gt-line bg-gt-void/60 px-3 py-2 font-mono text-[12px] tracking-[0.18em] tabular-nums transition-colors duration-200',
                rotating ? 'text-gt-cyan' : 'text-gt-gold',
              )}
            >
              {scrambleText ?? sessionKey}
            </span>
            <GhostButton onClick={rotateKey} disabled={rotating}>
              ROTATE KEY ↻
            </GhostButton>
          </div>
          <p className="mt-2 font-mono text-[9.5px] text-gt-dim">Active exports remain valid at issuance block.</p>
        </ControlRow>

        <ControlRow
          label="OFFLINE CACHE"
          readout={
            <span
              className={cn(
                'font-mono text-[11px] tabular-nums',
                purgeFlash ? 'animate-pulse text-gt-gold' : 'text-gt-mist',
              )}
            >
              {cacheGb.toFixed(1)} GB OF 8 GB
            </span>
          }
        >
          <div className="flex items-center gap-3">
            <div className="relative h-[3px] flex-1 overflow-hidden rounded-full bg-gt-dim/40">
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-gt-gold"
                style={{ width: `${cacheFrac * 100}%`, transition: 'width 600ms cubic-bezier(0.16,1,0.3,1)' }}
              />
            </div>
            <GhostButton className="px-2 py-1 text-[9px]" onClick={purge} disabled={purging || cacheGb === 0}>
              PURGE
            </GhostButton>
          </div>
          <div className="mt-3">
            <ToggleNode
              checked={offlineCache}
              onChange={(b) => {
                patch({ offlineCache: b });
                fire();
                notify('SECURITY STATE PRESERVED ◈');
              }}
              label={offlineCache ? 'CACHE ENABLED' : 'CACHE DISABLED'}
              note="Terrain tiles + inference artifacts held for field use."
            />
          </div>
        </ControlRow>

        <ControlRow label="AUDIT VERBOSITY">
          <SegmentedControl
            id="verbosity"
            options={VERBOSITY_OPTIONS}
            value={verbosity}
            accent="gold"
            onChange={(v) => {
              patch({ verbosity: v });
              fire();
              notify('AUDIT VERBOSITY SET ◈');
            }}
          />
          {verbosity === 'FORENSIC' && (
            <p className="mt-2 font-mono text-[9.5px] text-gt-teal">Cursor-level interactions logged. AUDIT: FORENSIC piped to ribbon.</p>
          )}
        </ControlRow>

        <ToggleNode
          checked={telemetry}
          onChange={(b) => {
            patch({ telemetry: b });
            fire();
            notify('SECURITY STATE PRESERVED ◈');
          }}
          label="TELEMETRY SHARING"
          note="Anonymous performance signals only. Chain data never leaves the session."
        />
      </div>
    </HoloPanel>
  );
}
