"use client";

import type { ReactNode } from "react";
import {
  AlertTriangle,
  CheckCircle2,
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
import { formatScheduleTimeIST } from "@staydrop/i18n/date-format";
import { Badge, type BadgeTone } from "@staydrop/ui/status-badge";
import { cn } from "@staydrop/ui/typography";

const COVERAGE_META: Record<
  CoverageStatus,
  { label: string; tone: BadgeTone; icon: ReactNode }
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
    label: "Unsupported",
    tone: "neutral",
    icon: <CircleSlash className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
  inconclusive: {
    label: "Check incomplete",
    tone: "warning",
    icon: <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
};

export interface SourceCoverageSummaryProps {
  runs: ProviderRun[];
  title?: string;
  emptyReason?: string;
  compact?: boolean;
  className?: string;
}

export function SourceCoverageSummary({
  runs,
  title = "Authorised source coverage",
  emptyReason = "No authorised source available for recent monitoring checks.",
  compact = false,
  className,
}: SourceCoverageSummaryProps) {
  return (
    <section
      aria-label={title}
      className={cn(
        "rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)]",
        compact ? "p-3.5" : "p-5",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-[var(--sd-ink)]">{title}</h3>
        {runs.length > 0 ? (
          <span className="font-mono text-xs tabular-nums text-[var(--sd-muted)]">
            {runs.length} {runs.length === 1 ? "source queried" : "sources queried"}
          </span>
        ) : null}
      </div>

      {runs.length === 0 ? (
        <div className="mt-3 flex items-start gap-2.5 rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-paper)] px-3.5 py-3 text-xs text-[var(--sd-muted)]">
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sd-warning-fg)]"
            aria-hidden="true"
          />
          <p>{emptyReason}</p>
        </div>
      ) : (
        <ul className="mt-3 divide-y divide-[var(--sd-border)]">
          {runs.map((run) => {
            const coverage =
              run.coverage_status ?? mapProviderOutcomeToCoverage(run.outcome);
            const meta = COVERAGE_META[coverage];
            const timestamp = formatScheduleTimeIST(run.finished_at ?? run.started_at);

            return (
              <li
                key={run.id}
                className="flex flex-wrap items-start justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-[var(--sd-ink)]">
                      {run.provider}
                    </span>
                    <Badge tone={meta.tone} icon={meta.icon}>
                      {meta.label}
                    </Badge>
                  </div>
                  {run.message || run.error_code ? (
                    <p className="text-xs text-[var(--sd-muted)]">
                      {run.message ?? "Operational check did not complete"}
                      {run.error_code ? ` (${run.error_code})` : ""} — recorded as operational
                      status, not a rate change.
                    </p>
                  ) : null}
                </div>
                <span className="font-mono text-xs tabular-nums text-[var(--sd-muted)]">
                  {timestamp}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
