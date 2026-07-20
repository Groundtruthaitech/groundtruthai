/**
 * FinaleSection — Section 7 "CTA Finale" (home.md §7).
 * Centered display-xl headline with word reveal, large Charge Button (idle
 * traveling cyan dash on the border), ghost link to /integrity. On enter, a
 * gold radial pulse travels outward through the neural canvas (1600ms).
 */
import { useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { useGSAP } from '@gsap/react';
import ChargeButton from '@/components/ChargeButton';

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);

export default function FinaleSection() {
  const ref = useRef<HTMLElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const firedRef = useRef(false);

  useGSAP(
    () => {
      const split = new SplitText(headlineRef.current, { type: 'words' });
      gsap.set(split.words, { display: 'inline-block' });
      gsap.fromTo(
        split.words,
        { y: 40, clipPath: 'inset(0 0 100% 0)', opacity: 0 },
        {
          y: 0, clipPath: 'inset(0 0 -20% 0)', opacity: 1,
          duration: 0.9, stagger: 0.09, ease: 'expo.out',
          scrollTrigger: { trigger: ref.current, start: 'top 35%' },
        },
      );
      gsap.fromTo(
        '[data-finale-after]',
        { y: 20, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.6, stagger: 0.12, ease: 'expo.out', scrollTrigger: { trigger: ref.current, start: 'top 30%' } },
      );
      // gold pulse through the neural canvas
      ScrollTrigger.create({
        trigger: ref.current,
        start: 'top 45%',
        onEnter: () => {
          if (firedRef.current) return;
          firedRef.current = true;
          window.dispatchEvent(
            new CustomEvent('gt-neural-pulse', { detail: { color: '217,180,91' } }),
          );
        },
      });
      return () => split.revert();
    },
    { scope: ref },
  );

  return (
    <section ref={ref} className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden" aria-label="Initiate">
      {/* single horizontal filament crossing the viewport center */}
      <div aria-hidden className="absolute left-0 top-1/2 h-px w-full overflow-hidden bg-gt-line">
        <span className="absolute inset-y-0 left-0 w-1/3 animate-strip-traverse bg-[image:var(--gt-grad-filament)] [animation-duration:7s]" />
      </div>

      <span className="font-mono text-[10px] font-medium uppercase tracking-label text-gt-cyan">
        {'// READY WHEN YOU ARE'}
      </span>
      <h2
        ref={headlineRef}
        className="mt-6 text-center font-display text-[clamp(2.6rem,6vw,5.2rem)] uppercase leading-[1.05] tracking-display text-gt-platinum"
      >
        THE SUBSURFACE<br />IS WAITING<span className="text-gt-gold">.</span>
      </h2>
      <div data-finale-after className="relative mt-12">
        <ChargeButton label="INITIATE MISSION" to="/console" size="lg" idleDash />
      </div>
      <Link
        data-finale-after
        to="/integrity"
        className="mt-8 font-mono text-[11px] uppercase tracking-label text-gt-mist transition-colors duration-micro hover:text-gt-cyan"
      >
        or review the evidence standard →
      </Link>
    </section>
  );
}
