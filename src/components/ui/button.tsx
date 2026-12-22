import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cn } from "@/lib/utils";

export type ButtonVariant =
  | "primary"
  | "mint"
  | "lavender"
  | "sky"
  | "coral"
  | "secondary"
  | "ink"
  | "ghost";

export type ButtonSize = "sm" | "md" | "lg" | "icon";

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    "bg-brutal-yellow text-ink border-[3px] border-ink shadow-[3px_3px_0px_0px_#111111] brutal-btn-lift brutal-press",
  mint:
    "bg-brutal-mint text-ink border-[3px] border-ink shadow-[3px_3px_0px_0px_#111111] brutal-btn-lift brutal-press",
  lavender:
    "bg-brutal-lavender text-ink border-[3px] border-ink shadow-[3px_3px_0px_0px_#111111] brutal-btn-lift brutal-press",
  sky:
    "bg-brutal-sky text-ink border-[3px] border-ink shadow-[3px_3px_0px_0px_#111111] brutal-btn-lift brutal-press",
  coral:
    "bg-brutal-coral text-ink border-[3px] border-ink shadow-[3px_3px_0px_0px_#111111] brutal-btn-lift brutal-press",
  secondary:
    "bg-surface text-ink border-[3px] border-ink shadow-[3px_3px_0px_0px_#111111] brutal-btn-lift brutal-press hover:bg-brutal-cream",
  ink:
    "bg-ink text-surface border-[3px] border-ink shadow-[3px_3px_0px_0px_#ffe500] brutal-btn-lift brutal-press",
  ghost:
    "bg-transparent text-ink border-2 border-transparent hover:bg-brutal-cream hover:border-ink",
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: "min-h-[40px] px-3.5 py-2 text-sm rounded-lg gap-1.5",
  md: "min-h-[46px] px-5 py-2.5 text-sm sm:text-base rounded-lg gap-2",
  lg: "min-h-[52px] px-6 py-3 text-base rounded-lg gap-2.5",
  icon: "h-11 w-11 rounded-lg p-0 shrink-0",
};

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      asChild = false,
      type = "button",
      ...props
    },
    ref
  ) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        type={asChild ? undefined : type}
        className={cn(
          "inline-flex items-center justify-center font-display font-bold tracking-tight whitespace-nowrap select-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none disabled:transform-none",
          variantStyles[variant],
          sizeStyles[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
