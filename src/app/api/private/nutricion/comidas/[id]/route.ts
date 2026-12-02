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

    const { data: comida, error: fetchErr } = await supabase
      .from("registros_comidas")
      .select("id, usuario_id, fecha")
      .eq("id", id)
      .single();

    if (fetchErr || !comida) {
      return NextResponse.json(
        { ok: false, codigo: "NO_ENCONTRADO", error: "Comida no encontrada." },
        { status: 404 },
      );
    }

    assertOwnership(comida.usuario_id, user.id);

    const { error: deleteErr } = await supabase
      .from("registros_comidas")
      .delete()
      .eq("id", id)
      .eq("usuario_id", user.id);

    if (deleteErr) {
      safeServerLogger.error("comida_delete_error", { code: deleteErr.code });
      return NextResponse.json(
        { ok: false, codigo: "DB_ERROR", error: "No se pudo eliminar la comida." },
        { status: 500 },
      );
    }

    const { data: resumenDiario } = await supabase
      .from("registros_diarios")
      .select("*")
      .eq("usuario_id", user.id)
      .eq("fecha", comida.fecha)
      .maybeSingle();

    return NextResponse.json({ ok: true, resumen_diario: resumenDiario });
  } catch (error) {
    return handleApiError(error);
  }
}
