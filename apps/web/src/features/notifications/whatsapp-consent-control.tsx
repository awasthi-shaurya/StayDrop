"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, MessageSquare, ShieldCheck } from "lucide-react";
import { formatScheduleTimeIST } from "@staydrop/i18n/date-format";
import { Button } from "@staydrop/ui/button";
import { Dialog } from "@staydrop/ui/dialog";
import { Toggle } from "@staydrop/ui/form-field";
import { Badge } from "@staydrop/ui/status-badge";

const DEFAULT_CONSENT_TEXT =
  "I explicitly consent to receive verified Exact Match hotel price-drop alerts from StayDrop via WhatsApp using the phone number on my profile. I can opt out at any time in notification settings.";

export interface WhatsAppConsentControlProps {
  enabled: boolean;
  optInAt: string | null;
  optOutAt: string | null;
  phoneE164: string | null | undefined;
  routeConfigured?: boolean;
  unavailableReason?: string | null;
  policyVersion?: string | null;
  consentText?: string | null;
  saving?: boolean;
  onConfirmOptIn: (policyVersion: string) => Promise<void> | void;
  onOptOut: () => Promise<void> | void;
}

export function WhatsAppConsentControl({
  enabled,
  optInAt,
  optOutAt,
  phoneE164,
  routeConfigured = true,
  unavailableReason = null,
  policyVersion = "pilot-wa-v1.0",
  consentText = DEFAULT_CONSENT_TEXT,
  saving = false,
  onConfirmOptIn,
  onOptOut,
}: WhatsAppConsentControlProps) {
  const [consentDialogOpen, setConsentDialogOpen] = useState(false);

  const hasPhone = Boolean(phoneE164 && phoneE164.trim().length > 0);
  const routeDisabled = routeConfigured === false;
  const toggleDisabled = saving || routeDisabled || (!enabled && !hasPhone);

  function handleSwitchChange(nextChecked: boolean) {
    if (saving || routeDisabled) return;
    if (nextChecked) {
      if (!hasPhone) return;
      // Never enable directly: require explicit confirmation inside consent dialog
      setConsentDialogOpen(true);
      return;
    }
    void onOptOut();
  }

  async function handleConfirmEnable() {
    setConsentDialogOpen(false);
    await onConfirmOptIn(policyVersion ?? "pilot-wa-v1.0");
  }

  return (
    <div className="space-y-3 rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-paper)] p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <MessageSquare
              className="h-4 w-4 text-[var(--sd-teal)]"
              aria-hidden="true"
            />
            <span className="text-sm font-semibold text-[var(--sd-ink)]">
              WhatsApp verified-drop alerts
            </span>
            {routeDisabled ? (
              <Badge tone="neutral">Route unavailable</Badge>
            ) : enabled ? (
              <Badge tone="verified">Opted in</Badge>
            ) : optOutAt ? (
              <Badge tone="neutral">Opted out</Badge>
            ) : (
              <Badge tone="neutral">Not opted in</Badge>
            )}
          </div>
          <p className="text-xs text-[var(--sd-muted)]">
            Requires separate, explicit recorded consent and an E.164 phone number on
            your profile. Never preselected.
          </p>
        </div>

        <Toggle
          id="toggle-whatsapp-alerts"
          checked={enabled}
          disabled={toggleDisabled}
          onCheckedChange={handleSwitchChange}
          label={enabled ? "Enabled" : "Disabled"}
        />
      </div>

      {routeDisabled ? (
        <div
          role="status"
          className="flex items-start gap-2 rounded-[var(--sd-radius-sm)] border border-[var(--sd-border)] bg-[var(--sd-surface)] px-3 py-2 text-xs text-[var(--sd-muted)]"
        >
          <AlertTriangle
            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--sd-warning-fg)]"
            aria-hidden="true"
          />
          <span>
            {unavailableReason ??
              "WhatsApp delivery is disabled because no approved delivery route is currently configured."}
          </span>
        </div>
      ) : !hasPhone ? (
        <p className="text-xs text-[var(--sd-warning-fg)]">
          Add an E.164 phone number in{" "}
          <Link href="/settings/profile" className="font-medium underline">
            Profile settings
          </Link>{" "}
          before enabling WhatsApp alerts.
        </p>
      ) : (
        <div className="space-y-1 text-xs text-[var(--sd-muted)]">
          <p>
            Target number:{" "}
            <span className="font-mono font-medium text-[var(--sd-ink)]">
              {phoneE164}
            </span>
          </p>
          {enabled && optInAt ? (
            <p className="flex items-center gap-1.5 text-[var(--sd-success-fg)]">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                Consent recorded on {formatScheduleTimeIST(optInAt)} (policy{" "}
                {policyVersion ?? "pilot-wa-v1.0"}).
              </span>
            </p>
          ) : null}
          {!enabled && optOutAt ? (
            <p className="text-[var(--sd-muted)]">
              Opted out on {formatScheduleTimeIST(optOutAt)}. Future WhatsApp sends are
              suppressed immediately.
            </p>
          ) : null}
        </div>
      )}

      <Dialog
        open={consentDialogOpen}
        onOpenChange={setConsentDialogOpen}
        title="Confirm WhatsApp alert consent"
        description={`Policy version ${policyVersion ?? "pilot-wa-v1.0"}`}
      >
        <div className="space-y-4 text-sm text-[var(--sd-ink)]">
          <div className="flex items-start gap-2 rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-sage)] p-3.5 text-xs">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sd-teal)]"
              aria-hidden="true"
            />
            <p>{consentText ?? DEFAULT_CONSENT_TEXT}</p>
          </div>

          <p className="text-xs text-[var(--sd-muted)]">
            WhatsApp messages will be sent only to{" "}
            <span className="font-mono font-semibold text-[var(--sd-ink)]">
              {phoneE164}
            </span>
            . Turning this toggle off in settings stops future WhatsApp messages
            immediately.
          </p>

          <div className="flex flex-wrap justify-end gap-2.5 pt-2">
            <Button
              type="button"
              variant="ghost"
              disabled={saving}
              onClick={() => setConsentDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              loading={saving}
              disabled={saving}
              onClick={() => void handleConfirmEnable()}
            >
              Confirm WhatsApp consent
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
