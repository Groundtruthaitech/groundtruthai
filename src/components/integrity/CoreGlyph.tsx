/**
 * CoreGlyph — 88px canvas orb (integrity.md §1): nested icosahedron wireframe
 * in teal (outer 24s rotation, inner counter-rotation) with a pulsing heart
 * node (1.8s). Perpetual loop isolated + memoized (react-dev performance).
 */
import { memo, useEffect, useRef } from 'react';

const PHI = (1 + Math.sqrt(5)) / 2;

/* icosahedron vertices (edge length 2) */
const VERTS: [number, number, number][] = [
  [0, 1, PHI], [0, 1, -PHI], [0, -1, PHI], [0, -1, -PHI],
  [1, PHI, 0], [1, -PHI, 0], [-1, PHI, 0], [-1, -PHI, 0],
  [PHI, 0, 1], [-PHI, 0, 1], [PHI, 0, -1], [-PHI, 0, -1],
];

const EDGES: [number, number][] = (() => {
  const out: [number, number][] = [];
  for (let i = 0; i < VERTS.length; i++) {
    for (let j = i + 1; j < VERTS.length; j++) {
      const dx = VERTS[i][0] - VERTS[j][0];
      const dy = VERTS[i][1] - VERTS[j][1];
      const dz = VERTS[i][2] - VERTS[j][2];
      if (Math.abs(Math.hypot(dx, dy, dz) - 2) < 0.01) out.push([i, j]);
    }
  }
  return out;
})();

function project(v: [number, number, number], rotY: number, rotX: number, scale: number, cx: number, cy: number) {
  const [x0, y0, z0] = v;
  const x1 = x0 * Math.cos(rotY) + z0 * Math.sin(rotY);
  const z1 = -x0 * Math.sin(rotY) + z0 * Math.cos(rotY);
  const y2 = y0 * Math.cos(rotX) - z1 * Math.sin(rotX);
  const z2 = y0 * Math.sin(rotX) + z1 * Math.cos(rotX);
  const persp = 1 / (1 + z2 * 0.12);
  return { x: cx + x1 * scale * persp, y: cy + y2 * scale * persp, z: z2 };
}

const TILT = 0.42;

const CoreGlyph = memo(function CoreGlyph({ size = 88 }: { size?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    const cx = size / 2;
    const cy = size / 2;

    const drawShell = (rotY: number, scale: number, alpha: number) => {
      const pts = VERTS.map((v) => project(v, rotY, TILT, scale, cx, cy));
      for (const [a, b] of EDGES) {
        const depth = (pts[a].z + pts[b].z) / 2; // −φ..φ
        const fade = 0.45 + 0.55 * (1 - (depth + PHI) / (2 * PHI));
        ctx.strokeStyle = `rgba(23,212,192,${(alpha * fade).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pts[a].x, pts[a].y);
        ctx.lineTo(pts[b].x, pts[b].y);
        ctx.stroke();
      }
      // vertex nodes
      for (const p of pts) {
        const fade = 0.4 + 0.6 * (1 - (p.z + PHI) / (2 * PHI));
        ctx.fillStyle = `rgba(55,230,255,${(alpha * 0.8 * fade).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const frame = (now: number) => {
      ctx.clearRect(0, 0, size, size);
      const t = now / 1000;
      // outer 24s rotation, inner counter at 1.6×
      drawShell((t / 24) * Math.PI * 2, size * 0.36, 0.85);
      drawShell(-(t / 15) * Math.PI * 2 + 1.2, size * 0.2, 0.5);
      // heart node — 1.8s pulse
      const beat = 0.5 + 0.5 * Math.sin((t / 1.8) * Math.PI * 2);
      const r = 2.2 + beat * 1.4;
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 4);
      grad.addColorStop(0, `rgba(55,230,255,${0.5 + beat * 0.4})`);
      grad.addColorStop(0.4, 'rgba(55,230,255,0.12)');
      grad.addColorStop(1, 'rgba(55,230,255,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#37E6FF';
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2);
      ctx.fill();
    };

    if (reduced) {
      frame(0);
    } else {
      const loop = (now: number) => {
        raf = requestAnimationFrame(loop);
        frame(now);
      };
      raf = requestAnimationFrame(loop);
    }
    return () => cancelAnimationFrame(raf);
  }, [size]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{ width: size, height: size }}
    />
  );
});

export default CoreGlyph;
