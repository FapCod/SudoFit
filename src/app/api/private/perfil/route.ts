import { NextResponse } from "next/server";
import {
  assertOwnership,
  requireAuthenticatedContext,
} from "@/lib/supabase/auth";
import { handleApiError, parseJsonBody } from "@/lib/api/http";
import { actualizarPerfilSchema } from "@/lib/schemas/sudofit";
import { calcularPlanMetabolico } from "@/lib/domain/calculadoras-metabolicas";
import {
  esErrorColumnaFaltante,
  generarYGuardarRutinasUsuario,
} from "@/lib/supabase/rutinas-server";
import { safeServerLogger } from "@/lib/security/logger";
import type { Json } from "@/types/database";

export async function GET() {
  try {
    const { user, supabase } = await requireAuthenticatedContext();

    const { data: perfil, error } = await supabase
      .from("perfiles_usuario")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();

    if (error) {
      safeServerLogger.error("perfil_get_error", { code: error.code });
      return NextResponse.json(
        { ok: false, codigo: "DB_ERROR", error: "No se pudo consultar el perfil." },
        { status: 500 },
      );
    }

    if (!perfil) {
      return NextResponse.json({
        ok: true,
        perfil: null,
        onboarding_requerido: true,
      });
    }

    assertOwnership(perfil.id, user.id);

    const { count: ajustesPendientes } = await supabase
      .from("ajustes_caloricos_tdee")
      .select("id", { count: "exact", head: true })
      .eq("usuario_id", user.id)
      .is("aceptado_por_usuario", null);

    return NextResponse.json({
      ok: true,
      perfil,
      onboarding_requerido: !perfil.onboarding_completado,
      ajustes_tdee_pendientes: ajustesPendientes ?? 0,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const { user, supabase } = await requireAuthenticatedContext();
    const input = await parseJsonBody(request, actualizarPerfilSchema);

    const { data: actual, error: fetchError } = await supabase
      .from("perfiles_usuario")
      .select("*")
      .eq("id", user.id)
      .single();

    if (fetchError || !actual) {
      return NextResponse.json(
        { ok: false, codigo: "PERFIL_NO_ENCONTRADO", error: "Completa el onboarding primero." },
        { status: 404 },
      );
    }

    assertOwnership(actual.id, user.id);

    const edad = input.edad ?? actual.edad;
    const sexo = input.sexo ?? actual.sexo;
    const estatura_cm = input.estatura_cm ?? actual.estatura_cm;
    const peso_actual_kg = input.peso_actual_kg ?? Number(actual.peso_actual_kg);
    const peso_objetivo_kg =
      input.peso_objetivo_kg ?? Number(actual.peso_objetivo_kg);
    const nivel_experiencia =
      input.nivel_experiencia ?? actual.nivel_experiencia;
    const dias_entrenamiento_semana =
      input.dias_entrenamiento_semana ?? actual.dias_entrenamiento_semana;
    const actividad_diaria =
      input.actividad_diaria ?? actual.actividad_diaria ?? "baja";
    const ritmo_objetivo =
      input.ritmo_objetivo ?? actual.ritmo_objetivo ?? "recomposicion";

    const equipamiento_disponible =
      input.equipamiento_disponible ?? actual.equipamiento_disponible;
    const objetivo_entrenamiento =
      input.objetivo_entrenamiento ??
      actual.objetivo_entrenamiento ??
      "recomposicion";
    const minutos_por_sesion =
      input.minutos_por_sesion ?? actual.minutos_por_sesion ?? 45;
    const molestias_zonas = input.molestias_zonas ?? actual.molestias_zonas ?? [];
    const division_preferida =
      input.division_preferida ?? actual.division_preferida ?? "auto";
    const musculos_prioritarios =
      input.musculos_prioritarios ?? actual.musculos_prioritarios ?? [];
    const lugar_entrenamiento =
      input.lugar_entrenamiento ?? actual.lugar_entrenamiento ?? "casa";

    const recalculaPlan =
      input.edad !== undefined ||
      input.sexo !== undefined ||
      input.estatura_cm !== undefined ||
      input.peso_actual_kg !== undefined ||
      input.peso_objetivo_kg !== undefined ||
      input.nivel_experiencia !== undefined ||
      input.dias_entrenamiento_semana !== undefined ||
      input.actividad_diaria !== undefined ||
      input.ritmo_objetivo !== undefined;

    const regeneraRutina =
      input.equipamiento_disponible !== undefined ||
      input.equipo_personalizado !== undefined ||
      input.dias_entrenamiento_semana !== undefined ||
      input.nivel_experiencia !== undefined ||
      input.objetivo_entrenamiento !== undefined ||
      input.minutos_por_sesion !== undefined ||
      input.molestias_zonas !== undefined ||
      input.division_preferida !== undefined ||
      input.musculos_prioritarios !== undefined ||
      input.lugar_entrenamiento !== undefined;

    const plan = recalculaPlan
      ? calcularPlanMetabolico({
          edad,
          sexo,
          estatura_cm,
          peso_actual_kg,
          peso_objetivo_kg,
          nivel_experiencia,
          dias_entrenamiento_semana,
          actividad_diaria,
          ritmo_objetivo,
        })
      : null;

    const updateBase = {
      nombre_completo: input.nombre_completo ?? actual.nombre_completo,
      edad,
      sexo,
      estatura_cm,
      peso_actual_kg,
      peso_objetivo_kg,
      nivel_experiencia,
      dias_entrenamiento_semana,
      equipamiento_disponible,
      equipo_personalizado:
        input.equipo_personalizado !== undefined
          ? input.equipo_personalizado
          : actual.equipo_personalizado,
      inventario_discos: input.inventario_discos ?? actual.inventario_discos,
      zona_horaria: input.zona_horaria ?? actual.zona_horaria,
      ...(plan
        ? {
            meta_calorias_diarias:
              input.meta_calorias_diarias ?? plan.meta_calorias_diarias,
            meta_proteina_gramos:
              input.meta_proteina_gramos ?? plan.meta_proteina_gramos,
            meta_agua_ml: plan.meta_agua_ml,
            meta_pasos_diarios: plan.meta_pasos_diarios,
          }
        : {
            ...(input.meta_calorias_diarias !== undefined
              ? { meta_calorias_diarias: input.meta_calorias_diarias }
              : {}),
            ...(input.meta_proteina_gramos !== undefined
              ? { meta_proteina_gramos: input.meta_proteina_gramos }
              : {}),
          }),
    };

    const updateExtendido = {
      ...updateBase,
      ...(input.unidad_peso !== undefined ? { unidad_peso: input.unidad_peso } : {}),
      ...(input.unidad_cargas_gym !== undefined
        ? { unidad_cargas_gym: input.unidad_cargas_gym }
        : {}),
      ...(input.objetivo_entrenamiento !== undefined
        ? { objetivo_entrenamiento: input.objetivo_entrenamiento }
        : {}),
      ...(input.dias_semana_preferidos !== undefined
        ? { dias_semana_preferidos: input.dias_semana_preferidos }
        : {}),
      ...(input.minutos_por_sesion !== undefined
        ? { minutos_por_sesion: input.minutos_por_sesion }
        : {}),
      ...(input.molestias_zonas !== undefined
        ? { molestias_zonas: input.molestias_zonas }
        : {}),
      ...(input.division_preferida !== undefined
        ? { division_preferida: input.division_preferida }
        : {}),
      ...(input.musculos_prioritarios !== undefined
        ? { musculos_prioritarios: input.musculos_prioritarios }
        : {}),
      ...(input.lugar_entrenamiento !== undefined
        ? { lugar_entrenamiento: input.lugar_entrenamiento }
        : {}),
      ...(input.actividad_diaria !== undefined
        ? { actividad_diaria: input.actividad_diaria }
        : {}),
      ...(input.ritmo_objetivo !== undefined
        ? { ritmo_objetivo: input.ritmo_objetivo }
        : {}),
      ...(input.dia_inicio_rutina !== undefined
        ? { dia_inicio_rutina: input.dia_inicio_rutina }
        : {}),
      ...(input.preferencias_tablero !== undefined
        ? {
            preferencias_tablero: {
              ...(actual.preferencias_tablero ?? {}),
              ...(input.preferencias_tablero as Record<string, Json>),
            },
          }
        : {}),
      ...(plan ||
      input.meta_carbohidratos_gramos !== undefined ||
      input.meta_grasas_gramos !== undefined
        ? {
            meta_carbohidratos_gramos:
              input.meta_carbohidratos_gramos ??
              plan?.meta_carbohidratos_gramos ??
              actual.meta_carbohidratos_gramos,
            meta_grasas_gramos:
              input.meta_grasas_gramos ??
              plan?.meta_grasas_gramos ??
              actual.meta_grasas_gramos,
          }
        : {}),
    };

    let { data: actualizado, error: updateError } = await supabase
      .from("perfiles_usuario")
      .update(updateExtendido)
      .eq("id", user.id)
      .select("*")
      .single();

    if (esErrorColumnaFaltante(updateError)) {
      const retry = await supabase
        .from("perfiles_usuario")
        .update(updateBase)
        .eq("id", user.id)
        .select("*")
        .single();
      actualizado = retry.data;
      updateError = retry.error;
    }

    if (updateError || !actualizado) {
      safeServerLogger.error("perfil_patch_error", { code: updateError?.code });
      return NextResponse.json(
        { ok: false, codigo: "DB_ERROR", error: "No se pudo actualizar el perfil." },
        { status: 500 },
      );
    }

    let rutinasRegeneradas = 0;
    if (regeneraRutina) {
      const gen = await generarYGuardarRutinasUsuario(supabase, {
        usuario_id: user.id,
        equipamiento_disponible,
        dias_entrenamiento_semana,
        nivel_experiencia,
        edad,
        objetivo_entrenamiento,
        minutos_por_sesion,
        molestias_zonas,
        division_preferida,
        musculos_prioritarios,
        lugar_entrenamiento,
      });
      rutinasRegeneradas = gen.rutinasCreadas;
    }

    return NextResponse.json({
      ok: true,
      perfil: actualizado,
      plan_metabolico: plan,
      rutinas_regeneradas: rutinasRegeneradas,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
