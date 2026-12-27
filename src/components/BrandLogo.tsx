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
  const iconDim = size === 'lg' ? 'w-11 h-11' : size === 'sm' ? 'w-8 h-8' : 'w-9 h-9';
  const titleSize =
    size === 'lg'
      ? 'text-xl tracking-[0.12em]'
      : size === 'sm'
        ? 'text-[13px] tracking-[0.1em]'
        : 'text-[15px] tracking-[0.1em]';

  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none shrink-0', className)}>
      <span
        className={cn(
          'relative rounded-xl bg-[#0B1020] border border-[#1C2B45] flex items-center justify-center shadow-[0_0_20px_-6px_rgba(0,102,255,0.45)] overflow-hidden shrink-0',
          iconDim,
        )}
      >
        <svg viewBox="0 0 40 40" fill="none" className="w-[70%] h-[70%]" aria-hidden="true">
          <path
            d="M20 3L34.72 11.5V28.5L20 37L5.28 28.5V11.5L20 3Z"
            stroke="#00A3FF"
            strokeWidth="2"
            strokeLinejoin="round"
            fill="rgba(0, 102, 255, 0.14)"
          />
          <path
            d="M11.5 25.5V14.5L17.25 20.75L23 14.5V25.5"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M27.5 14.5V25.5M24.5 19.5H30"
            stroke="#00A3FF"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <div className="leading-none">
        <span
          className={cn(
            'font-display font-bold text-zinc-900 dark:text-white whitespace-nowrap',
            titleSize,
          )}
        >
          MAX <span className="text-[#0066FF] dark:text-[#00A3FF]">FITNESS</span>
        </span>
        {showSubtitle && (
          <p className="text-[9.5px] font-medium uppercase tracking-[0.2em] text-zinc-500 dark:text-[#A7B2C5] mt-1">
            Performance Platform
          </p>
        )}
      </div>
    </div>
  );
}
