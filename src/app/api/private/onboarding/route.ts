import { NextResponse } from "next/server";
import { requireAuthenticatedContext } from "@/lib/supabase/auth";
import {
  getFechaIsoHoy,
  handleApiError,
  parseJsonBody,
} from "@/lib/api/http";
import { onboardingSchema } from "@/lib/schemas/sudofit";
import { calcularPlanMetabolico } from "@/lib/domain/calculadoras-metabolicas";
import { ALARMAS_PREDETERMINADAS } from "@/lib/domain/catalogos-estaticos";
import {
  esErrorColumnaFaltante,
  generarYGuardarRutinasUsuario,
} from "@/lib/supabase/rutinas-server";
import { safeServerLogger } from "@/lib/security/logger";

export async function POST(request: Request) {
  try {
    const { user, supabase } = await requireAuthenticatedContext();
    const input = await parseJsonBody(request, onboardingSchema);

    const diasPreferidos =
      input.dias_semana_preferidos && input.dias_semana_preferidos.length > 0
        ? [...new Set(input.dias_semana_preferidos)].sort((a, b) => a - b)
        : Array.from(
            { length: input.dias_entrenamiento_semana },
            (_, idx) => idx + 1,
          );

    const plan = calcularPlanMetabolico({
      edad: input.edad,
      sexo: input.sexo,
      estatura_cm: input.estatura_cm,
      peso_actual_kg: input.peso_actual_kg,
      peso_objetivo_kg: input.peso_objetivo_kg,
      nivel_experiencia: input.nivel_experiencia,
      dias_entrenamiento_semana: input.dias_entrenamiento_semana,
      actividad_diaria: input.actividad_diaria,
      ritmo_objetivo: input.ritmo_objetivo,
    });

    const inventarioDefault = input.inventario_discos ?? {
      barra_corta_kg: 1.5,
      barra_recta_kg: 8,
      barra_conectora_kg: 2.5,
      discos: [
        { peso_kg: 2.5, cantidad: 4 },
        { peso_kg: 2, cantidad: 4 },
        { peso_kg: 1.5, cantidad: 4 },
        { peso_kg: 1.25, cantidad: 4 },
      ],
    };

    const payloadBase = {
      id: user.id,
      nombre_completo: input.nombre_completo,
      edad: input.edad,
      sexo: input.sexo,
      estatura_cm: input.estatura_cm,
      peso_inicial_kg: input.peso_actual_kg,
      peso_actual_kg: input.peso_actual_kg,
      peso_objetivo_kg: input.peso_objetivo_kg,
      nivel_experiencia: input.nivel_experiencia,
      dias_entrenamiento_semana: input.dias_entrenamiento_semana,
      equipamiento_disponible: input.equipamiento_disponible,
      equipo_personalizado: input.equipo_personalizado ?? null,
      inventario_discos: inventarioDefault,
      meta_calorias_diarias: plan.meta_calorias_diarias,
      meta_proteina_gramos: plan.meta_proteina_gramos,
      meta_agua_ml: plan.meta_agua_ml,
      meta_pasos_diarios: plan.meta_pasos_diarios,
      zona_horaria: input.zona_horaria,
      onboarding_completado: true,
    };

    const payloadExtendido = {
      ...payloadBase,
      unidad_peso: input.unidad_peso,
      unidad_cargas_gym: input.unidad_cargas_gym,
      objetivo_entrenamiento: input.objetivo_entrenamiento,
      dias_semana_preferidos: diasPreferidos,
      minutos_por_sesion: input.minutos_por_sesion,
      molestias_zonas: input.molestias_zonas,
      division_preferida: input.division_preferida,
      musculos_prioritarios: input.musculos_prioritarios,
      lugar_entrenamiento: input.lugar_entrenamiento,
      actividad_diaria: input.actividad_diaria,
      ritmo_objetivo: input.ritmo_objetivo,
      dia_inicio_rutina: input.dia_inicio_rutina,
      meta_carbohidratos_gramos: plan.meta_carbohidratos_gramos,
      meta_grasas_gramos: plan.meta_grasas_gramos,
    };

    let migracionPendiente = false;
    let { data: perfil, error: perfilError } = await supabase
      .from("perfiles_usuario")
      .upsert(payloadExtendido, { onConflict: "id" })
      .select("*")
      .single();

    if (esErrorColumnaFaltante(perfilError)) {
      migracionPendiente = true;
      const retry = await supabase
        .from("perfiles_usuario")
        .upsert(payloadBase, { onConflict: "id" })
        .select("*")
        .single();
      perfil = retry.data;
      perfilError = retry.error;
    }

    if (perfilError || !perfil) {
      safeServerLogger.error("onboarding_perfil_error", {
        code: perfilError?.code,
      });
      return NextResponse.json(
        {
          ok: false,
          codigo: "DB_ERROR",
          error: "No se pudo guardar el perfil de usuario.",
        },
        { status: 500 },
      );
    }

    const { count: metricasExistentes } = await supabase
      .from("metricas_corporales")
      .select("id", { count: "exact", head: true })
      .eq("usuario_id", user.id);

    if ((metricasExistentes ?? 0) === 0) {
      await supabase.from("metricas_corporales").insert({
        usuario_id: user.id,
        fecha_registro: getFechaIsoHoy(input.zona_horaria),
        peso_kg: input.peso_actual_kg,
      });
    }

    const { count: alarmasExistentes } = await supabase
      .from("alarmas_usuario")
      .select("id", { count: "exact", head: true })
      .eq("usuario_id", user.id);

    if ((alarmasExistentes ?? 0) === 0) {
      await supabase.from("alarmas_usuario").insert(
        ALARMAS_PREDETERMINADAS.map((alarma) => ({
          ...alarma,
          usuario_id: user.id,
        })),
      );
    }

    const gen = await generarYGuardarRutinasUsuario(supabase, {
      usuario_id: user.id,
      equipamiento_disponible: input.equipamiento_disponible,
      dias_entrenamiento_semana: input.dias_entrenamiento_semana,
      nivel_experiencia: input.nivel_experiencia,
      edad: input.edad,
      objetivo_entrenamiento: input.objetivo_entrenamiento,
      minutos_por_sesion: input.minutos_por_sesion,
      molestias_zonas: input.molestias_zonas,
      division_preferida: input.division_preferida,
      musculos_prioritarios: input.musculos_prioritarios,
      lugar_entrenamiento: input.lugar_entrenamiento,
    });

    const resumenPlan = gen.resumenPlan
      ? { ...gen.resumenPlan, dias_semana_preferidos: diasPreferidos }
      : null;

    return NextResponse.json(
      {
        ok: true,
        perfil,
        plan_metabolico: plan,
        rutinas_generadas: gen.rutinasCreadas,
        resumen_plan: resumenPlan,
        migracion_pendiente: migracionPendiente || gen.migracionPendiente,
      },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
