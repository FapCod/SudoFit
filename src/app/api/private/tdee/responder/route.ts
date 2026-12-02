import { NextResponse } from "next/server";
import {
  assertOwnership,
  requireAuthenticatedContext,
} from "@/lib/supabase/auth";
import { handleApiError, parseJsonBody } from "@/lib/api/http";
import { responderAjusteTdeeSchema } from "@/lib/schemas/sudofit";
import { safeServerLogger } from "@/lib/security/logger";

export async function POST(request: Request) {
  try {
    const { user, supabase } = await requireAuthenticatedContext();
    const input = await parseJsonBody(request, responderAjusteTdeeSchema);

    const { data: ajuste, error: fetchErr } = await supabase
      .from("ajustes_caloricos_tdee")
      .select("*")
      .eq("id", input.ajuste_id)
      .single();

    if (fetchErr || !ajuste) {
      return NextResponse.json(
        {
          ok: false,
          codigo: "NO_ENCONTRADO",
          error: "Ajuste TDEE no encontrado.",
        },
        { status: 404 },
      );
    }

    assertOwnership(ajuste.usuario_id, user.id);

    const aceptado = input.decision !== "mantener";

    const { data: ajusteActualizado, error: updateAjusteErr } = await supabase
      .from("ajustes_caloricos_tdee")
      .update({
        aceptado_por_usuario: aceptado,
        tipo_ajuste_elegido: input.decision,
      })
      .eq("id", input.ajuste_id)
      .eq("usuario_id", user.id)
      .select("*")
      .single();

    if (updateAjusteErr || !ajusteActualizado) {
      safeServerLogger.error("tdee_responder_update_error", {
        code: updateAjusteErr?.code,
      });
      return NextResponse.json(
        {
          ok: false,
          codigo: "DB_ERROR",
          error: "No se pudo actualizar el estado del ajuste.",
        },
        { status: 500 },
      );
    }

    let perfilActualizado = null;
    if (input.decision === "reducir_calorias") {
      const { data: perfil, error: perfilErr } = await supabase
        .from("perfiles_usuario")
        .update({ meta_calorias_diarias: ajuste.calorias_sugeridas })
        .eq("id", user.id)
        .select("id, meta_calorias_diarias, meta_pasos_diarios")
        .single();

      if (perfilErr) {
        safeServerLogger.error("tdee_perfil_kcal_error", {
          code: perfilErr.code,
        });
      }
      perfilActualizado = perfil;
    } else if (
      input.decision === "aumentar_pasos" &&
      ajuste.pasos_sugeridos
    ) {
      const { data: perfil, error: perfilErr } = await supabase
        .from("perfiles_usuario")
        .update({ meta_pasos_diarios: ajuste.pasos_sugeridos })
        .eq("id", user.id)
        .select("id, meta_calorias_diarias, meta_pasos_diarios")
        .single();

      if (perfilErr) {
        safeServerLogger.error("tdee_perfil_pasos_error", {
          code: perfilErr.code,
        });
      }
      perfilActualizado = perfil;
    }

    return NextResponse.json({
      ok: true,
      ajuste: ajusteActualizado,
      perfil: perfilActualizado,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
