/**
 * procedural — generated map layers for /layers (layers.md §1).
 * FUSION: anomaly-probability heat (gold blooms over the four candidates +
 * contour isolines). TEMPORAL: change-detection speckles (gold/cyan flicker
 * cells, low-refresh canvas). Both render on 2D canvas — no WebGL cost, so
 * the page honours the one-heavy-scene-per-viewport guardrail.
 */
import { memo, useEffect, useRef } from 'react';
import { CANDIDATE_EXTRA } from '@/components/viewer/missionData';

/** FUSION heat: static gold blooms + isolines over candidate positions. */
export const FusionCanvas = memo(function FusionCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const S = 1024;
    canvas.width = S;
    canvas.height = S;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, S, S);

    const entries = Object.values(CANDIDATE_EXTRA);
    const confOf = (short: string) =>
      short === 'CHAMBER' ? 0.912 : short === 'TUNNEL' ? 0.874 : short === 'CISTERN' ? 0.786 : 0.723;

    for (const ex of entries) {
      const cx = ex.map[0] * S;
      const cy = ex.map[1] * S;
      const conf = confOf(ex.shortType);
      const R = S * 0.11 * (0.75 + 0.5 * conf);
      // gold bloom
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
      g.addColorStop(0, `rgba(217,180,91,${0.55 * conf})`);
      g.addColorStop(0.4, `rgba(217,180,91,${0.22 * conf})`);
      g.addColorStop(0.75, 'rgba(217,180,91,0.05)');
      g.addColorStop(1, 'rgba(217,180,91,0)');
      ctx.fillStyle = g;
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
      // contour isolines
      ctx.strokeStyle = `rgba(217,180,91,${0.35 * conf})`;
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 4]);
      for (const rr of [0.38, 0.62, 0.86]) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, R * rr, R * rr * 0.82, 0.35, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }
    // faint teal ambient field noise
    let seed = 7;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    ctx.fillStyle = 'rgba(23,212,192,0.05)';
    for (let i = 0; i < 260; i++) {
      const x = rnd() * S;
      const y = rnd() * S;
      ctx.fillRect(x, y, 2.4, 2.4);
    }
  }, []);

  return <canvas ref={ref} className="absolute inset-0 h-full w-full" aria-hidden />;
});

/** TEMPORAL: gold/cyan change-detection flicker cells (~6 fps). */
export const TemporalCanvas = memo(function TemporalCanvas({ active }: { active: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const activeRef = useRef(active);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const S = 512;
    canvas.width = S;
    canvas.height = S;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // precompute stable change cells (seeded)
    let seed = 41;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const cells = Array.from({ length: 130 }, () => ({
      x: rnd() * S,
      y: rnd() * S,
      s: 2 + rnd() * 5,
      phase: rnd() * Math.PI * 2,
      gold: rnd() > 0.72,
    }));

    let raf = 0;
    let last = 0;
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (!activeRef.current || document.hidden) return;
      if (now - last < 166) return; // ~6 fps flicker
      last = now;
      const t = now / 1000;
      ctx.clearRect(0, 0, S, S);
      for (const c of cells) {
        const a = Math.max(0, Math.sin(t * 1.7 + c.phase)) * 0.5;
        if (a < 0.06) continue;
        ctx.fillStyle = c.gold ? `rgba(217,180,91,${a})` : `rgba(55,230,255,${a * 0.8})`;
        ctx.fillRect(c.x, c.y, c.s, c.s);
      }
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  return <canvas ref={ref} className="absolute inset-0 h-full w-full" aria-hidden />;
});
