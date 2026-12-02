import { NextResponse } from "next/server";
import {
  assertOwnership,
  requireAuthenticatedContext,
} from "@/lib/supabase/auth";
import { handleApiError, parseJsonBody } from "@/lib/api/http";
import { actualizarAlarmaSchema } from "@/lib/schemas/sudofit";
import { safeServerLogger } from "@/lib/security/logger";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { user, supabase } = await requireAuthenticatedContext();
    const { id } = await context.params;
    const input = await parseJsonBody(request, actualizarAlarmaSchema);

    const { data: existente, error: fetchErr } = await supabase
      .from("alarmas_usuario")
      .select("id, usuario_id")
      .eq("id", id)
      .single();

    if (fetchErr || !existente) {
      return NextResponse.json(
        { ok: false, codigo: "NO_ENCONTRADO", error: "Alarma no encontrada." },
        { status: 404 },
      );
    }

    assertOwnership(existente.usuario_id, user.id);

    const horaNormalizada = input.hora_alarma
      ? input.hora_alarma.length === 5
        ? `${input.hora_alarma}:00`
        : input.hora_alarma
      : undefined;

    const { data: alarma, error: updateErr } = await supabase
      .from("alarmas_usuario")
      .update({
        ...(input.etiqueta !== undefined ? { etiqueta: input.etiqueta } : {}),
        ...(horaNormalizada !== undefined
          ? { hora_alarma: horaNormalizada }
          : {}),
        ...(input.dias_semana !== undefined
          ? {
              dias_semana: Array.from(new Set(input.dias_semana)).sort(
                (a, b) => a - b,
              ),
            }
          : {}),
        ...(input.sonido_activo !== undefined
          ? { sonido_activo: input.sonido_activo }
          : {}),
        ...(input.activa !== undefined ? { activa: input.activa } : {}),
      })
      .eq("id", id)
      .eq("usuario_id", user.id)
      .select("*")
      .single();

    if (updateErr || !alarma) {
      safeServerLogger.error("alarma_patch_error", { code: updateErr?.code });
      return NextResponse.json(
        {
          ok: false,
          codigo: "DB_ERROR",
          error: "No se pudo actualizar la alarma.",
        },
        { status: 500 },
      );
    }

    return NextResponse.json({ ok: true, alarma });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { user, supabase } = await requireAuthenticatedContext();
    const { id } = await context.params;

    const { data: existente, error: fetchErr } = await supabase
      .from("alarmas_usuario")
      .select("id, usuario_id")
      .eq("id", id)
      .single();

    if (fetchErr || !existente) {
      return NextResponse.json(
        { ok: false, codigo: "NO_ENCONTRADO", error: "Alarma no encontrada." },
        { status: 404 },
      );
    }

    assertOwnership(existente.usuario_id, user.id);

    const { error: deleteErr } = await supabase
      .from("alarmas_usuario")
      .delete()
      .eq("id", id)
      .eq("usuario_id", user.id);

    if (deleteErr) {
      safeServerLogger.error("alarma_delete_error", { code: deleteErr.code });
      return NextResponse.json(
        {
          ok: false,
          codigo: "DB_ERROR",
          error: "No se pudo eliminar la alarma.",
        },
        { status: 500 },
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
