import type { ReactNode } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  buildLoginRedirectUrl,
  isProtectedAppPath,
} from "@staydrop/api-client/auth-session";
import { TravellerRouteShell } from "@/components/app-navigation";
import { getServerSession } from "@/server/session";

export const dynamic = "force-dynamic";

export default async function TravellerLayout({ children }: { children: ReactNode }) {
  const session = await getServerSession();
  const headerStore = await headers();
  const serverPath =
    headerStore.get("x-invoke-path") ??
    headerStore.get("x-matched-path") ??
    headerStore.get("next-url") ??
    "";

  if (!session.authenticated && serverPath && isProtectedAppPath(serverPath)) {
    redirect(buildLoginRedirectUrl(serverPath));
  }

  return <TravellerRouteShell initialSession={session}>{children}</TravellerRouteShell>;
}
