import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A3E635]/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#070908] disabled:pointer-events-none disabled:opacity-50 active:scale-[0.99] cursor-pointer',
  {
    variants: {
      variant: {
        default:
          'bg-[#A3E635] text-[#070908] hover:bg-[#BEF264] shadow-sm',
        secondary:
          'bg-[#131816] text-zinc-100 border border-white/12 hover:border-white/25 hover:bg-[#1A211E]',
        outline:
          'border border-white/15 bg-transparent text-zinc-200 hover:bg-white/6 hover:border-white/30',
        ghost:
          'text-zinc-300 hover:text-white hover:bg-white/6',
        destructive:
          'bg-red-600/90 text-white hover:bg-red-500 border border-red-400/20',
      },
      size: {
        default: 'h-10 px-4.5',
        sm: 'h-9 px-3.5 text-xs',
        lg: 'h-11 px-6 text-sm',
        icon: 'h-9 w-9 p-0',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  ),
);
Button.displayName = 'Button';

export { buttonVariants };
