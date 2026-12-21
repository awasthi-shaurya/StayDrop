"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  CircleSlash,
  Clock,
  HelpCircle,
  XCircle,
} from "lucide-react";
import { mapProviderOutcomeToCoverage } from "@staydrop/api-client/offers";
import type {
  CoverageStatus,
  ProviderRun,
} from "@staydrop/contracts/provider-coverage.schema";
import { formatRelativeTime } from "@staydrop/i18n/date-format";
import { cn } from "@staydrop/ui/button";
import { Badge, type BadgeTone } from "@staydrop/ui/status-badge";

const COVERAGE_META: Record<
  CoverageStatus,
  { label: string; tone: BadgeTone; icon: React.ReactNode }
> = {
  checked: {
    label: "Checked",
    tone: "verified",
    icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
  no_inventory: {
    label: "No inventory",
    tone: "neutral",
    icon: <CircleSlash className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
  rate_limited: {
    label: "Rate-limited",
    tone: "warning",
    icon: <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
  unavailable: {
    label: "Unavailable",
    tone: "error",
    icon: <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
  unsupported: {
    label: "Unsupported / not connected",
    tone: "neutral",
    icon: <CircleSlash className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
  inconclusive: {
    label: "Inconclusive",
    tone: "warning",
    icon: <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
};

export function ProviderCoveragePanel({
  providerRuns,
  isPolling = false,
  className,
}: {
  providerRuns: ProviderRun[];
  isPolling?: boolean;
  className?: string;
}) {
  const [mobileExpanded, setMobileExpanded] = useState(false);

  if (providerRuns.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="provider-coverage-heading"
      className={cn(
        "rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-4 shadow-[var(--sd-shadow-xs)]",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2
            id="provider-coverage-heading"
            className="text-sm font-semibold text-[var(--sd-ink)]"
          >
            Source coverage ({providerRuns.length}{" "}
            {providerRuns.length === 1 ? "source" : "sources"} queried)
          </h2>
          <p className="mt-0.5 text-xs text-[var(--sd-muted)]">
            {isPolling
              ? "Waiting on slower authorised sources; available offers are shown below."
              : "Only queried authorised sources are listed. Failed or rate-limited sources are never shown as prices."}
          </p>
        </div>

        <button
          type="button"
          aria-expanded={mobileExpanded}
          onClick={() => setMobileExpanded((prev) => !prev)}
          className="inline-flex min-h-11 items-center gap-1 rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] px-2.5 text-xs font-medium text-[var(--sd-ink)] hover:bg-[var(--sd-paper)] md:hidden"
        >
          <span>{mobileExpanded ? "Hide" : "Details"}</span>
          <ChevronDown
            className={cn(
              "h-3.5 w-3.5 transition-transform",
              mobileExpanded && "rotate-180",
            )}
            aria-hidden="true"
          />
        </button>
      </div>

      <ul
        className={cn(
          "mt-3 divide-y divide-[var(--sd-border)] border-t border-[var(--sd-border)]",
          mobileExpanded ? "block" : "hidden md:block",
        )}
      >
        {providerRuns.map((run) => {
          const coverage = run.coverage_status || mapProviderOutcomeToCoverage(run.outcome);
          const meta = COVERAGE_META[coverage];
          const ts = run.finished_at ?? run.started_at;

          return (
            <li
              key={run.id}
              className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium text-[var(--sd-ink)]">{run.provider}</span>
                <Badge tone={meta.tone} icon={meta.icon}>
                  {meta.label}
                </Badge>
                {run.message && (
                  <span className="inline-flex items-center gap-1 text-[var(--sd-muted)]">
                    <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>{run.message}</span>
                  </span>
                )}
              </div>

              <span className="font-mono tabular-nums text-[var(--sd-muted)]">
                {ts ? formatRelativeTime(ts) : "pending"}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
