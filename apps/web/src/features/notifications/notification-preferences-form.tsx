"use client";

import { useCallback, useEffect, useState } from "react";
import { Bell, CheckCircle2, Mail } from "lucide-react";
import type { ResourceState } from "@staydrop/contracts/api-errors.schema";
import type {
  NotificationPreferences,
  UpdateNotificationPreferencesInput,
} from "@staydrop/contracts/notification.schema";
import type { UserProfile } from "@staydrop/contracts/privacy-request.schema";
import {
  getNotificationPreferences,
  updateNotificationPreferences,
} from "@staydrop/api-client/alerts";
import { toApiError } from "@staydrop/api-client/errors";
import { getProfile } from "@staydrop/api-client/privacy";
import { formatScheduleTimeIST } from "@staydrop/i18n/date-format";
import { Toast, ToastProvider } from "@staydrop/ui/dialog";
import { ErrorState } from "@staydrop/ui/empty-state";
import { Toggle } from "@staydrop/ui/form-field";
import { PreviewBadge } from "@staydrop/ui/status-badge";
import { WhatsAppConsentControl } from "./whatsapp-consent-control";

export interface NotificationPrefsAdapters {
  getPreferences?: (
    signal?: AbortSignal,
  ) => Promise<ResourceState<NotificationPreferences>>;
  updatePreferences?: (
    input: UpdateNotificationPreferencesInput,
    signal?: AbortSignal,
  ) => Promise<NotificationPreferences>;
  getProfile?: (signal?: AbortSignal) => Promise<ResourceState<UserProfile>>;
}

export function NotificationPreferencesWorkspace({
  adapters,
}: {
  adapters?: NotificationPrefsAdapters;
}) {
  const [state, setState] = useState<ResourceState<NotificationPreferences>>({
    status: "loading",
    isPreview: false,
  });
  const [phoneE164, setPhoneE164] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [inlineFeedback, setInlineFeedback] = useState<string | null>(null);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);
  const [toastState, setToastState] = useState<{
    open: boolean;
    title: string;
    description?: string;
  }>({ open: false, title: "" });

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: "loading", isPreview: false });

    const fetchPrefs = adapters?.getPreferences ?? getNotificationPreferences;
    const fetchProfile = adapters?.getProfile ?? getProfile;

    Promise.all([
      fetchPrefs(controller.signal),
      fetchProfile(controller.signal).catch(() => null),
    ]).then(([prefsRes, profileRes]) => {
      if (controller.signal.aborted) return;
      setState(prefsRes);
      if (profileRes && profileRes.status === "success") {
        setPhoneE164(profileRes.data.phone_e164);
      } else if (prefsRes.status === "success" && prefsRes.data.phone_e164) {
        setPhoneE164(prefsRes.data.phone_e164);
      }
    });

    return () => controller.abort();
  }, [adapters?.getPreferences, adapters?.getProfile, retryNonce]);

  const applyPreferencePatch = useCallback(
    async (
      patch: UpdateNotificationPreferencesInput,
      successTitle: string,
      successDetail: string,
    ) => {
      setSaving(true);
      setMutationError(null);
      setInlineFeedback(null);

      try {
        const updater =
          adapters?.updatePreferences ?? updateNotificationPreferences;
        const updated = await updater(patch);
        setState({
          status: "success",
          data: updated,
          isPreview: Boolean(updated.is_preview),
        });
        setInlineFeedback(successDetail);
        setToastState({
          open: true,
          title: successTitle,
          description: successDetail,
        });
      } catch (err) {
        const apiErr = toApiError(err);
        setMutationError(apiErr.message);
        setToastState({
          open: true,
          title: "Could not update preferences",
          description: apiErr.message,
        });
      } finally {
        setSaving(false);
      }
    },
    [adapters?.updatePreferences],
  );

  if (state.status === "loading" || state.status === "idle") {
    return (
      <div aria-busy="true" aria-label="Loading notification preferences" className="space-y-4">
        <div className="h-24 motion-safe:animate-pulse rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)]" />
        <div className="h-32 motion-safe:animate-pulse rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)]" />
      </div>
    );
  }

  if (state.status === "unavailable" || state.status === "error") {
    return (
      <ErrorState
        title="Notification preferences unavailable"
        message={
          state.status === "error" ? state.error.message : state.reason
        }
        onRetry={() => setRetryNonce((n) => n + 1)}
      />
    );
  }

  if (state.status !== "success") {
    return null;
  }

  const prefs = state.data;

  return (
    <ToastProvider>
      <div className="space-y-5">
        {state.isPreview ? <PreviewBadge isPreview /> : null}

        <section
          aria-label="Independent notification channels"
          className="space-y-4 rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5 shadow-[var(--sd-shadow-xs)]"
        >
          <div className="border-b border-[var(--sd-border)] pb-3.5">
            <h2 className="font-serif text-xl font-normal text-[var(--sd-ink)]">
              Channel preferences
            </h2>
            <p className="mt-1 text-xs text-[var(--sd-muted)]">
              Each delivery channel is controlled independently. Preferences update on the
              server immediately and affect subsequent verified Exact Match alerts.
            </p>
          </div>

          {/* 1. Email */}
          <div className="flex flex-wrap items-start justify-between gap-3 rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-paper)] p-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-[var(--sd-teal)]" aria-hidden="true" />
                <span className="text-sm font-semibold text-[var(--sd-ink)]">
                  Email alerts
                </span>
              </div>
              <p className="text-xs text-[var(--sd-muted)]">
                Receive verified Exact Match drop summaries and operational check warnings
                by email.
                {prefs.email_updated_at
                  ? ` Updated ${formatScheduleTimeIST(prefs.email_updated_at)}.`
                  : ""}
              </p>
            </div>

            <Toggle
              id="toggle-email-alerts"
              checked={prefs.email_enabled}
              disabled={saving}
              onCheckedChange={(next) =>
                void applyPreferencePatch(
                  { email_enabled: next },
                  next ? "Email alerts enabled" : "Email alerts paused",
                  next
                    ? "Email alerts will be sent for new verified Exact Match drops."
                    : "Email alert delivery has been turned off.",
                )
              }
              label={prefs.email_enabled ? "Enabled" : "Disabled"}
            />
          </div>

          {/* 2. In-app */}
          <div className="flex flex-wrap items-start justify-between gap-3 rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-paper)] p-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-[var(--sd-teal)]" aria-hidden="true" />
                <span className="text-sm font-semibold text-[var(--sd-ink)]">
                  In-app alerts
                </span>
              </div>
              <p className="text-xs text-[var(--sd-muted)]">
                Show unread badges and alert detail records inside your StayDrop account.
                {prefs.in_app_updated_at
                  ? ` Updated ${formatScheduleTimeIST(prefs.in_app_updated_at)}.`
                  : ""}
              </p>
            </div>

            <Toggle
              id="toggle-inapp-alerts"
              checked={prefs.in_app_enabled}
              disabled={saving}
              onCheckedChange={(next) =>
                void applyPreferencePatch(
                  { in_app_enabled: next },
                  next ? "In-app alerts enabled" : "In-app alerts disabled",
                  next
                    ? "In-app alert notifications are active."
                    : "In-app alert notifications have been muted.",
                )
              }
              label={prefs.in_app_enabled ? "Enabled" : "Disabled"}
            />
          </div>

          {/* 3. WhatsApp with explicit consent modal */}
          <WhatsAppConsentControl
            enabled={prefs.whatsapp_enabled}
            optInAt={prefs.whatsapp_opt_in_at}
            optOutAt={prefs.whatsapp_opt_out_at}
            phoneE164={phoneE164 ?? prefs.phone_e164}
            routeConfigured={prefs.whatsapp_route_configured ?? true}
            unavailableReason={prefs.whatsapp_unavailable_reason}
            policyVersion={prefs.consent_policy_version}
            consentText={prefs.consent_text}
            saving={saving}
            onConfirmOptIn={(version) =>
              applyPreferencePatch(
                {
                  whatsapp_enabled: true,
                  whatsapp_consent_confirmed: true,
                  whatsapp_consent_policy_version: version,
                  phone_e164: phoneE164 ?? prefs.phone_e164 ?? undefined,
                },
                "WhatsApp consent recorded",
                "Explicit WhatsApp opt-in was saved with timestamp.",
              )
            }
            onOptOut={() =>
              applyPreferencePatch(
                { whatsapp_enabled: false },
                "WhatsApp alerts suppressed",
                "WhatsApp opt-out saved; future WhatsApp sends are suppressed immediately.",
              )
            }
          />

          {mutationError ? (
            <ErrorState title="Could not update preferences" message={mutationError} />
          ) : null}

          {inlineFeedback ? (
            <div
              role="status"
              className="flex items-center gap-2 text-xs font-medium text-[var(--sd-success-fg)]"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{inlineFeedback}</span>
            </div>
          ) : null}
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
