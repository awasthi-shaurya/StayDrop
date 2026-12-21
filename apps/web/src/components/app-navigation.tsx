"use client";

import type { ReactNode } from "react";
import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  BookOpen,
  ChevronRight,
  Clock,
  Compass,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  User as UserIcon,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useAlerts } from "@staydrop/api-client/alerts";
import {
  buildLoginRedirectUrl,
  isProtectedAppPath,
  type AuthSessionSummary,
} from "@staydrop/api-client/auth-session";
import { Button, cn } from "@staydrop/ui/button";
import { Drawer } from "@staydrop/ui/dialog";
import { getMotionTransition } from "@staydrop/ui/typography";
import { LoadingState, Skeleton } from "./loading-state";
import { SiteFooter } from "./site-footer";
import { RouteTransition, SiteHeader, useSupabaseBrowserSession } from "./site-header";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function Breadcrumbs({
  items,
  className,
}: {
  items: BreadcrumbItem[];
  className?: string;
}) {
  if (items.length === 0) {
    return null;
  }

  return (
    <nav aria-label="Breadcrumb" className={cn("mb-4", className)}>
      <ol className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--sd-muted)]">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5">
              {idx > 0 && (
                <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              {isLast || !item.href ? (
                <span
                  aria-current={isLast ? "page" : undefined}
                  className={cn(isLast ? "font-medium text-[var(--sd-ink)]" : undefined)}
                >
                  {item.label}
                </span>
              ) : (
                <Link
                  href={item.href}
                  className="hover:text-[var(--sd-teal)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sd-focus-ring)]"
                >
                  {item.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

interface AppNavItem {
  label: string;
  href: string;
  matchPrefix: string;
  icon: ReactNode;
  disabled?: boolean;
  showAlertCount?: boolean;
}

const APP_NAV_ITEMS: AppNavItem[] = [
  {
    label: "Overview",
    href: "/dashboard",
    matchPrefix: "/dashboard",
    icon: <LayoutDashboard className="h-4 w-4 shrink-0" aria-hidden="true" />,
  },
  {
    label: "Explore hotels",
    href: "/searches",
    matchPrefix: "/searches",
    icon: <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />,
  },
  {
    label: "My bookings",
    href: "/bookings",
    matchPrefix: "/bookings",
    icon: <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />,
  },
  {
    label: "Price alerts",
    href: "/alerts",
    matchPrefix: "/alerts",
    icon: <Bell className="h-4 w-4 shrink-0" aria-hidden="true" />,
    showAlertCount: true,
  },
  {
    label: "Price history",
    href: "/bookings",
    matchPrefix: "/bookings-history",
    icon: <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />,
  },
  {
    label: "Settings",
    href: "/settings/profile",
    matchPrefix: "/settings",
    icon: <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />,
  },
];

function SidebarLinks({
  pathname,
  unreadCount,
  onNavigate,
}: {
  pathname: string;
  unreadCount: number | null;
  onNavigate?: () => void;
}) {
  const indicatorGroup = useId();
  const prefersReducedMotion = Boolean(useReducedMotion());
  const transition = getMotionTransition("fast", "layout", prefersReducedMotion);

  return (
    <nav aria-label="Application navigation" className="flex flex-col gap-1">
      {APP_NAV_ITEMS.map((item) => {
        const isHistoryRoute =
          item.label === "Price history" && /^\/bookings\/[^/]+\/history/.test(pathname);
        const isBookingsRoot =
          item.label === "My bookings" &&
          (pathname === "/bookings" ||
            (pathname.startsWith("/bookings/") && !/^\/bookings\/[^/]+\/history/.test(pathname)));
        const isStandardActive =
          item.label !== "Price history" &&
          item.label !== "My bookings" &&
          (pathname === item.matchPrefix || pathname.startsWith(`${item.matchPrefix}/`));

        const isActive = isHistoryRoute || isBookingsRoot || isStandardActive;

        if (item.disabled) {
          return (
            <span
              key={item.label}
              aria-disabled="true"
              className="flex min-h-11 cursor-not-allowed items-center gap-3 rounded-[var(--sd-radius-md)] px-3 py-2 text-sm text-[var(--sd-muted)] opacity-55"
            >
              {item.icon}
              <span>{item.label}</span>
            </span>
          );
        }

        return (
          <Link
            key={item.label}
            href={item.href}
            onClick={onNavigate}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "relative flex min-h-11 items-center justify-between gap-2 rounded-[var(--sd-radius-md)] px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sd-focus-ring)]",
              isActive
                ? "bg-[var(--sd-sage)] text-[var(--sd-teal)]"
                : "text-[var(--sd-ink)] hover:bg-[var(--sd-paper)] hover:text-[var(--sd-teal)]",
            )}
          >
            <span className="flex items-center gap-3">
              {isActive &&
                (prefersReducedMotion ? (
                  <span
                    aria-hidden="true"
                    className="absolute top-2 bottom-2 left-0 w-0.5 rounded bg-[var(--sd-teal)]"
                  />
                ) : (
                  <motion.span
                    layoutId={`app-nav-indicator-${indicatorGroup}`}
                    transition={transition}
                    aria-hidden="true"
                    className="absolute top-2 bottom-2 left-0 w-0.5 rounded bg-[var(--sd-teal)]"
                  />
                ))}
              {item.icon}
              <span>{item.label}</span>
            </span>

            {item.showAlertCount && unreadCount !== null && unreadCount > 0 && (
              <span
                aria-label={`${unreadCount} unread alerts`}
                className="rounded-[var(--sd-radius-sm)] border border-[var(--sd-info-border)] bg-[var(--sd-info-bg)] px-1.5 py-0.5 font-mono text-xs tabular-nums text-[var(--sd-info-fg)]"
              >
                {unreadCount}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

export function AppNavigation({
  initialSession,
  children,
}: {
  initialSession?: AuthSessionSummary;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const session = useSupabaseBrowserSession(initialSession);
  const alertsState = useAlerts();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerTriggerRef = useRef<HTMLButtonElement | null>(null);

  const unreadCount =
    alertsState.status === "success" ? alertsState.data.unread_count : null;

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  function handleDrawerChange(nextOpen: boolean) {
    setDrawerOpen(nextOpen);
    if (!nextOpen) {
      requestAnimationFrame(() => drawerTriggerRef.current?.focus());
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--sd-paper)] lg:flex-row">
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between lg:border-r lg:border-[var(--sd-border)] lg:bg-[var(--sd-surface)] lg:p-4">
        <div className="space-y-6">
          <div className="px-2 pt-1">
            <Link
              href="/dashboard"
              className="font-serif text-xl font-medium tracking-tight text-[var(--sd-ink)]"
            >
              StayDrop
            </Link>
          </div>
          <SidebarLinks pathname={pathname} unreadCount={unreadCount} />
        </div>

        <div className="border-t border-[var(--sd-border)] pt-4">
          {session.status === "loading" ? (
            <Skeleton className="h-12 w-full" />
          ) : (
            <div className="space-y-2">
              <div className="flex items-center gap-2.5 px-2">
                <UserIcon className="h-4 w-4 shrink-0 text-[var(--sd-teal)]" aria-hidden="true" />
                <span className="truncate text-xs font-medium text-[var(--sd-ink)]">
                  {session.display_name || session.email || "Signed-in account"}
                </span>
              </div>
              <Button variant="ghost" size="sm" className="w-full justify-start" onClick={session.signOut}>
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Sign out
              </Button>
            </div>
          )}
        </div>
      </aside>

      {/* Tablet & Mobile top bar + drawer */}
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-[var(--sd-border)] bg-[var(--sd-surface)] px-4 lg:hidden">
        <div className="flex items-center gap-3">
          <button
            ref={drawerTriggerRef}
            type="button"
            aria-label="Open workspace navigation"
            aria-expanded={drawerOpen}
            onClick={() => handleDrawerChange(true)}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] text-[var(--sd-ink)] hover:bg-[var(--sd-paper-subtle)]"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
          <Link href="/dashboard" className="font-serif text-lg font-medium text-[var(--sd-ink)]">
            StayDrop
          </Link>
        </div>

        <Link
          href="/settings/profile"
          aria-label="Account settings"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--sd-radius-md)] px-2 text-xs font-medium text-[var(--sd-ink)] hover:bg-[var(--sd-paper)]"
        >
          <UserIcon className="h-4 w-4 text-[var(--sd-teal)]" aria-hidden="true" />
          <span className="hidden sm:inline">
            {session.display_name || session.email || "Account"}
          </span>
        </Link>
      </header>

      <Drawer
        open={drawerOpen}
        onOpenChange={handleDrawerChange}
        title="StayDrop workspace"
        side="left"
      >
        <div className="flex h-full flex-col justify-between gap-6 pb-4">
          <SidebarLinks
            pathname={pathname}
            unreadCount={unreadCount}
            onNavigate={() => handleDrawerChange(false)}
          />
          <div className="border-t border-[var(--sd-border)] pt-4">
            <Button variant="outline" className="w-full" onClick={session.signOut}>
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign out
            </Button>
          </div>
        </div>
      </Drawer>

      <div className="flex min-w-0 flex-1 flex-col">
        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 px-4 py-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] focus:outline-none sm:px-6 lg:px-8"
        >
          <RouteTransition>{children}</RouteTransition>
        </main>
        <SiteFooter />
      </div>
    </div>
  );
}

export function TravellerRouteShell({
  initialSession,
  children,
}: {
  initialSession: AuthSessionSummary;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const session = useSupabaseBrowserSession(initialSession);
  const requiresAuth = isProtectedAppPath(pathname);

  useEffect(() => {
    if (requiresAuth && session.status === "unauthenticated" && !session.expired) {
      router.replace(buildLoginRedirectUrl(pathname));
    }
  }, [pathname, requiresAuth, router, session.expired, session.status]);

  if (requiresAuth && !session.authenticated) {
    if (session.expired) {
      return (
        <div className="flex min-h-dvh flex-col bg-[var(--sd-paper)]">
          <SiteHeader initialSession={session} />
          <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-lg flex-1 px-4 py-12 focus:outline-none sm:px-6">
            <div
              role="status"
              className="space-y-4 rounded-[var(--sd-radius-lg)] border border-[var(--sd-warning-border)] bg-[var(--sd-surface)] p-6 shadow-[var(--sd-shadow-xs)]"
            >
              <h1 className="font-serif text-2xl text-[var(--sd-ink)]">
                Your session expired
              </h1>
              <p className="text-sm text-[var(--sd-muted)]">
                Sign in again to continue where you left off. Your current route is preserved.
              </p>
              <Link
                href={buildLoginRedirectUrl(pathname)}
                className={cn(
                  "inline-flex min-h-11 items-center justify-center rounded-[var(--sd-radius-md)] bg-[var(--sd-teal)] px-4 py-2 text-sm font-medium text-[var(--sd-surface)] hover:bg-[var(--sd-teal-hover)]",
                )}
              >
                Sign in again
              </Link>
            </div>
          </main>
          <SiteFooter />
        </div>
      );
    }

    return (
      <div className="flex min-h-dvh flex-col bg-[var(--sd-paper)]">
        <SiteHeader initialSession={session} />
        <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 focus:outline-none sm:px-6">
          <LoadingState label="Redirecting to sign in..." rows={2} />
        </main>
        <SiteFooter />
      </div>
    );
  }

  if (!session.authenticated) {
    return (
      <div className="flex min-h-dvh flex-col bg-[var(--sd-paper)]">
        <SiteHeader initialSession={session} />
        <main id="main-content" tabIndex={-1} className="flex-1 pb-[max(1rem,env(safe-area-inset-bottom))] focus:outline-none">
          <RouteTransition>{children}</RouteTransition>
        </main>
        <SiteFooter />
      </div>
    );
  }

  return <AppNavigation initialSession={session}>{children}</AppNavigation>;
}
