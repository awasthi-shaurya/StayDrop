export interface AuthSessionSummary {
  status: "loading" | "authenticated" | "unauthenticated";
  authenticated: boolean;
  user_id: string | null;
  email: string | null;
  display_name?: string | null;
  expired?: boolean;
}

const PROTECTED_APP_PREFIXES = [
  "/dashboard",
  "/bookings",
  "/alerts",
  "/settings",
  "/privacy/export",
  "/privacy/delete",
  "/assistant",
  "/agency",
] as const;

const AUTH_ROUTE_PREFIXES = ["/sign-in", "/sign-up", "/recover-access"] as const;

export function isProtectedAppPath(pathname: string): boolean {
  return PROTECTED_APP_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function isAuthRoutePath(pathname: string): boolean {
  return AUTH_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function isTravellerWorkspacePath(pathname: string): boolean {
  const travellerPrefixes = [
    "/dashboard",
    "/bookings",
    "/alerts",
    "/settings",
    "/privacy/export",
    "/privacy/delete",
    "/assistant",
    "/searches",
  ] as const;
  return travellerPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function sanitizeReturnPath(rawPath: string | null | undefined): string {
  if (!rawPath) return "/dashboard";
  const trimmed = rawPath.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return "/dashboard";
  }
  return trimmed;
}

export function buildLoginRedirectUrl(returnPath: string): string {
  const safePath = sanitizeReturnPath(returnPath);
  return `/sign-in?returnTo=${encodeURIComponent(safePath)}`;
}
