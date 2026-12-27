import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide transition-colors',
  {
    variants: {
      variant: {
        neon: 'border-[#A3E635]/30 bg-[#A3E635]/10 text-[#BEF264]',
        subtle: 'border-white/10 bg-white/[0.04] text-zinc-300',
        warning: 'border-amber-400/30 bg-amber-400/10 text-amber-300',
        danger: 'border-red-400/30 bg-red-500/10 text-red-300',
      },
    },
    defaultVariants: {
      variant: 'neon',
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
