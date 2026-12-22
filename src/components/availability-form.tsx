"use client";

import * as React from "react";
import { DayPicker } from "react-day-picker";
import {
  CalendarPlus,
  CalendarRange,
  CheckCircle2,
  KeyRound,
  Loader2,
  MousePointerClick,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import {
  addDays,
  compressDatesToRanges,
  expandRange,
  formatCompactRange,
  formatCompressedRanges,
  getTodayLocalYMD,
  localDateToYMD,
  normalizeDates,
  parseDateToDayIndex,
  dayIndexToDateString,
  ymdToLocalDate,
  type CompressedDateRange,
} from "@/lib/dates";
import type { SanitizedParticipant } from "@/lib/types";
import { cn } from "@/lib/utils";
import { MAX_FUTURE_DAYS, MAX_SELECTED_DATES } from "@/lib/validation";

export interface DuplicateConflict {
  id: string;
  name: string;
  hasPin: boolean;
}

type SelectionMode = "range" | "single";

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
  const [selectedDates, setSelectedDates] = React.useState<Set<string>>(
    () => new Set()
  );
  const [mode, setMode] = React.useState<SelectionMode>("range");
  const [rangeAnchor, setRangeAnchor] = React.useState<string | null>(null);
  const [lastClickedDate, setLastClickedDate] = React.useState<string | null>(
    null
  );
  const [submitting, setSubmitting] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const todayLocal = React.useMemo(() => {
    const todayYmd = getTodayLocalYMD();
    return {
      todayYmd,
      minYmd: addDays(todayYmd, -1),
      maxYmd: addDays(todayYmd, MAX_FUTURE_DAYS),
      minDate: ymdToLocalDate(addDays(todayYmd, -1)),
      maxDate: ymdToLocalDate(addDays(todayYmd, MAX_FUTURE_DAYS)),
    };
  }, []);

  React.useEffect(() => {
    if (editing && myParticipant) {
      setName(myParticipant.name);
      setSelectedDates(new Set(normalizeDates(myParticipant.dates)));
      setRangeAnchor(null);
      setLastClickedDate(null);
      setPin("");
      setError(null);
    } else if (!myParticipant) {
      setError(null);
    }
  }, [editing, myParticipant]);

  const sortedSelectedDates = React.useMemo(
    () => normalizeDates(Array.from(selectedDates)),
    [selectedDates]
  );

  const compressedRanges = React.useMemo(
    () => compressDatesToRanges(sortedSelectedDates),
    [sortedSelectedDates]
  );

  const modifiers = React.useMemo(() => {
    const rangeStart: Date[] = [];
    const rangeMiddle: Date[] = [];
    const rangeEnd: Date[] = [];
    const singleDay: Date[] = [];
    const anchorDates: Date[] = [];

    for (const group of compressedRanges) {
      const startDay = parseDateToDayIndex(group.start);
      const endDay = parseDateToDayIndex(group.end);
      if (startDay === endDay) {
        singleDay.push(ymdToLocalDate(group.start));
      } else {
        rangeStart.push(ymdToLocalDate(group.start));
        rangeEnd.push(ymdToLocalDate(group.end));
        for (let d = startDay + 1; d < endDay; d++) {
          rangeMiddle.push(ymdToLocalDate(dayIndexToDateString(d)));
        }
      }
    }

    if (rangeAnchor) {
      anchorDates.push(ymdToLocalDate(rangeAnchor));
    }

    return {
      rangeStart,
      rangeMiddle,
      rangeEnd,
      singleDay,
      rangeAnchor: anchorDates,
    };
  }, [compressedRanges, rangeAnchor]);

  const modifiersClassNames = React.useMemo(
    () => ({
      rangeStart: "cd-range-start",
      rangeMiddle: "cd-range-middle",
      rangeEnd: "cd-range-end",
      singleDay: "cd-single-day",
      rangeAnchor: "cd-range-anchor",
    }),
    []
  );

  function handleModeSwitch(nextMode: SelectionMode) {
    if (nextMode === mode) return;
    setMode(nextMode);
    setRangeAnchor(null);
    setError(null);
  }

  function handleDayClick(
    day: Date,
    dayModifiers: Record<string, boolean>,
    e: React.MouseEvent
  ) {
    if (dayModifiers.disabled) return;
    const ymd = localDateToYMD(day);
    if (ymd < todayLocal.minYmd || ymd > todayLocal.maxYmd) return;

    setError(null);

    if (mode === "single") {
      setSelectedDates((prev) => {
        const next = new Set(prev);
        if (e.shiftKey && lastClickedDate) {
          for (const d of expandRange(lastClickedDate, ymd)) {
            if (d >= todayLocal.minYmd && d <= todayLocal.maxYmd) {
              next.add(d);
            }
          }
          if (next.size > MAX_SELECTED_DATES) {
            setError(`You can select up to ${MAX_SELECTED_DATES} dates.`);
            return prev;
          }
          return next;
        }

        if (next.has(ymd)) {
          next.delete(ymd);
        } else {
          if (next.size >= MAX_SELECTED_DATES) {
            setError(`You can select up to ${MAX_SELECTED_DATES} dates.`);
            return prev;
          }
          next.add(ymd);
        }
        return next;
      });
      setLastClickedDate(ymd);
      return;
    }

    // Add Range mode
    if (!rangeAnchor) {
      if (!selectedDates.has(ymd) && selectedDates.size >= MAX_SELECTED_DATES) {
        setError(`You can select up to ${MAX_SELECTED_DATES} dates.`);
        return;
      }
      setSelectedDates((prev) => {
        const next = new Set(prev);
        next.add(ymd);
        return next;
      });
      setRangeAnchor(ymd);
      setLastClickedDate(ymd);
      return;
    }

    if (ymd === rangeAnchor) {
      setSelectedDates((prev) => {
        const next = new Set(prev);
        next.delete(ymd);
        return next;
      });
      setRangeAnchor(null);
      setLastClickedDate(null);
      return;
    }

    const span = expandRange(rangeAnchor, ymd);
    const next = new Set(selectedDates);
    for (const d of span) {
      if (d >= todayLocal.minYmd && d <= todayLocal.maxYmd) {
        next.add(d);
      }
    }
    if (next.size > MAX_SELECTED_DATES) {
      setError(`You can select up to ${MAX_SELECTED_DATES} dates.`);
      return;
    }
    setSelectedDates(next);
    setRangeAnchor(null);
    setLastClickedDate(ymd);
  }

  function handleRemoveGroup(group: CompressedDateRange) {
    const toRemove = new Set(expandRange(group.start, group.end));
    setSelectedDates((prev) => {
      const next = new Set<string>();
      for (const d of prev) {
        if (!toRemove.has(d)) next.add(d);
      }
      return next;
    });
    if (rangeAnchor && toRemove.has(rangeAnchor)) {
      setRangeAnchor(null);
    }
    setError(null);
  }

  function handleClearAll() {
    setSelectedDates(new Set());
    setRangeAnchor(null);
    setLastClickedDate(null);
    setError(null);
  }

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
              <p className="text-sm font-semibold text-ink/85 break-words">
                {formatCompressedRanges(myParticipant.dates, 3)}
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

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setError("Enter your name (at least 2 characters).");
      return;
    }

    if (sortedSelectedDates.length === 0) {
      setError("Select at least 1 date on the calendar.");
      return;
    }

    if (sortedSelectedDates.length > MAX_SELECTED_DATES) {
      setError(`You can select up to ${MAX_SELECTED_DATES} dates.`);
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
              dates: sortedSelectedDates,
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
              dates: sortedSelectedDates,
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
        handleClearAll();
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
      handleClearAll();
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
          <Label className="mb-2">Dates you&apos;re available</Label>

          {/* Neo-Brutalist segmented mode toggle */}
          <div
            role="group"
            aria-label="Date selection mode"
            className="mb-2 grid grid-cols-2 gap-1.5 rounded-xl border-2 border-ink bg-brutal-cream p-1 shadow-[2px_2px_0px_0px_#111111]"
          >
            <button
              type="button"
              onClick={() => handleModeSwitch("range")}
              aria-pressed={mode === "range"}
              className={cn(
                "min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 font-display text-sm font-bold transition-all cursor-pointer",
                mode === "range"
                  ? "bg-brutal-yellow text-ink border-2 border-ink shadow-[2px_2px_0px_0px_#111111]"
                  : "bg-transparent text-ink-muted border-2 border-transparent hover:text-ink"
              )}
            >
              <CalendarRange className="h-4 w-4 shrink-0" strokeWidth={2.5} />
              Add Range
            </button>
            <button
              type="button"
              onClick={() => handleModeSwitch("single")}
              aria-pressed={mode === "single"}
              className={cn(
                "min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 font-display text-sm font-bold transition-all cursor-pointer",
                mode === "single"
                  ? "bg-brutal-mint text-ink border-2 border-ink shadow-[2px_2px_0px_0px_#111111]"
                  : "bg-transparent text-ink-muted border-2 border-transparent hover:text-ink"
              )}
            >
              <MousePointerClick
                className="h-4 w-4 shrink-0"
                strokeWidth={2.5}
              />
              Pick Days
            </button>
          </div>

          <p className="mb-2.5 text-xs font-semibold text-ink-muted">
            {mode === "range"
              ? rangeAnchor
                ? `Start set to ${formatCompactRange(rangeAnchor, rangeAnchor)} — tap an end date (or tap again to remove).`
                : "Tap a start date, then an end date. Repeat to add more ranges."
              : "Tap any date to toggle it on or off."}
          </p>

          <div className="rounded-xl border-2 border-ink bg-canvas p-2.5 sm:p-3.5 shadow-[2px_2px_0px_0px_#111111]">
            <div className="crewdate-calendar relative">
              <DayPicker
                onDayClick={handleDayClick}
                modifiers={modifiers}
                modifiersClassNames={modifiersClassNames}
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

            <div className="mt-2.5 border-t-2 border-ink/15 pt-2.5 space-y-2.5">
              {compressedRanges.length > 0 ? (
                <>
                  <div className="flex flex-wrap gap-1.5">
                    {compressedRanges.map((group) => {
                      const label = formatCompactRange(group.start, group.end);
                      return (
                        <button
                          key={`${group.start}-${group.end}`}
                          type="button"
                          onClick={() => handleRemoveGroup(group)}
                          aria-label={`Remove ${label}`}
                          className="inline-flex items-center gap-1 rounded-md border-2 border-ink bg-brutal-yellow px-2.5 py-1 text-xs font-bold text-ink shadow-[1.5px_1.5px_0px_0px_#111111] brutal-press cursor-pointer hover:bg-brutal-coral"
                        >
                          <span>{label}</span>
                          <X className="h-3.5 w-3.5" strokeWidth={3} />
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-ink-muted">
                      {sortedSelectedDates.length}{" "}
                      {sortedSelectedDates.length === 1 ? "day" : "days"}{" "}
                      selected
                    </span>
                    <button
                      type="button"
                      onClick={handleClearAll}
                      className="text-xs font-bold text-ink underline decoration-2 underline-offset-2 hover:text-ink/70 cursor-pointer"
                    >
                      Clear all
                    </button>
                  </div>
                </>
              ) : (
                <span className="block text-xs font-semibold text-ink-muted">
                  No dates selected yet (up to {MAX_SELECTED_DATES} days).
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
