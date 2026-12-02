import { NextResponse } from "next/server";
import { requireAuthenticatedContext } from "@/lib/supabase/auth";
import {
  getFechaIsoHoy,
  handleApiError,
  parseJsonBody,
} from "@/lib/api/http";
import { registrarHidratacionSchema } from "@/lib/schemas/sudofit";
import { ML_POR_RECIPIENTE } from "@/lib/domain/calculadoras-metabolicas";
import { safeServerLogger } from "@/lib/security/logger";

export async function POST(request: Request) {
  try {
    const { user, supabase } = await requireAuthenticatedContext();
    const input = await parseJsonBody(request, registrarHidratacionSchema);

    const { data: perfil } = await supabase
      .from("perfiles_usuario")
      .select("zona_horaria, meta_agua_ml")
      .eq("id", user.id)
      .maybeSingle();

    const fecha =
      input.fecha ?? getFechaIsoHoy(perfil?.zona_horaria ?? "America/Lima");

    const cantidadMl =
      input.tipo_recipiente === "personalizado"
        ? input.cantidad_ml!
        : ML_POR_RECIPIENTE[input.tipo_recipiente];

    const { data: registro, error } = await supabase
      .from("registros_hidratacion")
      .insert({
        usuario_id: user.id,
        fecha,
        tipo_recipiente: input.tipo_recipiente,
        cantidad_ml: cantidadMl,
      })
      .select("*")
      .single();

    if (error || !registro) {
      safeServerLogger.error("hidratacion_insert_error", { code: error?.code });
      return NextResponse.json(
        {
          ok: false,
          codigo: "DB_ERROR",
          error: "No se pudo registrar la hidratacion.",
        },
        { status: 500 },
      );
    }

    const { data: resumenDiario } = await supabase
      .from("registros_diarios")
      .select("*")
      .eq("usuario_id", user.id)
      .eq("fecha", fecha)
      .maybeSingle();

    return NextResponse.json(
      {
        ok: true,
        registro,
        agua_consumida_ml: resumenDiario?.agua_consumida_ml ?? cantidadMl,
        meta_agua_ml: perfil?.meta_agua_ml ?? 2500,
      },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
