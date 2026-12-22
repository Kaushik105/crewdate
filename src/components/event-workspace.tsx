"use client";

import * as React from "react";
import { KeyRound, Lock, ShieldCheck, Users } from "lucide-react";
import { AllDatesAndRoster } from "@/components/all-dates-and-roster";
import {
  AvailabilityForm,
  type DuplicateConflict,
} from "@/components/availability-form";
import { BrandMark } from "@/components/brand-mark";
import { Footer } from "@/components/footer";
import { HostBanner } from "@/components/host-banner";
import {
  PinUnlockModal,
  type UnlockTarget,
} from "@/components/pin-unlock-modal";
import { SpanDetailDrawer } from "@/components/span-detail-drawer";
import { TopDatesGrid } from "@/components/top-dates-grid";
import { Badge } from "@/components/ui/badge";
import {
  Modal,
  ModalContent,
  ModalDescription,
  ModalTitle,
} from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { WhatsAppCopyButton } from "@/components/whatsapp-copy-button";
import { formatCompressedRanges } from "@/lib/dates";
import { computeOverlapSpans, type OverlapSpan } from "@/lib/overlap";
import type { EventPayload, SanitizedParticipant } from "@/lib/types";

export function EventWorkspace({
  initialData,
  invalidHostParam,
}: {
  initialData: EventPayload;
  invalidHostParam: boolean;
}) {
  const { toast } = useToast();
  const [data, setData] = React.useState<EventPayload>(initialData);
  const [editing, setEditing] = React.useState(false);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const [selectedSpan, setSelectedSpan] = React.useState<{
    span: OverlapSpan;
    rank: number;
  } | null>(null);
  const [unlockTarget, setUnlockTarget] = React.useState<UnlockTarget | null>(
    null
  );
  const [unlockOpen, setUnlockOpen] = React.useState(false);
  const [pickerOpen, setPickerOpen] = React.useState(false);

  const myParticipant = React.useMemo(() => {
    if (!data.viewer.myParticipantId) return null;
    return (
      data.participants.find((p) => p.id === data.viewer.myParticipantId) ??
      null
    );
  }, [data.participants, data.viewer.myParticipantId]);

  const refreshEvent = React.useCallback(async () => {
    try {
      const res = await fetch(
        `/api/events/${encodeURIComponent(data.event.slug)}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const fresh: EventPayload = await res.json();
        setData(fresh);
      }
    } catch {
      // Keep local state if background refresh briefly fails
    }
  }, [data.event.slug]);

  function applyLocalParticipants(
    nextParticipants: SanitizedParticipant[],
    nextMyParticipantId: string | null
  ) {
    const spans = computeOverlapSpans(nextParticipants);
    setData((prev) => ({
      ...prev,
      participants: nextParticipants,
      spans,
      totalParticipants: nextParticipants.length,
      viewer: {
        ...prev.viewer,
        myParticipantId: nextMyParticipantId,
      },
    }));
  }

  function handleSaved(participant: SanitizedParticipant, isUpdate: boolean) {
    const exists = data.participants.some((p) => p.id === participant.id);
    const nextParticipants = exists
      ? data.participants.map((p) =>
          p.id === participant.id ? participant : p
        )
      : [...data.participants, participant];
    applyLocalParticipants(nextParticipants, participant.id);
    toast(
      isUpdate ? "Dates updated!" : `Locked in as ${participant.name}!`,
      "success"
    );
    void refreshEvent();
  }

  function handleDeletedLocal(deletedId: string) {
    const nextParticipants = data.participants.filter(
      (p) => p.id !== deletedId
    );
    const nextMyId =
      data.viewer.myParticipantId === deletedId
        ? null
        : data.viewer.myParticipantId;
    applyLocalParticipants(nextParticipants, nextMyId);
    toast("Entry removed.", "info");
    void refreshEvent();
  }

  async function handleDeleteParticipant(participant: SanitizedParticipant) {
    setDeletingId(participant.id);
    try {
      const res = await fetch(
        `/api/events/${encodeURIComponent(
          data.event.slug
        )}/availability/${encodeURIComponent(participant.id)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        toast(body?.error ?? "Could not delete entry.", "error");
        return;
      }
      handleDeletedLocal(participant.id);
    } catch {
      toast("Network error while deleting.", "error");
    } finally {
      setDeletingId(null);
    }
  }

  function openUnlock(target: UnlockTarget) {
    setUnlockTarget(target);
    setUnlockOpen(true);
  }

  function handleConflict(conflict: DuplicateConflict) {
    openUnlock(conflict);
  }

  function handleUnlocked(participant: SanitizedParticipant) {
    const exists = data.participants.some((p) => p.id === participant.id);
    const nextParticipants = exists
      ? data.participants.map((p) =>
          p.id === participant.id ? participant : p
        )
      : [...data.participants, participant];
    applyLocalParticipants(nextParticipants, participant.id);
    setEditing(true);
    toast(`Unlocked ${participant.name}!`, "success");
    void refreshEvent();
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-4 pb-28 pt-5 sm:px-6 sm:pb-14 sm:pt-8">
      <header className="mb-5 flex items-center justify-between gap-2">
        <BrandMark />
        <div className="flex items-center gap-2">
          {data.viewer.isHost && (
            <Badge variant="sky">
              <ShieldCheck className="h-3.5 w-3.5" strokeWidth={2.5} />
              Host
            </Badge>
          )}
          <Badge variant="white">
            <Users className="h-3.5 w-3.5" strokeWidth={2.5} />
            {data.totalParticipants}
          </Badge>
        </div>
      </header>

      <div className="mb-5">
        <h1 className="font-display text-3xl sm:text-4xl font-bold leading-[1.08] tracking-tight text-ink break-words">
          {data.event.title}
        </h1>
        {data.event.description && (
          <p className="mt-2 text-base font-medium leading-relaxed text-ink-muted break-words">
            {data.event.description}
          </p>
        )}
      </div>

      <HostBanner
        slug={data.event.slug}
        title={data.event.title}
        description={data.event.description}
        isHost={data.viewer.isHost}
        invalidHostParam={invalidHostParam}
      />

      <div className="space-y-6">
        <AvailabilityForm
          slug={data.event.slug}
          participants={data.participants}
          myParticipant={myParticipant}
          editing={editing}
          onEditingChange={setEditing}
          onSaved={handleSaved}
          onDeleted={handleDeletedLocal}
          onConflict={handleConflict}
          onOpenExistingPicker={() => setPickerOpen(true)}
        />

        <TopDatesGrid
          spans={data.spans}
          totalParticipants={data.totalParticipants}
          onSelectSpan={(span, rank) => setSelectedSpan({ span, rank })}
        />

        <div className="hidden sm:block">
          <WhatsAppCopyButton
            slug={data.event.slug}
            title={data.event.title}
            spans={data.spans}
            participants={data.participants}
          />
        </div>

        <AllDatesAndRoster
          spans={data.spans}
          participants={data.participants}
          isHost={data.viewer.isHost}
          myParticipantId={data.viewer.myParticipantId}
          deletingId={deletingId}
          onSelectSpan={(span, rank) => setSelectedSpan({ span, rank })}
          onDeleteParticipant={handleDeleteParticipant}
          onUnlockParticipant={(person) =>
            openUnlock({
              id: person.id,
              name: person.name,
              hasPin: person.hasPin,
            })
          }
        />
      </div>

      <Footer />

      <WhatsAppCopyButton
        slug={data.event.slug}
        title={data.event.title}
        spans={data.spans}
        participants={data.participants}
        sticky
      />

      <SpanDetailDrawer
        span={selectedSpan?.span ?? null}
        rank={selectedSpan?.rank ?? 1}
        participants={data.participants}
        open={selectedSpan !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedSpan(null);
        }}
      />

      <PinUnlockModal
        slug={data.event.slug}
        target={unlockTarget}
        open={unlockOpen}
        onOpenChange={setUnlockOpen}
        onUnlocked={handleUnlocked}
      />

      <Modal open={pickerOpen} onOpenChange={setPickerOpen}>
        <ModalContent>
          <ModalTitle>Edit an existing entry</ModalTitle>
          <ModalDescription>
            Tap your name to unlock with your 4-digit PIN (if set).
          </ModalDescription>
          <ul className="mt-4 max-h-72 space-y-2 overflow-y-auto pr-1">
            {data.participants.map((person) => (
              <li key={person.id}>
                <button
                  type="button"
                  onClick={() => {
                    setPickerOpen(false);
                    openUnlock({
                      id: person.id,
                      name: person.name,
                      hasPin: person.hasPin,
                    });
                  }}
                  className="w-full flex items-center justify-between gap-2 rounded-lg border-2 border-ink bg-surface px-3.5 py-2.5 text-left hover:bg-brutal-cream brutal-press cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="font-display text-sm font-bold text-ink truncate">
                      {person.name}
                    </p>
                    <p className="text-xs font-semibold text-ink-muted">
                      {formatCompressedRanges(person.dates, 3)}
                    </p>
                  </div>
                  {person.hasPin ? (
                    <Badge variant="yellow">
                      <KeyRound className="h-3 w-3" strokeWidth={2.5} />
                      PIN
                    </Badge>
                  ) : (
                    <Badge variant="muted">
                      <Lock className="h-3 w-3" strokeWidth={2.5} />
                      Device
                    </Badge>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </ModalContent>
      </Modal>
    </main>
  );
}
