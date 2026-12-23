"use client";

import * as React from "react";
import { Loader2, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import {
  Modal,
  ModalContent,
  ModalDescription,
  ModalTitle,
} from "@/components/ui/modal";
import type { EventSummary } from "@/lib/types";

export function EditEventModal({
  event,
  open,
  onOpenChange,
  onUpdated,
}: {
  event: EventSummary;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdated: (updated: EventSummary) => void;
}) {
  const [title, setTitle] = React.useState(event.title);
  const [description, setDescription] = React.useState(event.description ?? "");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setTitle(event.title);
      setDescription(event.description ?? "");
      setError(null);
      setSubmitting(false);
    }
  }, [open, event.title, event.description]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 2) {
      setError("Event name must be at least 2 characters.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(
        `/api/events/${encodeURIComponent(event.slug)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: trimmedTitle,
            description: description.trim() || undefined,
          }),
        }
      );

      const data = await res.json();
      if (!res.ok) {
        setError(data?.error ?? "Could not update event details.");
        setSubmitting(false);
        return;
      }

      onUpdated(data.event);
      onOpenChange(false);
    } catch {
      setError("Network error. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <ModalContent className="max-w-md">
        <ModalTitle className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-brutal-sky">
            <Pencil className="h-4 w-4 text-ink" strokeWidth={2.5} />
          </span>
          <span>Edit event details</span>
        </ModalTitle>
        <ModalDescription>
          Update the event name or short note for everyone.
        </ModalDescription>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <Label htmlFor="edit-event-title">Event name</Label>
              <span className="text-xs font-semibold text-ink-muted">
                {title.length}/60
              </span>
            </div>
            <Input
              id="edit-event-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={60}
              required
              autoComplete="off"
            />
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-2">
              <Label htmlFor="edit-event-note">
                Short note{" "}
                <span className="font-medium text-ink-muted">(optional)</span>
              </Label>
              <span className="text-xs font-semibold text-ink-muted">
                {description.length}/140
              </span>
            </div>
            <Textarea
              id="edit-event-note"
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
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.75} />
                  Saving...
                </>
              ) : (
                "Save Changes"
              )}
            </Button>
          </div>
        </form>
      </ModalContent>
    </Modal>
  );
}
