/**
 * Home — immersive landing `/` (home.md). Bypasses the app shell:
 * boot sequence → cinematic scroll narrative (Lenis lerp 0.09 + GSAP
 * ScrollTrigger) → minimal footer. Own minimal nav: top-left wordmark,
 * top-right ENTER SYSTEM ghost + ⌘K hint. Global background: Neural
 * Background Canvas at 0.3 opacity + void vignette.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import NeuralBackground from '@/components/NeuralBackground';
import BootSequence from '@/components/home/BootSequence';
import HeroSection from '@/components/home/HeroSection';
import ThesisSection from '@/components/home/ThesisSection';
import SpectrumSection from '@/components/home/SpectrumSection';
import EngineSection from '@/components/home/EngineSection';
import ProofSection from '@/components/home/ProofSection';
import OrbitSection from '@/components/home/OrbitSection';
import FinaleSection from '@/components/home/FinaleSection';
import Footer from '@/components/Footer';
import { scrollBus } from '@/lib/smooth-scroll';

gsap.registerPlugin(ScrollTrigger);

export default function Home() {
  const [booted, setBooted] = useState(false);

  // Lenis smooth scroll synced with ScrollTrigger (design.md §5.3)
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;
    const lenis = new Lenis({ lerp: 0.09 });
    scrollBus.lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      scrollBus.lenis = null;
    };
  }, []);

  // recalc pins after boot overlay dissolves
  useEffect(() => {
    if (booted) {
      const id = window.setTimeout(() => ScrollTrigger.refresh(), 100);
      return () => window.clearTimeout(id);
    }
  }, [booted]);

  return (
    <div className="relative bg-gt-void">
      {!booted && <BootSequence onComplete={() => setBooted(true)} />}

      {/* persistent neural backdrop with void vignette */}
      <NeuralBackground opacity={0.3} zIndex={0} />
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-[1]"
        style={{ background: 'var(--gt-grad-void-vignette)' }}
      />

      {/* minimal home nav */}
      <header className="fixed inset-x-0 top-0 z-50 flex items-center justify-between px-6 py-5">
        <Link to="/" className="flex items-center gap-3" aria-label="GROUNDTRUTH home">
          <img src="/logo-mark.svg" alt="" className="h-7 w-7" />
          <span className="text-wordmark text-[13px] text-gt-platinum">GROUNDTRUTH</span>
        </Link>
        <div className="flex items-center gap-4">
          <kbd className="hidden rounded-chip border border-gt-line px-2 py-1 font-mono text-[10px] text-gt-dim sm:block">
            ⌘K
          </kbd>
          <Link
            to="/console"
            className="rounded-panel border border-gt-line px-5 py-2.5 font-mono text-[10px] font-medium uppercase tracking-label text-gt-mist transition-colors duration-micro hover:border-gt-line-glow hover:text-gt-cyan"
          >
            ENTER SYSTEM
          </Link>
        </div>
      </header>

      {/* scroll narrative */}
      <main className="relative z-[2]">
        <HeroSection booted={booted} />
        <ThesisSection />
        <SpectrumSection />
        <EngineSection />
        <ProofSection />
        <OrbitSection />
        <FinaleSection />
        <Footer />
      </main>
    </div>
  );
}
