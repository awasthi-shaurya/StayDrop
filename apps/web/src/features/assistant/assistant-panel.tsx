"use client";

import { useState, type FormEvent } from "react";
import { MessageCircle, Send } from "lucide-react";
import type { ResourceState } from "@staydrop/contracts/api-errors.schema";
import type {
  AssistantMessageRequest,
  AssistantMessageResponse,
  AssistantSessionResponse,
} from "@staydrop/contracts/assistant.schema";
import { FEATURE_FLAGS } from "@staydrop/config/feature-flags";
import {
  createAssistantSession,
  sendAssistantMessage,
} from "@staydrop/api-client/alerts";
import { toApiError } from "@staydrop/api-client/errors";
import { Button } from "@staydrop/ui/button";
import { EmptyState, ErrorState } from "@staydrop/ui/empty-state";
import { FormField, Input } from "@staydrop/ui/form-field";
import { GroundedAnswer } from "./grounded-answer";

export interface AssistantPanelProps {
  enabled?: boolean;
  hideWhenDisabled?: boolean;
  disabledReason?: string;
  createSession?: () => Promise<ResourceState<AssistantSessionResponse>>;
  sendMessage?: (
    sessionId: string,
    payload: AssistantMessageRequest,
  ) => Promise<AssistantMessageResponse>;
}

export function AssistantPanel({
  enabled = FEATURE_FLAGS.ASSISTANT_ENABLED_DEFAULT,
  hideWhenDisabled = false,
  disabledReason = "The grounded AI assistant is a post-pilot (P1) feature and is currently disabled.",
  createSession = createAssistantSession,
  sendMessage = sendAssistantMessage,
}: AssistantPanelProps) {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [prompt, setPrompt] = useState("");
  const [sending, setSending] = useState(false);
  const [responses, setResponses] = useState<AssistantMessageResponse[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!enabled) {
    if (hideWhenDisabled) {
      return null;
    }
    return (
      <EmptyState
        icon={<MessageCircle className="h-4 w-4" aria-hidden="true" />}
        title="StayDrop assistant is not enabled"
        description={`${disabledReason} Use the Support & Grievance form to contact our team about your reservations.`}
      />
    );
  }

  async function handleAsk(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!prompt.trim() || sending) return;

    setSending(true);
    setErrorMsg(null);
    try {
      let activeSession = sessionId;
      if (!activeSession) {
        const sessRes = await createSession();
        if (sessRes.status !== "success") {
          setErrorMsg(
            sessRes.status === "error"
              ? sessRes.error.message
              : sessRes.status === "unavailable"
                ? sessRes.reason
                : "Could not start assistant session.",
          );
          setSending(false);
          return;
        }
        activeSession = sessRes.data.session_id;
        setSessionId(activeSession);
      }

      const reply = await sendMessage(activeSession, {
        message: prompt.trim(),
      });
      setResponses((prev) => [...prev, reply]);
      setPrompt("");
    } catch (err) {
      setErrorMsg(toApiError(err).message);
    } finally {
      setSending(false);
    }
  }

  return (
    <section
      aria-label="Grounded reservation assistant"
      className="space-y-4 rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5 shadow-[var(--sd-shadow-xs)]"
    >
      <div className="border-b border-[var(--sd-border)] pb-3.5">
        <h2 className="font-serif text-xl font-normal text-[var(--sd-ink)]">
          Grounded reservation Q&A
        </h2>
        <p className="mt-1 text-xs text-[var(--sd-muted)]">
          Answers are limited to your own recorded bookings and timestamps. The
          assistant cannot invent live hotel prices or modify reservations.
        </p>
      </div>

      {responses.length > 0 ? (
        <div className="space-y-3">
          {responses.map((res) => (
            <GroundedAnswer key={res.message_id} response={res} />
          ))}
        </div>
      ) : null}

      {errorMsg ? (
        <ErrorState title="Assistant unavailable" message={errorMsg} />
      ) : null}

      <form onSubmit={handleAsk} noValidate className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <FormField
          id="assistant-prompt-input"
          label="Ask about your imported stays"
          className="flex-1"
        >
          {({ id }) => (
            <Input
              id={id}
              value={prompt}
              disabled={sending}
              placeholder="e.g. When was my Jaipur booking last checked?"
              onChange={(e) => setPrompt(e.target.value)}
            />
          )}
        </FormField>

        <Button type="submit" variant="primary" loading={sending} disabled={sending}>
          <Send className="h-4 w-4" aria-hidden="true" />
          Ask assistant
        </Button>
      </form>
    </section>
  );
}
