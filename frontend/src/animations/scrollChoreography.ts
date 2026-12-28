import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function initSectionReveals(root: HTMLElement, reducedMotion: boolean): () => void {
  if (reducedMotion) {
    return () => {};
  }

  const ctx = gsap.context(() => {
    const targets = gsap.utils.toArray<HTMLElement>('[data-bc-reveal]');
    targets.forEach((el) => {
      gsap.fromTo(
        el,
        { opacity: 0, y: 34 },
        {
          opacity: 1,
          y: 0,
          duration: 0.85,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 86%',
            once: true,
          },
        }
      );
    });
  }, root);

  return () => ctx.revert();
}

export { gsap, ScrollTrigger };
