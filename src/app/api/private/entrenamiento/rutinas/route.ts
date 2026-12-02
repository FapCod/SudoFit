import { NextResponse } from "next/server";
import {
  assertOwnership,
  requireAuthenticatedContext,
} from "@/lib/supabase/auth";
import { handleApiError } from "@/lib/api/http";
import { generarPlanSemanalAdaptativo } from "@/lib/domain/motor-rutinas";
import { safeServerLogger } from "@/lib/security/logger";

export async function GET() {
  try {
    const { user, supabase } = await requireAuthenticatedContext();

    const { data: rutinas, error: rutinasError } = await supabase
      .from("rutinas_usuario")
      .select("*")
      .eq("usuario_id", user.id)
      .eq("activa", true)
      .order("numero_dia", { ascending: true });

    if (rutinasError) {
      safeServerLogger.error("rutinas_get_error", { code: rutinasError.code });
      return NextResponse.json(
        { ok: false, codigo: "DB_ERROR", error: "Error cargando rutinas." },
        { status: 500 },
      );
    }

    if (!rutinas || rutinas.length === 0) {
      return NextResponse.json({ ok: true, rutinas: [] });
    }

    const rutinaIds = rutinas.map((r) => r.id);
    const { data: items, error: itemsError } = await supabase
      .from("rutina_ejercicios")
      .select(
        "id, rutina_id, ejercicio_id, orden, series_objetivo, repeticiones_min, repeticiones_max, descanso_segundos",
      )
      .in("rutina_id", rutinaIds)
      .order("orden", { ascending: true });

    if (itemsError) {
      safeServerLogger.error("rutina_ejercicios_get_error", {
        code: itemsError.code,
      });
      return NextResponse.json(
        { ok: false, codigo: "DB_ERROR", error: "Error cargando ejercicios." },
        { status: 500 },
      );
    }

    const ejercicioIds = Array.from(
      new Set((items ?? []).map((item) => item.ejercicio_id)),
    );

    const { data: ejerciciosMeta } =
      ejercicioIds.length > 0
        ? await supabase
            .from("catalogo_ejercicios")
            .select("*")
            .in("id", ejercicioIds)
        : { data: [] };

    const metaMap = new Map((ejerciciosMeta ?? []).map((e) => [e.id, e]));

    // Consultar ultimas marcas registradas del usuario para sobrecarga progresiva
    const { data: ultimasSesiones } = await supabase
      .from("sesiones_entrenamiento")
      .select("id")
      .eq("usuario_id", user.id)
      .order("iniciada_en", { ascending: false })
      .limit(20);

    const marcaAnteriorMap = new Map<
      string,
      { peso_usado_kg: number; repeticiones_completadas: number; registrado_en: string }
    >();

    if (ultimasSesiones && ultimasSesiones.length > 0 && ejercicioIds.length > 0) {
      const sesionIds = ultimasSesiones.map((s) => s.id);
      const { data: seriesPrevias } = await supabase
        .from("registro_series")
        .select(
          "ejercicio_id, peso_usado_kg, repeticiones_completadas, registrado_en",
        )
        .in("sesion_id", sesionIds)
        .in("ejercicio_id", ejercicioIds)
        .order("registrado_en", { ascending: false });

      for (const serie of seriesPrevias ?? []) {
        if (!marcaAnteriorMap.has(serie.ejercicio_id)) {
          marcaAnteriorMap.set(serie.ejercicio_id, {
            peso_usado_kg: Number(serie.peso_usado_kg),
            repeticiones_completadas: serie.repeticiones_completadas,
            registrado_en: serie.registrado_en,
          });
        }
      }
    }

    const rutinasCompletas = rutinas.map((rutina) => ({
      ...rutina,
      ejercicios: (items ?? [])
        .filter((item) => item.rutina_id === rutina.id)
        .map((item) => ({
          ...item,
          catalogo: metaMap.get(item.ejercicio_id) ?? null,
          marca_anterior: marcaAnteriorMap.get(item.ejercicio_id) ?? null,
        })),
    }));

    return NextResponse.json({ ok: true, rutinas: rutinasCompletas });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST() {
  try {
    const { user, supabase } = await requireAuthenticatedContext();

    const { data: perfil, error: perfilErr } = await supabase
      .from("perfiles_usuario")
      .select("*")
      .eq("id", user.id)
      .single();

    if (perfilErr || !perfil) {
      return NextResponse.json(
        { ok: false, codigo: "PERFIL_NO_ENCONTRADO", error: "Completa el onboarding primero." },
        { status: 404 },
      );
    }

    assertOwnership(perfil.id, user.id);

    const { data: catalogo, error: catErr } = await supabase
      .from("catalogo_ejercicios")
      .select(
        "id, codigo_dataset, nombre, grupo_muscular, musculo_objetivo, equipamiento_requerido, nivel_dificultad, ruta_animacion",
      );

    if (catErr || !catalogo || catalogo.length === 0) {
      return NextResponse.json(
        {
          ok: false,
          codigo: "CATALOGO_VACIO",
          error: "El catalogo maestro de ejercicios aun no ha sido cargado.",
        },
        { status: 409 },
      );
    }

    await supabase
      .from("rutinas_usuario")
      .update({ activa: false })
      .eq("usuario_id", user.id)
      .eq("activa", true);

    const plan = generarPlanSemanalAdaptativo({
      catalogo,
      equipamiento_usuario: perfil.equipamiento_disponible,
      dias_entrenamiento_semana: perfil.dias_entrenamiento_semana,
      nivel_experiencia: perfil.nivel_experiencia,
    });

    const creadas = [];
    for (const dia of plan) {
      const { data: row } = await supabase
        .from("rutinas_usuario")
        .insert({
          usuario_id: user.id,
          numero_dia: dia.numero_dia,
          titulo: dia.titulo,
          es_descanso_activo: dia.es_descanso_activo,
          recomendacion_recuperacion: dia.recomendacion_recuperacion,
          activa: true,
        })
        .select("*")
        .single();

      if (row) {
        creadas.push(row);
        if (dia.ejercicios.length > 0) {
          await supabase.from("rutina_ejercicios").insert(
            dia.ejercicios.map((ej) => ({
              rutina_id: row.id,
              ejercicio_id: ej.ejercicio_id,
              orden: ej.orden,
              series_objetivo: ej.series_objetivo,
              repeticiones_min: ej.repeticiones_min,
              repeticiones_max: ej.repeticiones_max,
              descanso_segundos: ej.descanso_segundos,
            })),
          );
        }
      }
    }

    return NextResponse.json({ ok: true, rutinas: creadas }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
