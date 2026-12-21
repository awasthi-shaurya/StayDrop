"use client";

import type { FormEvent } from "react";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Eye, EyeOff } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { sanitizeReturnPath } from "@staydrop/api-client/auth-session";
import { Button } from "@staydrop/ui/button";
import { ErrorState } from "@staydrop/ui/empty-state";
import { Checkbox, FormField, Input } from "@staydrop/ui/form-field";
import { getMotionTransition } from "@staydrop/ui/typography";
import { createBrowserSupabaseClient } from "@/components/site-header";
import {
  AuthEditorialLayout,
  classifySupabaseAuthError,
  type AuthFormStatus,
} from "./sign-in-form";

function getPasswordStrengthHint(password: string): {
  valid: boolean;
  label: string;
} {
  if (!password) {
    return { valid: false, label: "Use at least 8 characters with letters and a number." };
  }
  const hasMinLen = password.length >= 8;
  const hasLetter = /[A-Za-z]/.test(password);
  const hasNumberOrSymbol = /[\d\W]/.test(password);
  if (hasMinLen && hasLetter && hasNumberOrSymbol) {
    return { valid: true, label: "Strong password length and character mix." };
  }
  return {
    valid: false,
    label: "Use at least 8 characters including letters and at least one number or symbol.",
  };
}

function isPilotCapacitySignal(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes("pilot_capacity") ||
    lower.includes("pilot cap") ||
    lower.includes("100 user") ||
    lower.includes("waitlist")
  );
}

export function SignUpForm() {
  const searchParams = useSearchParams();
  const returnTo = sanitizeReturnPath(searchParams.get("returnTo"));
  const supabase = useMemo(() => createBrowserSupabaseClient(), []);

  const prefersReducedMotion = Boolean(useReducedMotion());
  const fastTransition = getMotionTransition("fast", "enter", prefersReducedMotion);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);

  const [status, setStatus] = useState<AuthFormStatus | "pilot_cap_reached">("idle");
  const [errorSummary, setErrorSummary] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    fullName?: string;
    email?: string;
    password?: string;
    privacy?: string;
  }>({});

  const strength = getPasswordStrengthHint(password);
  const isSubmitting = status === "submitting";

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const errors: typeof fieldErrors = {};

    if (fullName.trim().length < 2) {
      errors.fullName = "Enter your full name.";
    }
    if (!email.trim() || !email.includes("@")) {
      errors.email = "Enter a valid email address.";
    }
    if (!strength.valid) {
      errors.password = strength.label;
    }
    if (!privacyAccepted) {
      errors.privacy = "Please acknowledge the privacy notice to create an account.";
    }

    if (errors.fullName || errors.email || errors.password || errors.privacy) {
      setFieldErrors(errors);
      setErrorSummary("Please review the highlighted registration fields.");
      return;
    }

    setFieldErrors({});
    setErrorSummary(null);

    if (!supabase) {
      setStatus("network_error");
      setErrorSummary(
        "Supabase Auth is not configured in this environment (NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY required).",
      );
      return;
    }

    setStatus("submitting");
    try {
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      const { error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: fullName.trim() },
          emailRedirectTo: `${origin}/auth/callback?returnTo=${encodeURIComponent(returnTo)}`,
        },
      });

      if (error) {
        if (isPilotCapacitySignal(error.message)) {
          setStatus("pilot_cap_reached");
          setErrorSummary(
            "The initial 100-user pilot is currently full. Access opens as pilot seats become available.",
          );
          return;
        }
        const classified = classifySupabaseAuthError(error.message, error.status);
        setStatus(classified.status);
        setErrorSummary(classified.userMessage);
        return;
      }

      setStatus("success");
    } catch {
      setStatus("network_error");
      setErrorSummary(
        "Unable to reach the authentication service. Please check your connection and try again.",
      );
    }
  }

  async function handleGoogleSignUp() {
    setErrorSummary(null);
    if (!privacyAccepted) {
      setFieldErrors((p) => ({
        ...p,
        privacy: "Please acknowledge the privacy notice before continuing with Google.",
      }));
      setErrorSummary("Acknowledge the privacy notice before continuing.");
      return;
    }
    if (!supabase) {
      setStatus("network_error");
      setErrorSummary(
        "Supabase Auth is not configured in this environment (NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY required).",
      );
      return;
    }

    setStatus("submitting");
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${origin}/auth/callback?returnTo=${encodeURIComponent(returnTo)}`,
      },
    });
    if (error) {
      const classified = classifySupabaseAuthError(error.message, error.status);
      setStatus(classified.status);
      setErrorSummary(classified.userMessage);
    }
  }

  if (status === "success") {
    return (
      <AuthEditorialLayout
        eyebrow="Free pilot account"
        title="Check your inbox to confirm your email."
        description="Once verified, you can import hotel reservations and monitor prices across India."
      >
        <div role="status" className="space-y-4">
          <div className="flex items-center gap-2 text-[var(--sd-success-fg)]">
            <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
            <h2 className="text-base font-semibold">Confirmation link sent</h2>
          </div>
          <p className="text-sm text-[var(--sd-muted)]">
            Follow the verification link sent to your email address, then sign in. WhatsApp
            alerts stay off by default until you explicitly opt in under Notification
            Preferences.
          </p>
          <Link
            href={`/sign-in?returnTo=${encodeURIComponent(returnTo)}`}
            className="inline-block text-sm font-medium text-[var(--sd-teal)] underline"
          >
            Go to sign in
          </Link>
        </div>
      </AuthEditorialLayout>
    );
  }

  return (
    <AuthEditorialLayout
      eyebrow="Free pilot registration"
      title="Create your StayDrop account."
      description="StayDrop's initial MVP is free for up to 100 registered users checking Indian hotel rates. No payment card or OTA login is ever required."
    >
      <div className="space-y-5">
        <Button
          type="button"
          variant="outline"
          disabled={isSubmitting}
          onClick={handleGoogleSignUp}
          className="w-full"
        >
          <span>Sign up with Google</span>
        </Button>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-[var(--sd-border)]" />
          <span className="mx-3 shrink text-xs text-[var(--sd-muted)]">or register with email</span>
          <div className="flex-grow border-t border-[var(--sd-border)]" />
        </div>

        <AnimatePresence>
          {status === "pilot_cap_reached" && errorSummary && (
            <motion.div
              role="status"
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={fastTransition}
              className="rounded-[var(--sd-radius-md)] border border-[var(--sd-warning-border)] bg-[var(--sd-warning-bg)] p-4 text-xs text-[var(--sd-warning-fg)]"
            >
              <p className="font-semibold">Pilot capacity reached</p>
              <p className="mt-1">{errorSummary}</p>
            </motion.div>
          )}

          {status !== "pilot_cap_reached" && errorSummary && (
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={fastTransition}
            >
              <ErrorState title="Registration issue" message={errorSummary} />
            </motion.div>
          )}
        </AnimatePresence>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <FormField label="Full name" required error={fieldErrors.fullName}>
            {({ id, describedBy, invalid }) => (
              <Input
                id={id}
                type="text"
                autoComplete="name"
                value={fullName}
                disabled={isSubmitting}
                state={invalid ? "error" : "default"}
                aria-describedby={describedBy}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (fieldErrors.fullName) setFieldErrors((p) => ({ ...p, fullName: undefined }));
                }}
              />
            )}
          </FormField>

          <FormField label="Email address" required error={fieldErrors.email}>
            {({ id, describedBy, invalid }) => (
              <Input
                id={id}
                type="email"
                autoComplete="email"
                value={email}
                disabled={isSubmitting}
                state={invalid ? "error" : "default"}
                aria-describedby={describedBy}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
                }}
              />
            )}
          </FormField>

          <FormField
            label="Password"
            required
            hint={strength.label}
            error={fieldErrors.password}
            success={strength.valid && !fieldErrors.password ? "Password meets minimum requirements." : undefined}
          >
            {({ id, describedBy, invalid }) => (
              <div className="relative flex items-center">
                <Input
                  id={id}
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={password}
                  disabled={isSubmitting}
                  state={invalid ? "error" : strength.valid ? "success" : "default"}
                  aria-describedby={describedBy}
                  className="pr-11"
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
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

          <div className="space-y-1.5 rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-paper)] p-3">
            <Checkbox
              checked={privacyAccepted}
              onCheckedChange={(checked) => {
                setPrivacyAccepted(checked);
                if (checked && fieldErrors.privacy) {
                  setFieldErrors((p) => ({ ...p, privacy: undefined }));
                }
              }}
              label="I acknowledge the StayDrop Privacy Notice for search and booking processing."
              disabled={isSubmitting}
            />
            <p className="pl-7 text-xs text-[var(--sd-muted)]">
              Read the{" "}
              <Link href="/privacy" className="text-[var(--sd-teal)] underline">
                Privacy Notice
              </Link>
              . Optional WhatsApp alerts are off by default and configured separately in
              Settings after sign-in.
            </p>
            {fieldErrors.privacy && (
              <p role="alert" className="pl-7 text-xs font-medium text-[var(--sd-error-fg)]">
                {fieldErrors.privacy}
              </p>
            )}
          </div>

          <Button
            type="submit"
            variant="primary"
            loading={isSubmitting}
            className="w-full"
          >
            {isSubmitting ? "Creating account..." : "Create free account"}
          </Button>

          <p className="text-center text-xs text-[var(--sd-muted)]">
            Already registered?{" "}
            <Link
              href={`/sign-in?returnTo=${encodeURIComponent(returnTo)}`}
              className="font-medium text-[var(--sd-teal)] hover:underline"
            >
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </AuthEditorialLayout>
  );
}
