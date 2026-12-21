"use client";

import type { FormEvent } from "react";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Eye, EyeOff } from "lucide-react";
import { Button } from "@staydrop/ui/button";
import { ErrorState } from "@staydrop/ui/empty-state";
import { FormField, Input } from "@staydrop/ui/form-field";
import { createBrowserSupabaseClient } from "@/components/site-header";
import { AuthEditorialLayout, classifySupabaseAuthError } from "./sign-in-form";

const NON_ENUMERATING_CONFIRMATION =
  "If an account matches that email address, password recovery instructions have been sent.";

export function RecoveryForm() {
  const searchParams = useSearchParams();
  const isResetMode = searchParams.get("mode") === "reset";
  const supabase = useMemo(() => createBrowserSupabaseClient(), []);

  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);

  async function handleRequestReset(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes("@")) {
      setFieldError("Enter a valid email address.");
      return;
    }
    setFieldError(undefined);
    setErrorMsg(null);

    if (!supabase) {
      setErrorMsg(
        "Supabase Auth is not configured in this environment (NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY required).",
      );
      return;
    }

    setSubmitting(true);
    try {
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      const { error } = await supabase.auth.resetPasswordForEmail(trimmed, {
        redirectTo: `${origin}/auth/callback?returnTo=${encodeURIComponent("/recover-access?mode=reset")}`,
      });

      if (error && error.status === 429) {
        setErrorMsg("Too many recovery attempts. Wait a moment before trying again.");
        setSubmitting(false);
        return;
      }

      // Always display non-enumerating confirmation regardless of email existence.
      setSubmittedNotice(NON_ENUMERATING_CONFIRMATION);
    } catch {
      setErrorMsg("Unable to reach the authentication service. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdatePassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (newPassword.length < 8) {
      setFieldError("Choose a new password with at least 8 characters.");
      return;
    }
    setFieldError(undefined);
    setErrorMsg(null);

    if (!supabase) {
      setErrorMsg(
        "Supabase Auth is not configured in this environment (NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY required).",
      );
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        const classified = classifySupabaseAuthError(error.message, error.status);
        setErrorMsg(classified.userMessage);
        setSubmitting(false);
        return;
      }
      setSubmittedNotice("Your password has been updated. You can now sign in.");
    } catch {
      setErrorMsg("Unable to update password right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthEditorialLayout
      eyebrow="Account recovery"
      title={isResetMode ? "Set a new password." : "Recover account access."}
      description={
        isResetMode
          ? "Enter a new password for your StayDrop account."
          : "Enter your email address to request a password reset link."
      }
    >
      <div className="space-y-4">
        {submittedNotice ? (
          <div role="status" className="space-y-4">
            <div className="flex items-center gap-2 text-[var(--sd-success-fg)]">
              <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
              <h2 className="text-base font-semibold">Request received</h2>
            </div>
            <p className="text-sm text-[var(--sd-muted)]">{submittedNotice}</p>
            <Link
              href="/sign-in"
              className="inline-block text-sm font-medium text-[var(--sd-teal)] underline"
            >
              Return to sign in
            </Link>
          </div>
        ) : (
          <>
            {errorMsg && <ErrorState title="Recovery notice" message={errorMsg} />}

            {isResetMode ? (
              <form onSubmit={handleUpdatePassword} noValidate className="space-y-4">
                <FormField
                  label="New password"
                  required
                  hint="Minimum 8 characters."
                  error={fieldError}
                >
                  {({ id, describedBy, invalid }) => (
                    <div className="relative flex items-center">
                      <Input
                        id={id}
                        type={showPassword ? "text" : "password"}
                        autoComplete="new-password"
                        value={newPassword}
                        disabled={submitting}
                        state={invalid ? "error" : "default"}
                        aria-describedby={describedBy}
                        className="pr-11"
                        onChange={(e) => {
                          setNewPassword(e.target.value);
                          if (fieldError) setFieldError(undefined);
                        }}
                      />
                      <button
                        type="button"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-1.5 inline-flex min-h-11 min-w-11 sm:min-h-9 sm:min-w-9 items-center justify-center rounded text-[var(--sd-muted)] hover:bg-[var(--sd-paper)] hover:text-[var(--sd-ink)]"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  )}
                </FormField>

                <Button type="submit" variant="primary" loading={submitting} className="w-full">
                  {submitting ? "Updating..." : "Update password"}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleRequestReset} noValidate className="space-y-4">
                <FormField label="Email address" required error={fieldError}>
                  {({ id, describedBy, invalid }) => (
                    <Input
                      id={id}
                      type="email"
                      autoComplete="email"
                      value={email}
                      disabled={submitting}
                      state={invalid ? "error" : "default"}
                      aria-describedby={describedBy}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (fieldError) setFieldError(undefined);
                      }}
                    />
                  )}
                </FormField>

                <Button type="submit" variant="primary" loading={submitting} className="w-full">
                  {submitting ? "Sending..." : "Send recovery instructions"}
                </Button>
              </form>
            )}

            <p className="text-center text-xs text-[var(--sd-muted)]">
              Remembered your password?{" "}
              <Link href="/sign-in" className="font-medium text-[var(--sd-teal)] hover:underline">
                Sign in
              </Link>
            </p>
          </>
        )}
      </div>
    </AuthEditorialLayout>
  );
}
