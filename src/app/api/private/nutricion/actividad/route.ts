import { NextResponse } from "next/server";
import { requireAuthenticatedContext } from "@/lib/supabase/auth";
import {
  getFechaIsoHoy,
  handleApiError,
  parseJsonBody,
} from "@/lib/api/http";
import { actualizarActividadDiariaSchema } from "@/lib/schemas/sudofit";
import { safeServerLogger } from "@/lib/security/logger";

export async function PATCH(request: Request) {
  try {
    const { user, supabase } = await requireAuthenticatedContext();
    const input = await parseJsonBody(request, actualizarActividadDiariaSchema);

    const { data: perfil } = await supabase
      .from("perfiles_usuario")
      .select("zona_horaria")
      .eq("id", user.id)
      .maybeSingle();

    const fecha =
      input.fecha ?? getFechaIsoHoy(perfil?.zona_horaria ?? "America/Lima");

    const { data: existente } = await supabase
      .from("registros_diarios")
      .select("*")
      .eq("usuario_id", user.id)
      .eq("fecha", fecha)
      .maybeSingle();

    const nuevasPausas =
      (existente?.pausas_activas_completadas ?? 0) +
      (input.incremento_pausas_activas ?? 0);

    const nuevosPasos =
      input.pasos_diarios !== undefined
        ? input.pasos_diarios
        : (existente?.pasos_diarios ?? 0);

    const checklistSaciedad =
      input.checklist_saciedad_completado !== undefined
        ? input.checklist_saciedad_completado
        : (existente?.checklist_saciedad_completado ?? false);

    const { data: actualizado, error } = await supabase
      .from("registros_diarios")
      .upsert(
        {
          usuario_id: user.id,
          fecha,
          pausas_activas_completadas: nuevasPausas,
          pasos_diarios: nuevosPasos,
          checklist_saciedad_completado: checklistSaciedad,
        },
        { onConflict: "usuario_id,fecha" },
      )
      .select("*")
      .single();

    if (error || !actualizado) {
      safeServerLogger.error("actividad_diaria_upsert_error", {
        code: error?.code,
      });
      return NextResponse.json(
        {
          ok: false,
          codigo: "DB_ERROR",
          error: "No se pudo actualizar la actividad diaria.",
        },
        { status: 500 },
      );
    }

    return NextResponse.json({ ok: true, resumen_diario: actualizado });
  } catch (error) {
    return handleApiError(error);
  }
}
