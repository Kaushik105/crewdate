import * as React from "react";
import { cn } from "@/lib/utils";

export type BadgeVariant =
  | "white"
  | "yellow"
  | "mint"
  | "lavender"
  | "sky"
  | "coral"
  | "ink"
  | "muted";

const badgeVariants: Record<BadgeVariant, string> = {
  white: "bg-surface text-ink border-ink",
  yellow: "bg-brutal-yellow text-ink border-ink",
  mint: "bg-brutal-mint text-ink border-ink",
  lavender: "bg-brutal-lavender text-ink border-ink",
  sky: "bg-brutal-sky text-ink border-ink",
  coral: "bg-brutal-coral text-ink border-ink",
  ink: "bg-ink text-surface border-ink",
  muted: "bg-brutal-cream text-ink-muted border-ink/70",
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({
  className,
  variant = "white",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border-2 px-2.5 py-1 text-xs font-bold leading-none whitespace-nowrap",
        badgeVariants[variant],
        className
      )}
      {...props}
    />
  );
}
