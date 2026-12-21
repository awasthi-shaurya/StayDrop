"use client";

import type { FormEvent, KeyboardEvent, ReactNode } from "react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Search as SearchIcon,
  Users,
  X,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  suggestDestinations,
  useSearchStateMachine,
} from "@staydrop/api-client/searches";
import { SEARCH_OCCUPANCY_BOUNDS } from "@staydrop/config/search-quotas";
import type { ResourceState } from "@staydrop/contracts/api-errors.schema";
import {
  getTodayLocalIsoDate,
  validateSearchDraft,
  type DestinationSuggestion,
  type SearchCriteria,
  type SearchDraftInput,
  type SearchFieldKey,
  type SearchValidationErrors,
} from "@staydrop/contracts/search-request.schema";
import type { Search } from "@staydrop/contracts/search-result.schema";
import { formatDateRange, getNightsCount } from "@staydrop/i18n/date-format";
import { Button, cn } from "@staydrop/ui/button";
import { Drawer } from "@staydrop/ui/dialog";
import { ErrorState } from "@staydrop/ui/empty-state";
import { PreviewBadge } from "@staydrop/ui/status-badge";
import { getMotionTransition, MOTION_DELAYS } from "@staydrop/ui/typography";
import { Skeleton } from "@/components/loading-state";
import { formatOccupancySummary, OccupancyEditor } from "./occupancy-editor";
import { serializeSearchCriteriaToParams } from "./results-toolbar";

let hasPlayedHeroEntrance = false;

function formatLocalIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function buildDefaultFutureSearchHref(destination: string): string {
  const now = new Date();
  const checkIn = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 14);
  const checkOut = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 17);
  const params = new URLSearchParams({
    q: destination,
    type: "destination",
    checkIn: formatLocalIsoDate(checkIn),
    checkOut: formatLocalIsoDate(checkOut),
    rooms: "1",
    adults: "2",
    children: "0",
  });
  return `/searches?${params.toString()}`;
}

export function HeroMotionSequence({
  headline,
  supporting,
  visual,
  searchSlot,
  actions,
}: {
  headline: ReactNode;
  supporting: ReactNode;
  visual: ReactNode;
  searchSlot: ReactNode;
  actions: ReactNode;
}) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [shouldAnimate] = useState(() => !hasPlayedHeroEntrance && !prefersReducedMotion);

  useEffect(() => {
    hasPlayedHeroEntrance = true;
  }, []);

  const slowTransition = getMotionTransition("slow", "enter", prefersReducedMotion);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.05fr_1fr] lg:items-start lg:gap-12">
      <div className="space-y-6">
        <motion.div
          initial={shouldAnimate ? { opacity: 0, y: 10 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={slowTransition}
        >
          {headline}
        </motion.div>

        <motion.div
          initial={shouldAnimate ? { opacity: 0 } : false}
          animate={{ opacity: 1 }}
          transition={getMotionTransition(
            "slow",
            "enter",
            prefersReducedMotion || !shouldAnimate,
            MOTION_DELAYS.heroSupporting,
          )}
        >
          {supporting}
        </motion.div>

        <div className="lg:hidden">{searchSlot}</div>

        <div>{actions}</div>
      </div>

      <div className="space-y-6">
        <motion.div
          initial={
            shouldAnimate
              ? { opacity: 0, clipPath: "inset(0 0 12% 0 round 8px)" }
              : false
          }
          animate={{ opacity: 1, clipPath: "inset(0 0 0% 0 round 8px)" }}
          transition={slowTransition}
        >
          {visual}
        </motion.div>

        <motion.div
          className="hidden lg:block"
          initial={shouldAnimate ? { opacity: 0, y: 12 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={getMotionTransition(
            "slow",
            "enter",
            prefersReducedMotion || !shouldAnimate,
            MOTION_DELAYS.heroSearch,
          )}
        >
          {searchSlot}
        </motion.div>
      </div>
    </div>
  );
}

export function DestinationPrefillLink({
  destination,
  region,
  editorialNote,
  className,
}: {
  destination: string;
  region: string;
  editorialNote: string;
  className?: string;
}) {
  const router = useRouter();

  function handleNavigate(e: React.MouseEvent<HTMLAnchorElement>) {
    e.preventDefault();
    router.push(buildDefaultFutureSearchHref(destination));
  }

  return (
    <a
      href={`/searches?q=${encodeURIComponent(destination)}&type=destination`}
      onClick={handleNavigate}
      className={cn(
        "group block rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5 transition-colors hover:border-[var(--sd-teal)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sd-focus-ring)]",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs text-[var(--sd-muted)]">{region}</p>
          <h3 className="mt-1 font-serif text-xl text-[var(--sd-ink)] group-hover:text-[var(--sd-teal)]">
            {destination}
          </h3>
        </div>
        <ArrowUpRight
          className="h-4 w-4 shrink-0 text-[var(--sd-muted)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--sd-teal)]"
          aria-hidden="true"
        />
      </div>
      <p className="mt-2.5 text-sm leading-relaxed text-[var(--sd-muted)]">
        {editorialNote}
      </p>
      <p className="mt-4 text-xs font-medium text-[var(--sd-teal)]">
        Compare stays with upcoming dates
      </p>
    </a>
  );
}

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

function buildMonthGrid(year: number, monthIndex: number): Array<string | null> {
  const firstDay = new Date(year, monthIndex, 1);
  // Convert Sunday=0..Saturday=6 to Monday=0..Sunday=6
  const startOffset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells: Array<string | null> = Array.from({ length: startOffset }, () => null);
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(
      `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
    );
  }
  return cells;
}

function CalendarMonth({
  year,
  monthIndex,
  todayIso,
  checkIn,
  checkOut,
  onSelectDate,
}: {
  year: number;
  monthIndex: number;
  todayIso: string;
  checkIn: string;
  checkOut: string;
  onSelectDate: (isoDate: string) => void;
}) {
  const cells = useMemo(() => buildMonthGrid(year, monthIndex), [year, monthIndex]);

  return (
    <div>
      <p className="mb-3 text-center text-sm font-semibold text-[var(--sd-ink)]">
        {MONTH_NAMES[monthIndex]} {year}
      </p>
      <div className="grid grid-cols-7 gap-1 text-center text-xs text-[var(--sd-muted)]">
        {WEEKDAYS.map((day) => (
          <span key={day} className="py-1 font-medium">
            {day}
          </span>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1" role="grid" aria-label={`${MONTH_NAMES[monthIndex]} ${year}`}>
        {cells.map((iso, idx) => {
          if (!iso) {
            return <span key={`empty-${idx}`} className="h-10" aria-hidden="true" />;
          }
          const isPast = iso < todayIso;
          const isStart = iso === checkIn;
          const isEnd = iso === checkOut;
          const isInRange =
            Boolean(checkIn && checkOut) && iso > checkIn && iso < checkOut;
          const dayNum = Number(iso.slice(-2));

          return (
            <button
              key={iso}
              type="button"
              disabled={isPast}
              onClick={() => onSelectDate(iso)}
              aria-label={iso}
              aria-pressed={isStart || isEnd}
              className={cn(
                "flex min-h-11 sm:min-h-10 items-center justify-center rounded-[var(--sd-radius-sm)] font-mono text-xs tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--sd-focus-ring)] disabled:cursor-not-allowed disabled:opacity-35",
                isStart || isEnd
                  ? "bg-[var(--sd-teal)] font-semibold text-[var(--sd-surface)]"
                  : isInRange
                    ? "bg-[var(--sd-sage)] text-[var(--sd-ink)]"
                    : "text-[var(--sd-ink)] hover:bg-[var(--sd-paper)]",
              )}
            >
              {dayNum}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function DateRangePickerPanel({
  todayIso,
  checkIn,
  checkOut,
  onSelectDate,
  onDone,
}: {
  todayIso: string;
  checkIn: string;
  checkOut: string;
  onSelectDate: (isoDate: string) => void;
  onDone: () => void;
}) {
  const initialBase = useMemo(() => {
    const baseIso = checkIn >= todayIso ? checkIn : todayIso;
    const [y, m] = baseIso.split("-").map(Number);
    return { year: y || 2026, month: (m || 1) - 1 };
  }, [checkIn, todayIso]);

  const [cursor, setCursor] = useState(initialBase);
  const prefersReducedMotion = Boolean(useReducedMotion());
  const transition = getMotionTransition("fast", "enter", prefersReducedMotion);

  const secondMonth = useMemo(() => {
    const d = new Date(cursor.year, cursor.month + 1, 1);
    return { year: d.getFullYear(), month: d.getMonth() };
  }, [cursor]);

  const nights = getNightsCount(checkIn, checkOut);

  function shiftMonth(delta: number) {
    setCursor((prev) => {
      const d = new Date(prev.year, prev.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => shiftMonth(-1)}
          aria-label="Previous month"
          className="inline-flex min-h-11 min-w-11 sm:min-h-10 sm:min-w-10 items-center justify-center rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] text-[var(--sd-ink)] hover:bg-[var(--sd-paper)]"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>

        <p className="font-mono text-xs tabular-nums text-[var(--sd-muted)]">
          {checkIn && checkOut && nights !== null
            ? `${formatDateRange(checkIn, checkOut)} · ${nights} ${nights === 1 ? "night" : "nights"}`
            : checkIn
              ? `Check-in: ${checkIn} — select check-out`
              : "Select check-in date"}
        </p>

        <button
          type="button"
          onClick={() => shiftMonth(1)}
          aria-label="Next month"
          className="inline-flex min-h-11 min-w-11 sm:min-h-10 sm:min-w-10 items-center justify-center rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] text-[var(--sd-ink)] hover:bg-[var(--sd-paper)]"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <motion.div
        key={`${cursor.year}-${cursor.month}`}
        initial={prefersReducedMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={transition}
        className="grid grid-cols-1 gap-6 md:grid-cols-2"
      >
        <CalendarMonth
          year={cursor.year}
          monthIndex={cursor.month}
          todayIso={todayIso}
          checkIn={checkIn}
          checkOut={checkOut}
          onSelectDate={onSelectDate}
        />
        <div className="hidden md:block">
          <CalendarMonth
            year={secondMonth.year}
            monthIndex={secondMonth.month}
            todayIso={todayIso}
            checkIn={checkIn}
            checkOut={checkOut}
            onSelectDate={onSelectDate}
          />
        </div>
      </motion.div>

      <div className="flex justify-end border-t border-[var(--sd-border)] pt-3">
        <Button type="button" variant="primary" size="sm" onClick={onDone}>
          Done
        </Button>
      </div>
    </div>
  );
}

function createInitialDraft(initialDraft?: Partial<SearchDraftInput>): SearchDraftInput {
  return {
    queryType: initialDraft?.queryType ?? "destination",
    queryValue: initialDraft?.queryValue ?? "",
    canonicalDestinationId: initialDraft?.canonicalDestinationId,
    canonicalHotelId: initialDraft?.canonicalHotelId,
    checkIn: initialDraft?.checkIn ?? "",
    checkOut: initialDraft?.checkOut ?? "",
    rooms: initialDraft?.rooms ?? 1,
    adults: initialDraft?.adults ?? 2,
    children: initialDraft?.children ?? 0,
    childAges: initialDraft?.childAges ?? [],
  };
}

export function SearchForm({
  variant = "hero-slot",
  loading = false,
  initialDraft,
  submitSearch,
  suggestFn = suggestDestinations,
  onSearchSuccess,
  className,
}: {
  variant?: "hero-slot" | "full";
  loading?: boolean;
  initialDraft?: Partial<SearchDraftInput>;
  submitSearch?: (
    criteria: SearchCriteria,
    idempotencyKey: string,
    signal?: AbortSignal,
  ) => Promise<Search>;
  suggestFn?: (
    query: string,
    signal?: AbortSignal,
  ) => Promise<ResourceState<DestinationSuggestion[]>>;
  onSearchSuccess?: (search: Search) => void;
  className?: string;
}) {
  const router = useRouter();
  const comboboxListboxId = useId();
  const prefersReducedMotion = Boolean(useReducedMotion());
  const dropdownTransition = getMotionTransition("fast", "enter", prefersReducedMotion);
  const calendarTransition = getMotionTransition("normal", "enter", prefersReducedMotion);
  const labelTransition = getMotionTransition("micro", "enter", prefersReducedMotion);

  const todayIso = useMemo(() => getTodayLocalIsoDate(), []);
  const [draft, setDraft] = useState<SearchDraftInput>(() =>
    createInitialDraft(initialDraft),
  );
  const [clientErrors, setClientErrors] = useState<SearchValidationErrors>({});
  const [datesOpen, setDatesOpen] = useState(false);
  const [guestsOpen, setGuestsOpen] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(false);

  // Combobox state
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [suggestState, setSuggestState] = useState<ResourceState<DestinationSuggestion[]>>({
    status: "idle",
    isPreview: false,
  });
  const [activeIndex, setActiveIndex] = useState(-1);

  const queryInputRef = useRef<HTMLInputElement | null>(null);
  const datesTriggerRef = useRef<HTMLButtonElement | null>(null);
  const guestsTriggerRef = useRef<HTMLButtonElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);

  const machine = useSearchStateMachine(submitSearch);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setIsMobileViewport(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (initialDraft) {
      setDraft(createInitialDraft(initialDraft));
    }
  }, [initialDraft]);

  // Debounced autocomplete using BACKEND CONTRACT PENDING suggest service
  useEffect(() => {
    const trimmed = draft.queryValue.trim();
    if (!suggestOpen || trimmed.length < SEARCH_OCCUPANCY_BOUNDS.MIN_QUERY_LENGTH) {
      setSuggestState({ status: "idle", isPreview: false });
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setSuggestState({ status: "loading", isPreview: false });
      suggestFn(trimmed, controller.signal)
        .then((res) => {
          if (!controller.signal.aborted) {
            setSuggestState(res);
            setActiveIndex(-1);
          }
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            setSuggestState({
              status: "unavailable",
              isPreview: false,
              reason: "Suggestions unavailable.",
              contractPending: true,
            });
          }
        });
    }, SEARCH_OCCUPANCY_BOUNDS.SUGGEST_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [draft.queryValue, suggestFn, suggestOpen]);

  // Close desktop popovers when clicking outside
  useEffect(() => {
    if (isMobileViewport || (!datesOpen && !guestsOpen && !suggestOpen)) return;
    function handleOutside(event: MouseEvent) {
      if (formRef.current && !formRef.current.contains(event.target as Node)) {
        setDatesOpen(false);
        setGuestsOpen(false);
        setSuggestOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [datesOpen, guestsOpen, isMobileViewport, suggestOpen]);

  const suggestions =
    suggestState.status === "success" || suggestState.status === "partial"
      ? suggestState.data
      : [];
  const destinationOptions = suggestions.filter((s) => s.type === "destination");
  const hotelOptions = suggestions.filter((s) => s.type === "hotel");
  const orderedSuggestions = [...destinationOptions, ...hotelOptions];

  if (loading) {
    return (
      <div
        role="status"
        aria-busy="true"
        className={cn(
          "space-y-3 rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5 shadow-[var(--sd-shadow-xs)]",
          className,
        )}
      >
        <span className="sr-only">Loading search form...</span>
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-40" />
      </div>
    );
  }

  const isSubmitting =
    machine.status === "Validating" || machine.status === "Searching";
  const mergedErrors: SearchValidationErrors = {
    ...machine.validationErrors,
    ...clientErrors,
  };

  function focusFirstInvalid(field: SearchFieldKey) {
    if (field === "query") {
      queryInputRef.current?.focus();
    } else if (field === "check_in" || field === "check_out") {
      setDatesOpen(true);
      datesTriggerRef.current?.focus();
    } else {
      setGuestsOpen(true);
      if (field.startsWith("child_ages.")) {
        const idx = field.split(".")[1];
        requestAnimationFrame(() => {
          document.getElementById(`child-age-${idx}`)?.focus();
        });
      } else {
        guestsTriggerRef.current?.focus();
      }
    }
  }

  function handleSelectSuggestion(item: DestinationSuggestion) {
    setDraft((prev) => ({
      ...prev,
      queryType: item.type,
      queryValue: item.label,
      canonicalDestinationId: item.type === "destination" ? item.id : undefined,
      canonicalHotelId: item.type === "hotel" ? item.id : undefined,
    }));
    setClientErrors((prev) => ({ ...prev, query: undefined }));
    setSuggestOpen(false);
    setActiveIndex(-1);
  }

  function handleQueryKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") {
      setSuggestOpen(false);
      setActiveIndex(-1);
      return;
    }
    if (!suggestOpen || orderedSuggestions.length === 0) {
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % orderedSuggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        prev <= 0 ? orderedSuggestions.length - 1 : prev - 1,
      );
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      const chosen = orderedSuggestions[activeIndex];
      if (chosen) handleSelectSuggestion(chosen);
    }
  }

  function handleSelectCalendarDate(isoDate: string) {
    setDraft((prev) => {
      if (!prev.checkIn || (prev.checkIn && prev.checkOut)) {
        return { ...prev, checkIn: isoDate, checkOut: "" };
      }
      if (isoDate <= prev.checkIn) {
        return { ...prev, checkIn: isoDate, checkOut: "" };
      }
      return { ...prev, checkOut: isoDate };
    });
    setClientErrors((prev) => ({
      ...prev,
      check_in: undefined,
      check_out: undefined,
    }));
  }

  function routeToResults(search: Search, criteria: SearchCriteria) {
    if (onSearchSuccess) {
      onSearchSuccess(search);
      return;
    }
    const params = serializeSearchCriteriaToParams(criteria);
    router.push(`/searches/${encodeURIComponent(search.search_id)}?${params.toString()}`);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSuggestOpen(false);

    const validation = validateSearchDraft(draft, todayIso);
    if (!validation.valid) {
      setClientErrors(validation.errors);
      focusFirstInvalid(validation.firstInvalidField);
      return;
    }

    setClientErrors({});
    const search = await machine.submit(draft, todayIso);
    if (search) {
      routeToResults(search, validation.criteria);
    }
  }

  const nights = getNightsCount(draft.checkIn, draft.checkOut);
  const dateDisplay =
    draft.checkIn && draft.checkOut
      ? `${formatDateRange(draft.checkIn, draft.checkOut)}${nights ? ` (${nights}n)` : ""}`
      : draft.checkIn
        ? `${draft.checkIn} → Check-out`
        : "Check-in – Check-out";

  const dateError = mergedErrors.check_in || mergedErrors.check_out;
  const occupancyError =
    mergedErrors.rooms ||
    mergedErrors.adults ||
    mergedErrors.children ||
    Object.entries(mergedErrors).find(([k]) => k.startsWith("child_ages."))?.[1];

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate
      aria-label="Search India hotels"
      data-slot={variant}
      data-search-state={machine.status}
      className={cn(
        "rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-4 shadow-[var(--sd-shadow-xs)] sm:p-5",
        className,
      )}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-[var(--sd-muted)]">
          Hotels in India · Authorised sources only
        </span>
        <PreviewBadge isPreview={machine.isPreview} />
      </div>

      {/* Responsive grouped search bar: horizontal desktop, 2-row tablet, vertical mobile */}
      <div
        className={cn(
          "grid grid-cols-1 gap-3",
          variant === "full"
            ? "md:grid-cols-2 lg:grid-cols-[1.4fr_1.15fr_1fr_auto]"
            : "sm:grid-cols-2",
        )}
      >
        {/* 1. Destination / Hotel Combobox */}
        <div className={cn("relative", variant === "hero-slot" && "sm:col-span-2")}>
          <motion.label
            htmlFor="search-destination-input"
            transition={labelTransition}
            className="mb-1 block text-xs font-medium text-[var(--sd-ink)]"
          >
            Destination or hotel in India
          </motion.label>
          <div className="relative flex items-center">
            <MapPin
              className="pointer-events-none absolute left-3 h-4 w-4 text-[var(--sd-muted)]"
              aria-hidden="true"
            />
            <input
              ref={queryInputRef}
              id="search-destination-input"
              type="text"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={suggestOpen}
              aria-controls={comboboxListboxId}
              aria-activedescendant={
                activeIndex >= 0 ? `${comboboxListboxId}-opt-${activeIndex}` : undefined
              }
              aria-invalid={Boolean(mergedErrors.query) || undefined}
              disabled={isSubmitting}
              value={draft.queryValue}
              onFocus={() => setSuggestOpen(true)}
              onKeyDown={handleQueryKeyDown}
              onChange={(e) => {
                const next = e.target.value;
                setDraft((prev) => ({
                  ...prev,
                  queryValue: next,
                  canonicalDestinationId: undefined,
                  canonicalHotelId: undefined,
                }));
                setSuggestOpen(true);
                setClientErrors((prev) => ({ ...prev, query: undefined }));
              }}
              placeholder="e.g. Jaipur, Goa, or Taj Lands End"
              className={cn(
                "min-h-11 w-full rounded-[var(--sd-radius-md)] border bg-[var(--sd-surface)] py-2 pr-9 pl-9 text-sm text-[var(--sd-ink)] placeholder:text-[var(--sd-muted)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60",
                mergedErrors.query
                  ? "border-[var(--sd-error-fg)] focus-visible:outline-[var(--sd-error-fg)]"
                  : "border-[var(--sd-border)] hover:border-[var(--sd-muted)] focus-visible:outline-[var(--sd-focus-ring)]",
              )}
            />
            {draft.queryValue.length > 0 && !isSubmitting && (
              <button
                type="button"
                aria-label="Clear destination"
                onClick={() => {
                  setDraft((prev) => ({
                    ...prev,
                    queryValue: "",
                    canonicalDestinationId: undefined,
                    canonicalHotelId: undefined,
                  }));
                  setSuggestState({ status: "idle", isPreview: false });
                  queryInputRef.current?.focus();
                }}
                className="absolute right-1.5 inline-flex min-h-11 min-w-11 sm:min-h-8 sm:min-w-8 items-center justify-center rounded text-[var(--sd-muted)] hover:bg-[var(--sd-paper)] hover:text-[var(--sd-ink)]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <AnimatePresence>
            {suggestOpen && draft.queryValue.trim().length >= SEARCH_OCCUPANCY_BOUNDS.MIN_QUERY_LENGTH && (
              <motion.div
                id={comboboxListboxId}
                role="listbox"
                aria-label="India destination and hotel suggestions"
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                transition={dropdownTransition}
                className="absolute z-40 mt-1.5 w-full rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-2 shadow-[var(--sd-shadow-sm)]"
              >
                {suggestState.status === "loading" && (
                  <p className="px-2 py-1.5 text-xs text-[var(--sd-muted)]">
                    Checking suggestions...
                  </p>
                )}

                {suggestState.status === "unavailable" && (
                  <p className="px-2 py-1.5 text-xs text-[var(--sd-muted)]">
                    Suggestions unavailable — enter any destination or hotel in India.
                  </p>
                )}

                {suggestState.status === "empty" && (
                  <p className="px-2 py-1.5 text-xs text-[var(--sd-muted)]">
                    No saved suggestions matched; press Search to query free text.
                  </p>
                )}

                {destinationOptions.length > 0 && (
                  <div>
                    <p className="px-2 py-1 text-xs font-semibold text-[var(--sd-muted)]">
                      Destinations
                    </p>
                    {destinationOptions.map((item) => {
                      const idx = orderedSuggestions.indexOf(item);
                      return (
                        <button
                          key={item.id}
                          id={`${comboboxListboxId}-opt-${idx}`}
                          role="option"
                          aria-selected={activeIndex === idx}
                          type="button"
                          onClick={() => handleSelectSuggestion(item)}
                          className={cn(
                            "flex min-h-11 sm:min-h-10 w-full items-center gap-2 rounded-[var(--sd-radius-sm)] px-2 py-1.5 text-left text-sm",
                            activeIndex === idx
                              ? "bg-[var(--sd-sage)] text-[var(--sd-ink)]"
                              : "text-[var(--sd-ink)] hover:bg-[var(--sd-paper)]",
                          )}
                        >
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--sd-teal)]" aria-hidden="true" />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {hotelOptions.length > 0 && (
                  <div className="mt-1 border-t border-[var(--sd-border)] pt-1">
                    <p className="px-2 py-1 text-xs font-semibold text-[var(--sd-muted)]">
                      Hotels
                    </p>
                    {hotelOptions.map((item) => {
                      const idx = orderedSuggestions.indexOf(item);
                      return (
                        <button
                          key={item.id}
                          id={`${comboboxListboxId}-opt-${idx}`}
                          role="option"
                          aria-selected={activeIndex === idx}
                          type="button"
                          onClick={() => handleSelectSuggestion(item)}
                          className={cn(
                            "flex min-h-11 sm:min-h-10 w-full items-center gap-2 rounded-[var(--sd-radius-sm)] px-2 py-1.5 text-left text-sm",
                            activeIndex === idx
                              ? "bg-[var(--sd-sage)] text-[var(--sd-ink)]"
                              : "text-[var(--sd-ink)] hover:bg-[var(--sd-paper)]",
                          )}
                        >
                          <Building2 className="h-3.5 w-3.5 shrink-0 text-[var(--sd-teal)]" aria-hidden="true" />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {mergedErrors.query && (
            <p role="alert" className="mt-1 text-xs font-medium text-[var(--sd-error-fg)]">
              {mergedErrors.query}
            </p>
          )}
        </div>

        {/* 2. Stay Dates Picker Trigger */}
        <div className="relative">
          <span className="mb-1 block text-xs font-medium text-[var(--sd-ink)]">
            Stay dates
          </span>
          <button
            ref={datesTriggerRef}
            type="button"
            disabled={isSubmitting}
            aria-expanded={datesOpen}
            aria-haspopup="dialog"
            onClick={() => {
              setGuestsOpen(false);
              setSuggestOpen(false);
              setDatesOpen((prev) => !prev);
            }}
            className={cn(
              "flex min-h-11 w-full items-center gap-2 rounded-[var(--sd-radius-md)] border bg-[var(--sd-surface)] px-3 py-2 text-left font-mono text-xs tabular-nums text-[var(--sd-ink)] hover:border-[var(--sd-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sd-focus-ring)] disabled:opacity-60 sm:text-sm",
              dateError ? "border-[var(--sd-error-fg)]" : "border-[var(--sd-border)]",
            )}
          >
            <Calendar className="h-4 w-4 shrink-0 text-[var(--sd-muted)]" aria-hidden="true" />
            <span className="truncate">{dateDisplay}</span>
          </button>

          {!isMobileViewport && (
            <AnimatePresence>
              {datesOpen && (
                <motion.div
                  role="dialog"
                  aria-label="Select check-in and check-out dates"
                  initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
                  transition={calendarTransition}
                  className="absolute left-0 z-40 mt-2 w-[min(92vw,36rem)] rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-4 shadow-[var(--sd-shadow-sm)]"
                >
                  <DateRangePickerPanel
                    todayIso={todayIso}
                    checkIn={draft.checkIn}
                    checkOut={draft.checkOut}
                    onSelectDate={handleSelectCalendarDate}
                    onDone={() => setDatesOpen(false)}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          )}

          {isMobileViewport && (
            <Drawer
              open={datesOpen}
              onOpenChange={setDatesOpen}
              title="Select stay dates"
              side="bottom"
            >
              <DateRangePickerPanel
                todayIso={todayIso}
                checkIn={draft.checkIn}
                checkOut={draft.checkOut}
                onSelectDate={handleSelectCalendarDate}
                onDone={() => setDatesOpen(false)}
              />
            </Drawer>
          )}

          {dateError && (
            <p role="alert" className="mt-1 text-xs font-medium text-[var(--sd-error-fg)]">
              {dateError}
            </p>
          )}
        </div>

        {/* 3. Rooms & Guests Popover / Sheet */}
        <div className="relative">
          <span className="mb-1 block text-xs font-medium text-[var(--sd-ink)]">
            Rooms &amp; guests
          </span>
          <button
            ref={guestsTriggerRef}
            type="button"
            disabled={isSubmitting}
            aria-expanded={guestsOpen}
            aria-haspopup="dialog"
            onClick={() => {
              setDatesOpen(false);
              setSuggestOpen(false);
              setGuestsOpen((prev) => !prev);
            }}
            className={cn(
              "flex min-h-11 w-full items-center gap-2 rounded-[var(--sd-radius-md)] border bg-[var(--sd-surface)] px-3 py-2 text-left text-sm text-[var(--sd-ink)] hover:border-[var(--sd-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sd-focus-ring)] disabled:opacity-60",
              occupancyError ? "border-[var(--sd-error-fg)]" : "border-[var(--sd-border)]",
            )}
          >
            <Users className="h-4 w-4 shrink-0 text-[var(--sd-muted)]" aria-hidden="true" />
            <span className="truncate">{formatOccupancySummary(draft)}</span>
          </button>

          {!isMobileViewport && (
            <AnimatePresence>
              {guestsOpen && (
                <motion.div
                  role="dialog"
                  aria-label="Configure rooms, adults, children, and child ages"
                  initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
                  transition={dropdownTransition}
                  className="absolute right-0 z-40 mt-2 w-[min(92vw,24rem)] rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-4 shadow-[var(--sd-shadow-sm)]"
                >
                  <OccupancyEditor
                    rooms={draft.rooms}
                    adults={draft.adults}
                    childrenCount={draft.children}
                    childAges={draft.childAges}
                    disabled={isSubmitting}
                    errors={mergedErrors}
                    onChange={(next) => {
                      setDraft((prev) => ({ ...prev, ...next }));
                      setClientErrors({});
                    }}
                  />
                  <div className="mt-3 flex justify-end border-t border-[var(--sd-border)] pt-3">
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={() => setGuestsOpen(false)}
                    >
                      Done
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          )}

          {isMobileViewport && (
            <Drawer
              open={guestsOpen}
              onOpenChange={setGuestsOpen}
              title="Rooms and guests"
              side="bottom"
            >
              <OccupancyEditor
                rooms={draft.rooms}
                adults={draft.adults}
                childrenCount={draft.children}
                childAges={draft.childAges}
                disabled={isSubmitting}
                errors={mergedErrors}
                onChange={(next) => {
                  setDraft((prev) => ({ ...prev, ...next }));
                  setClientErrors({});
                }}
              />
              <div className="mt-4">
                <Button
                  type="button"
                  variant="primary"
                  className="w-full"
                  onClick={() => setGuestsOpen(false)}
                >
                  Apply guests
                </Button>
              </div>
            </Drawer>
          )}

          {occupancyError && (
            <p role="alert" className="mt-1 text-xs font-medium text-[var(--sd-error-fg)]">
              {occupancyError}
            </p>
          )}
        </div>

        {/* 4. Submit CTA */}
        <div
          className={cn(
            "flex items-end",
            variant === "hero-slot" && "sm:col-span-2",
          )}
        >
          <Button
            type="submit"
            variant="primary"
            loading={isSubmitting}
            className="w-full"
          >
            <SearchIcon className="h-4 w-4" aria-hidden="true" />
            <span>{isSubmitting ? "Searching..." : "Search stays"}</span>
          </Button>
        </div>
      </div>

      {/* Live state feedback for API errors or unavailable sources */}
      <AnimatePresence>
        {machine.status === "ProviderUnavailable" && (
          <motion.div
            role="status"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={labelTransition}
            className="mt-3 rounded-[var(--sd-radius-md)] border border-[var(--sd-warning-border)] bg-[var(--sd-warning-bg)] px-3.5 py-2.5 text-xs text-[var(--sd-warning-fg)]"
          >
            {machine.errorMessage ??
              "No live search source is currently enabled. StayDrop does not fabricate hotel prices."}
          </motion.div>
        )}

        {(machine.status === "Failed" || machine.status === "RateLimited") &&
          machine.errorMessage && (
            <div className="mt-3">
              <ErrorState
                title={
                  machine.status === "RateLimited"
                    ? "Search temporarily rate-limited"
                    : "Search could not be started"
                }
                message={machine.errorMessage}
                onRetry={machine.retry}
              />
            </div>
          )}
      </AnimatePresence>
    </form>
  );
}
