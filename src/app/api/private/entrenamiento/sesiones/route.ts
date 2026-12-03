import { NextResponse } from "next/server";
import {
  assertOwnership,
  requireAuthenticatedContext,
} from "@/lib/supabase/auth";
import { handleApiError, parseJsonBody } from "@/lib/api/http";
import {
  finalizarSesionEntrenamientoSchema,
  iniciarSesionEntrenamientoSchema,
} from "@/lib/schemas/sudofit";
import { safeServerLogger } from "@/lib/security/logger";

function esErrorColumnaFaltante(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === "PGRST204" ||
    error.code === "42703" ||
    Boolean(error.message?.includes("schema cache"))
  );
}

function inicioDeSemanaUtc(): Date {
  const ahora = new Date();
  const dia = ahora.getUTCDay();
  const diffALunes = dia === 0 ? -6 : 1 - dia;
  const lunes = new Date(
    Date.UTC(
      ahora.getUTCFullYear(),
      ahora.getUTCMonth(),
      ahora.getUTCDate() + diffALunes,
      0,
      0,
      0,
      0,
    ),
  );
  return lunes;
}

export async function GET() {
  try {
    const { user, supabase } = await requireAuthenticatedContext();

    const { data: sesiones, error } = await supabase
      .from("sesiones_entrenamiento")
      .select("*")
      .eq("usuario_id", user.id)
      .order("iniciada_en", { ascending: false })
      .limit(30);

    if (error) {
      safeServerLogger.error("sesiones_get_error", { code: error.code });
      return NextResponse.json(
        { ok: false, codigo: "DB_ERROR", error: "Error listando sesiones." },
        { status: 500 },
      );
    }

    const listaSesiones = sesiones ?? [];
    const rutinaIds = Array.from(new Set(listaSesiones.map((s) => s.rutina_id)));
    const sesionIds = listaSesiones.map((s) => s.id);

    const [{ data: rutinasMeta }, { data: seriesRecientes }] =
      await Promise.all([
        rutinaIds.length > 0
          ? supabase
              .from("rutinas_usuario")
              .select("id, numero_dia, titulo")
              .in("id", rutinaIds)
          : Promise.resolve({ data: [] }),
        sesionIds.length > 0
          ? supabase
              .from("registro_series")
              .select("sesion_id, ejercicio_id, peso_usado_kg, repeticiones_completadas")
              .in("sesion_id", sesionIds)
          : Promise.resolve({ data: [] }),
      ]);

    const ejercicioIds = Array.from(
      new Set((seriesRecientes ?? []).map((sr) => sr.ejercicio_id)),
    );
    const { data: catalogoMeta } =
      ejercicioIds.length > 0
        ? await supabase
            .from("catalogo_ejercicios")
            .select("id, grupo_muscular, musculo_objetivo")
            .in("id", ejercicioIds)
        : { data: [] };

    const rutinaMap = new Map((rutinasMeta ?? []).map((r) => [r.id, r]));
    const catMap = new Map((catalogoMeta ?? []).map((c) => [c.id, c]));

    const inicioSemana = inicioDeSemanaUtc();
    const hoyIso = new Date().toISOString().slice(0, 10);

    const seriesSemanaPorGrupo: Record<string, number> = {};
    const sesionesSemanaSet = new Set<string>();
    const seriesPorSesion = new Map<
      string,
      { cantidad: number; volumenKg: number }
    >();

    for (const s of listaSesiones) {
      const enEstaSemana = new Date(s.iniciada_en) >= inicioSemana;
      if (enEstaSemana && s.finalizada_en) {
        sesionesSemanaSet.add(s.id);
      }
      seriesPorSesion.set(s.id, { cantidad: 0, volumenKg: 0 });
    }

    for (const sr of seriesRecientes ?? []) {
      const acc = seriesPorSesion.get(sr.sesion_id);
      if (acc) {
        acc.cantidad += 1;
        acc.volumenKg +=
          Number(sr.peso_usado_kg || 0) * Number(sr.repeticiones_completadas || 0);
      }
      if (sesionesSemanaSet.has(sr.sesion_id)) {
        const cat = catMap.get(sr.ejercicio_id);
        const grupo = cat?.grupo_muscular ?? "general";
        seriesSemanaPorGrupo[grupo] = (seriesSemanaPorGrupo[grupo] ?? 0) + 1;
      }
    }

    const sesionesEnriquecidas = listaSesiones.map((s) => {
      const rut = rutinaMap.get(s.rutina_id);
      const stats = seriesPorSesion.get(s.id) ?? { cantidad: 0, volumenKg: 0 };
      const inicioMs = new Date(s.iniciada_en).getTime();
      const finMs = s.finalizada_en
        ? new Date(s.finalizada_en).getTime()
        : inicioMs;
      const duracionMin = Math.max(
        1,
        Math.round(Math.max(60000, finMs - inicioMs) / 60000),
      );
      return {
        ...s,
        rutina_titulo: rut?.titulo ?? "Entrenamiento",
        rutina_numero_dia: rut?.numero_dia ?? 1,
        series_completadas: stats.cantidad,
        volumen_total_kg: Math.round(stats.volumenKg),
        duracion_min: duracionMin,
      };
    });

    const sesionHoy =
      sesionesEnriquecidas.find(
        (s) => s.finalizada_en && s.iniciada_en.slice(0, 10) === hoyIso,
      ) ?? null;

    const conDureza = sesionesEnriquecidas.filter(
      (s) => typeof s.dureza_percibida === "number",
    );
    const durezaPromedio =
      conDureza.length > 0
        ? Number(
            (
              conDureza.reduce((a, b) => a + (b.dureza_percibida ?? 0), 0) /
              conDureza.length
            ).toFixed(1),
          )
        : null;

    return NextResponse.json({
      ok: true,
      sesiones: sesionesEnriquecidas,
      entrenos_completados_semana: sesionesSemanaSet.size,
      series_semana_por_grupo: seriesSemanaPorGrupo,
      sesion_hoy_completada: sesionHoy,
      dureza_promedio_reciente: durezaPromedio,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const { user, supabase } = await requireAuthenticatedContext();
    const input = await parseJsonBody(
      request,
      iniciarSesionEntrenamientoSchema,
    );

    const { data: rutina, error: rutinaErr } = await supabase
      .from("rutinas_usuario")
      .select("id, usuario_id")
      .eq("id", input.rutina_id)
      .single();

    if (rutinaErr || !rutina) {
      return NextResponse.json(
        { ok: false, codigo: "NO_ENCONTRADO", error: "Rutina no encontrada." },
        { status: 404 },
      );
    }

    assertOwnership(rutina.usuario_id, user.id);

    let { data: sesion, error: insertErr } = await supabase
      .from("sesiones_entrenamiento")
      .insert({
        usuario_id: user.id,
        rutina_id: input.rutina_id,
        notas: input.notas ?? null,
        ...(input.readiness_puntaje !== undefined
          ? { readiness_puntaje: input.readiness_puntaje }
          : {}),
      })
      .select("*")
      .single();

    if (esErrorColumnaFaltante(insertErr)) {
      const retry = await supabase
        .from("sesiones_entrenamiento")
        .insert({
          usuario_id: user.id,
          rutina_id: input.rutina_id,
          notas: input.notas ?? null,
        })
        .select("*")
        .single();
      sesion = retry.data;
      insertErr = retry.error;
    }

    if (insertErr || !sesion) {
      safeServerLogger.error("sesion_insert_error", { code: insertErr?.code });
      return NextResponse.json(
        { ok: false, codigo: "DB_ERROR", error: "No se pudo iniciar la sesion." },
        { status: 500 },
      );
    }

    return NextResponse.json({ ok: true, sesion }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const { user, supabase } = await requireAuthenticatedContext();
    const input = await parseJsonBody(
      request,
      finalizarSesionEntrenamientoSchema,
    );

    const { data: sesionExistente, error: fetchErr } = await supabase
      .from("sesiones_entrenamiento")
      .select("id, usuario_id")
      .eq("id", input.sesion_id)
      .single();

    if (fetchErr || !sesionExistente) {
      return NextResponse.json(
        { ok: false, codigo: "NO_ENCONTRADO", error: "Sesion no encontrada." },
        { status: 404 },
      );
    }

    assertOwnership(sesionExistente.usuario_id, user.id);

    const updateBase = {
      finalizada_en: new Date().toISOString(),
      ...(input.notas !== undefined ? { notas: input.notas } : {}),
    };

    let { data: sesion, error: updateErr } = await supabase
      .from("sesiones_entrenamiento")
      .update({
        ...updateBase,
        ...(input.dureza_percibida !== undefined
          ? { dureza_percibida: input.dureza_percibida }
          : {}),
      })
      .eq("id", input.sesion_id)
      .eq("usuario_id", user.id)
      .select("*")
      .single();

    if (esErrorColumnaFaltante(updateErr)) {
      const retry = await supabase
        .from("sesiones_entrenamiento")
        .update(updateBase)
        .eq("id", input.sesion_id)
        .eq("usuario_id", user.id)
        .select("*")
        .single();
      sesion = retry.data;
      updateErr = retry.error;
    }

    if (updateErr || !sesion) {
      safeServerLogger.error("sesion_patch_error", { code: updateErr?.code });
      return NextResponse.json(
        { ok: false, codigo: "DB_ERROR", error: "No se pudo finalizar sesion." },
        { status: 500 },
      );
    }

    return NextResponse.json({ ok: true, sesion });
  } catch (error) {
    return handleApiError(error);
  }
}
