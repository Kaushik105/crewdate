import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type = "text", ...props }, ref) => (
  <input
    ref={ref}
    type={type}
    className={cn(
      "w-full min-h-[46px] rounded-lg border-2 border-ink bg-surface px-3.5 py-2.5 text-base font-semibold text-ink placeholder:text-ink-muted/65 placeholder:font-medium shadow-[2px_2px_0px_0px_#111111] transition-shadow focus:outline-none focus:shadow-[3px_3px_0px_0px_#111111] focus:bg-[#fffef9] disabled:opacity-55 disabled:cursor-not-allowed",
      className
    )}
    {...props}
  />
));
Input.displayName = "Input";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "w-full min-h-[84px] rounded-lg border-2 border-ink bg-surface px-3.5 py-2.5 text-base font-semibold text-ink placeholder:text-ink-muted/65 placeholder:font-medium shadow-[2px_2px_0px_0px_#111111] transition-shadow focus:outline-none focus:shadow-[3px_3px_0px_0px_#111111] focus:bg-[#fffef9] resize-y disabled:opacity-55 disabled:cursor-not-allowed",
      className
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";

export function Label({
  className,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn(
        "block font-display text-sm font-bold tracking-tight text-ink mb-1.5",
        className
      )}
      {...props}
    />
  );
}
