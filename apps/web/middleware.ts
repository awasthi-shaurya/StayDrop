import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  buildLoginRedirectUrl,
  isProtectedAppPath,
} from "@staydrop/api-client/auth-session";

function getSupabaseEnv(): { url: string; anonKey: string; configured: boolean } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";
  const configured =
    url.length > 0 &&
    anonKey.length > 0 &&
    !url.includes("your-project-ref.supabase.co") &&
    !anonKey.includes("your-supabase-anon-key");

  return { url, anonKey, configured };
}

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const protectedRoute = isProtectedAppPath(pathname);
  const { url, anonKey, configured } = getSupabaseEnv();

  let response = NextResponse.next({
    request: { headers: request.headers },
  });

  if (!configured) {
    if (protectedRoute) {
      const loginUrl = new URL(
        buildLoginRedirectUrl(`${pathname}${search}`),
        request.url,
      );
      return NextResponse.redirect(loginUrl);
    }
    return response;
  }

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({
          request: { headers: request.headers },
        });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (protectedRoute && !user) {
    const loginUrl = new URL(
      buildLoginRedirectUrl(`${pathname}${search}`),
      request.url,
    );
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/).*)"],
};
