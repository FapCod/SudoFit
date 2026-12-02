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

    const { data: plantilla, error: fetchErr } = await supabase
      .from("plantillas_comidas")
      .select("id, usuario_id")
      .eq("id", id)
      .single();

    if (fetchErr || !plantilla) {
      return NextResponse.json(
        { ok: false, codigo: "NO_ENCONTRADO", error: "Plantilla no encontrada." },
        { status: 404 },
      );
    }

    assertOwnership(plantilla.usuario_id, user.id);

    const { error: deleteErr } = await supabase
      .from("plantillas_comidas")
      .delete()
      .eq("id", id)
      .eq("usuario_id", user.id);

    if (deleteErr) {
      safeServerLogger.error("plantilla_delete_error", { code: deleteErr.code });
      return NextResponse.json(
        {
          ok: false,
          codigo: "DB_ERROR",
          error: "No se pudo eliminar la plantilla.",
        },
        { status: 500 },
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
