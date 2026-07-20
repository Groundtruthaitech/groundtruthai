/**
 * HeroSection — Section 1 "The Awakening" (home.md §1).
 * Full viewport: 3D Intelligence Core right of center (55% x), left-aligned
 * typography at 8% margin, HUD micro-readouts in the four corners, bottom
 * scroll cue. Pins for 120vh; scroll scales the core 1→1.35 & dims to 0.25
 * while the headline drifts -60px (scrubbed). Entrance plays on boot-complete.
 * WebGL fallback (and <768px): core-fallback.png + CSS pulse.
 */
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { useGSAP } from '@gsap/react';
import ChargeButton from '@/components/ChargeButton';
import { scrollToTarget } from '@/lib/smooth-scroll';

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);

const IntelligenceCore = lazy(() => import('@/components/three/IntelligenceCore'));

function canUseWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

export default function HeroSection({ booted }: { booted: boolean }) {
  const sectionRef = useRef<HTMLElement>(null);
  const coreWrapRef = useRef<HTMLDivElement>(null);
  const kickerRef = useRef<HTMLDivElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const subRef = useRef<HTMLParagraphElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);
  const descentRef = useRef<HTMLSpanElement>(null);
  const [coreLoad, setCoreLoad] = useState(34);
  const [webgl] = useState(() => typeof window !== 'undefined' && canUseWebGL());
  const [isMobile, setIsMobile] = useState(() => window.matchMedia('(max-width: 767px)').matches);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const on = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  // live-flickering core load
  useEffect(() => {
    const id = window.setInterval(() => setCoreLoad(32 + Math.round(Math.random() * 6)), 1400);
    return () => window.clearInterval(id);
  }, []);

  // global descent % readout
  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const pct = max > 0 ? Math.round((window.scrollY / max) * 100) : 0;
      if (descentRef.current) {
        descentRef.current.textContent = `DESCENT ${String(pct).padStart(3, '0')}%`;
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // pin + scrub
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(min-width: 1024px)', () => {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top top',
            end: '+=120%',
            scrub: 0.6,
            pin: true,
            anticipatePin: 1,
          },
        });
        tl.to(coreWrapRef.current, { scale: 1.35, opacity: 0.25, ease: 'none' }, 0)
          .to([headlineRef.current, kickerRef.current, subRef.current, ctaRef.current], { y: -60, opacity: 0, ease: 'none', stagger: 0.05 }, 0)
          .to(hudRef.current, { opacity: 0.3, ease: 'none' }, 0);
      });
      mm.add('(max-width: 1023px)', () => {
        gsap.to(coreWrapRef.current, {
          scale: 1.2,
          opacity: 0.2,
          ease: 'none',
          scrollTrigger: { trigger: sectionRef.current, start: 'top top', end: 'bottom top', scrub: 0.6 },
        });
      });
    },
    { scope: sectionRef },
  );

  // entrance on boot-complete
  useGSAP(
    () => {
      if (!booted) return;
      const split = new SplitText(headlineRef.current, { type: 'words', wordsClass: 'gt-word' });
      gsap.set('.gt-word', { display: 'inline-block', overflow: 'hidden', verticalAlign: 'top' });
      const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
      tl.fromTo(coreWrapRef.current, { scale: 0.94, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.4 }, 0)
        .fromTo(kickerRef.current, { letterSpacing: '0.5em', opacity: 0 }, { letterSpacing: '0.22em', opacity: 1, duration: 0.9 }, 0.15)
        .fromTo(
          split.words,
          { yPercent: 110, clipPath: 'inset(0 0 100% 0)' },
          { yPercent: 0, clipPath: 'inset(0 0 -20% 0)', duration: 0.9, stagger: 0.09 },
          0.25,
        )
        .fromTo(subRef.current, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6 }, 0.5)
        .fromTo(ctaRef.current?.children ?? [], { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.12 }, 0.75)
        .fromTo(hudRef.current?.children ?? [], { opacity: 0 }, { opacity: 1, duration: 0.5, stagger: 0.08 }, 0.9);
      return () => split.revert();
    },
    { scope: sectionRef, dependencies: [booted] },
  );

  const dive = () => {
    // cinematic camera dive into the core before routing (design.md §5.2)
    gsap.to(coreWrapRef.current, { scale: 2.4, opacity: 0, duration: 1.1, ease: 'power2.in' });
  };

  return (
    <section ref={sectionRef} className="relative h-[100dvh] overflow-hidden" aria-label="The Awakening">
      {/* cyan haze behind the core focal object */}
      <div
        aria-hidden
        className="absolute left-[55%] top-1/2 h-[70vmin] w-[70vmin] -translate-x-1/2 -translate-y-1/2 animate-haze-breathe rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(55,230,255,0.07), transparent 65%)' }}
      />
      {/* 3D core / fallback — outer div owns centering; GSAP owns scale/opacity on inner */}
      <div
        className="absolute left-1/2 top-1/2 aspect-square w-[min(92vmin,900px)] lg:left-[55%] lg:w-[min(78vmin,860px)]"
        style={{ transform: 'translate(-50%,-50%)' }}
      >
        <div ref={coreWrapRef} data-cursor="scan" className="h-full w-full opacity-0">
          {webgl && !isMobile ? (
            <Suspense
              fallback={
                <img src="/core-fallback.png" alt="" className="h-full w-full animate-core-fallback-pulse object-contain" />
              }
            >
              <IntelligenceCore />
            </Suspense>
          ) : (
            <img src="/core-fallback.png" alt="Intelligence core" className="h-full w-full animate-core-fallback-pulse object-contain" />
          )}
        </div>
      </div>

      {/* typography block — 8% left margin, vertically centered */}
      <div className="absolute left-[8%] top-1/2 z-10 max-w-[600px] -translate-y-1/2 max-lg:left-6 max-lg:right-6">
        <div ref={kickerRef} className="font-mono text-[10px] font-medium uppercase tracking-label text-gt-cyan opacity-0">
          {'// NEURAL GEOSPATIAL INTELLIGENCE'}
        </div>
        <h1
          ref={headlineRef}
          className="mt-6 font-display text-[clamp(2.6rem,6vw,5.2rem)] uppercase leading-[1.05] tracking-display text-gt-platinum"
        >
          THE EARTH<br />REMEMBERS<span className="text-gt-gold">.</span>
        </h1>
        <p ref={subRef} className="mt-7 max-w-[46ch] text-[15px] leading-[1.65] text-gt-mist opacity-0">
          Subsurface anomaly detection at planetary scale. Tunnels, tombs, cavities, cisterns —
          revealed by a living neural engine that reads what the ground hides.
        </p>
        <div ref={ctaRef} className="mt-10 flex flex-wrap items-center gap-5">
          <ChargeButton label="INITIATE MISSION" to="/console" onCharge={dive} />
          <button
            type="button"
            onClick={() => scrollToTarget('#engine')}
            className="rounded-panel border border-gt-line px-6 py-3 font-mono text-[11px] font-medium uppercase tracking-label text-gt-mist transition-colors duration-micro hover:border-gt-line-glow hover:text-gt-cyan"
          >
            WATCH THE ENGINE THINK ↓
          </button>
        </div>
      </div>

      {/* HUD corner readouts */}
      <div ref={hudRef} aria-hidden>
        <span className="absolute left-6 top-6 font-mono text-[10px] uppercase tracking-label text-gt-dim max-lg:hidden">
          SAT-LINK <span className="text-gt-teal">▲</span> NOMINAL
        </span>
        <span className="absolute right-6 top-6 font-mono text-[10px] uppercase tracking-label text-gt-dim max-lg:hidden">
          MODEL GT-NEXUS v4.2.1
        </span>
        <span className="absolute bottom-6 left-6 font-mono text-[10px] uppercase tracking-label text-gt-dim max-lg:hidden">
          CORE LOAD <span className="tabular-nums text-gt-cyan">{coreLoad}%</span>
        </span>
        <span ref={descentRef} className="absolute bottom-6 right-6 font-mono text-[10px] uppercase tracking-label text-gt-dim">
          SCROLL TO DESCEND ▼
        </span>
      </div>

      {/* bottom-center scroll cue: 48px filament with traveling dash */}
      <div aria-hidden className="absolute bottom-8 left-1/2 h-12 w-px -translate-x-1/2 overflow-hidden bg-gt-dim/30 max-lg:hidden">
        <span className="absolute left-0 top-0 h-4 w-px animate-filament-drop bg-gt-cyan" />
      </div>
    </section>
  );
}
