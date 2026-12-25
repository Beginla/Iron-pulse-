import { cn } from '../lib/utils';

export function BrandLogo({
  size = 'md',
  showSubtitle = false,
  className,
}: {
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
  className?: string;
}) {
  const iconDim = size === 'lg' ? 'w-12 h-12' : size === 'sm' ? 'w-8 h-8' : 'w-9 h-9';
  const titleSize =
    size === 'lg' ? 'text-2xl tracking-[0.14em]' : size === 'sm' ? 'text-sm tracking-[0.1em]' : 'text-lg tracking-[0.1em]';

  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none shrink-0', className)}>
      <span
        className={cn(
          'relative rounded-xl bg-[#0A110E] border border-[#39FF14]/45 flex items-center justify-center shadow-[0_0_22px_rgba(57,255,20,0.24)] overflow-hidden shrink-0',
          iconDim,
        )}
      >
        <svg viewBox="0 0 40 40" fill="none" className="w-[74%] h-[74%]" aria-hidden="true">
          <defs>
            <linearGradient id="mf-hex-grad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#39FF14" />
              <stop offset="60%" stopColor="#B4FF00" />
              <stop offset="100%" stopColor="#00F0FF" />
            </linearGradient>
          </defs>
          <path
            d="M20 2.5L35 11.16V28.48L20 37.14L5 28.48V11.16L20 2.5Z"
            stroke="url(#mf-hex-grad)"
            strokeWidth="2.2"
            strokeLinejoin="round"
            fill="rgba(57,255,20,0.08)"
          />
          <path
            d="M11 26V14L17 20.5L23 14V26"
            stroke="#39FF14"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M25.5 20H30M27.5 14V26"
            stroke="#00F0FF"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <div className="leading-none">
        <span className={cn('font-display font-bold text-zinc-900 dark:text-white whitespace-nowrap', titleSize)}>
          MAX <span className="gradient-text-volt">FITNESS</span>
        </span>
        {showSubtitle && (
          <p className="font-mono text-[9px] uppercase tracking-[0.26em] text-zinc-500 dark:text-zinc-400 mt-1">
            Performance OS
          </p>
        )}
      </div>
    </div>
  );
}
