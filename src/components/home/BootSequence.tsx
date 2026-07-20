/**
 * BootSequence — Section 0 preloader (home.md §0).
 * Full-viewport void overlay: logo-mark drawing itself, label, synaptic
 * progress line (LINK · CALIBRATE · AWAKE), typing mono log lines.
 * ~1.9s run; any click fast-forwards (300ms); dissolve 700ms with logo
 * scale 1→1.12→0.96 + teal ring pulse, then onComplete().
 */
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import SynapticProgressLine from '@/components/SynapticProgressLine';

const LOG_LINES = [
  '> establishing neural link',
  '> sensor lattice calibrated',
  '> core consciousness nominal',
  '> welcome, operator',
];
const PHASES = ['LINK', 'CALIBRATE', 'AWAKE'] as const;

export default function BootSequence({ onComplete }: { onComplete: () => void }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLSpanElement>(null);
  const [typed, setTyped] = useState<string[]>([]);
  const [phase, setPhase] = useState(0);
  const doneRef = useRef(false);

  // typing engine: 18 chars/s, 120ms between lines
  useEffect(() => {
    let line = 0;
    let ch = 0;
    const id = window.setInterval(() => {
      if (line >= LOG_LINES.length) {
        window.clearInterval(id);
        return;
      }
      ch++;
      const text = LOG_LINES[line].slice(0, ch);
      setTyped((prev) => {
        const next = prev.slice(0, line);
        next[line] = text;
        return next;
      });
      if (ch >= LOG_LINES[line].length) {
        line++;
        ch = -3; // ~120ms pause at 40ms tick
      }
    }, 1000 / 25); // 25 chars/s tick budget ≈ 18 chars/s effective
    return () => window.clearInterval(id);
  }, []);

  // phase progression: 450ms per node
  useEffect(() => {
    const timers = [
      window.setTimeout(() => setPhase(1), 450),
      window.setTimeout(() => setPhase(2), 900),
    ];
    return () => timers.forEach(window.clearTimeout);
  }, []);

  const finish = (fast: boolean) => {
    if (doneRef.current) return;
    doneRef.current = true;
    const tl = gsap.timeline({ onComplete });
    if (!fast) {
      tl.to(ringRef.current, { scale: 2.4, opacity: 0, duration: 0.7, ease: 'power2.out' }, 0)
        .to(logoRef.current, { scale: 1.12, duration: 0.35, ease: 'power2.out' }, 0)
        .to(logoRef.current, { scale: 0.96, duration: 0.35, ease: 'power2.inOut' }, 0.35);
    }
    tl.to(rootRef.current, { opacity: 0, duration: fast ? 0.3 : 0.7, ease: 'power2.inOut' }, fast ? 0 : 0.15);
  };

  useEffect(() => {
    const id = window.setTimeout(() => finish(false), 1900);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={rootRef}
      onClick={() => finish(true)}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-gt-void"
      role="status"
      aria-label="System boot sequence"
    >
      {/* logo drawing itself */}
      <div ref={logoRef} className="relative">
        <span
          ref={ringRef}
          aria-hidden
          className="absolute inset-[-14px] rounded-full border border-gt-teal opacity-0"
          style={{ opacity: 0.6 }}
        />
        <svg width="56" height="56" viewBox="0 0 96 96" fill="none" aria-hidden>
          <defs>
            <linearGradient id="boot-grad" x1="14" y1="14" x2="82" y2="82" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#37E6FF" />
              <stop offset="1" stopColor="#17D4C0" />
            </linearGradient>
          </defs>
          {[
            'M48 22 L70.52 35 L70.52 61 L48 74 L25.48 61 L25.48 35 Z',
            'M 81.45 62.64 A 34 34 0 1 1 76.84 30.19',
          ].map((d, i) => (
            <path
              key={i}
              d={d}
              stroke="url(#boot-grad)"
              strokeWidth="1.5"
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray={1}
              strokeDashoffset={1}
              style={{ animation: `bootDraw 1.1s cubic-bezier(0.16,1,0.3,1) ${i * 0.25}s forwards` }}
            />
          ))}
          <circle cx="48" cy="48" r="9.5" stroke="url(#boot-grad)" strokeWidth="1.5" opacity="0.55"
            pathLength={1} strokeDasharray={1} strokeDashoffset={1}
            style={{ animation: 'bootDraw 0.9s cubic-bezier(0.16,1,0.3,1) 0.4s forwards' }} />
          <circle cx="48" cy="48" r="3.5" fill="#37E6FF" opacity="0"
            style={{ animation: 'bootFade 0.4s ease 1s forwards' }} />
          <circle cx="76.84" cy="30.19" r="2.6" fill="#17D4C0" opacity="0"
            style={{ animation: 'bootFade 0.4s ease 1.1s forwards' }} />
          <style>{`@keyframes bootDraw{to{stroke-dashoffset:0}}@keyframes bootFade{to{opacity:1}}`}</style>
        </svg>
      </div>

      <div className="mt-6 font-mono text-[10px] font-medium uppercase tracking-label text-gt-mist">
        GROUNDTRUTH <span className="text-gt-dim">{'//'}</span> <span className="text-gt-cyan">NEURAL CORE</span>
      </div>

      <SynapticProgressLine phases={PHASES} current={phase} width={280} className="mt-8" />

      <div className="mt-6 flex h-24 w-[280px] flex-col gap-1">
        {typed.map((line, i) => (
          <span key={i} className="font-mono text-[11px] leading-[1.7] text-gt-dim">
            {line}
            {i === typed.length - 1 && <span className="animate-caret-blink text-gt-cyan">▌</span>}
          </span>
        ))}
      </div>
    </div>
  );
}
