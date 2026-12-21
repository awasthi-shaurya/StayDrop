"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, Send } from "lucide-react";
import type { ResourceState } from "@staydrop/contracts/api-errors.schema";
import type {
  SupportRequestInput,
  SupportRequestResponse,
} from "@staydrop/contracts/privacy-request.schema";
import { submitSupportRequest } from "@staydrop/api-client/privacy";
import { Button } from "@staydrop/ui/button";
import { Toast, ToastProvider } from "@staydrop/ui/dialog";
import { ErrorState } from "@staydrop/ui/empty-state";
import { FormField, Input, Select } from "@staydrop/ui/form-field";

const CATEGORY_OPTIONS = [
  { value: "booking", label: "Imported booking or monitoring" },
  { value: "alerts", label: "Price alerts or channel delivery" },
  { value: "privacy", label: "Privacy, export, or deletion" },
  { value: "technical", label: "Technical issue" },
  { value: "grievance", label: "Formal grievance" },
];

export function SupportRequestForm({
  submitter = submitSupportRequest,
}: {
  submitter?: (
    input: SupportRequestInput,
    signal?: AbortSignal,
  ) => Promise<ResourceState<SupportRequestResponse>>;
}) {
  const [category, setCategory] =
    useState<SupportRequestInput["category"]>("booking");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<SupportRequestResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastState, setToastState] = useState<{
    open: boolean;
    title: string;
    description?: string;
  }>({ open: false, title: "" });

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    if (!subject.trim() || !message.trim()) {
      setErrorMsg("Enter both a subject and a short description of your question.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    const res = await submitter({
      category,
      subject: subject.trim(),
      message: message.trim(),
    });
    setSubmitting(false);

    if (res.status === "success") {
      setSubmitted(res.data);
      setSubject("");
      setMessage("");
      setToastState({
        open: true,
        title: "Support request sent",
        description: `Reference ${res.data.reference_code}`,
      });
      return;
    }

    const msg =
      res.status === "error"
        ? res.error.message
        : res.status === "unavailable"
          ? res.reason
          : "Support request endpoint unavailable.";
    setErrorMsg(msg);
    setToastState({
      open: true,
      title: "Could not submit support request",
      description: msg,
    });
  }

  return (
    <ToastProvider>
      <section
        aria-label="Contact StayDrop support"
        className="space-y-4 rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5 shadow-[var(--sd-shadow-xs)]"
      >
        <div className="border-b border-[var(--sd-border)] pb-3.5">
          <h2 className="font-serif text-xl font-normal text-[var(--sd-ink)]">
            Send a support request
          </h2>
          <p className="mt-1 text-xs text-[var(--sd-muted)]">
            Never include OTA logins, session tokens, or payment card details.
          </p>
        </div>

        {submitted ? (
          <div
            role="status"
            className="flex items-start gap-2 rounded-[var(--sd-radius-md)] border border-[var(--sd-success-border)] bg-[var(--sd-sage)] p-3.5 text-xs text-[var(--sd-ink)]"
          >
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sd-success-fg)]"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold">Support request received</p>
              <p className="mt-0.5">
                Reference: <span className="font-mono">{submitted.reference_code}</span>
              </p>
            </div>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <FormField id="support-category" label="Topic">
            {({ id }) => (
              <Select
                id={id}
                value={category}
                onValueChange={(v) =>
                  setCategory(v as SupportRequestInput["category"])
                }
                options={CATEGORY_OPTIONS}
              />
            )}
          </FormField>

          <FormField id="support-subject" label="Subject" required>
            {({ id }) => (
              <Input
                id={id}
                value={subject}
                disabled={submitting}
                placeholder="Brief summary"
                onChange={(e) => setSubject(e.target.value)}
              />
            )}
          </FormField>

          <FormField id="support-message" label="Message" required>
            {({ id }) => (
              <textarea
                id={id}
                rows={4}
                value={message}
                disabled={submitting}
                placeholder="Describe your question or issue"
                onChange={(e) => setMessage(e.target.value)}
                className="w-full rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-surface)] px-3 py-2 text-sm text-[var(--sd-ink)] placeholder:text-[var(--sd-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sd-focus-ring)] disabled:opacity-60"
              />
            )}
          </FormField>

          {errorMsg ? (
            <ErrorState title="Could not send support request" message={errorMsg} />
          ) : null}

          <div className="flex justify-end">
            <Button
              type="submit"
              variant="primary"
              loading={submitting}
              disabled={submitting}
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              Submit support request
            </Button>
          </div>
        </form>
      </section>

      <Toast
        open={toastState.open}
        onOpenChange={(open) => setToastState((prev) => ({ ...prev, open }))}
        title={toastState.title}
        description={toastState.description}
      />
    </ToastProvider>
  );
}
