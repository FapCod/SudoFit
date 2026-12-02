import { NextResponse } from "next/server";
import { requireAuthenticatedContext } from "@/lib/supabase/auth";
import { handleApiError, parseJsonBody } from "@/lib/api/http";
import { crearAlarmaSchema } from "@/lib/schemas/sudofit";
import { safeServerLogger } from "@/lib/security/logger";

export async function GET() {
  try {
    const { user, supabase } = await requireAuthenticatedContext();

    const { data: alarmas, error } = await supabase
      .from("alarmas_usuario")
      .select("*")
      .eq("usuario_id", user.id)
      .order("hora_alarma", { ascending: true });

    if (error) {
      safeServerLogger.error("alarmas_get_error", { code: error.code });
      return NextResponse.json(
        {
          ok: false,
          codigo: "DB_ERROR",
          error: "Error cargando las alarmas internas.",
        },
        { status: 500 },
      );
    }

    return NextResponse.json({ ok: true, alarmas: alarmas ?? [] });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const { user, supabase } = await requireAuthenticatedContext();
    const input = await parseJsonBody(request, crearAlarmaSchema);

    const horaNormalizada =
      input.hora_alarma.length === 5
        ? `${input.hora_alarma}:00`
        : input.hora_alarma;

    const { data: alarma, error } = await supabase
      .from("alarmas_usuario")
      .insert({
        usuario_id: user.id,
        etiqueta: input.etiqueta,
        hora_alarma: horaNormalizada,
        dias_semana: Array.from(new Set(input.dias_semana)).sort((a, b) => a - b),
        sonido_activo: input.sonido_activo,
        activa: input.activa,
      })
      .select("*")
      .single();

    if (error || !alarma) {
      safeServerLogger.error("alarma_insert_error", { code: error?.code });
      return NextResponse.json(
        { ok: false, codigo: "DB_ERROR", error: "No se pudo crear la alarma." },
        { status: 500 },
      );
    }

    return NextResponse.json({ ok: true, alarma }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
