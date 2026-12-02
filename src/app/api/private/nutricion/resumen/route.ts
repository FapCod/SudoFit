import { NextResponse, type NextRequest } from "next/server";
import { requireAuthenticatedContext } from "@/lib/supabase/auth";
import { getFechaIsoHoy, handleApiError } from "@/lib/api/http";
import {
  PROTOCOLO_ANTI_ANSIEDAD,
  SNACKS_ALTA_SACIEDAD,
} from "@/lib/domain/catalogos-estaticos";
import { safeServerLogger } from "@/lib/security/logger";

export async function GET(request: NextRequest) {
  try {
    const { user, supabase } = await requireAuthenticatedContext();

    const { data: perfil } = await supabase
      .from("perfiles_usuario")
      .select(
        "meta_calorias_diarias, meta_proteina_gramos, meta_agua_ml, meta_pasos_diarios, zona_horaria",
      )
      .eq("id", user.id)
      .maybeSingle();

    const fechaParam = request.nextUrl.searchParams.get("fecha");
    const fecha =
      fechaParam && /^\d{4}-\d{2}-\d{2}$/.test(fechaParam)
        ? fechaParam
        : getFechaIsoHoy(perfil?.zona_horaria ?? "America/Lima");

    const [diarioRes, comidasRes, hidratacionRes, plantillasRes] =
      await Promise.all([
        supabase
          .from("registros_diarios")
          .select("*")
          .eq("usuario_id", user.id)
          .eq("fecha", fecha)
          .maybeSingle(),
        supabase
          .from("registros_comidas")
          .select("*")
          .eq("usuario_id", user.id)
          .eq("fecha", fecha)
          .order("registrado_en", { ascending: false }),
        supabase
          .from("registros_hidratacion")
          .select("*")
          .eq("usuario_id", user.id)
          .eq("fecha", fecha)
          .order("registrado_en", { ascending: false }),
        supabase
          .from("plantillas_comidas")
          .select("*")
          .eq("usuario_id", user.id)
          .order("creado_en", { ascending: false }),
      ]);

    if (diarioRes.error || comidasRes.error || hidratacionRes.error) {
      safeServerLogger.error("nutricion_resumen_error", {
        diario: diarioRes.error?.code,
        comidas: comidasRes.error?.code,
        hidratacion: hidratacionRes.error?.code,
      });
      return NextResponse.json(
        {
          ok: false,
          codigo: "DB_ERROR",
          error: "Error consultando el resumen nutricional.",
        },
        { status: 500 },
      );
    }

    return NextResponse.json({
      ok: true,
      fecha,
      metas: {
        meta_calorias_diarias: perfil?.meta_calorias_diarias ?? 2000,
        meta_proteina_gramos: perfil?.meta_proteina_gramos ?? 140,
        meta_agua_ml: perfil?.meta_agua_ml ?? 2500,
        meta_pasos_diarios: perfil?.meta_pasos_diarios ?? 8000,
      },
      resumen_diario: diarioRes.data ?? {
        fecha,
        calorias_consumidas: 0,
        proteina_consumida_gramos: 0,
        agua_consumida_ml: 0,
        pausas_activas_completadas: 0,
        pasos_diarios: 0,
        comida_libre_usada: false,
        checklist_saciedad_completado: false,
      },
      comidas: comidasRes.data ?? [],
      hidratacion: hidratacionRes.data ?? [],
      plantillas: plantillasRes.data ?? [],
      snacks_alta_saciedad: SNACKS_ALTA_SACIEDAD,
      protocolo_anti_ansiedad: PROTOCOLO_ANTI_ANSIEDAD,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
