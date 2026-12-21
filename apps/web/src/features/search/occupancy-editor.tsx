"use client";

import { Minus, Plus } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { SEARCH_OCCUPANCY_BOUNDS } from "@staydrop/config/search-quotas";
import type { SearchValidationErrors } from "@staydrop/contracts/search-request.schema";
import { cn } from "@staydrop/ui/button";
import { Select, type SelectOption } from "@staydrop/ui/form-field";
import { getMotionTransition } from "@staydrop/ui/typography";

const CHILD_AGE_OPTIONS: SelectOption[] = Array.from(
  {
    length:
      SEARCH_OCCUPANCY_BOUNDS.MAX_CHILD_AGE -
      SEARCH_OCCUPANCY_BOUNDS.MIN_CHILD_AGE +
      1,
  },
  (_, idx) => {
    const age = SEARCH_OCCUPANCY_BOUNDS.MIN_CHILD_AGE + idx;
    return {
      value: String(age),
      label: age === 0 ? "Under 1 year (0)" : age === 1 ? "1 year" : `${age} years`,
    };
  },
);

function CounterRow({
  id,
  label,
  hint,
  value,
  min,
  max,
  disabled,
  error,
  onChange,
}: {
  id: string;
  label: string;
  hint?: string;
  value: number;
  min: number;
  max: number;
  disabled?: boolean;
  error?: string;
  onChange: (next: number) => void;
}) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const transition = getMotionTransition("micro", "enter", prefersReducedMotion);

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-4 py-1.5">
        <div>
          <span id={`${id}-label`} className="text-sm font-medium text-[var(--sd-ink)]">
            {label}
          </span>
          {hint && <p className="text-xs text-[var(--sd-muted)]">{hint}</p>}
        </div>

        <div className="flex items-center gap-2">
          <button
            id={`${id}-dec`}
            type="button"
            aria-label={`Decrease ${label}`}
            disabled={disabled || value <= min}
            onClick={() => onChange(Math.max(min, value - 1))}
            className="inline-flex min-h-11 min-w-11 sm:min-h-9 sm:min-w-9 items-center justify-center rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-surface)] text-[var(--sd-ink)] hover:bg-[var(--sd-paper-subtle)] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={value}
              initial={prefersReducedMotion ? false : { opacity: 0, y: -3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 3 }}
              transition={transition}
              aria-labelledby={`${id}-label`}
              className="w-7 text-center font-mono text-sm font-semibold tabular-nums text-[var(--sd-ink)]"
            >
              {value}
            </motion.span>
          </AnimatePresence>

          <button
            id={`${id}-inc`}
            type="button"
            aria-label={`Increase ${label}`}
            disabled={disabled || value >= max}
            onClick={() => onChange(Math.min(max, value + 1))}
            className="inline-flex min-h-11 min-w-11 sm:min-h-9 sm:min-w-9 items-center justify-center rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-surface)] text-[var(--sd-ink)] hover:bg-[var(--sd-paper-subtle)] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-[var(--sd-error-fg)]">
          {error}
        </p>
      )}
    </div>
  );
}

export function formatOccupancySummary({
  rooms,
  adults,
  children,
}: {
  rooms: number;
  adults: number;
  children: number;
}): string {
  const roomLabel = rooms === 1 ? "1 room" : `${rooms} rooms`;
  const adultLabel = adults === 1 ? "1 adult" : `${adults} adults`;
  if (children <= 0) {
    return `${roomLabel} · ${adultLabel}`;
  }
  const childLabel = children === 1 ? "1 child" : `${children} children`;
  return `${roomLabel} · ${adultLabel} · ${childLabel}`;
}

export function OccupancyEditor({
  rooms,
  adults,
  childrenCount,
  childAges,
  disabled = false,
  errors = {},
  onChange,
  className,
}: {
  rooms: number;
  adults: number;
  childrenCount: number;
  childAges: Array<number | null>;
  disabled?: boolean;
  errors?: SearchValidationErrors;
  onChange: (next: {
    rooms: number;
    adults: number;
    children: number;
    childAges: Array<number | null>;
  }) => void;
  className?: string;
}) {
  function handleRoomsChange(nextRooms: number) {
    const nextAdults = Math.max(adults, nextRooms);
    onChange({ rooms: nextRooms, adults: nextAdults, children: childrenCount, childAges });
  }

  function handleAdultsChange(nextAdults: number) {
    onChange({ rooms, adults: nextAdults, children: childrenCount, childAges });
  }

  function handleChildrenChange(nextChildren: number) {
    const nextAges: Array<number | null> = [];
    for (let i = 0; i < nextChildren; i++) {
      nextAges.push(i < childAges.length ? (childAges[i] ?? null) : null);
    }
    onChange({ rooms, adults, children: nextChildren, childAges: nextAges });
  }

  function handleChildAgeChange(index: number, rawValue: string) {
    const parsed = Number(rawValue);
    const nextAges = [...childAges];
    nextAges[index] = Number.isInteger(parsed) ? parsed : null;
    onChange({ rooms, adults, children: childrenCount, childAges: nextAges });
  }

  return (
    <div className={cn("space-y-3", className)}>
      <p className="sr-only" aria-live="polite">
        {formatOccupancySummary({ rooms, adults, children: childrenCount })}
      </p>

      <CounterRow
        id="occ-rooms"
        label="Rooms"
        value={rooms}
        min={SEARCH_OCCUPANCY_BOUNDS.MIN_ROOMS}
        max={SEARCH_OCCUPANCY_BOUNDS.MAX_ROOMS}
        disabled={disabled}
        error={errors.rooms}
        onChange={handleRoomsChange}
      />

      <CounterRow
        id="occ-adults"
        label="Adults"
        hint="Ages 18+"
        value={adults}
        min={SEARCH_OCCUPANCY_BOUNDS.MIN_ADULTS}
        max={SEARCH_OCCUPANCY_BOUNDS.MAX_ADULTS}
        disabled={disabled}
        error={errors.adults}
        onChange={handleAdultsChange}
      />

      <CounterRow
        id="occ-children"
        label="Children"
        hint="Ages 0–17"
        value={childrenCount}
        min={SEARCH_OCCUPANCY_BOUNDS.MIN_CHILDREN}
        max={SEARCH_OCCUPANCY_BOUNDS.MAX_CHILDREN}
        disabled={disabled}
        error={errors.children}
        onChange={handleChildrenChange}
      />

      {childrenCount > 0 && (
        <div className="space-y-2.5 border-t border-[var(--sd-border)] pt-3">
          <p className="text-xs font-medium text-[var(--sd-ink)]">
            Child ages at check-in (required for provider rate matching)
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {Array.from({ length: childrenCount }).map((_, idx) => {
              const currentAge = childAges[idx];
              const ageError = errors[`child_ages.${idx}`];
              const controlId = `child-age-${idx}`;
              return (
                <div key={controlId} className="space-y-1">
                  <label
                    htmlFor={controlId}
                    className="block text-xs text-[var(--sd-muted)]"
                  >
                    Child {idx + 1} age
                  </label>
                  <Select
                    id={controlId}
                    value={
                      currentAge !== null && currentAge !== undefined
                        ? String(currentAge)
                        : undefined
                    }
                    onValueChange={(val) => handleChildAgeChange(idx, val)}
                    options={CHILD_AGE_OPTIONS}
                    placeholder="Select age"
                    disabled={disabled}
                    state={ageError ? "error" : "default"}
                  />
                  {ageError && (
                    <p role="alert" className="text-xs font-medium text-[var(--sd-error-fg)]">
                      {ageError}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
