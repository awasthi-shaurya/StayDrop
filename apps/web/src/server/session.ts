import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { AuthSessionSummary } from "@staydrop/api-client/auth-session";

export function getPublicSupabaseConfig(): {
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

export async function getServerSession(): Promise<AuthSessionSummary> {
  const cookieStore = await cookies();
  const { url, anonKey, configured } = getPublicSupabaseConfig();
  if (!configured) {
    return {
      status: "unauthenticated",
      authenticated: false,
      user_id: null,
      email: null,
      display_name: null,
    };
  }

  try {
    const supabase = createServerClient(url, anonKey, {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // Cookie writes inside Server Components are ignored when read-only.
          }
        },
      },
    });

    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      return {
        status: "unauthenticated",
        authenticated: false,
        user_id: null,
        email: null,
        display_name: null,
      };
    }

    const metadataName =
      typeof data.user.user_metadata?.full_name === "string"
        ? data.user.user_metadata.full_name
        : typeof data.user.user_metadata?.name === "string"
          ? data.user.user_metadata.name
          : null;

    return {
      status: "authenticated",
      authenticated: true,
      user_id: data.user.id,
      email: data.user.email ?? null,
      display_name: metadataName,
    };
  } catch {
    return {
      status: "unauthenticated",
      authenticated: false,
      user_id: null,
      email: null,
      display_name: null,
    };
  }
}
