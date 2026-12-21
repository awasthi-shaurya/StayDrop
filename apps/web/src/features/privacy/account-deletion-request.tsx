"use client";

import { useState, type FormEvent } from "react";
import { AlertTriangle, Clock, Trash2 } from "lucide-react";
import type { ResourceState } from "@staydrop/contracts/api-errors.schema";
import type {
  AccountDeletionRequest as AccountDeletionInput,
  AccountDeletionResponse,
} from "@staydrop/contracts/privacy-request.schema";
import { requestAccountDeletion } from "@staydrop/api-client/privacy";
import { formatScheduleTimeIST } from "@staydrop/i18n/date-format";
import { Button } from "@staydrop/ui/button";
import { Toast, ToastProvider } from "@staydrop/ui/dialog";
import { ErrorState } from "@staydrop/ui/empty-state";
import { FormField, Input } from "@staydrop/ui/form-field";
import { Badge } from "@staydrop/ui/status-badge";

export const DELETION_CONFIRMATION_PHRASE = "DELETE";

export interface AccountDeletionWorkspaceProps {
  deleter?: (
    input: AccountDeletionInput,
    signal?: AbortSignal,
  ) => Promise<ResourceState<AccountDeletionResponse>>;
}

export function AccountDeletionRequest({
  deleter = requestAccountDeletion,
}: AccountDeletionWorkspaceProps) {
  const [typedConfirm, setTypedConfirm] = useState("");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [pendingDeletion, setPendingDeletion] =
    useState<AccountDeletionResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastState, setToastState] = useState<{
    open: boolean;
    title: string;
    description?: string;
  }>({ open: false, title: "" });

  const confirmationMatches =
    typedConfirm.trim() === DELETION_CONFIRMATION_PHRASE;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!confirmationMatches || submitting) return;

    setSubmitting(true);
    setErrorMsg(null);
    const res = await deleter({
      confirmation_text: typedConfirm.trim(),
      reason: reason.trim() || undefined,
    });
    setSubmitting(false);

    if (res.status === "success") {
      setPendingDeletion(res.data);
      setToastState({
        open: true,
        title: "Account deletion requested",
        description: `Status: ${res.data.status}. Monitoring has stopped.`,
      });
      return;
    }

    const msg =
      res.status === "error"
        ? res.error.message
        : res.status === "unavailable"
          ? res.reason
          : "Account deletion request could not be completed.";
    setErrorMsg(msg);
    setToastState({
      open: true,
      title: "Deletion request failed",
      description: msg,
    });
  }

  return (
    <ToastProvider>
      <div className="space-y-6">
        <section
          aria-label="Account deletion request"
          className="space-y-5 rounded-[var(--sd-radius-lg)] border border-[var(--sd-error-border)] bg-[var(--sd-surface)] p-5 shadow-[var(--sd-shadow-xs)]"
        >
          <div className="border-b border-[var(--sd-border)] pb-3.5">
            <h2 className="font-serif text-xl font-normal text-[var(--sd-ink)]">
              Delete your StayDrop account
            </h2>
            <p className="mt-1 text-xs text-[var(--sd-muted)]">
              Deleting your StayDrop account removes your tracking workspace and
              notification settings. It never cancels or modifies existing hotel bookings
              with external providers.
            </p>
          </div>

          <div className="space-y-2 rounded-[var(--sd-radius-md)] border border-[var(--sd-warning-border)] bg-[var(--sd-warning-bg)] p-4 text-xs text-[var(--sd-warning-fg)]">
            <div className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>What happens when you confirm deletion:</span>
            </div>
            <ul className="list-disc space-y-1 pl-5">
              <li>All active post-booking price monitoring stops immediately.</li>
              <li>Your account sign-in access and active sessions are revoked.</li>
              <li>
                Imported PDFs, booking details, and alert preferences enter deletion
                processing according to StayDrop retention rules.
              </li>
            </ul>
          </div>

          {pendingDeletion ? (
            <div
              role="status"
              className="space-y-2 rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-paper)] p-4 text-sm text-[var(--sd-ink)]"
            >
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  tone="warning"
                  icon={<Clock className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  Deletion {pendingDeletion.status}
                </Badge>
                <span className="font-mono text-xs text-[var(--sd-muted)]">
                  Request {pendingDeletion.request_id} ·{" "}
                  {formatScheduleTimeIST(pendingDeletion.requested_at)}
                </span>
              </div>
              <p className="text-xs text-[var(--sd-muted)]">
                {pendingDeletion.retention_summary}
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <FormField
                id="deletion-reason-input"
                label="Reason for leaving (optional)"
              >
                {({ id }) => (
                  <Input
                    id={id}
                    value={reason}
                    placeholder="Optional feedback"
                    disabled={submitting}
                    onChange={(e) => setReason(e.target.value)}
                  />
                )}
              </FormField>

              <FormField
                id="deletion-typed-confirm"
                label={`Type ${DELETION_CONFIRMATION_PHRASE} to confirm permanent account deletion`}
                hint={`Must match "${DELETION_CONFIRMATION_PHRASE}" exactly.`}
                required
              >
                {({ id, describedBy }) => (
                  <Input
                    id={id}
                    value={typedConfirm}
                    placeholder={DELETION_CONFIRMATION_PHRASE}
                    disabled={submitting}
                    aria-describedby={describedBy}
                    className="font-mono"
                    onChange={(e) => setTypedConfirm(e.target.value)}
                  />
                )}
              </FormField>

              {errorMsg ? (
                <ErrorState title="Could not submit deletion request" message={errorMsg} />
              ) : null}

              <div className="flex items-center justify-end pt-1">
                <Button
                  type="submit"
                  variant="destructive"
                  loading={submitting}
                  disabled={!confirmationMatches || submitting}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Request account deletion
                </Button>
              </div>
            </form>
          )}
        </section>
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
