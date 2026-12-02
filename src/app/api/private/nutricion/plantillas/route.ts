import { NextResponse } from "next/server";
import { requireAuthenticatedContext } from "@/lib/supabase/auth";
import { handleApiError, parseJsonBody } from "@/lib/api/http";
import { plantillaComidaSchema } from "@/lib/schemas/sudofit";
import { safeServerLogger } from "@/lib/security/logger";

export async function GET() {
  try {
    const { user, supabase } = await requireAuthenticatedContext();
    const { data: plantillas, error } = await supabase
      .from("plantillas_comidas")
      .select("*")
      .eq("usuario_id", user.id)
      .order("creado_en", { ascending: false });

    if (error) {
      safeServerLogger.error("plantillas_get_error", { code: error.code });
      return NextResponse.json(
        {
          ok: false,
          codigo: "DB_ERROR",
          error: "Error listando plantillas de comidas.",
        },
        { status: 500 },
      );
    }

    return NextResponse.json({ ok: true, plantillas: plantillas ?? [] });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const { user, supabase } = await requireAuthenticatedContext();
    const input = await parseJsonBody(request, plantillaComidaSchema);

    const { data: plantilla, error } = await supabase
      .from("plantillas_comidas")
      .insert({
        usuario_id: user.id,
        nombre_plato: input.nombre_plato,
        calorias: input.calorias,
        proteina_gramos: input.proteina_gramos,
        indice_saciedad: input.indice_saciedad,
      })
      .select("*")
      .single();

    if (error || !plantilla) {
      safeServerLogger.error("plantilla_insert_error", { code: error?.code });
      return NextResponse.json(
        {
          ok: false,
          codigo: "DB_ERROR",
          error: "No se pudo guardar la plantilla de comida.",
        },
        { status: 500 },
      );
    }

    return NextResponse.json({ ok: true, plantilla }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
