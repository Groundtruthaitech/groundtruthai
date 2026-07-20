/**
 * ThesisSection — Section 2 "Signal Thesis" (home.md §2).
 * Monumental statement, then three signal nodes floating on a live filament
 * (SVG path, dashes flowing 3s loop). Lines slide up 60px with clip reveal;
 * filament draws on 1200ms; nodes pop with teal glow; bodies fade up.
 */
import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger, useGSAP);

const NODES = [
  {
    label: '◈ MULTI-SENSOR FUSION',
    body: 'Optical, SAR, thermal, elevation and temporal streams fused into one inference field.',
  },
  {
    label: '◈ SUBSURFACE INFERENCE',
    body: 'GT-NEXUS models resolve voids, chambers and tunnels to 60 m depth with calibrated uncertainty.',
  },
  {
    label: '◈ EVIDENCE CHAIN',
    body: 'Every detection ships with hashes, model lineage and audit trail. Science, not screenshots.',
  },
];

export default function ThesisSection() {
  const ref = useRef<HTMLElement>(null);
  const line1 = useRef<HTMLSpanElement>(null);
  const line2 = useRef<HTMLSpanElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const nodesRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const path = pathRef.current;
      const len = path ? path.getTotalLength() : 0;
      if (path) {
        gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
      }
      const tl = gsap.timeline({
        scrollTrigger: { trigger: ref.current, start: 'top 30%' },
        defaults: { ease: 'expo.out' },
      });
      tl.fromTo([line1.current, line2.current], { y: 60, clipPath: 'inset(0 0 100% 0)' }, { y: 0, clipPath: 'inset(0 0 -10% 0)', duration: 0.9, stagger: 0.15 }, 0)
        .to(path, { strokeDashoffset: 0, duration: 1.2, ease: 'power2.inOut' }, 0.3)
        .fromTo(
          nodesRef.current?.querySelectorAll('[data-dot]') ?? [],
          { scale: 0, opacity: 0 },
          { scale: 1, opacity: 1, duration: 0.5, stagger: 0.2, ease: 'back.out(2)' },
          0.8,
        )
        .fromTo(
          nodesRef.current?.querySelectorAll('[data-cell]') ?? [],
          { y: 24, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.6, stagger: 0.12 },
          0.95,
        );
    },
    { scope: ref },
  );

  return (
    <section ref={ref} className="relative flex min-h-[100dvh] items-center py-24" aria-label="Signal thesis">
      <div className="mx-auto w-full max-w-[900px] px-6">
        <h2 className="text-center text-[clamp(2rem,4.4vw,3.6rem)] font-semibold leading-[1.04] tracking-[-0.015em] text-gt-platinum">
          <span ref={line1} className="block">What lies buried is not lost —</span>
          <span ref={line2} className="block text-gt-mist">
            it is waiting to be <span className="text-gt-cyan">heard.</span>
          </span>
        </h2>

        {/* filament with 3 floating signal nodes */}
        <div className="relative mt-24">
          <svg
            className="absolute left-0 top-[5px] h-2 w-full"
            viewBox="0 0 900 8"
            preserveAspectRatio="none"
            aria-hidden
          >
            <path ref={pathRef} d="M0 4 H900" stroke="url(#thesis-grad)" strokeWidth="1" fill="none" />
            <path
              d="M0 4 H900"
              stroke="rgba(55,230,255,0.5)"
              strokeWidth="1"
              fill="none"
              strokeDasharray="2 10"
              className="animate-dash-flow"
            />
            <defs>
              <linearGradient id="thesis-grad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="rgba(23,212,192,0)" />
                <stop offset="0.35" stopColor="#17D4C0" />
                <stop offset="0.65" stopColor="#37E6FF" />
                <stop offset="1" stopColor="rgba(55,230,255,0)" />
              </linearGradient>
            </defs>
          </svg>
          <div ref={nodesRef} className="relative grid grid-cols-1 gap-14 md:grid-cols-3 md:gap-8">
            {NODES.map((n, i) => (
              <div key={n.label} className="flex flex-col gap-4">
                <span
                  data-dot
                  className="block h-[10px] w-[10px] animate-node-breathe rounded-full bg-gt-teal shadow-teal-glow"
                  style={{ animationDelay: `${i * 1.3}s` }}
                />
                <div data-cell>
                  <div className="font-mono text-[10px] font-medium uppercase tracking-label text-gt-teal">{n.label}</div>
                  <p className="mt-3 max-w-[30ch] text-[13px] leading-[1.65] text-gt-mist">{n.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
