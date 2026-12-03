import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { getPublicEnv } from "@/lib/env.public";
import type { Database } from "@/types/database";

const PROTECTED_PAGE_PREFIXES = [
  "/dashboard",
  "/entrenar",
  "/nutricion",
  "/progreso",
  "/alarmas",
  "/perfil",
  "/onboarding",
];

const AUTH_PAGES = ["/login", "/registro"];

function matchesPrefix(pathname: string, prefixes: string[]): boolean {
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

/**
 * Proxy de seguridad y refresco de sesion Supabase (Next.js 16).
 * Intercepta rutas privadas y /api/private/* antes de ejecutar render o handlers.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const env = getPublicEnv();
  const supabase = createServerClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isPrivateApi = pathname.startsWith("/api/private");
  const isProtectedPage = matchesPrefix(pathname, PROTECTED_PAGE_PREFIXES);
  const isAuthPage = matchesPrefix(pathname, AUTH_PAGES);

  if (!user && isPrivateApi) {
    return NextResponse.json(
      {
        ok: false,
        codigo: "NO_AUTORIZADO",
        error: "Autenticacion requerida para acceder a este endpoint privado.",
      },
      { status: 401 },
    );
  }

  if (!user && isProtectedPage) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl, 307);
  }

  if (user && isAuthPage) {
    const dashboardUrl = request.nextUrl.clone();
    dashboardUrl.pathname = "/dashboard";
    dashboardUrl.search = "";
    return NextResponse.redirect(dashboardUrl, 307);
  }

  return response;
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/entrenar/:path*",
    "/nutricion/:path*",
    "/progreso/:path*",
    "/alarmas/:path*",
    "/perfil/:path*",
    "/onboarding/:path*",
    "/api/private/:path*",
    "/login",
    "/registro",
  ],
};
