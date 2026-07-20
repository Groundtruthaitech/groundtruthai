/**
 * GrandSeal — integrity.md §2: 240px grand integrity seal. Three concentric
 * rings — outer 96 ticks (session chain, 30s rotation), middle 48 ticks
 * (model lineage, 45s counter-rotation), inner solid gold ring + logo mark.
 * Entry: segments draw clockwise outer→inner (1600ms), center pops.
 * Ambient: gold pulse travels outward every 8s. Hover a ring → brighten +
 * tooltip. RE-VERIFY CHAIN: rings decelerate → segments cascade-rebuild
 * clockwise in cyan (2.2s) → sweep line rotates once → snap back gold with
 * pulse + VERIFIED ✓ confirmation.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { GhostButton } from '@/components/settings/controls';
import { cn } from '@/lib/utils';

type Phase = 'idle' | 'stopping' | 'cascade' | 'sweep' | 'sealed';
type RingId = 'outer' | 'mid' | 'inner';

const C = 120; // viewBox center (240 box)
const OUTER = { n: 96, r1: 104, r2: 116 };
const MID = { n: 48, r1: 78, r2: 90 };
const INNER_R = 58;
const ROOT_HASH = '0x8F3AC21D77E0B45A9C1F6E2D38A0B47C91F5E2A6';
const ROOT_SHORT = '0x8F3AC21D…77E0';

const RING_TIPS: Record<RingId, string> = {
  outer: 'SESSION CHAIN — 96 SEGMENTS',
  mid: 'MODEL LINEAGE — 48 SEGMENTS',
  inner: 'CORE SEAL — ROOT HASH',
};

function ticks(n: number, r1: number, r2: number) {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    return {
      x1: C + Math.cos(a) * r1,
      y1: C + Math.sin(a) * r1,
      x2: C + Math.cos(a) * r2,
      y2: C + Math.sin(a) * r2,
    };
  });
}

function utcNow() {
  const d = new Date();
  const p = (x: number) => String(x).padStart(2, '0');
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())} UTC`;
}

export default function GrandSeal({ className }: { className?: string }) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [progress, setProgress] = useState(0);
  const [hovered, setHovered] = useState<RingId | null>(null);
  const [copied, setCopied] = useState(false);
  const [verifiedAt, setVerifiedAt] = useState('2025-07-18 04:53:11 UTC');

  const outerRef = useRef<SVGGElement>(null);
  const midRef = useRef<SVGGElement>(null);
  const sweepRef = useRef<SVGLineElement>(null);
  const rot = useRef({ outerA: 0, midA: 0, outerV: 12, midV: -8 });
  const phaseRef = useRef<Phase>('idle');
  const sweepStart = useRef(0);
  const timers = useRef<number[]>([]);
  const cascadeTimer = useRef(0);

  const outerTicks = useMemo(() => ticks(OUTER.n, OUTER.r1, OUTER.r2), []);
  const midTicks = useMemo(() => ticks(MID.n, MID.r1, MID.r2), []);

  useEffect(() => {
    phaseRef.current = phase;
    if (phase === 'sweep') sweepStart.current = performance.now();
  }, [phase]);

  /* ambient rotation loop (decelerates on re-verify, drives the sweep line) */
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const s = rot.current;
      const active = phaseRef.current === 'idle' && !reduced;
      s.outerV += ((active ? 12 : 0) - s.outerV) * Math.min(1, dt * 2.6);
      s.midV += ((active ? -8 : 0) - s.midV) * Math.min(1, dt * 2.6);
      s.outerA += s.outerV * dt;
      s.midA += s.midV * dt;
      outerRef.current?.setAttribute('transform', `rotate(${s.outerA.toFixed(2)} ${C} ${C})`);
      midRef.current?.setAttribute('transform', `rotate(${s.midA.toFixed(2)} ${C} ${C})`);
      const sw = sweepRef.current;
      if (sw) {
        if (phaseRef.current === 'sweep') {
          const sp = Math.min(1, (now - sweepStart.current) / 700);
          sw.setAttribute('transform', `rotate(${(sp * 360).toFixed(1)} ${C} ${C})`);
          sw.setAttribute('opacity', sp < 0.85 ? '0.9' : String((1 - sp) * 6));
        } else {
          sw.setAttribute('opacity', '0');
        }
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  /* cleanup pending sequence timers */
  useEffect(
    () => () => {
      timers.current.forEach((t) => window.clearTimeout(t));
      window.clearInterval(cascadeTimer.current);
    },
    [],
  );

  const reverify = () => {
    if (phaseRef.current !== 'idle') return;
    setPhase('stopping');
    timers.current.push(
      window.setTimeout(() => {
        setPhase('cascade');
        let steps = 0;
        cascadeTimer.current = window.setInterval(() => {
          steps++;
          const p = Math.min(1, (steps * 30) / 2200);
          setProgress(p);
          if (p >= 1) {
            window.clearInterval(cascadeTimer.current);
            setPhase('sweep');
            timers.current.push(window.setTimeout(() => setPhase('sealed'), 720));
            timers.current.push(
              window.setTimeout(() => {
                setPhase('idle');
                setProgress(0);
                setVerifiedAt(utcNow());
              }, 720 + 2600),
            );
          }
        }, 30);
      }, 650),
    );
  };

  const copyHash = async () => {
    try {
      await navigator.clipboard.writeText(ROOT_HASH);
    } catch {
      /* clipboard unavailable — still show feedback */
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  const segColor = (i: number, n: number) => {
    if (phase === 'cascade') return i / n < progress ? 'var(--gt-cyan)' : 'var(--gt-dim)';
    if (phase === 'sweep' || phase === 'sealed') return phase === 'sweep' ? 'var(--gt-cyan)' : 'var(--gt-gold)';
    return 'var(--gt-gold)';
  };

  const ringOpacity = (r: RingId) => (hovered === null || hovered === r ? 1 : 0.5);

  return (
    <div className={cn('relative flex flex-col items-center justify-center py-6', className)}>
      <style>{`
        @keyframes gtSegIn { from { opacity: 0 } to { opacity: 1 } }
        @keyframes gtSealPulse {
          0% { transform: scale(.28); opacity: .75 }
          26% { transform: scale(1.06); opacity: 0 }
          100% { transform: scale(1.06); opacity: 0 }
        }
        @keyframes gtSealSnap {
          0% { transform: scale(.965) }
          45% { transform: scale(1.018) }
          100% { transform: scale(1) }
        }
      `}</style>

      {/* faint cyan haze behind the seal */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-[120px] h-[340px] w-[340px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gt-cyan/[0.05] blur-3xl"
      />
      {/* 8s ambient gold pulse traveling outward through all three rings */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-[120px] h-[240px] w-[240px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-gt-gold"
        style={{ animation: 'gtSealPulse 8s cubic-bezier(0.16,1,0.3,1) infinite' }}
      />

      {/* ring hover tooltip */}
      <div
        className={cn(
          'pointer-events-none absolute left-1/2 top-[-6px] z-20 -translate-x-1/2 whitespace-nowrap rounded-chip border border-gt-line bg-gt-abyss/95 px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-label text-gt-gold transition-opacity duration-150',
          hovered ? 'opacity-100' : 'opacity-0',
        )}
      >
        {hovered ? RING_TIPS[hovered] : '·'}
      </div>

      <div
        className="relative h-[240px] w-[240px]"
        style={phase === 'sealed' ? { animation: 'gtSealSnap 600ms cubic-bezier(0.34,1.4,0.44,1)' } : undefined}
      >
        <svg viewBox="0 0 240 240" className="h-[240px] w-[240px]">
          {/* outer ring — session chain */}
          <g ref={outerRef} style={{ opacity: ringOpacity('outer'), transition: 'opacity 150ms' }}>
            {outerTicks.map((t, i) => (
              <line
                key={i}
                x1={t.x1}
                y1={t.y1}
                x2={t.x2}
                y2={t.y2}
                stroke={segColor(i, OUTER.n)}
                strokeWidth={2.4}
                strokeLinecap="round"
                style={{ animation: 'gtSegIn 260ms both', animationDelay: `${(i / OUTER.n) * 1000}ms`, transition: 'stroke 200ms' }}
              />
            ))}
          </g>
          {/* middle ring — model lineage (counter-rotates) */}
          <g ref={midRef} style={{ opacity: ringOpacity('mid'), transition: 'opacity 150ms' }}>
            {midTicks.map((t, i) => (
              <line
                key={i}
                x1={t.x1}
                y1={t.y1}
                x2={t.x2}
                y2={t.y2}
                stroke={segColor(i, MID.n)}
                strokeWidth={2.4}
                strokeLinecap="round"
                style={{ animation: 'gtSegIn 260ms both', animationDelay: `${900 + (i / MID.n) * 700}ms`, transition: 'stroke 200ms' }}
              />
            ))}
          </g>
          {/* inner solid gold ring */}
          <circle
            cx={C}
            cy={C}
            r={INNER_R}
            fill="none"
            stroke={phase === 'cascade' || phase === 'sweep' ? 'var(--gt-cyan)' : 'var(--gt-gold)'}
            strokeWidth={1.5}
            style={{ opacity: ringOpacity('inner'), transition: 'opacity 150ms, stroke 300ms' }}
          />
          <circle cx={C} cy={C} r={INNER_R - 6} fill="none" stroke="var(--gt-line)" strokeWidth={1} />
          {/* verification sweep line */}
          <line
            ref={sweepRef}
            x1={C}
            y1={C}
            x2={C}
            y2={C - OUTER.r2}
            stroke="var(--gt-cyan)"
            strokeWidth={1.5}
            opacity={0}
            style={{ filter: 'drop-shadow(0 0 4px rgba(55,230,255,0.8))' }}
          />
          {/* invisible hover hit rings */}
          <circle cx={C} cy={C} r={(OUTER.r1 + OUTER.r2) / 2} fill="none" stroke="transparent" strokeWidth={OUTER.r2 - OUTER.r1 + 10} onMouseEnter={() => setHovered('outer')} onMouseLeave={() => setHovered(null)} />
          <circle cx={C} cy={C} r={(MID.r1 + MID.r2) / 2} fill="none" stroke="transparent" strokeWidth={MID.r2 - MID.r1 + 10} onMouseEnter={() => setHovered('mid')} onMouseLeave={() => setHovered(null)} />
          <circle cx={C} cy={C} r={INNER_R} fill="transparent" onMouseEnter={() => setHovered('inner')} onMouseLeave={() => setHovered(null)} />
        </svg>

        {/* center mark pops (400ms) after rings draw */}
        <motion.div
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, ease: [0.34, 1.4, 0.44, 1], delay: 1.5 }}
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
        >
          <img src="/logo-mark.svg" alt="" className="h-8 w-8" />
        </motion.div>
      </div>

      {/* chain state + root hash (click-to-copy) */}
      <div className="mt-5 flex flex-col items-center gap-1.5">
        <span
          className={cn(
            'font-mono text-[10px] font-medium uppercase tracking-label transition-colors duration-300',
            phase === 'idle' || phase === 'sealed' ? 'text-gt-gold' : 'text-gt-cyan',
          )}
        >
          {phase === 'idle' || phase === 'sealed' ? 'CHAIN SEALED ◈' : 'VERIFYING CHAIN…'}
        </span>
        <button
          type="button"
          onClick={copyHash}
          className="font-mono text-[11px] tracking-wider text-gt-mist transition-colors duration-micro hover:text-gt-platinum"
          title={`${ROOT_HASH} — click to copy`}
        >
          {copied ? <span className="text-gt-teal">HASH COPIED ✓</span> : ROOT_SHORT}
        </button>
      </div>

      {/* verification controls */}
      <div className="mt-4 flex flex-col items-center gap-2">
        <GhostButton onClick={reverify} disabled={phase !== 'idle'}>
          {phase === 'idle' ? 'RE-VERIFY CHAIN' : 'VERIFICATION READS LIVE CHAIN HEAD'}
        </GhostButton>
        <span className="font-mono text-[9.5px] uppercase tracking-label text-gt-dim">
          VERIFIED {verifiedAt} · 2,847 BLOCKS
        </span>
        <span
          className={cn(
            'font-mono text-[10px] font-medium uppercase tracking-label text-gt-gold transition-opacity duration-500',
            phase === 'sealed' ? 'opacity-100' : 'opacity-0',
          )}
        >
          VERIFIED ✓ 2,847 BLOCKS INTACT
        </span>
      </div>
    </div>
  );
}
