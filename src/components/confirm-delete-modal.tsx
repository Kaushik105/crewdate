"use client";

import * as React from "react";
import { AlertTriangle, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Modal,
  ModalContent,
  ModalDescription,
  ModalTitle,
} from "@/components/ui/modal";
import { formatCompressedRanges } from "@/lib/dates";
import type { SanitizedParticipant } from "@/lib/types";

export function ConfirmDeleteModal({
  target,
  isSelf,
  deleting,
  onOpenChange,
  onConfirm,
}: {
  target: SanitizedParticipant | null;
  isSelf: boolean;
  deleting: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}) {
  if (!target) return null;

  return (
    <Modal open={true} onOpenChange={(open) => !deleting && onOpenChange(open)}>
      <ModalContent className="max-w-sm">
        <ModalTitle className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-brutal-coral">
            <AlertTriangle className="h-4 w-4 text-ink" strokeWidth={2.75} />
          </span>
          <span>
            {isSelf ? "Remove your dates?" : `Remove ${target.name}?`}
          </span>
        </ModalTitle>

        <ModalDescription>
          {isSelf
            ? "Your saved availability will be removed from this event. This can't be undone."
            : `This will remove ${target.name}'s dates from the event and recalculate everyone's overlap. This can't be undone.`}
        </ModalDescription>

        <div className="mt-3 rounded-lg border-2 border-ink bg-brutal-cream px-3 py-2">
          <p className="font-display text-sm font-bold text-ink">
            {target.name}
          </p>
          <p className="text-xs font-semibold text-ink-muted">
            {formatCompressedRanges(target.dates, 3)}
          </p>
        </div>

        <div className="mt-5 flex gap-2">
          <Button
            type="button"
            variant="secondary"
            className="flex-1"
            disabled={deleting}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="coral"
            className="flex-1"
            disabled={deleting}
            onClick={onConfirm}
          >
            {deleting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.75} />
                Removing...
              </>
            ) : (
              <>
                <Trash2 className="h-4 w-4" strokeWidth={2.5} />
                Remove
              </>
            )}
          </Button>
        </div>
      </ModalContent>
    </Modal>
  );
}
