import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide transition-colors',
  {
    variants: {
      variant: {
        neon: 'border-[#00A3FF]/35 bg-[#0066FF]/15 text-[#7CC4FF]',
        subtle: 'border-[#1C2B45] bg-[#10182A]/80 text-[#A7B2C5]',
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
