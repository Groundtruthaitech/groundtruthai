/**
 * ProofSection — Section 5 "Proof Band" (home.md §5).
 * Full-width band: 4 metric columns divided by 1px filaments over a faint
 * topographic contour background (parallax -40px). Numbers count up
 * (1100ms ease-out-expo, stagger 150ms); dividers draw scaleY; hover → gold.
 */
import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger, useGSAP);

const METRICS = [
  { value: 98.2, decimals: 1, suffix: '%', label: 'PEAK MODEL CONFIDENCE', note: 'validated against excavated ground truth' },
  { value: 412, decimals: 0, suffix: '', label: 'CONFIRMED ANOMALIES', note: 'across 17 operational regions' },
  { value: 17, decimals: 0, suffix: '', label: 'ACTIVE THEATERS', note: 'desert, jungle, urban, alpine' },
  { value: 0, decimals: 0, suffix: '', label: 'CHAIN-OF-CUSTODY BREAKS', note: 'every artifact sealed since genesis' },
];

export default function ProofSection() {
  const ref = useRef<HTMLElement>(null);
  const contourRef = useRef<SVGSVGElement>(null);
  const colsRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      // count-up on entry
      const st = { trigger: ref.current, start: 'top 30%' };
      colsRef.current?.querySelectorAll('[data-num]').forEach((el, i) => {
        const m = METRICS[i];
        const proxy = { v: 0 };
        gsap.to(proxy, {
          v: m.value,
          duration: 1.1,
          delay: i * 0.15,
          ease: 'expo.out',
          scrollTrigger: st,
          onUpdate: () => { el.textContent = proxy.v.toFixed(m.decimals); },
        });
      });
      // filament dividers draw vertically
      gsap.fromTo(
        '[data-divider]',
        { scaleY: 0 },
        { scaleY: 1, duration: 0.8, ease: 'expo.out', stagger: 0.1, transformOrigin: 'top', scrollTrigger: st },
      );
      // contour parallax -40px
      gsap.fromTo(
        contourRef.current,
        { y: 40 },
        {
          y: -40,
          ease: 'none',
          scrollTrigger: { trigger: ref.current, start: 'top bottom', end: 'bottom top', scrub: 0.4 },
        },
      );
    },
    { scope: ref },
  );

  return (
    <section ref={ref} className="relative overflow-hidden py-24" aria-label="Proof">
      {/* faint topographic contours */}
      <svg ref={contourRef} aria-hidden className="pointer-events-none absolute inset-[-60px] h-[calc(100%+120px)] w-full opacity-[0.35]">
        <defs>
          <pattern id="topo" width="240" height="240" patternUnits="userSpaceOnUse">
            {[30, 62, 94, 126, 158, 190].map((r) => (
              <circle key={r} cx="120" cy="120" r={r} fill="none" stroke="rgba(125,165,205,0.14)" strokeWidth="1" />
            ))}
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#topo)" />
      </svg>

      <div ref={colsRef} className="relative mx-auto grid max-w-[1240px] grid-cols-1 px-6 sm:grid-cols-2 lg:grid-cols-4">
        {METRICS.map((m, i) => (
          <div
            key={m.label}
            className="group relative flex flex-col gap-3 px-2 py-10 text-center lg:py-6"
          >
            {i > 0 && (
              <span
                data-divider
                aria-hidden
                className="absolute left-0 top-[12%] hidden h-[76%] w-px bg-gt-line lg:block"
              />
            )}
            <span className="font-display text-[clamp(1.8rem,3.2vw,3rem)] tracking-[0.06em] text-gt-platinum transition-colors duration-200 group-hover:text-gt-gold">
              <span data-num>0</span>
              {m.suffix && <span>{m.suffix}</span>}
            </span>
            <span className="font-mono text-[10px] font-medium uppercase tracking-label text-gt-mist">{'// '}{m.label}</span>
            <span className="text-[12px] text-gt-dim transition-colors duration-200 group-hover:text-gt-mist">{m.note}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
