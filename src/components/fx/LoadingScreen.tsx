import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { BrandLogo } from '../BrandLogo';

export function LoadingScreen({ onComplete }: { onComplete?: () => void }) {
  const [hidden, setHidden] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setHidden(true);
      onComplete?.();
      return;
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: () => {
          setHidden(true);
          onComplete?.();
        },
      });

      tl.fromTo(
        logoRef.current,
        { opacity: 0, y: 18, scale: 0.94 },
        { opacity: 1, y: 0, scale: 1, duration: 0.45, ease: 'power3.out' },
      )
        .fromTo(
          barRef.current,
          { scaleX: 0 },
          { scaleX: 1, duration: 0.55, ease: 'power2.inOut', transformOrigin: 'left center' },
          '-=0.18',
        )
        .to(overlayRef.current, {
          opacity: 0,
          duration: 0.35,
          ease: 'power2.in',
        });
    }, overlayRef);

    return () => ctx.revert();
  }, [onComplete]);

  if (hidden) return null;

  return (
    <div
      ref={overlayRef}
      aria-hidden="true"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#040705] text-[#F2F7F3] pointer-events-none"
    >
      <div className="bg-cyber-grid absolute inset-0 opacity-45" />
      <div className="bg-radial-neon absolute inset-0" />
      <div ref={logoRef} className="relative flex flex-col items-center gap-5">
        <BrandLogo size="lg" showSubtitle />
        <div className="w-56 h-[3px] rounded-full bg-white/10 overflow-hidden">
          <div
            ref={barRef}
            className="h-full w-full bg-gradient-to-r from-[#39FF14] via-[#B4FF00] to-[#00F0FF] shadow-[0_0_14px_rgba(57,255,20,0.85)]"
          />
        </div>
        <p className="text-[10px] font-mono uppercase tracking-[0.28em] text-[#00F0FF]/80">
          Syncing Neural Training Grid
        </p>
      </div>
    </div>
  );
}
