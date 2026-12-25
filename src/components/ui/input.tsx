import * as React from 'react';
import { cn } from '../../lib/utils';

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type = 'text', ...props }, ref) => (
    <input
      ref={ref}
      type={type}
      className={cn(
        'flex h-10 w-full rounded-xl border border-white/12 bg-[#070B09] px-3.5 py-2 text-sm text-[#F2F7F3] placeholder:text-zinc-500 transition-colors focus-visible:outline-none focus-visible:border-[#39FF14]/70 focus-visible:ring-2 focus-visible:ring-[#39FF14]/25 disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = 'Input';
