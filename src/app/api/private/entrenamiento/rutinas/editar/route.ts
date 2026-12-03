import { NextResponse } from "next/server";
import { z } from "zod";
import {
  assertOwnership,
  requireAuthenticatedContext,
} from "@/lib/supabase/auth";
import { handleApiError, parseJsonBody } from "@/lib/api/http";
import { safeServerLogger } from "@/lib/security/logger";

const editarRutinaSchema = z.discriminatedUnion("accion", [
  z.object({
    accion: z.literal("actualizar_series"),
    rutina_ejercicio_id: z.uuid(),
    series_objetivo: z.number().int().min(1).max(12),
  }),
  z.object({
    accion: z.literal("cambiar_ejercicio"),
    rutina_ejercicio_id: z.uuid(),
    nuevo_ejercicio_id: z.uuid(),
  }),
  z.object({
    accion: z.literal("eliminar_ejercicio"),
    rutina_ejercicio_id: z.uuid(),
  }),
  z.object({
    accion: z.literal("agregar_ejercicio"),
    rutina_id: z.uuid(),
    ejercicio_id: z.uuid(),
    series_objetivo: z.number().int().min(1).max(10).default(3),
    repeticiones_min: z.number().int().min(1).max(50).default(8),
    repeticiones_max: z.number().int().min(1).max(60).default(12),
    descanso_segundos: z.number().int().min(30).max(240).default(60),
  }),
  z.object({
    accion: z.literal("reordenar"),
    rutina_id: z.uuid(),
    ids_en_orden: z.array(z.uuid()).min(1).max(20),
  }),
]);

export async function PATCH(request: Request) {
  try {
    const { user, supabase } = await requireAuthenticatedContext();
    const input = await parseJsonBody(request, editarRutinaSchema);

    if (
      input.accion === "actualizar_series" ||
      input.accion === "cambiar_ejercicio" ||
      input.accion === "eliminar_ejercicio"
    ) {
      const { data: item } = await supabase
        .from("rutina_ejercicios")
        .select("id, rutina_id")
        .eq("id", input.rutina_ejercicio_id)
        .single();

      if (!item) {
        return NextResponse.json(
          { ok: false, codigo: "NO_ENCONTRADO", error: "Ejercicio no encontrado." },
          { status: 404 },
        );
      }

      const { data: rutina } = await supabase
        .from("rutinas_usuario")
        .select("id, usuario_id")
        .eq("id", item.rutina_id)
        .single();

      if (!rutina) {
        return NextResponse.json(
          { ok: false, codigo: "NO_ENCONTRADO", error: "Rutina no encontrada." },
          { status: 404 },
        );
      }

      assertOwnership(rutina.usuario_id, user.id);

      if (input.accion === "eliminar_ejercicio") {
        const { error } = await supabase
          .from("rutina_ejercicios")
          .delete()
          .eq("id", item.id);
        if (error) {
          safeServerLogger.error("rutina_ej_delete_error", { code: error.code });
          return NextResponse.json(
            { ok: false, codigo: "DB_ERROR", error: "No se pudo quitar." },
            { status: 500 },
          );
        }
        return NextResponse.json({ ok: true });
      }

      const { error } =
        input.accion === "actualizar_series"
          ? await supabase
              .from("rutina_ejercicios")
              .update({ series_objetivo: input.series_objetivo })
              .eq("id", item.id)
          : await supabase
              .from("rutina_ejercicios")
              .update({ ejercicio_id: input.nuevo_ejercicio_id })
              .eq("id", item.id);

      if (error) {
        safeServerLogger.error("rutina_ej_update_error", { code: error.code });
        return NextResponse.json(
          { ok: false, codigo: "DB_ERROR", error: "No se pudo actualizar." },
          { status: 500 },
        );
      }
      return NextResponse.json({ ok: true });
    }

    // agregar_ejercicio o reordenar
    const { data: rutina } = await supabase
      .from("rutinas_usuario")
      .select("id, usuario_id")
      .eq("id", input.rutina_id)
      .single();

    if (!rutina) {
      return NextResponse.json(
        { ok: false, codigo: "NO_ENCONTRADO", error: "Rutina no encontrada." },
        { status: 404 },
      );
    }

    assertOwnership(rutina.usuario_id, user.id);

    if (input.accion === "agregar_ejercicio") {
      const { count } = await supabase
        .from("rutina_ejercicios")
        .select("id", { count: "exact", head: true })
        .eq("rutina_id", input.rutina_id);

      const { data: creado, error } = await supabase
        .from("rutina_ejercicios")
        .insert({
          rutina_id: input.rutina_id,
          ejercicio_id: input.ejercicio_id,
          orden: (count ?? 0) + 1,
          series_objetivo: input.series_objetivo,
          repeticiones_min: input.repeticiones_min,
          repeticiones_max: input.repeticiones_max,
          descanso_segundos: input.descanso_segundos,
        })
        .select("*")
        .single();

      if (error) {
        safeServerLogger.error("rutina_ej_add_error", { code: error.code });
        return NextResponse.json(
          { ok: false, codigo: "DB_ERROR", error: "No se pudo agregar." },
          { status: 500 },
        );
      }

      return NextResponse.json({ ok: true, ejercicio: creado }, { status: 201 });
    }

    // reordenar
    for (let i = 0; i < input.ids_en_orden.length; i++) {
      await supabase
        .from("rutina_ejercicios")
        .update({ orden: i + 1 })
        .eq("id", input.ids_en_orden[i])
        .eq("rutina_id", input.rutina_id);
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
