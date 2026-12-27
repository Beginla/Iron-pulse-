import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A3FF]/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#05070D] disabled:pointer-events-none disabled:opacity-50 active:scale-[0.99] cursor-pointer',
  {
    variants: {
      variant: {
        default:
          'bg-[#0066FF] text-white hover:bg-[#168BFF] shadow-[0_8px_24px_-8px_rgba(0,102,255,0.55)]',
        secondary:
          'bg-[#10182A] text-white border border-[#1C2B45] hover:border-[#00A3FF]/50 hover:bg-[#142038]',
        outline:
          'border border-[#1C2B45] bg-transparent text-[#FFFFFF] hover:bg-[#10182A]/70 hover:border-[#168BFF]/55',
        ghost:
          'text-[#A7B2C5] hover:text-white hover:bg-[#10182A]/70',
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
