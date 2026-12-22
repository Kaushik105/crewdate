"use client";

import * as React from "react";
import { KeyRound, Loader2, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import {
  Modal,
  ModalContent,
  ModalDescription,
  ModalTitle,
} from "@/components/ui/modal";
import type { SanitizedParticipant } from "@/lib/types";

export interface UnlockTarget {
  id: string;
  name: string;
  hasPin: boolean;
}

export function PinUnlockModal({
  slug,
  target,
  open,
  onOpenChange,
  onUnlocked,
}: {
  slug: string;
  target: UnlockTarget | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUnlocked: (participant: SanitizedParticipant) => void;
}) {
  const [pin, setPin] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [lockedUntil, setLockedUntil] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setPin("");
      setError(null);
      setLockedUntil(null);
      setSubmitting(false);
    }
  }, [open, target?.id]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!target || !target.hasPin) return;

    const cleaned = pin.trim();
    if (!/^\d{4}$/.test(cleaned)) {
      setError("Enter the exact 4-digit PIN.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/events/${encodeURIComponent(slug)}/availability/${encodeURIComponent(
          target.id
        )}/unlock`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pin: cleaned }),
        }
      );

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 429 && data.lockedUntil) {
          setLockedUntil(data.lockedUntil);
        }
        setError(data?.error ?? "Could not unlock entry.");
        setSubmitting(false);
        return;
      }

      onUnlocked(data.participant);
      onOpenChange(false);
    } catch {
      setError("Network error. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <ModalContent>
        <ModalTitle className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-brutal-yellow">
            <KeyRound className="h-4 w-4 text-ink" strokeWidth={2.75} />
          </span>
          <span>
            {target?.hasPin ? `Unlock ${target.name}` : "Entry locked to device"}
          </span>
        </ModalTitle>

        {target?.hasPin ? (
          <>
            <ModalDescription>
              Enter the 4-digit PIN you set for <strong>{target.name}</strong> to
              edit from this browser.
            </ModalDescription>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <Label htmlFor="unlock-pin-input">4-digit PIN</Label>
                <Input
                  id="unlock-pin-input"
                  type="password"
                  inputMode="numeric"
                  pattern="\d{4}"
                  maxLength={4}
                  autoFocus
                  value={pin}
                  onChange={(e) =>
                    setPin(e.target.value.replace(/\D/g, "").slice(0, 4))
                  }
                  placeholder="••••"
                  className="text-center font-display text-2xl tracking-[0.5em]"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-lg border-2 border-ink bg-brutal-coral/35 px-3.5 py-2.5 text-sm font-bold text-ink"
                >
                  {error}
                </div>
              )}

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  className="flex-1"
                  onClick={() => onOpenChange(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  className="flex-1"
                  disabled={submitting || pin.length !== 4 || Boolean(lockedUntil)}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.75} />
                      Checking...
                    </>
                  ) : (
                    "Unlock Entry"
                  )}
                </Button>
              </div>
            </form>
          </>
        ) : (
          <div className="mt-3 space-y-4">
            <div className="flex items-start gap-2.5 rounded-xl border-2 border-ink bg-brutal-cream p-3.5">
              <Lock
                className="mt-0.5 h-5 w-5 shrink-0 text-ink"
                strokeWidth={2.5}
              />
              <p className="text-sm font-medium leading-relaxed text-ink">
                This entry is locked to the device that created it. Open the link
                on your original browser or ask the host to remove it.
              </p>
            </div>
            <Button
              variant="primary"
              className="w-full"
              onClick={() => onOpenChange(false)}
            >
              Got it
            </Button>
          </div>
        )}
      </ModalContent>
    </Modal>
  );
}
