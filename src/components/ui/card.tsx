import * as React from "react";
import { cn } from "@/lib/utils";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  accent?: "white" | "yellow" | "mint" | "lavender" | "sky" | "coral" | "cream";
  compact?: boolean;
}

const accentStyles: Record<NonNullable<CardProps["accent"]>, string> = {
  white: "bg-surface",
  yellow: "bg-brutal-yellow",
  mint: "bg-brutal-mint",
  lavender: "bg-brutal-lavender",
  sky: "bg-brutal-sky",
  coral: "bg-brutal-coral",
  cream: "bg-brutal-cream",
};

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, accent = "white", compact = false, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        compact ? "brutal-card-sm" : "brutal-card",
        accentStyles[accent],
        "text-ink",
        className
      )}
      {...props}
    />
  )
);
Card.displayName = "Card";
