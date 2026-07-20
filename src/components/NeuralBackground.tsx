/**
 * NeuralBackground — global 2D canvas of drifting neural filaments (design.md §8.3).
 * ~90 nodes on sine paths, links under 140px, teal energy packets traveling links,
 * cursor proximity brightening (120px), pauses when tab hidden.
 *
 * Custom events:
 *   window.dispatchEvent(new CustomEvent('gt-neural-pulse', { detail: { x?, y?, color? } }))
 *   → spawns a radial brightening wave (used by home CTA finale, §7).
 */
import { useEffect, useRef } from 'react';

interface NeuralBackgroundProps {
  /** Global canvas opacity. Home uses 0.3, app shell 0.35 (design.md §8.3). */
  opacity?: number;
  /** Node-density multiplier (Settings-configurable). Default 1 → ~90 nodes. */
  density?: number;
  /** z-index of the fixed canvas. Default 0 (behind everything). */
  zIndex?: number;
  className?: string;
}

interface Node {
  bx: number; by: number;      // base position
  ax: number; ay: number;      // sine amplitude
  sx: number; sy: number;      // sine speed
  px: number; py: number;      // sine phase
  x: number; y: number;        // current
}
interface Packet { a: number; b: number; t: number; speed: number }
interface Wave { x: number; y: number; r: number; color: string; alpha: number }

const LINK_DIST = 140;
const PROX_DIST = 120;

export default function NeuralBackground({
  opacity = 0.35,
  density = 1,
  zIndex = 0,
  className,
}: NeuralBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let running = true;
    let w = window.innerWidth;
    let h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const nodeCount = Math.round(90 * density);
    const nodes: Node[] = [];
    const packets: Packet[] = [];
    const waves: Wave[] = [];
    const mouse = { x: -9999, y: -9999 };

    const seed = () => {
      nodes.length = 0;
      for (let i = 0; i < nodeCount; i++) {
        nodes.push({
          bx: Math.random() * w,
          by: Math.random() * h,
          ax: 12 + Math.random() * 26,
          ay: 12 + Math.random() * 26,
          sx: 0.00008 + Math.random() * 0.00016,
          sy: 0.00008 + Math.random() * 0.00016,
          px: Math.random() * Math.PI * 2,
          py: Math.random() * Math.PI * 2,
          x: 0, y: 0,
        });
      }
    };

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    };
    resize();

    const onMouse = (e: MouseEvent) => { mouse.x = e.clientX; mouse.y = e.clientY; };
    const onLeave = () => { mouse.x = -9999; mouse.y = -9999; };
    const onPulse = (e: Event) => {
      const d = (e as CustomEvent).detail ?? {};
      waves.push({
        x: d.x ?? w / 2, y: d.y ?? h / 2, r: 0,
        color: d.color ?? '217,180,91', alpha: 1,
      });
    };
    const onVis = () => {
      running = !document.hidden;
      if (running && !reduced) { cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); }
    };

    window.addEventListener('mousemove', onMouse, { passive: true });
    window.addEventListener('mouseout', onLeave, { passive: true });
    window.addEventListener('resize', resize);
    window.addEventListener('gt-neural-pulse', onPulse as EventListener);
    document.addEventListener('visibilitychange', onVis);

    const spawnPacket = () => {
      if (packets.length >= 7) return;
      const a = Math.floor(Math.random() * nodes.length);
      let best = -1; let bestD = LINK_DIST;
      for (let k = 0; k < 6; k++) {
        const b = Math.floor(Math.random() * nodes.length);
        if (b === a) continue;
        const d = Math.hypot(nodes[a].x - nodes[b].x, nodes[a].y - nodes[b].y);
        if (d < bestD) { bestD = d; best = b; }
      }
      if (best >= 0) packets.push({ a, b: best, t: 0, speed: 0.008 + Math.random() * 0.012 });
    };

    let last = 0;
    const tick = (now: number) => {
      if (!running) return;
      raf = requestAnimationFrame(tick);
      if (now - last < 1000 / 45) return; // ~45fps cap
      last = now;

      ctx.clearRect(0, 0, w, h);

      for (const n of nodes) {
        n.x = n.bx + Math.sin(now * n.sx + n.px) * n.ax;
        n.y = n.by + Math.cos(now * n.sy + n.py) * n.ay;
      }

      // links
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = a.x - b.x; const dy = a.y - b.y;
          const d = Math.hypot(dx, dy);
          if (d < LINK_DIST) {
            const alpha = (1 - d / LINK_DIST) * 0.35;
            ctx.strokeStyle = `rgba(23,212,192,${alpha.toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // nodes (with cursor proximity brightening +40%)
      for (const n of nodes) {
        const pd = Math.hypot(n.x - mouse.x, n.y - mouse.y);
        const boost = pd < PROX_DIST ? 1 + 0.4 * (1 - pd / PROX_DIST) : 1;
        const alpha = Math.min(1, 0.55 * boost);
        ctx.fillStyle = `rgba(55,230,255,${(alpha * 0.5).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(n.x, n.y, 1.6 * boost, 0, Math.PI * 2);
        ctx.fill();
      }

      // energy packets — teal dashes traveling links
      if (Math.random() < 0.05) spawnPacket();
      for (let i = packets.length - 1; i >= 0; i--) {
        const p = packets[i];
        p.t += p.speed;
        if (p.t >= 1) { packets.splice(i, 1); continue; }
        const a = nodes[p.a]; const b = nodes[p.b];
        const x = a.x + (b.x - a.x) * p.t;
        const y = a.y + (b.y - a.y) * p.t;
        ctx.fillStyle = 'rgba(23,212,192,0.9)';
        ctx.beginPath();
        ctx.arc(x, y, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(23,212,192,0.25)';
        ctx.beginPath();
        ctx.arc(x, y, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // radial pulse waves (gold)
      for (let i = waves.length - 1; i >= 0; i--) {
        const wv = waves[i];
        wv.r += Math.max(w, h) / 96; // ~1600ms to cross at 60fps
        wv.alpha *= 0.965;
        if (wv.alpha < 0.02) { waves.splice(i, 1); continue; }
        ctx.strokeStyle = `rgba(${wv.color},${(wv.alpha * 0.5).toFixed(3)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(wv.x, wv.y, wv.r, 0, Math.PI * 2);
        ctx.stroke();
        // brighten nodes inside the wavefront
        for (const n of nodes) {
          const d = Math.abs(Math.hypot(n.x - wv.x, n.y - wv.y) - wv.r);
          if (d < 60) {
            ctx.fillStyle = `rgba(${wv.color},${(wv.alpha * 0.8).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(n.x, n.y, 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    };

    if (!reduced) raf = requestAnimationFrame(tick);
    else {
      // static single frame for reduced motion
      tick(0); cancelAnimationFrame(raf);
    }

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('mousemove', onMouse);
      window.removeEventListener('mouseout', onLeave);
      window.removeEventListener('resize', resize);
      window.removeEventListener('gt-neural-pulse', onPulse as EventListener);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [density]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={className}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        zIndex,
        opacity,
        pointerEvents: 'none',
      }}
    />
  );
}
