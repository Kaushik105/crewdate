"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Lightbulb, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import {
  Modal,
  ModalContent,
  ModalDescription,
  ModalTitle,
} from "@/components/ui/modal";

const SHORT_NOTE_EXAMPLES = [
  {
    tag: "Match",
    text: "School ground · anytime between Dec 22–30",
  },
  {
    tag: "Turf",
    text: "Turf near City Park · evening game, bring boots",
  },
  {
    tag: "Dinner",
    text: "Dinner + bowling at the mall, probably after 7 PM",
  },
  {
    tag: "Trip",
    text: "Weekend road trip · leave Saturday morning",
  },
  {
    tag: "Casual",
    text: "Morning chai & catch-up · any day that works for most",
  },
] as const;

export function hostClaimStorageKey(slug: string): string {
  return `cd_host_claim_${slug}`;
}

export function CreateEventForm() {
  const router = useRouter();
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [examplesOpen, setExamplesOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 2) {
      setError("Give your event a name (at least 2 characters).");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: trimmedTitle,
          description: description.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data?.error ?? "Could not create event. Please try again.");
        setSubmitting(false);
        return;
      }

      // Store one-time host claim link in sessionStorage so the host banner can offer it
      // without ever returning adminTokenHash or raw admin token in GET/RSC responses.
      try {
        if (data.hostClaimPath && data.slug) {
          window.sessionStorage.setItem(
            hostClaimStorageKey(data.slug),
            data.hostClaimPath
          );
        }
      } catch {
        // Ignore storage failures in restricted webviews
      }

      router.push(`/e/${data.slug}`);
    } catch {
      setError("Network hiccup. Check your connection and try again.");
      setSubmitting(false);
    }
  }

  return (
    <Card className="p-5 sm:p-7">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-ink">
            Start a new plan
          </h2>
          <p className="mt-1 text-sm font-medium text-ink-muted">
            Share one link in your group chat. No login needed.
          </p>
        </div>
        <span
          aria-hidden="true"
          className="hidden sm:inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-brutal-mint shadow-[2px_2px_0px_0px_#111111]"
        >
          <Sparkles className="h-5 w-5 text-ink" strokeWidth={2.5} />
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <Label htmlFor="event-title">Event name</Label>
            <span className="text-xs font-semibold text-ink-muted">
              {title.length}/60
            </span>
          </div>
          <Input
            id="event-title"
            name="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Winter Break Match"
            maxLength={60}
            required
            autoComplete="off"
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-2">
              <Label htmlFor="event-note" className="mb-0">
                Short note{" "}
                <span className="font-medium text-ink-muted">(optional)</span>
              </Label>
              <button
                type="button"
                onClick={() => setExamplesOpen(true)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-ink-muted underline decoration-ink/40 underline-offset-2 hover:text-ink hover:decoration-ink cursor-pointer"
              >
                Examples
              </button>
            </div>
            <span className="text-xs font-semibold text-ink-muted">
              {description.length}/140
            </span>
          </div>
          <Textarea
            id="event-note"
            name="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Meet at school ground"
            maxLength={140}
            rows={2}
            className="min-h-[68px]"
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

        <Button
          type="submit"
          size="lg"
          className="w-full"
          disabled={submitting}
        >
          {submitting ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" strokeWidth={2.75} />
              Creating link...
            </>
          ) : (
            <>
              Create Event
              <ArrowRight className="h-5 w-5" strokeWidth={2.75} />
            </>
          )}
        </Button>
      </form>

      <Modal open={examplesOpen} onOpenChange={setExamplesOpen}>
        <ModalContent className="max-w-md">
          <ModalTitle className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-brutal-yellow">
              <Lightbulb className="h-4 w-4 text-ink" strokeWidth={2.5} />
            </span>
            <span>Short note examples</span>
          </ModalTitle>
          <ModalDescription>
            Tap any example to use it, or write your own.
          </ModalDescription>
          <ul className="mt-4 space-y-2">
            {SHORT_NOTE_EXAMPLES.map((example) => (
              <li key={example.tag}>
                <button
                  type="button"
                  onClick={() => {
                    setDescription(example.text);
                    setExamplesOpen(false);
                  }}
                  className="w-full rounded-lg border-2 border-ink bg-surface px-3.5 py-2.5 text-left transition-colors hover:bg-brutal-cream brutal-press cursor-pointer"
                >
                  <span className="font-display text-[11px] font-bold uppercase tracking-wide text-ink-muted">
                    {example.tag}
                  </span>
                  <p className="mt-0.5 text-sm font-semibold leading-snug text-ink">
                    {example.text}
                  </p>
                </button>
              </li>
            ))}
          </ul>
        </ModalContent>
      </Modal>
    </Card>
  );
}
