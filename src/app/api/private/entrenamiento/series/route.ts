import { NextResponse } from "next/server";
import { z } from "zod";
import {
  assertOwnership,
  requireAuthenticatedContext,
} from "@/lib/supabase/auth";
import { handleApiError, parseJsonBody } from "@/lib/api/http";
import { registrarSerieSchema } from "@/lib/schemas/sudofit";
import { evaluarSobrecargaProgresiva } from "@/lib/domain/motor-rutinas";
import { safeServerLogger } from "@/lib/security/logger";

const loteSeriesSchema = z.union([
  registrarSerieSchema,
  z.object({
    series: z.array(registrarSerieSchema).min(1).max(50),
  }),
]);

export async function POST(request: Request) {
  try {
    const { user, supabase } = await requireAuthenticatedContext();
    const parsed = await parseJsonBody(request, loteSeriesSchema);

    const listaSeries = "series" in parsed ? parsed.series : [parsed];
    const sesionIds = Array.from(new Set(listaSeries.map((s) => s.sesion_id)));

    const { data: sesiones, error: sesionErr } = await supabase
      .from("sesiones_entrenamiento")
      .select("id, usuario_id, rutina_id")
      .in("id", sesionIds);

    if (sesionErr || !sesiones || sesiones.length !== sesionIds.length) {
      return NextResponse.json(
        {
          ok: false,
          codigo: "NO_ENCONTRADO",
          error: "Una o mas sesiones no existen.",
        },
        { status: 404 },
      );
    }

    const sesionMap = new Map(sesiones.map((s) => [s.id, s]));
    for (const s of sesiones) {
      assertOwnership(s.usuario_id, user.id);
    }

    const rowsBase = listaSeries.map((item) => ({
      sesion_id: item.sesion_id,
      ejercicio_id: item.ejercicio_id,
      numero_serie: item.numero_serie,
      peso_usado_kg: item.peso_usado_kg,
      repeticiones_completadas: item.repeticiones_completadas,
      esfuerzo_percibido: item.esfuerzo_percibido ?? null,
    }));

    const rowsExtendidas = listaSeries.map((item, idx) => ({
      ...rowsBase[idx],
      ...(item.rir_restante !== undefined
        ? { rir_restante: item.rir_restante }
        : {}),
      ...(item.conexion_muscular !== undefined
        ? { conexion_muscular: item.conexion_muscular }
        : {}),
    }));

    let { data: insertadas, error: insertErr } = await supabase
      .from("registro_series")
      .insert(rowsExtendidas)
      .select("*");

    if (
      insertErr &&
      (insertErr.code === "PGRST204" ||
        insertErr.code === "42703" ||
        insertErr.message?.includes("schema cache"))
    ) {
      const retry = await supabase
        .from("registro_series")
        .insert(rowsBase)
        .select("*");
      insertadas = retry.data;
      insertErr = retry.error;
    }

    if (insertErr || !insertadas) {
      safeServerLogger.error("registro_series_insert_error", {
        code: insertErr?.code,
      });
      return NextResponse.json(
        {
          ok: false,
          codigo: "DB_ERROR",
          error: "No se pudieron registrar las series.",
        },
        { status: 500 },
      );
    }

    // Evaluar sobrecarga progresiva para el ultimo ejercicio registrado
    const ultima = listaSeries[listaSeries.length - 1];
    const sesionRef = sesionMap.get(ultima.sesion_id)!;

    const [{ data: objetivo }, { data: seriesEjercicio }] = await Promise.all([
      supabase
        .from("rutina_ejercicios")
        .select("series_objetivo, repeticiones_max")
        .eq("rutina_id", sesionRef.rutina_id)
        .eq("ejercicio_id", ultima.ejercicio_id)
        .maybeSingle(),
      supabase
        .from("registro_series")
        .select("numero_serie, peso_usado_kg, repeticiones_completadas, esfuerzo_percibido")
        .eq("sesion_id", ultima.sesion_id)
        .eq("ejercicio_id", ultima.ejercicio_id)
        .order("numero_serie", { ascending: true }),
    ]);

    const evaluacion = evaluarSobrecargaProgresiva({
      series_objetivo: objetivo?.series_objetivo ?? 3,
      repeticiones_max: objetivo?.repeticiones_max ?? 12,
      series_registradas: (seriesEjercicio ?? []).map((s) => ({
        numero_serie: s.numero_serie,
        peso_usado_kg: Number(s.peso_usado_kg),
        repeticiones_completadas: s.repeticiones_completadas,
        esfuerzo_percibido: s.esfuerzo_percibido,
      })),
    });

    return NextResponse.json(
      {
        ok: true,
        series_registradas: insertadas,
        evaluacion_sobrecarga: evaluacion,
      },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
