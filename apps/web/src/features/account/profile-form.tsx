"use client";

import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, CheckCircle2, Download, KeyRound, LogOut, ShieldCheck, Trash2, User } from "lucide-react";
import type { ResourceState } from "@staydrop/contracts/api-errors.schema";
import type {
  UpdateUserProfileInput,
  UserProfile,
} from "@staydrop/contracts/privacy-request.schema";
import {
  getProfile,
  updateProfile,
  useProfile,
  validatePhoneE164,
} from "@staydrop/api-client/privacy";
import { createBrowserSupabaseClient } from "@/components/site-header";
import { Button, buttonVariants } from "@staydrop/ui/button";
import { Toast, ToastProvider } from "@staydrop/ui/dialog";
import { ErrorState } from "@staydrop/ui/empty-state";
import { FormField, Input } from "@staydrop/ui/form-field";
import { Badge, PreviewBadge } from "@staydrop/ui/status-badge";
import { cn } from "@staydrop/ui/typography";

const SETTINGS_NAV_LINKS = [
  { href: "/settings/profile", label: "Profile & security", icon: User },
  { href: "/settings/notifications", label: "Notifications", icon: Bell },
  { href: "/settings/consent", label: "Consent & retention", icon: ShieldCheck },
  { href: "/privacy/export", label: "Export data", icon: Download },
  { href: "/privacy/delete", label: "Delete account", icon: Trash2 },
] as const;

export function SettingsShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start">
      <nav
        aria-label="Account and privacy settings"
        className="flex flex-wrap gap-1.5 rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-2 lg:flex-col lg:flex-nowrap"
      >
        {SETTINGS_NAV_LINKS.map(({ href, label, icon: Icon }) => {
          const isActive = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "inline-flex min-h-11 shrink-0 items-center gap-2.5 rounded-[var(--sd-radius-md)] px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sd-focus-ring)]",
                isActive
                  ? "bg-[var(--sd-sage)] text-[var(--sd-teal)]"
                  : "text-[var(--sd-ink)] hover:bg-[var(--sd-paper)]",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="min-w-0 space-y-6">{children}</div>
    </div>
  );
}

export interface ProfileWorkspaceAdapters {
  getProfile?: (signal?: AbortSignal) => Promise<ResourceState<UserProfile>>;
  updateProfile?: (
    input: UpdateUserProfileInput,
    signal?: AbortSignal,
  ) => Promise<ResourceState<UserProfile>>;
  signOut?: () => Promise<void>;
}

export function ProfileAndSecurityWorkspace({
  adapters,
}: {
  adapters?: ProfileWorkspaceAdapters;
}) {
  const router = useRouter();
  const [retryNonce, setRetryNonce] = useState(0);

  const profileFetcher = useCallback(
    (signal?: AbortSignal) => {
      void retryNonce;
      return (adapters?.getProfile ?? getProfile)(signal);
    },
    [adapters?.getProfile, retryNonce],
  );

  const profileState = useProfile(profileFetcher);
  const loadedProfile =
    profileState.status === "success" ? profileState.data : null;

  const [displayName, setDisplayName] = useState("");
  const [phoneInput, setPhoneInput] = useState("");
  const [phoneError, setPhoneError] = useState<string | undefined>(undefined);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [toastState, setToastState] = useState<{
    open: boolean;
    title: string;
    description?: string;
  }>({ open: false, title: "" });
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    if (loadedProfile) {
      setDisplayName(loadedProfile.display_name);
      setPhoneInput(loadedProfile.phone_e164 ?? "");
    }
  }, [loadedProfile]);

  const isDirty = Boolean(
    loadedProfile &&
      (displayName.trim() !== loadedProfile.display_name ||
        phoneInput.trim() !== (loadedProfile.phone_e164 ?? "")),
  );

  async function handleSaveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaveMessage(null);
    setSaveError(null);

    const phoneCheck = validatePhoneE164(phoneInput);
    if (!phoneCheck.valid) {
      setPhoneError(phoneCheck.error);
      return;
    }
    setPhoneError(undefined);

    if (!displayName.trim()) {
      setSaveError("Display name cannot be empty.");
      return;
    }

    setSaving(true);
    const updater = adapters?.updateProfile ?? updateProfile;
    const res = await updater({
      display_name: displayName.trim(),
      phone_e164: phoneCheck.normalized,
    });
    setSaving(false);

    if (res.status === "success") {
      setDisplayName(res.data.display_name);
      setPhoneInput(res.data.phone_e164 ?? "");
      setSaveMessage("Profile changes saved.");
      setToastState({
        open: true,
        title: "Profile saved",
        description: "Your profile details were updated on the server.",
      });
      return;
    }

    const msg =
      res.status === "error"
        ? res.error.message
        : res.status === "unavailable"
          ? res.reason
          : "Profile update did not complete.";
    setSaveError(msg);
    setToastState({
      open: true,
      title: "Could not save profile",
      description: msg,
    });
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      if (adapters?.signOut) {
        await adapters.signOut();
      } else {
        const supabase = createBrowserSupabaseClient();
        await supabase?.auth.signOut();
      }
      router.push("/");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <ToastProvider>
      <div className="space-y-6 pb-20 sm:pb-6">
        {profileState.isPreview ? <PreviewBadge isPreview /> : null}

        {/* Profile Form */}
        <section
          aria-label="Profile settings"
          className="rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5 shadow-[var(--sd-shadow-xs)]"
        >
          <div className="border-b border-[var(--sd-border)] pb-3.5">
            <h2 className="font-serif text-xl font-normal text-[var(--sd-ink)]">
              Profile details
            </h2>
            <p className="mt-1 text-xs text-[var(--sd-muted)]">
              Phone numbers are optional, collected solely for WhatsApp alerts, and
              never stored outside your server profile.
            </p>
          </div>

          {profileState.status === "loading" ? (
            <div aria-busy="true" className="mt-4 space-y-3">
              <div className="h-10 motion-safe:animate-pulse rounded bg-[var(--sd-paper)]" />
              <div className="h-10 motion-safe:animate-pulse rounded bg-[var(--sd-paper)]" />
            </div>
          ) : profileState.status === "unavailable" ||
            profileState.status === "error" ? (
            <div className="mt-4">
              <ErrorState
                title="Profile service unavailable"
                message={
                  profileState.status === "error"
                    ? profileState.error.message
                    : profileState.reason
                }
                onRetry={() => setRetryNonce((n) => n + 1)}
              />
            </div>
          ) : (
            <form onSubmit={handleSaveProfile} noValidate className="mt-4 space-y-4">
              <FormField id="profile-display-name" label="Display name" required>
                {({ id }) => (
                  <Input
                    id={id}
                    autoComplete="name"
                    value={displayName}
                    disabled={saving}
                    onChange={(e) => {
                      setDisplayName(e.target.value);
                      setSaveMessage(null);
                    }}
                  />
                )}
              </FormField>

              <FormField
                id="profile-email"
                label="Email address"
                hint="Managed by Supabase Auth and kept read-only here."
              >
                {({ id, describedBy }) => (
                  <Input
                    id={id}
                    type="email"
                    autoComplete="email"
                    value={loadedProfile?.email ?? ""}
                    readOnly
                    disabled
                    aria-describedby={describedBy}
                  />
                )}
              </FormField>

              <FormField
                id="profile-phone-e164"
                label="Phone number for WhatsApp alerts (E.164)"
                hint="Format: +919876543210. Leave blank unless you wish to enable WhatsApp alerts."
                error={phoneError}
              >
                {({ id, describedBy, invalid }) => (
                  <Input
                    id={id}
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="+919876543210"
                    value={phoneInput}
                    disabled={saving}
                    aria-describedby={describedBy}
                    state={invalid ? "error" : "default"}
                    className="font-mono tabular-nums"
                    onChange={(e) => {
                      setPhoneInput(e.target.value);
                      if (phoneError) setPhoneError(undefined);
                      setSaveMessage(null);
                    }}
                  />
                )}
              </FormField>

              {saveError ? (
                <ErrorState title="Save failed" message={saveError} />
              ) : null}

              {saveMessage ? (
                <div
                  role="status"
                  className="inline-flex items-center gap-2 text-xs font-medium text-[var(--sd-success-fg)]"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{saveMessage}</span>
                </div>
              ) : null}

              <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--sd-border)] bg-[var(--sd-surface)] pt-3">
                <Badge tone={isDirty ? "warning" : "neutral"}>
                  {isDirty ? "Unsaved changes" : "Up to date"}
                </Badge>
                <Button
                  type="submit"
                  variant="primary"
                  loading={saving}
                  disabled={saving || !isDirty}
                >
                  Save profile
                </Button>
              </div>
            </form>
          )}
        </section>

        {/* Security & Session */}
        <section
          aria-label="Account security"
          className="space-y-4 rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5"
        >
          <div className="border-b border-[var(--sd-border)] pb-3.5">
            <h2 className="font-serif text-xl font-normal text-[var(--sd-ink)]">
              Account security & session
            </h2>
            <p className="mt-1 text-xs text-[var(--sd-muted)]">
              Manage your password via Supabase recovery or sign out of this browser
              session.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/recover-access?mode=reset"
              className={buttonVariants({ variant: "outline", size: "md" })}
            >
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              Change or reset password
            </Link>

            <Button
              type="button"
              variant="secondary"
              loading={signingOut}
              disabled={signingOut}
              onClick={() => void handleSignOut()}
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign out of this session
            </Button>
          </div>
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
