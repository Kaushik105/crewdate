"use client";

import * as React from "react";
import { DayPicker, type DateRange } from "react-day-picker";
import {
  CalendarPlus,
  CheckCircle2,
  KeyRound,
  Loader2,
  Pencil,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import {
  addDays,
  formatDateRange,
  getTodayLocalYMD,
  inclusiveDayCount,
  localDateToYMD,
  ymdToLocalDate,
} from "@/lib/dates";
import type { SanitizedParticipant } from "@/lib/types";
import { MAX_FUTURE_DAYS, MAX_RANGE_DAYS } from "@/lib/validation";

export interface DuplicateConflict {
  id: string;
  name: string;
  hasPin: boolean;
}

export function AvailabilityForm({
  slug,
  participants,
  myParticipant,
  editing,
  onEditingChange,
  onSaved,
  onDeleted,
  onConflict,
  onOpenExistingPicker,
}: {
  slug: string;
  participants: SanitizedParticipant[];
  myParticipant: SanitizedParticipant | null;
  editing: boolean;
  onEditingChange: (editing: boolean) => void;
  onSaved: (participant: SanitizedParticipant, isUpdate: boolean) => void;
  onDeleted: (deletedId: string) => void;
  onConflict: (conflict: DuplicateConflict) => void;
  onOpenExistingPicker: () => void;
}) {
  const [name, setName] = React.useState("");
  const [pin, setPin] = React.useState("");
  const [range, setRange] = React.useState<DateRange | undefined>(undefined);
  const [submitting, setSubmitting] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  // Use local calendar day for disabling past dates in the picker
  const todayLocal = React.useMemo(() => {
    const todayYmd = getTodayLocalYMD();
    return {
      todayYmd,
      minDate: ymdToLocalDate(addDays(todayYmd, -1)),
      maxDate: ymdToLocalDate(addDays(todayYmd, MAX_FUTURE_DAYS)),
    };
  }, []);

  React.useEffect(() => {
    if (editing && myParticipant) {
      setName(myParticipant.name);
      setRange({
        from: ymdToLocalDate(myParticipant.startDate),
        to: ymdToLocalDate(myParticipant.endDate),
      });
      setPin("");
      setError(null);
    } else if (!myParticipant) {
      setError(null);
    }
  }, [editing, myParticipant]);

  // Collapsed returning-user status bar
  if (myParticipant && !editing) {
    return (
      <Card accent="mint" className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-surface">
              <CheckCircle2 className="h-4 w-4 text-ink" strokeWidth={2.75} />
            </span>
            <div className="min-w-0">
              <p className="font-display text-base font-bold leading-snug text-ink truncate">
                You&apos;re in as {myParticipant.name}
              </p>
              <p className="text-sm font-semibold text-ink/85">
                {formatDateRange(myParticipant.startDate, myParticipant.endDate)}
              </p>
            </div>
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => onEditingChange(true)}
            className="shrink-0"
          >
            <Pencil className="h-3.5 w-3.5" strokeWidth={2.75} />
            Edit
          </Button>
        </div>
      </Card>
    );
  }

  const selectedStartYMD = range?.from ? localDateToYMD(range.from) : null;
  const selectedEndYMD = range?.to
    ? localDateToYMD(range.to)
    : selectedStartYMD;
  const selectedDays =
    selectedStartYMD && selectedEndYMD
      ? inclusiveDayCount(selectedStartYMD, selectedEndYMD)
      : 0;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setError("Enter your name (at least 2 characters).");
      return;
    }

    if (!selectedStartYMD || !selectedEndYMD) {
      setError("Tap a start date (and end date) on the calendar.");
      return;
    }

    if (selectedDays > MAX_RANGE_DAYS) {
      setError(`Range cannot exceed ${MAX_RANGE_DAYS} days.`);
      return;
    }

    const trimmedPin = pin.trim();
    if (trimmedPin.length > 0 && !/^\d{4}$/.test(trimmedPin)) {
      setError("PIN must be exactly 4 digits (or leave it blank).");
      return;
    }

    setSubmitting(true);
    try {
      if (editing && myParticipant) {
        const res = await fetch(
          `/api/events/${encodeURIComponent(
            slug
          )}/availability/${encodeURIComponent(myParticipant.id)}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: trimmedName,
              startDate: selectedStartYMD,
              endDate: selectedEndYMD,
              ...(trimmedPin.length === 4 ? { pin: trimmedPin } : {}),
            }),
          }
        );

        const data = await res.json();
        if (!res.ok) {
          setError(data?.error ?? "Could not update your dates.");
          setSubmitting(false);
          return;
        }

        onSaved(data.participant, true);
        onEditingChange(false);
      } else {
        const res = await fetch(
          `/api/events/${encodeURIComponent(slug)}/availability`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: trimmedName,
              startDate: selectedStartYMD,
              endDate: selectedEndYMD,
              ...(trimmedPin.length === 4 ? { pin: trimmedPin } : {}),
            }),
          }
        );

        const data = await res.json();
        if (!res.ok) {
          if (res.status === 409 && data.existingParticipantId) {
            onConflict({
              id: data.existingParticipantId,
              name: data.existingName ?? trimmedName,
              hasPin: Boolean(data.hasPin),
            });
            setError(
              data.hasPin
                ? `"${data.existingName ?? trimmedName}" is already in — enter your PIN to edit, or use a different name.`
                : `"${data.existingName ?? trimmedName}" is already locked to another device. Pick a distinct name (like "${trimmedName} S.").`
            );
          } else {
            setError(data?.error ?? "Could not save your dates.");
          }
          setSubmitting(false);
          return;
        }

        onSaved(data.participant, false);
        setName("");
        setPin("");
        setRange(undefined);
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteMine() {
    if (!myParticipant) return;
    setDeleting(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/events/${encodeURIComponent(
          slug
        )}/availability/${encodeURIComponent(myParticipant.id)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data?.error ?? "Could not remove your entry.");
        setDeleting(false);
        return;
      }
      onDeleted(myParticipant.id);
      onEditingChange(false);
      setName("");
      setPin("");
      setRange(undefined);
    } catch {
      setError("Network error. Please try again.");
      setDeleting(false);
    }
  }

  return (
    <Card className="p-4 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-brutal-yellow">
            <CalendarPlus className="h-4 w-4 text-ink" strokeWidth={2.75} />
          </span>
          <h2 className="font-display text-xl font-bold tracking-tight text-ink">
            {editing ? "Update Your Dates" : "Add Your Dates"}
          </h2>
        </div>

        {editing && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onEditingChange(false)}
          >
            Cancel
          </Button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <Label htmlFor="participant-name">Your name</Label>
          <Input
            id="participant-name"
            name="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Rahul"
            maxLength={30}
            required
            autoComplete="given-name"
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <Label className="mb-0">Dates you&apos;re in town</Label>
            <span className="text-xs font-semibold text-ink-muted">
              Tap start &amp; end
            </span>
          </div>

          <div className="rounded-xl border-2 border-ink bg-canvas p-2.5 sm:p-3.5 shadow-[2px_2px_0px_0px_#111111]">
            <div className="crewdate-calendar relative">
              <DayPicker
                mode="range"
                selected={range}
                onSelect={setRange}
                disabled={{
                  before: todayLocal.minDate,
                  after: todayLocal.maxDate,
                }}
                startMonth={todayLocal.minDate}
                endMonth={todayLocal.maxDate}
                weekStartsOn={1}
                showOutsideDays={false}
              />
            </div>

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t-2 border-ink/15 pt-2.5">
              {selectedStartYMD && selectedEndYMD ? (
                <>
                  <Badge variant="yellow" className="text-xs">
                    {formatDateRange(selectedStartYMD, selectedEndYMD)}
                  </Badge>
                  <span className="text-xs font-bold text-ink-muted">
                    {selectedDays} {selectedDays === 1 ? "day" : "days"}
                    {selectedDays === 1 ? " (tap another for range)" : ""}
                  </span>
                </>
              ) : (
                <span className="text-xs font-semibold text-ink-muted">
                  Single day allowed — tap once or pick a range (max 90 days)
                </span>
              )}
            </div>
          </div>
        </div>

        <div>
          <Label htmlFor="participant-pin">
            4-digit PIN{" "}
            <span className="font-medium text-ink-muted">
              {editing && myParticipant?.hasPin
                ? "(leave blank to keep current)"
                : "(optional — lets you edit from another device)"}
            </span>
          </Label>
          <Input
            id="participant-pin"
            type="password"
            inputMode="numeric"
            pattern="\d{4}"
            maxLength={4}
            value={pin}
            onChange={(e) =>
              setPin(e.target.value.replace(/\D/g, "").slice(0, 4))
            }
            placeholder="Optional 4 digits"
            autoComplete="off"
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
          disabled={submitting || deleting}
        >
          {submitting ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" strokeWidth={2.75} />
              Saving...
            </>
          ) : editing ? (
            "Save Changes"
          ) : (
            "Lock In Dates"
          )}
        </Button>

        {editing && myParticipant && (
          <Button
            type="button"
            variant="coral"
            size="sm"
            className="w-full"
            disabled={deleting || submitting}
            onClick={handleDeleteMine}
          >
            <Trash2 className="h-4 w-4" strokeWidth={2.5} />
            {deleting ? "Removing..." : "Remove my dates"}
          </Button>
        )}
      </form>

      {!editing && participants.length > 0 && (
        <div className="mt-4 border-t-2 border-ink/10 pt-3 text-center">
          <button
            type="button"
            onClick={onOpenExistingPicker}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-ink underline decoration-2 underline-offset-4 hover:text-ink/75 cursor-pointer"
          >
            <KeyRound className="h-3.5 w-3.5" strokeWidth={2.5} />
            Edit an existing entry
          </button>
        </div>
      )}
    </Card>
  );
}
