import { NextResponse } from "next/server";
import {
  assertOwnership,
  requireAuthenticatedContext,
} from "@/lib/supabase/auth";
import { handleApiError } from "@/lib/api/http";
import { safeServerLogger } from "@/lib/security/logger";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { user, supabase } = await requireAuthenticatedContext();
    const { id } = await context.params;

    const { data: registro, error: fetchErr } = await supabase
      .from("registros_hidratacion")
      .select("id, usuario_id, fecha")
      .eq("id", id)
      .single();

    if (fetchErr || !registro) {
      return NextResponse.json(
        {
          ok: false,
          codigo: "NO_ENCONTRADO",
          error: "Registro de hidratacion no encontrado.",
        },
        { status: 404 },
      );
    }

    assertOwnership(registro.usuario_id, user.id);

    const { error: deleteErr } = await supabase
      .from("registros_hidratacion")
      .delete()
      .eq("id", id)
      .eq("usuario_id", user.id);

    if (deleteErr) {
      safeServerLogger.error("hidratacion_delete_error", {
        code: deleteErr.code,
      });
      return NextResponse.json(
        {
          ok: false,
          codigo: "DB_ERROR",
          error: "No se pudo eliminar el registro de hidratacion.",
        },
        { status: 500 },
      );
    }

    const { data: resumenDiario } = await supabase
      .from("registros_diarios")
      .select("*")
      .eq("usuario_id", user.id)
      .eq("fecha", registro.fecha)
      .maybeSingle();

    return NextResponse.json({
      ok: true,
      agua_consumida_ml: resumenDiario?.agua_consumida_ml ?? 0,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
