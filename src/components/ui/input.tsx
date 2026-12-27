import * as React from 'react';
import { cn } from '../../lib/utils';

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type = 'text', ...props }, ref) => (
    <input
      ref={ref}
      type={type}
      className={cn(
        'flex h-10 w-full rounded-lg border border-[#1C2B45] bg-[#0B1020] px-3.5 py-2 text-sm text-white placeholder:text-[#A7B2C5]/60 transition-colors focus-visible:outline-none focus-visible:border-[#00A3FF] focus-visible:ring-2 focus-visible:ring-[#0066FF]/30 disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = 'Input';
