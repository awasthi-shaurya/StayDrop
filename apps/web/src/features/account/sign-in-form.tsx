"use client";

import type { FormEvent, ReactNode } from "react";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Lock, ShieldCheck } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { sanitizeReturnPath } from "@staydrop/api-client/auth-session";
import { Button, cn } from "@staydrop/ui/button";
import { ErrorState } from "@staydrop/ui/empty-state";
import { FormField, Input } from "@staydrop/ui/form-field";
import { getMotionTransition } from "@staydrop/ui/typography";
import { createBrowserSupabaseClient } from "@/components/site-header";

export type AuthFormStatus =
  | "idle"
  | "submitting"
  | "success"
  | "invalid_credentials"
  | "unverified_email"
  | "rate_limited"
  | "network_error";

export function classifySupabaseAuthError(message: string, status?: number): {
  status: AuthFormStatus;
  userMessage: string;
} {
  const lower = message.toLowerCase();
  if (status === 429 || lower.includes("rate limit") || lower.includes("too many")) {
    return {
      status: "rate_limited",
      userMessage: "Too many attempts. Please wait a moment and try again.",
    };
  }
  if (lower.includes("email not confirmed") || lower.includes("unverified")) {
    return {
      status: "unverified_email",
      userMessage: "Verify your email address using the link sent to your inbox before signing in.",
    };
  }
  if (
    lower.includes("invalid login") ||
    lower.includes("invalid credentials") ||
    lower.includes("wrong")
  ) {
    return {
      status: "invalid_credentials",
      userMessage: "Email or password did not match. Check your details or reset your password.",
    };
  }
  if (lower.includes("network") || lower.includes("fetch")) {
    return {
      status: "network_error",
      userMessage: "Unable to reach the authentication service. Check your connection and retry.",
    };
  }
  return {
    status: "invalid_credentials",
    userMessage: message || "Sign-in could not be completed.",
  };
}

export function AuthEditorialLayout({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto grid max-w-5xl grid-cols-1 gap-8 lg:grid-cols-[1fr_1.05fr] lg:items-start lg:gap-12">
      <aside className="space-y-5 rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-sage)] p-6 sm:p-8">
        <p className="text-xs font-semibold text-[var(--sd-teal)]">{eyebrow}</p>
        <h1 className="font-serif text-3xl leading-tight font-normal text-[var(--sd-ink)] sm:text-4xl">
          {title}
        </h1>
        <p className="text-sm leading-relaxed text-[var(--sd-ink)]">{description}</p>

        <div className="space-y-2.5 border-t border-[var(--sd-border)] pt-4 text-xs text-[var(--sd-ink)]">
          <p className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--sd-teal)]" aria-hidden="true" />
            <span>Free initial pilot · up to 100 registered users · India hotels</span>
          </p>
          <p className="flex items-center gap-2">
            <Lock className="h-4 w-4 shrink-0 text-[var(--sd-teal)]" aria-hidden="true" />
            <span>StayDrop never asks for OTA passwords or payment card details</span>
          </p>
        </div>
      </aside>

      <div className="rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-6 shadow-[var(--sd-shadow-xs)] sm:p-8">
        {children}
      </div>
    </div>
  );
}

export function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = sanitizeReturnPath(searchParams.get("returnTo"));
  const supabase = useMemo(() => createBrowserSupabaseClient(), []);

  const prefersReducedMotion = Boolean(useReducedMotion());
  const fastTransition = getMotionTransition("fast", "enter", prefersReducedMotion);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState<AuthFormStatus>("idle");
  const [errorSummary, setErrorSummary] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});

  const isSubmitting = status === "submitting";

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const errors: { email?: string; password?: string } = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      errors.email = "Enter a valid email address.";
    }
    if (!password) {
      errors.password = "Enter your password.";
    }

    if (errors.email || errors.password) {
      setFieldErrors(errors);
      setErrorSummary("Please fix the highlighted fields before signing in.");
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
      const { error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error) {
        const classified = classifySupabaseAuthError(error.message, error.status);
        setStatus(classified.status);
        setErrorSummary(classified.userMessage);
        return;
      }

      setStatus("success");
      router.push(returnTo);
      router.refresh();
    } catch {
      setStatus("network_error");
      setErrorSummary(
        "Unable to reach the authentication service. Please check your connection and try again.",
      );
    }
  }

  async function handleGoogleSignIn() {
    setErrorSummary(null);
    if (!supabase) {
      setStatus("network_error");
      setErrorSummary(
        "Supabase Auth is not configured in this environment (NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY required).",
      );
      return;
    }

    setStatus("submitting");
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const redirectTo = `${origin}/auth/callback?returnTo=${encodeURIComponent(returnTo)}`;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo },
    });

    if (error) {
      const classified = classifySupabaseAuthError(error.message, error.status);
      setStatus(classified.status);
      setErrorSummary(classified.userMessage);
    }
  }

  return (
    <AuthEditorialLayout
      eyebrow="Sign in"
      title="Welcome back to StayDrop."
      description="Sign in to track active reservations, inspect price history, and manage your alert channels."
    >
      <div className="space-y-5">
        <Button
          type="button"
          variant="outline"
          disabled={isSubmitting}
          onClick={handleGoogleSignIn}
          className="w-full"
        >
          <span>Continue with Google</span>
        </Button>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-[var(--sd-border)]" />
          <span className="mx-3 shrink text-xs text-[var(--sd-muted)]">or use email</span>
          <div className="flex-grow border-t border-[var(--sd-border)]" />
        </div>

        <AnimatePresence>
          {errorSummary && (
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={fastTransition}
            >
              <ErrorState title="Sign-in issue" message={errorSummary} />
            </motion.div>
          )}
        </AnimatePresence>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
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

          <FormField label="Password" required error={fieldErrors.password}>
            {({ id, describedBy, invalid }) => (
              <div className="relative flex items-center">
                <Input
                  id={id}
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  disabled={isSubmitting}
                  state={invalid ? "error" : "default"}
                  aria-describedby={describedBy}
                  className="pr-11"
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) {
                      setFieldErrors((p) => ({ ...p, password: undefined }));
                    }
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

          <div className="flex items-center justify-between text-xs">
            <Link
              href="/recover-access"
              className="font-medium text-[var(--sd-teal)] hover:underline"
            >
              Forgot password?
            </Link>
            <Link
              href={`/sign-up?returnTo=${encodeURIComponent(returnTo)}`}
              className={cn("font-medium text-[var(--sd-ink)] hover:underline")}
            >
              Create account
            </Link>
          </div>

          <Button
            type="submit"
            variant="primary"
            loading={isSubmitting}
            className="w-full"
          >
            {isSubmitting ? "Signing in..." : "Sign in"}
          </Button>
        </form>
      </div>
    </AuthEditorialLayout>
  );
}
