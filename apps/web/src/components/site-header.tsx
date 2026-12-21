"use client";

import type { ReactNode } from "react";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import {
  ArrowLeft,
  ChevronDown,
  LogOut,
  Menu,
  Search,
  User as UserIcon,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  buildLoginRedirectUrl,
  isAuthRoutePath,
  isTravellerWorkspacePath,
  type AuthSessionSummary,
} from "@staydrop/api-client/auth-session";
import { Button, buttonVariants, cn } from "@staydrop/ui/button";
import { Drawer } from "@staydrop/ui/dialog";
import { getMotionTransition } from "@staydrop/ui/typography";
import { Skeleton } from "./loading-state";
import { SiteFooter } from "./site-footer";

export function isSupabaseEnvConfigured(): {
  url: string;
  anonKey: string;
  configured: boolean;
} {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";
  const configured =
    url.length > 0 &&
    anonKey.length > 0 &&
    !url.includes("your-project-ref.supabase.co") &&
    !anonKey.includes("your-supabase-anon-key");
  return { url, anonKey, configured };
}

export function createBrowserSupabaseClient() {
  const { url, anonKey, configured } = isSupabaseEnvConfigured();
  if (!configured) {
    return null;
  }
  return createBrowserClient(url, anonKey);
}

export function useSupabaseBrowserSession(
  initialSession?: AuthSessionSummary,
): AuthSessionSummary & { signOut: () => Promise<void> } {
  const router = useRouter();
  const [session, setSession] = useState<AuthSessionSummary>(
    initialSession ?? {
      status: "loading",
      authenticated: false,
      user_id: null,
      email: null,
      display_name: null,
    },
  );

    const wasAuthenticatedRef = useRef(Boolean(initialSession?.authenticated));
    const manualSignOutRef = useRef(false);

    const supabase = useMemo(() => createBrowserSupabaseClient(), []);

    useEffect(() => {
      if (initialSession) {
        setSession(initialSession);
        if (initialSession.authenticated) {
          wasAuthenticatedRef.current = true;
        }
      }
    }, [initialSession]);

  useEffect(() => {
    if (!supabase) {
      setSession((prev) =>
        prev.status === "loading"
          ? {
              status: "unauthenticated",
              authenticated: false,
              user_id: null,
              email: null,
              display_name: null,
            }
          : prev,
      );
      return;
    }

    let active = true;

    supabase.auth
      .getUser()
      .then(({ data, error }) => {
        if (!active) return;
        if (error || !data.user) {
          setSession({
            status: "unauthenticated",
            authenticated: false,
            user_id: null,
            email: null,
            display_name: null,
          });
          return;
        }
        const name =
          typeof data.user.user_metadata?.full_name === "string"
            ? data.user.user_metadata.full_name
            : null;
        setSession({
          status: "authenticated",
          authenticated: true,
          user_id: data.user.id,
          email: data.user.email ?? null,
          display_name: name,
        });
      })
      .catch(() => {
        if (!active) return;
        setSession({
          status: "unauthenticated",
          authenticated: false,
          user_id: null,
          email: null,
          display_name: null,
        });
      });

    const { data: subscription } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return;
      if (!nextSession?.user) {
        const didExpire =
          wasAuthenticatedRef.current &&
          !manualSignOutRef.current &&
          event === "SIGNED_OUT";
        wasAuthenticatedRef.current = false;
        setSession({
          status: "unauthenticated",
          authenticated: false,
          user_id: null,
          email: null,
          display_name: null,
          expired: didExpire,
        });
      } else {
        wasAuthenticatedRef.current = true;
        manualSignOutRef.current = false;
        const name =
          typeof nextSession.user.user_metadata?.full_name === "string"
            ? nextSession.user.user_metadata.full_name
            : null;
        setSession({
          status: "authenticated",
          authenticated: true,
          user_id: nextSession.user.id,
          email: nextSession.user.email ?? null,
          display_name: name,
          expired: false,
        });
      }
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, [supabase]);

  const signOut = useCallback(async () => {
    manualSignOutRef.current = true;
    wasAuthenticatedRef.current = false;
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSession({
      status: "unauthenticated",
      authenticated: false,
      user_id: null,
      email: null,
      display_name: null,
      expired: false,
    });
    router.push("/");
    router.refresh();
  }, [router, supabase]);

  return { ...session, signOut };
}

export function RouteTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const prefersReducedMotion = Boolean(useReducedMotion());
  const transition = getMotionTransition("normal", "enter", prefersReducedMotion);

  return (
    <motion.div
      key={pathname}
      initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={transition}
    >
      {children}
    </motion.div>
  );
}

interface PublicNavItem {
  label: string;
  href: string;
  matchPrefix: string;
  gated?: boolean;
}

const PUBLIC_NAV_ITEMS: PublicNavItem[] = [
  { label: "Explore stays", href: "/searches", matchPrefix: "/searches" },
  { label: "How it works", href: "/how-it-works", matchPrefix: "/how-it-works" },
  { label: "My bookings", href: "/bookings", matchPrefix: "/bookings", gated: true },
];

export function SiteHeader({
  initialSession,
}: {
  initialSession?: AuthSessionSummary;
}) {
  const pathname = usePathname();
  const underlineGroup = useId();
  const prefersReducedMotion = Boolean(useReducedMotion());
  const underlineTransition = getMotionTransition("fast", "layout", prefersReducedMotion);
  const dropdownTransition = getMotionTransition("micro", "enter", prefersReducedMotion);

  const session = useSupabaseBrowserSession(initialSession);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const mobileTriggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setDrawerOpen(false);
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [menuOpen]);

  function handleDrawerChange(nextOpen: boolean) {
    setDrawerOpen(nextOpen);
    if (!nextOpen) {
      requestAnimationFrame(() => mobileTriggerRef.current?.focus());
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--sd-border)] bg-[var(--sd-surface)]">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <Link
            href="/"
            className="font-serif text-xl font-medium tracking-tight text-[var(--sd-ink)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--sd-focus-ring)]"
          >
            StayDrop
          </Link>

          <nav aria-label="Primary navigation" className="hidden md:flex md:items-center md:gap-6">
            {PUBLIC_NAV_ITEMS.map((item) => {
              const isActive =
                pathname === item.matchPrefix ||
                pathname.startsWith(`${item.matchPrefix}/`);
              const resolvedHref =
                item.gated && !session.authenticated
                  ? buildLoginRedirectUrl(item.href)
                  : item.href;

              return (
                <Link
                  key={item.label}
                  href={resolvedHref}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "relative inline-flex min-h-11 items-center px-1 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sd-focus-ring)]",
                    isActive
                      ? "text-[var(--sd-teal)]"
                      : "text-[var(--sd-ink)] hover:text-[var(--sd-teal)]",
                  )}
                >
                  <span>{item.label}</span>
                  {isActive &&
                    (prefersReducedMotion ? (
                      <span
                        aria-hidden="true"
                        className="absolute right-0 bottom-0 left-0 h-0.5 bg-[var(--sd-teal)]"
                      />
                    ) : (
                      <motion.span
                        layoutId={`public-nav-underline-${underlineGroup}`}
                        transition={underlineTransition}
                        aria-hidden="true"
                        className="absolute right-0 bottom-0 left-0 h-0.5 bg-[var(--sd-teal)]"
                      />
                    ))}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden md:flex md:items-center md:gap-3">
          <Link
            href="/searches"
            className={cn(buttonVariants({ variant: "primary", size: "sm" }))}
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Search</span>
          </Link>

          {session.status === "loading" ? (
            <Skeleton className="h-9 w-24" />
          ) : session.authenticated ? (
            <div className="relative">
              <button
                ref={menuButtonRef}
                type="button"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="inline-flex min-h-11 sm:min-h-10 items-center gap-2 rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-paper)] px-3 py-1.5 text-sm font-medium text-[var(--sd-ink)] hover:bg-[var(--sd-paper-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sd-focus-ring)]"
              >
                <UserIcon className="h-4 w-4 text-[var(--sd-teal)]" aria-hidden="true" />
                <span className="max-w-32 truncate">
                  {session.display_name || session.email || "Account"}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-[var(--sd-muted)]" aria-hidden="true" />
              </button>

              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    role="menu"
                    initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                    transition={dropdownTransition}
                    className="absolute right-0 mt-2 w-52 rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-1.5 shadow-[var(--sd-shadow-sm)]"
                  >
                    <Link
                      role="menuitem"
                      href="/dashboard"
                      className="block rounded-[var(--sd-radius-sm)] px-3 py-2 text-sm text-[var(--sd-ink)] hover:bg-[var(--sd-paper)]"
                    >
                      Dashboard
                    </Link>
                    <Link
                      role="menuitem"
                      href="/bookings"
                      className="block rounded-[var(--sd-radius-sm)] px-3 py-2 text-sm text-[var(--sd-ink)] hover:bg-[var(--sd-paper)]"
                    >
                      My bookings
                    </Link>
                    <Link
                      role="menuitem"
                      href="/settings/profile"
                      className="block rounded-[var(--sd-radius-sm)] px-3 py-2 text-sm text-[var(--sd-ink)] hover:bg-[var(--sd-paper)]"
                    >
                      Settings
                    </Link>
                    <button
                      role="menuitem"
                      type="button"
                      onClick={session.signOut}
                      className="mt-1 flex w-full items-center gap-2 rounded-[var(--sd-radius-sm)] border-t border-[var(--sd-border)] px-3 py-2 text-left text-sm text-[var(--sd-error-fg)] hover:bg-[var(--sd-error-bg)]"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Sign out</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <Link
              href="/sign-in"
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              Login
            </Link>
          )}
        </div>

        <button
          ref={mobileTriggerRef}
          type="button"
          aria-label="Open navigation menu"
          aria-expanded={drawerOpen}
          onClick={() => handleDrawerChange(true)}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] text-[var(--sd-ink)] hover:bg-[var(--sd-paper-subtle)] md:hidden"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <Drawer
        open={drawerOpen}
        onOpenChange={handleDrawerChange}
        title="StayDrop"
        side="right"
      >
        <nav aria-label="Mobile navigation" className="flex flex-col gap-2 pb-6">
          {PUBLIC_NAV_ITEMS.map((item) => {
            const isActive =
              pathname === item.matchPrefix || pathname.startsWith(`${item.matchPrefix}/`);
            const resolvedHref =
              item.gated && !session.authenticated
                ? buildLoginRedirectUrl(item.href)
                : item.href;

            return (
              <Link
                key={item.label}
                href={resolvedHref}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center rounded-[var(--sd-radius-md)] px-3 text-base font-medium",
                  isActive
                    ? "bg-[var(--sd-sage)] text-[var(--sd-teal)]"
                    : "text-[var(--sd-ink)] hover:bg-[var(--sd-paper)]",
                )}
              >
                {item.label}
              </Link>
            );
          })}

          <div className="my-2 border-t border-[var(--sd-border)]" />

          <Link
            href="/searches"
            className={cn(buttonVariants({ variant: "primary", size: "md" }), "w-full")}
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>Search hotels</span>
          </Link>

          {session.status === "loading" ? (
            <Skeleton className="mt-2 h-11 w-full" />
          ) : session.authenticated ? (
            <div className="mt-2 space-y-2">
              <Link
                href="/dashboard"
                className={cn(buttonVariants({ variant: "outline", size: "md" }), "w-full")}
              >
                Dashboard
              </Link>
              <Button variant="ghost" className="w-full" onClick={session.signOut}>
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sign out
              </Button>
            </div>
          ) : (
            <Link
              href="/sign-in"
              className={cn(buttonVariants({ variant: "outline", size: "md" }), "mt-2 w-full")}
            >
              Login
            </Link>
          )}
        </nav>
      </Drawer>
    </header>
  );
}

export function RootShellRouter({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  if (isTravellerWorkspacePath(pathname)) {
    return <>{children}</>;
  }

  if (isAuthRoutePath(pathname)) {
    return (
      <div className="flex min-h-dvh flex-col bg-[var(--sd-paper)]">
        <header className="border-b border-[var(--sd-border)] bg-[var(--sd-paper)]">
          <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
            <Link
              href="/"
              className="font-serif text-xl font-medium tracking-tight text-[var(--sd-ink)]"
            >
              StayDrop
            </Link>
            <Link
              href="/"
              className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-[var(--sd-teal)] hover:underline"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to StayDrop</span>
            </Link>
          </div>
        </header>
        <main id="main-content" tabIndex={-1} className="flex-1 px-4 py-10 focus:outline-none sm:px-6">
          <RouteTransition>{children}</RouteTransition>
        </main>
        <SiteFooter />
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--sd-paper)]">
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="flex-1 pb-[max(1rem,env(safe-area-inset-bottom))] focus:outline-none">
        <RouteTransition>{children}</RouteTransition>
      </main>
      <SiteFooter />
    </div>
  );
}
