"use client";

import * as React from "react";
import { Check, AlertCircle, Info } from "lucide-react";
import { cn } from "@/lib/utils";

type ToastTone = "success" | "error" | "info";

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastContextValue {
  toast: (message: string, tone?: ToastTone) => void;
}

const ToastContext = React.createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [active, setActive] = React.useState<ToastItem | null>(null);
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const nextIdRef = React.useRef(1);

  const toast = React.useCallback((message: string, tone: ToastTone = "success") => {
    if (timerRef.current) clearTimeout(timerRef.current);
    const id = nextIdRef.current++;
    setActive({ id, message, tone });
    timerRef.current = setTimeout(() => {
      setActive((current) => (current?.id === id ? null : current));
    }, 2600);
  }, []);

  React.useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      {active && (
        <div
          key={active.id}
          role="status"
          aria-live="polite"
          className={cn(
            "fixed bottom-5 left-1/2 z-[100] flex max-w-[calc(100vw-2rem)] items-center gap-2 rounded-xl border-[3px] border-ink px-4 py-3 font-display text-sm font-bold text-ink shadow-[4px_4px_0px_0px_#111111] animate-brutal-pop",
            active.tone === "success" && "bg-brutal-mint",
            active.tone === "error" && "bg-brutal-coral",
            active.tone === "info" && "bg-brutal-yellow"
          )}
        >
          {active.tone === "success" && (
            <Check className="h-4 w-4 shrink-0" strokeWidth={3} />
          )}
          {active.tone === "error" && (
            <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={2.75} />
          )}
          {active.tone === "info" && (
            <Info className="h-4 w-4 shrink-0" strokeWidth={2.75} />
          )}
          <span className="truncate">{active.message}</span>
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = React.useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return ctx;
}
