import { NextResponse } from "next/server";
import { requireAuthenticatedContext } from "@/lib/supabase/auth";
import {
  getFechaIsoHoy,
  handleApiError,
  parseJsonBody,
} from "@/lib/api/http";
import { registrarComidaSchema } from "@/lib/schemas/sudofit";
import { safeServerLogger } from "@/lib/security/logger";

export async function POST(request: Request) {
  try {
    const { user, supabase } = await requireAuthenticatedContext();
    const input = await parseJsonBody(request, registrarComidaSchema);

    const { data: perfil } = await supabase
      .from("perfiles_usuario")
      .select("zona_horaria")
      .eq("id", user.id)
      .maybeSingle();

    const fecha =
      input.fecha ?? getFechaIsoHoy(perfil?.zona_horaria ?? "America/Lima");

    const { data: comida, error } = await supabase
      .from("registros_comidas")
      .insert({
        usuario_id: user.id,
        fecha,
        nombre_plato: input.nombre_plato,
        calorias: input.calorias,
        proteina_gramos: input.proteina_gramos,
        indice_saciedad: input.indice_saciedad,
        agua_previa_tomada: input.agua_previa_tomada,
        mitad_vegetales: input.mitad_vegetales,
        es_comida_libre: input.es_comida_libre,
        plantilla_id: input.plantilla_id ?? null,
      })
      .select("*")
      .single();

    if (error || !comida) {
      safeServerLogger.error("comida_insert_error", { code: error?.code });
      return NextResponse.json(
        {
          ok: false,
          codigo: "DB_ERROR",
          error: "No se pudo registrar la comida.",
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
      { ok: true, comida, resumen_diario: resumenDiario },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
