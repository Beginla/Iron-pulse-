import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#39FF14]/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#050706] disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] cursor-pointer',
  {
    variants: {
      variant: {
        default:
          'bg-[#39FF14] text-[#050706] hover:bg-[#B4FF00] shadow-[0_0_24px_rgba(57,255,20,0.22)] hover:shadow-[0_0_32px_rgba(180,255,0,0.35)]',
        secondary:
          'bg-[#111815] text-[#F2F7F3] border border-white/12 hover:border-[#39FF14]/50 hover:bg-[#16201B]',
        outline:
          'border border-[#39FF14]/40 bg-transparent text-[#39FF14] hover:bg-[#39FF14]/10 hover:border-[#39FF14]',
        ghost:
          'text-zinc-300 hover:text-[#F2F7F3] hover:bg-white/6',
        destructive:
          'bg-red-600/90 text-white hover:bg-red-500 border border-red-400/20',
      },
      size: {
        default: 'h-10 px-5',
        sm: 'h-9 px-3.5 text-xs',
        lg: 'h-12 px-7 text-sm',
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
