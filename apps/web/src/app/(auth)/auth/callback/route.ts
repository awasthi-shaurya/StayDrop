import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { sanitizeReturnPath } from "@staydrop/api-client/auth-session";
import { getPublicSupabaseConfig } from "@/server/session";

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const nextPath = sanitizeReturnPath(
    requestUrl.searchParams.get("returnTo") ?? requestUrl.searchParams.get("next"),
  );

  const { url, anonKey, configured } = getPublicSupabaseConfig();
  if (!configured || !code) {
    return NextResponse.redirect(new URL("/sign-in?error=auth_callback_unavailable", request.url));
  }

  const cookieStore = await cookies();
  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          cookieStore.set(name, value, options);
        });
      },
    },
  });

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(new URL("/sign-in?error=auth_callback_failed", request.url));
  }

  return NextResponse.redirect(new URL(nextPath, request.url));
}
