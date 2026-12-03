import { NextResponse } from "next/server";
import {
  assertOwnership,
  requireAuthenticatedContext,
} from "@/lib/supabase/auth";
import { handleApiError } from "@/lib/api/http";
import { generarYGuardarRutinasUsuario } from "@/lib/supabase/rutinas-server";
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

    const gen = await generarYGuardarRutinasUsuario(supabase, {
      usuario_id: user.id,
      equipamiento_disponible: perfil.equipamiento_disponible,
      dias_entrenamiento_semana: perfil.dias_entrenamiento_semana,
      nivel_experiencia: perfil.nivel_experiencia,
      edad: perfil.edad,
      objetivo_entrenamiento: perfil.objetivo_entrenamiento ?? "recomposicion",
      minutos_por_sesion: perfil.minutos_por_sesion ?? 45,
      molestias_zonas: perfil.molestias_zonas ?? [],
      division_preferida: perfil.division_preferida ?? "auto",
      musculos_prioritarios: perfil.musculos_prioritarios ?? [],
      lugar_entrenamiento: perfil.lugar_entrenamiento ?? "casa",
    });

    if (gen.rutinasCreadas === 0) {
      return NextResponse.json(
        {
          ok: false,
          codigo: "CATALOGO_VACIO",
          error: "El catalogo maestro de ejercicios aun no ha sido cargado.",
        },
        { status: 409 },
      );
    }

    return NextResponse.json(
      { ok: true, rutinas: gen.rutinasFilas },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
