import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "@/lib/supabase/database.types";
import { getSupabaseEnv } from "@/lib/supabase/env";

const REFRESH_BUFFER_SECONDS = 300; // Chỉ gọi làm mới ở proxy khi token còn < 5 phút

function parseJwtExp(token: string): number | null {
  try {
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const json = JSON.parse(atob(padded)) as { exp?: number };
    return typeof json.exp === "number" ? json.exp : null;
  } catch {
    return null;
  }
}

/**
 * Kiểm tra nhanh cookie phiên Supabase cục bộ (0ms, không gọi mạng):
 * Nếu không có cookie phiên hoặc access_token còn hạn > 5 phút thì không chặn TTFB ở proxy
 * (các Server Component và Server Action vẫn tự xác thực getUser() an toàn).
 */
function shouldRefreshSessionInProxy(request: NextRequest): boolean {
  const authCookies = request.cookies
    .getAll()
    .filter((c) => c.name.includes("-auth-token"));

  if (authCookies.length === 0) return false;

  const combined = authCookies
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((c) => c.value)
    .join("");

  try {
    const raw = combined.startsWith("base64-")
      ? atob(combined.slice(7))
      : decodeURIComponent(combined);
    const parsed = JSON.parse(raw) as {
      access_token?: string;
      expires_at?: number;
    };

    const nowSec = Math.floor(Date.now() / 1000);
    if (typeof parsed.expires_at === "number") {
      return parsed.expires_at - nowSec < REFRESH_BUFFER_SECONDS;
    }
    if (typeof parsed.access_token === "string") {
      const exp = parseJwtExp(parsed.access_token);
      if (exp !== null) {
        return exp - nowSec < REFRESH_BUFFER_SECONDS;
      }
    }
  } catch {
    // Nếu định dạng cookie khác chuẩn, cho phép làm mới an toàn
    return true;
  }

  return false;
}

export async function proxy(request: NextRequest) {
  const env = getSupabaseEnv();
  if (!env || !shouldRefreshSessionInProxy(request)) {
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient<Database>(env.url, env.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options),
        );
      },
    },
  });

  await supabase.auth.getUser();

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|design-preview|preview/|icons/|reactions/|sw.js|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
