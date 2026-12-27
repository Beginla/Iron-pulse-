import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { BrandLogo } from '../BrandLogo';

export function LoadingScreen({ onComplete }: { onComplete?: () => void }) {
  const [hidden, setHidden] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLDivElement>(null);

  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setHidden(true);
      onCompleteRef.current?.();
      return;
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: () => {
          setHidden(true);
          onCompleteRef.current?.();
        },
      });

      tl.fromTo(
        logoRef.current,
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' },
      )
        .fromTo(
          barRef.current,
          { scaleX: 0 },
          { scaleX: 1, duration: 0.38, ease: 'power2.inOut', transformOrigin: 'left center' },
          '-=0.12',
        )
        .to(overlayRef.current, {
          opacity: 0,
          duration: 0.25,
          ease: 'power2.in',
        });
    }, overlayRef);

    return () => ctx.revert();
  }, []);

  if (hidden) return null;

  return (
    <div
      ref={overlayRef}
      aria-hidden="true"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#05070D] text-white pointer-events-none"
    >
      <div ref={logoRef} className="relative flex flex-col items-center gap-4">
        <BrandLogo size="lg" />
        <div className="w-44 h-[2px] rounded-full bg-[#1C2B45] overflow-hidden">
          <div
            ref={barRef}
            className="h-full w-full bg-gradient-to-r from-[#0066FF] via-[#168BFF] to-[#00A3FF]"
          />
        </div>
      </div>
    </div>
  );
}
