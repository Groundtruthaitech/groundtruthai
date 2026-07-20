/**
 * SensorFusionPanel — /scan left panel, 280px (scan.md §3).
 * Holo panel `// SENSOR FUSION`: 5 stream rows (OPTICAL SAR THERMAL TERRAIN
 * TEMPORAL), each with label + flickering throughput (±5%), a 64×20 canvas
 * waveform with a per-sensor signature (sine / speckle / rolling waves /
 * stepped contours / sparse ticks) that comes alive when INGEST reaches it,
 * and a 2px teal fusion-weight bar filling during FUSE (22/31/18/17/12%).
 * Footer: `FUSION INTEGRITY 99.1%` gold. Row hover brightens the matching
 * 3D stream (linking interaction).
 */
import { useEffect, useRef, useState } from 'react';
import type { MutableRefObject } from 'react';
import HoloPanel from '@/components/HoloPanel';
import { STREAMS } from '@/components/scan/scanData';
import type { WaveformKind } from '@/components/scan/scanData';
import { cn } from '@/lib/utils';
import type { ScanClock } from '@/components/three/TerrainChamber';

/* ── signature waveform strip (64×20, idle flat until activated) ───────── */
function WaveformStrip({ kind, active, seed }: { kind: WaveformKind; active: boolean; seed: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ampRef = useRef(0);
  const activeRef = useRef(active);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const W = 128;
    const H = 40;
    canvas.width = W;
    canvas.height = H;
    let raf = 0;
    let last = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      // 300ms amplitude ramp on activation
      ampRef.current += ((activeRef.current ? 1 : 0) - ampRef.current) * Math.min(1, dt / 0.3);
      const amp = ampRef.current;
      const t = now / 1000;
      ctx.clearRect(0, 0, W, H);
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = activeRef.current || amp > 0.03 ? 'rgba(55,230,255,0.85)' : 'rgba(69,86,108,0.6)';
      ctx.beginPath();
      const mid = H / 2;
      if (kind === 'speckle') {
        for (let x = 0; x < W; x += 2) {
          const n = Math.sin(x * 12.9898 + Math.floor(t * 14) * 78.233 + seed) * 43758.5453;
          const r = n - Math.floor(n);
          const y = mid + (r - 0.5) * (H - 8) * amp;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
      } else if (kind === 'ticks') {
        ctx.moveTo(0, mid + 6 * amp);
        ctx.lineTo(W, mid + 6 * amp);
        for (let x = 4; x < W; x += 7) {
          const h = Math.abs(Math.sin(x * 3.7 + seed * 9)) * 12;
          const on = Math.sin(x * 1.3 + Math.floor(t * 2.2) + seed) > 0.55;
          if (on) {
          ctx.moveTo(x, mid + 6 * amp);
          ctx.lineTo(x, mid + 6 * amp - h * amp);
          }
        }
      } else {
        for (let x = 0; x < W; x++) {
          let y = mid;
          if (kind === 'sine') {
            y = mid + Math.sin(x * 0.11 + t * 2.6 + seed) * 9 * amp;
          } else if (kind === 'waves') {
            y =
              mid +
              (Math.sin(x * 0.05 + t * 1.1 + seed) * 7 + Math.sin(x * 0.023 - t * 0.7 + seed * 2) * 5) * amp;
          } else if (kind === 'steps') {
            y = mid + Math.round(Math.sin(x * 0.09 + t * 1.8 + seed) * 2.4) * 4 * amp;
          }
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [kind, seed]);

  return <canvas ref={canvasRef} className="h-5 w-full" style={{ imageRendering: 'pixelated' }} />;
}

/* ── single stream row ─────────────────────────────────────────────────── */
function StreamRow({
  index,
  clockRef,
  hovered,
  onHover,
}: {
  index: number;
  clockRef: MutableRefObject<ScanClock>;
  hovered: boolean;
  onHover: (i: number | null) => void;
}) {
  const def = STREAMS[index];
  const [active, setActive] = useState(false);
  const [rate, setRate] = useState(def.baseRate);
  const [weightK, setWeightK] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      const { t, progress } = clockRef.current;
      setActive(t >= 0.8 + index * 0.4);
      setRate(def.baseRate * (1 + (Math.random() - 0.5) * 0.1));
      // weight bar fills during FUSE (900ms, stagger 150ms)
      setWeightK(Math.min(1, Math.max(0, (progress - 0.3 - index * 0.008) / 0.03)));
    }, 200);
    return () => window.clearInterval(id);
  }, [clockRef, def.baseRate, index]);

  return (
    <div
      className={cn(
        'rounded-chip px-2 py-2 transition-colors duration-micro',
        hovered ? 'bg-gt-slate/70' : 'hover:bg-gt-slate/50',
      )}
      onMouseEnter={() => onHover(index)}
      onMouseLeave={() => onHover(null)}
    >
      <div className="flex items-baseline justify-between">
        <span
          className={cn(
            'font-mono text-[10px] font-medium uppercase tracking-label transition-colors duration-300',
            active ? 'text-gt-cyan' : 'text-gt-dim',
          )}
        >
          {def.name}
        </span>
        <span className="font-mono text-[10px] tabular-nums text-gt-mist">
          {active ? `${rate.toFixed(2)} GB/s` : '— standby'}
        </span>
      </div>
      <div className="mt-1.5">
        <WaveformStrip kind={def.waveform} active={active} seed={index * 3.7 + 1} />
      </div>
      <div className="mt-1.5 flex items-center gap-2">
        <div className="h-[2px] flex-1 bg-gt-graphite">
          <div
            className="h-full bg-gt-teal transition-[width] ease-out-expo"
            style={{
              width: `${weightK * 100}%`,
              transitionDuration: '900ms',
              boxShadow: weightK > 0 ? '0 0 6px rgba(23,212,192,0.5)' : undefined,
            }}
          />
        </div>
        <span className={cn('font-mono text-[8px] tabular-nums', weightK > 0 ? 'text-gt-teal' : 'text-gt-dim')}>
          {def.weight}%
        </span>
      </div>
    </div>
  );
}

export default function SensorFusionPanel({
  clockRef,
  hoverStream,
  onHoverStream,
}: {
  clockRef: MutableRefObject<ScanClock>;
  hoverStream: number | null;
  onHoverStream: (i: number | null) => void;
}) {
  return (
    <HoloPanel
      title="SENSOR FUSION"
      notched
      shimmer
      delay={150}
      className="flex h-full flex-col"
      bodyClassName="flex flex-1 flex-col gap-1 overflow-y-auto"
    >
      {STREAMS.map((s, i) => (
        <StreamRow key={s.name} index={i} clockRef={clockRef} hovered={hoverStream === i} onHover={onHoverStream} />
      ))}
      <div className="mt-auto flex items-center justify-between border-t border-gt-line/60 pt-3">
        <span className="font-mono text-[9px] uppercase tracking-label text-gt-dim">FUSION INTEGRITY</span>
        <span className="font-mono text-[11px] font-medium tabular-nums text-gt-gold">99.1%</span>
      </div>
    </HoloPanel>
  );
}
