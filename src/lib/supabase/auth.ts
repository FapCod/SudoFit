import "server-only";
import { NextResponse } from "next/server";
import type { User } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export class ApiHttpError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export interface AuthenticatedContext {
  user: User;
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>;
}

/**
 * Valida sesion autenticada contra Supabase Auth (getUser) en servidor.
 * Nunca confia en parametros usuario_id provenientes del cliente.
 */
export async function requireAuthenticatedContext(): Promise<AuthenticatedContext> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw new ApiHttpError(
      401,
      "NO_AUTORIZADO",
      "Sesion no valida o expirada. Inicia sesion nuevamente.",
    );
  }

  return { user, supabase };
}

/**
 * Verificacion explicita de propiedad (Ownership check) en servidor
 * como segunda barrera adicional a RLS en PostgreSQL.
 */
export function assertOwnership(
  recordOwnerId: string | null | undefined,
  authenticatedUserId: string,
): void {
  if (!recordOwnerId || recordOwnerId !== authenticatedUserId) {
    throw new ApiHttpError(
      403,
      "ACCESO_DENEGADO",
      "No tienes permiso para acceder o modificar este recurso.",
    );
  }
}

export function toErrorResponse(error: unknown): NextResponse {
  if (error instanceof ApiHttpError) {
    return NextResponse.json(
      { ok: false, codigo: error.code, error: error.message },
      { status: error.status },
    );
  }

  return NextResponse.json(
    {
      ok: false,
      codigo: "ERROR_INTERNO",
      error: "Ocurrio un error procesando la solicitud.",
    },
    { status: 500 },
  );
}
