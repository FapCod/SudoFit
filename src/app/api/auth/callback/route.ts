import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { safeServerLogger } from "@/lib/security/logger";

function sanitizeRedirectPath(rawNext: string | null): string {
  if (!rawNext || !rawNext.startsWith("/") || rawNext.startsWith("//")) {
    return "/dashboard";
  }
  return rawNext;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const nextPath = sanitizeRedirectPath(searchParams.get("next"));

  if (!code) {
    return NextResponse.redirect(
      new URL("/login?error=codigo_faltante", origin),
      307,
    );
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    safeServerLogger.warn("auth_callback_error", { code: error.code });
    return NextResponse.redirect(
      new URL("/login?error=sesion_invalida", origin),
      307,
    );
  }

  return NextResponse.redirect(new URL(nextPath, origin), 307);
}
