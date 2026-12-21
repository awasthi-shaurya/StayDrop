"use client";

import { useCallback, useRef, useState } from "react";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import type {
  BookingListQuery,
  BookingListResponse,
  BookingSortOption,
  BookingStatus,
} from "@staydrop/contracts/booking.schema";
import { listBookingsPage, useBookingsPage } from "@staydrop/api-client/bookings";
import { Button, buttonVariants } from "@staydrop/ui/button";
import { EmptyState, ErrorState } from "@staydrop/ui/empty-state";
import { FormField, Select } from "@staydrop/ui/form-field";
import { PreviewBadge } from "@staydrop/ui/status-badge";
import { BookingCard } from "./booking-card";

const STATUS_FILTER_OPTIONS = [
  { value: "all", label: "All reservations" },
  { value: "Monitoring", label: "Active monitoring" },
  { value: "Paused", label: "Paused" },
  { value: "NeedsConfirmation", label: "Needs confirmation" },
  { value: "Completed", label: "Completed stays" },
  { value: "Stopped", label: "Stopped" },
  { value: "Error", label: "Needs attention" },
];

const SORT_OPTIONS = [
  { value: "check_in_asc", label: "Check-in date (soonest first)" },
  { value: "last_checked_desc", label: "Most recently checked" },
  { value: "updated_desc", label: "Recently updated" },
];

export interface BookingListProps {
  fetcher?: (
    query: BookingListQuery,
    signal?: AbortSignal,
  ) => Promise<BookingListResponse>;
  pageSize?: number;
}

export function BookingList({
  fetcher = listBookingsPage,
  pageSize = 10,
}: BookingListProps) {
  const [status, setStatus] = useState<BookingStatus | "all">("all");
  const [sort, setSort] = useState<BookingSortOption>("check_in_asc");
  const [page, setPage] = useState(1);
  const [retryNonce, setRetryNonce] = useState(0);
  const listHeadingRef = useRef<HTMLDivElement | null>(null);

  const queryFetcher = useCallback(
    (q: BookingListQuery, signal?: AbortSignal) => {
      void retryNonce;
      return fetcher(q, signal);
    },
    [fetcher, retryNonce],
  );

  const state = useBookingsPage(
    { status, sort, page, page_size: pageSize },
    queryFetcher,
  );

  const isFiltered = status !== "all";
  const isPreview = state.isPreview;

  function handlePageChange(nextPage: number) {
    setPage(nextPage);
    listHeadingRef.current?.focus();
  }

  return (
    <div className="space-y-6">
      <div
        ref={listHeadingRef}
        tabIndex={-1}
        className="flex flex-col gap-4 rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-4 sm:flex-row sm:items-end sm:justify-between"
      >
        <div className="grid flex-1 gap-4 sm:max-w-lg sm:grid-cols-2">
          <FormField id="bookings-status-filter" label="Status">
            {({ id }) => (
              <Select
                id={id}
                value={status}
                onValueChange={(val) => {
                  setStatus(val as BookingStatus | "all");
                  setPage(1);
                }}
                options={STATUS_FILTER_OPTIONS}
              />
            )}
          </FormField>

          <FormField id="bookings-sort-select" label="Sort by">
            {({ id }) => (
              <Select
                id={id}
                value={sort}
                onValueChange={(val) => {
                  setSort(val as BookingSortOption);
                  setPage(1);
                }}
                options={SORT_OPTIONS}
              />
            )}
          </FormField>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isPreview ? <PreviewBadge isPreview /> : null}
          <Link href="/bookings/new" className={buttonVariants({ variant: "primary" })}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add reservation
          </Link>
        </div>
      </div>

      {state.status === "loading" ? (
        <div aria-busy="true" aria-label="Loading reservations" className="space-y-4">
          <div className="h-36 motion-safe:animate-pulse rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)]" />
          <div className="h-36 motion-safe:animate-pulse rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)]" />
        </div>
      ) : null}

      {state.status === "unavailable" || state.status === "error" ? (
        <ErrorState
          title="Unable to load reservations"
          message={
            state.status === "error"
              ? state.error.message
              : state.reason
          }
          onRetry={() => setRetryNonce((n) => n + 1)}
        />
      ) : null}

      {state.status === "empty" ? (
        <EmptyState
          title={
            isFiltered
              ? "No reservations match this status"
              : "No reservations added yet"
          }
          description={
            isFiltered
              ? "Clear the status filter to inspect all imported stays."
              : "Import an existing India hotel reservation to track verified price drops, or search before you book."
          }
          action={
            <div className="flex flex-wrap gap-3">
              {isFiltered ? (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setStatus("all");
                    setPage(1);
                  }}
                >
                  Show all reservations
                </Button>
              ) : null}
              <Link
                href="/bookings/new"
                className={buttonVariants({ variant: "primary" })}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add reservation
              </Link>
              <Link
                href="/searches"
                className={buttonVariants({ variant: "outline" })}
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                Explore hotels
              </Link>
            </div>
          }
        />
      ) : null}

      {state.status === "success" ? (
        <div className="space-y-4">
          <h2 className="sr-only">Imported reservations list</h2>
          <div className="flex items-center justify-between text-xs text-[var(--sd-muted)]">
            <span className="font-mono tabular-nums">
              Showing {state.data.items.length} of {state.data.total}{" "}
              {state.data.total === 1 ? "reservation" : "reservations"}
            </span>
          </div>

          <ul className="space-y-4">
            {state.data.items.map((booking) => (
              <li key={booking.booking_id}>
                <BookingCard booking={booking} />
              </li>
            ))}
          </ul>

          {state.data.total > state.data.page_size ? (
            <nav
              aria-label="Bookings pagination"
              className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--sd-border)] pt-4"
            >
              <span className="font-mono text-xs tabular-nums text-[var(--sd-muted)]">
                Page {state.data.page} of{" "}
                {Math.max(1, Math.ceil(state.data.total / state.data.page_size))}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={state.data.page <= 1}
                  onClick={() => handlePageChange(state.data.page - 1)}
                >
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={
                    state.data.page >=
                    Math.ceil(state.data.total / state.data.page_size)
                  }
                  onClick={() => handlePageChange(state.data.page + 1)}
                >
                  Next
                </Button>
              </div>
            </nav>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
