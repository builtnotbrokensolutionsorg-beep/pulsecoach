import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseEnv } from "@/lib/env";

const PROTECTED = ["/today", "/plans", "/trends", "/onboarding"];

/** Refreshes the session cookie, finishes email confirmation, and guards signed-in screens. */
export async function proxy(request: NextRequest) {
  const env = supabaseEnv();
  const { pathname, searchParams } = request.nextUrl;
  const isProtected = PROTECTED.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  if (!env) {
    return isProtected
      ? NextResponse.redirect(new URL("/", request.url))
      : NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });
  const cacheHeaders: Record<string, string> = {};

  const supabase = createServerClient(env.url, env.key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        Object.assign(cacheHeaders, headers);
      },
    },
  });

  const redirectTo = (path: string) => {
    const redirect = NextResponse.redirect(new URL(path, request.url));
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    for (const [key, value] of Object.entries(cacheHeaders)) redirect.headers.set(key, value);
    return redirect;
  };

  // The confirmation email sends people back to "/?code=..."
  const code = pathname === "/" ? searchParams.get("code") : null;
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    return redirectTo(error ? "/?notice=confirmed" : "/");
  }

  const { data } = await supabase.auth.getClaims();
  if (!data?.claims && isProtected) return redirectTo("/");

  for (const [key, value] of Object.entries(cacheHeaders)) response.headers.set(key, value);
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icons/|sw.js|manifest.webmanifest|.*\\.png$).*)"],
};
