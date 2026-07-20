/**
 * smooth-scroll — shared Lenis instance bus for the home page (design.md §5.3).
 * Home registers its Lenis instance here so any section can smooth-scrollTo.
 */
import type Lenis from 'lenis';

export const scrollBus: { lenis: Lenis | null } = { lenis: null };

export function scrollToTarget(target: string | HTMLElement) {
  if (scrollBus.lenis) {
    scrollBus.lenis.scrollTo(target, { duration: 1.6 });
  } else if (typeof target === 'string') {
    document.querySelector(target)?.scrollIntoView({ behavior: 'smooth' });
  } else {
    target.scrollIntoView({ behavior: 'smooth' });
  }
}
