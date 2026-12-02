import { NextResponse } from "next/server";
import { requireAuthenticatedContext } from "@/lib/supabase/auth";
import { getFechaIsoHoy, handleApiError } from "@/lib/api/http";
import { evaluarTdeeQuincenal } from "@/lib/domain/evaluador-tdee";
import { safeServerLogger } from "@/lib/security/logger";

async function ejecutarEvaluacion() {
  const { user, supabase } = await requireAuthenticatedContext();

  const { data: perfil, error: perfilErr } = await supabase
    .from("perfiles_usuario")
    .select(
      "id, sexo, meta_calorias_diarias, meta_pasos_diarios, zona_horaria, creado_en",
    )
    .eq("id", user.id)
    .single();

  if (perfilErr || !perfil) {
    return NextResponse.json(
      {
        ok: false,
        codigo: "PERFIL_NO_ENCONTRADO",
        error: "Completa el onboarding primero.",
      },
      { status: 404 },
    );
  }

  const fechaHoy = getFechaIsoHoy(perfil.zona_horaria);

  const [metricasRes, diariosRes, historialRes] = await Promise.all([
    supabase
      .from("metricas_corporales")
      .select("fecha_registro, peso_kg, cintura_cm")
      .eq("usuario_id", user.id)
      .order("fecha_registro", { ascending: false })
      .limit(30),
    supabase
      .from("registros_diarios")
      .select("fecha, calorias_consumidas")
      .eq("usuario_id", user.id)
      .order("fecha", { ascending: false })
      .limit(30),
    supabase
      .from("ajustes_caloricos_tdee")
      .select("*")
      .eq("usuario_id", user.id)
      .order("fecha_evaluacion", { ascending: false })
      .limit(10),
  ]);

  if (metricasRes.error || diariosRes.error || historialRes.error) {
    safeServerLogger.error("tdee_evaluar_fetch_error", {
      metricas: metricasRes.error?.code,
      diarios: diariosRes.error?.code,
      historial: historialRes.error?.code,
    });
    return NextResponse.json(
      {
        ok: false,
        codigo: "DB_ERROR",
        error: "No se pudo consultar el historial para evaluar TDEE.",
      },
      { status: 500 },
    );
  }

  const historial = historialRes.data ?? [];
  const pendiente = historial.find((h) => h.aceptado_por_usuario === null);

  if (pendiente) {
    return NextResponse.json({
      ok: true,
      ajuste_pendiente: pendiente,
      historial,
    });
  }

  const ultimaFechaEval = historial[0]?.fecha_evaluacion ?? null;
  const pisoCalorico = perfil.sexo === "masculino" ? 1450 : 1250;

  const evaluacion = evaluarTdeeQuincenal({
    fecha_referencia: fechaHoy,
    fecha_creacion_perfil: perfil.creado_en,
    ultima_evaluacion_fecha: ultimaFechaEval,
    calorias_actuales: perfil.meta_calorias_diarias,
    pasos_actuales: perfil.meta_pasos_diarios,
    piso_calorico_kcal: pisoCalorico,
    metricas: (metricasRes.data ?? []).map((m) => ({
      fecha_registro: m.fecha_registro,
      peso_kg: Number(m.peso_kg),
      cintura_cm: m.cintura_cm !== null ? Number(m.cintura_cm) : null,
    })),
    registros_diarios: diariosRes.data ?? [],
  });

  let nuevoAjuste = null;
  if (evaluacion.requiere_evaluacion && evaluacion.debe_proponer_ajuste) {
    const { data: insertado, error: insertErr } = await supabase
      .from("ajustes_caloricos_tdee")
      .insert({
        usuario_id: user.id,
        fecha_evaluacion: fechaHoy,
        peso_promedio_semana_1: evaluacion.peso_promedio_semana_1,
        peso_promedio_semana_2: evaluacion.peso_promedio_semana_2,
        adherencia_porcentaje: evaluacion.adherencia_porcentaje,
        calorias_anteriores: evaluacion.calorias_anteriores,
        calorias_sugeridas: evaluacion.calorias_sugeridas,
        pasos_sugeridos: evaluacion.pasos_sugeridos,
        aceptado_por_usuario: null,
      })
      .select("*")
      .single();

    if (!insertErr && insertado) {
      nuevoAjuste = insertado;
    }
  }

  return NextResponse.json({
    ok: true,
    evaluacion,
    ajuste_pendiente: nuevoAjuste,
    historial: nuevoAjuste ? [nuevoAjuste, ...historial] : historial,
  });
}

export async function GET() {
  try {
    return await ejecutarEvaluacion();
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST() {
  try {
    return await ejecutarEvaluacion();
  } catch (error) {
    return handleApiError(error);
  }
}
