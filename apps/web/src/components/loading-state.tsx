"use client";

import { cn } from "@staydrop/ui/button";

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "rounded-[var(--sd-radius-md)] bg-[var(--sd-paper-subtle)] motion-safe:animate-pulse",
        className,
      )}
    />
  );
}

export function LoadingState({
  label = "Loading StayDrop data...",
  rows = 3,
  className,
}: {
  label?: string;
  rows?: number;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      className={cn(
        "space-y-3 rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5",
        className,
      )}
    >
      <span className="sr-only">{label}</span>
      <Skeleton className="h-5 w-44" />
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-4 w-full" />
      ))}
    </div>
  );
}
