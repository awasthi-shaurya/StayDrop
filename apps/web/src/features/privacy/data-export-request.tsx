"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Download, ShieldCheck } from "lucide-react";
import type { ResourceState } from "@staydrop/contracts/api-errors.schema";
import type {
  ConsentHistoryEntry,
  DataExportRequestResponse,
  RetentionCategoryPolicy,
} from "@staydrop/contracts/privacy-request.schema";
import {
  RETENTION_CATEGORIES,
  RETENTION_UNPUBLISHED_NOTICE,
} from "@staydrop/config/retention-periods";
import {
  getConsentHistory,
  requestDataExport,
} from "@staydrop/api-client/privacy";
import { formatScheduleTimeIST } from "@staydrop/i18n/date-format";
import { Button } from "@staydrop/ui/button";
import { Toast, ToastProvider } from "@staydrop/ui/dialog";
import { EmptyState, ErrorState } from "@staydrop/ui/empty-state";
import { Badge, PreviewBadge } from "@staydrop/ui/status-badge";

export function RetentionPolicyOverview({
  categories = RETENTION_CATEGORIES,
  notice = RETENTION_UNPUBLISHED_NOTICE,
}: {
  categories?: readonly RetentionCategoryPolicy[];
  notice?: string;
}) {
  return (
    <section
      aria-label="Data retention categories"
      className="space-y-4 rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5 shadow-[var(--sd-shadow-xs)]"
    >
      <div className="border-b border-[var(--sd-border)] pb-3.5">
        <h2 className="font-serif text-xl font-normal text-[var(--sd-ink)]">
          Data categories & retention
        </h2>
        <p className="mt-1 text-xs text-[var(--sd-muted)]">{notice}</p>
      </div>

      <ul className="grid gap-3 sm:grid-cols-2">
        {categories.map((cat) => (
          <li
            key={cat.category}
            className="space-y-1.5 rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-paper)] p-3.5 text-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[var(--sd-ink)]">{cat.label}</span>
              <Badge tone="neutral">
                {cat.duration_published && cat.retention_text
                  ? cat.retention_text
                  : "Pending pilot policy"}
              </Badge>
            </div>
            <p className="text-[var(--sd-muted)]">{cat.summary}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ConsentHistoryPanel({
  fetcher = getConsentHistory,
}: {
  fetcher?: (signal?: AbortSignal) => Promise<ResourceState<ConsentHistoryEntry[]>>;
}) {
  const [state, setState] = useState<ResourceState<ConsentHistoryEntry[]>>({
    status: "loading",
    isPreview: false,
  });
  const [retryNonce, setRetryNonce] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: "loading", isPreview: false });

    fetcher(controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setState(res);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setState({
            status: "unavailable",
            isPreview: false,
            reason: "Consent history service unavailable.",
          });
        }
      });

    return () => controller.abort();
  }, [fetcher, retryNonce]);

  return (
    <section
      aria-label="Recorded consent history"
      className="space-y-4 rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5 shadow-[var(--sd-shadow-xs)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--sd-border)] pb-3.5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[var(--sd-teal)]" aria-hidden="true" />
          <h2 className="font-serif text-xl font-normal text-[var(--sd-ink)]">
            Recorded consent transitions
          </h2>
        </div>
        {state.isPreview ? <PreviewBadge isPreview /> : null}
      </div>

      {state.status === "loading" ? (
        <div aria-busy="true" className="h-24 motion-safe:animate-pulse rounded bg-[var(--sd-paper)]" />
      ) : state.status === "unavailable" || state.status === "error" ? (
        <ErrorState
          title="Consent history unavailable"
          message={
            state.status === "error" ? state.error.message : state.reason
          }
          onRetry={() => setRetryNonce((n) => n + 1)}
        />
      ) : state.status === "empty" ? (
        <EmptyState
          title="No recorded consent entries yet"
          description="Privacy notice acknowledgements and WhatsApp opt-in/opt-out events appear here when recorded by the backend."
        />
      ) : state.status === "success" ? (
        <ul className="divide-y divide-[var(--sd-border)]">
          {state.data.map((entry) => (
            <li
              key={entry.consent_id}
              className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs first:pt-0 last:pb-0"
            >
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={entry.action === "opted_out" ? "neutral" : "verified"}>
                  {entry.action}
                </Badge>
                <span className="font-medium capitalize text-[var(--sd-ink)]">
                  {entry.channel.replace("_", " ")}
                </span>
                {entry.policy_version ? (
                  <span className="font-mono text-[var(--sd-muted)]">
                    ({entry.policy_version})
                  </span>
                ) : null}
              </div>
              <span className="font-mono tabular-nums text-[var(--sd-muted)]">
                {formatScheduleTimeIST(entry.recorded_at)}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

export function DataExportRequest({
  requester = requestDataExport,
}: {
  requester?: (signal?: AbortSignal) => Promise<ResourceState<DataExportRequestResponse>>;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [exportRes, setExportRes] = useState<DataExportRequestResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastState, setToastState] = useState<{
    open: boolean;
    title: string;
    description?: string;
  }>({ open: false, title: "" });

  async function handleRequestExport() {
    if (submitting) return;
    setSubmitting(true);
    setErrorMsg(null);
    const res = await requester();
    setSubmitting(false);

    if (res.status === "success") {
      setExportRes(res.data);
      setToastState({
        open: true,
        title: "Data export requested",
        description: `Export ID ${res.data.export_id} is ${res.data.status}.`,
      });
      return;
    }

    const msg =
      res.status === "error"
        ? res.error.message
        : res.status === "unavailable"
          ? res.reason
          : "Export endpoint unavailable.";
    setErrorMsg(msg);
    setToastState({
      open: true,
      title: "Data export unavailable",
      description: msg,
    });
  }

  return (
    <ToastProvider>
      <div className="space-y-6">
        <section
          aria-label="Export your StayDrop data"
          className="space-y-4 rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5 shadow-[var(--sd-shadow-xs)]"
        >
          <div className="border-b border-[var(--sd-border)] pb-3.5">
            <h2 className="font-serif text-xl font-normal text-[var(--sd-ink)]">
              Request personal data export
            </h2>
            <p className="mt-1 text-xs text-[var(--sd-muted)]">
              Request a copy of your imported reservation fields, stored observations,
              and consent history.
            </p>
          </div>

          {exportRes ? (
            <div
              role="status"
              className="space-y-2 rounded-[var(--sd-radius-md)] border border-[var(--sd-success-border)] bg-[var(--sd-sage)] p-4 text-xs text-[var(--sd-ink)]"
            >
              <div className="flex items-center gap-2 font-semibold text-[var(--sd-success-fg)]">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Data export {exportRes.status}</span>
              </div>
              <p>
                Request reference:{" "}
                <span className="font-mono">{exportRes.export_id}</span> ·{" "}
                {formatScheduleTimeIST(exportRes.requested_at)}
              </p>
              {exportRes.download_url &&
              exportRes.download_url.startsWith("https://") ? (
                <a
                  href={exportRes.download_url}
                  download
                  className="inline-flex min-h-11 items-center gap-1.5 font-medium text-[var(--sd-teal)] underline sm:min-h-0"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Download export package
                </a>
              ) : null}
            </div>
          ) : null}

          {errorMsg ? (
            <ErrorState title="Could not request data export" message={errorMsg} />
          ) : null}

          <div className="flex items-center justify-end">
            <Button
              type="button"
              variant="primary"
              loading={submitting}
              disabled={submitting}
              onClick={() => void handleRequestExport()}
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Request data export
            </Button>
          </div>
        </section>

        <RetentionPolicyOverview />
      </div>

      <Toast
        open={toastState.open}
        onOpenChange={(open) => setToastState((prev) => ({ ...prev, open }))}
        title={toastState.title}
        description={toastState.description}
      />
    </ToastProvider>
  );
}
