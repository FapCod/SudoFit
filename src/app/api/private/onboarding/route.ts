import { NextResponse } from "next/server";
import { requireAuthenticatedContext } from "@/lib/supabase/auth";
import {
  getFechaIsoHoy,
  handleApiError,
  parseJsonBody,
} from "@/lib/api/http";
import { onboardingSchema } from "@/lib/schemas/sudofit";
import { calcularPlanMetabolico } from "@/lib/domain/calculadoras-metabolicas";
import { generarPlanSemanalAdaptativo } from "@/lib/domain/motor-rutinas";
import { ALARMAS_PREDETERMINADAS } from "@/lib/domain/catalogos-estaticos";
import { safeServerLogger } from "@/lib/security/logger";

export async function POST(request: Request) {
  try {
    const { user, supabase } = await requireAuthenticatedContext();
    const input = await parseJsonBody(request, onboardingSchema);

    const plan = calcularPlanMetabolico({
      edad: input.edad,
      sexo: input.sexo,
      estatura_cm: input.estatura_cm,
      peso_actual_kg: input.peso_actual_kg,
      peso_objetivo_kg: input.peso_objetivo_kg,
      nivel_experiencia: input.nivel_experiencia,
      dias_entrenamiento_semana: input.dias_entrenamiento_semana,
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

    const { data: perfil, error: perfilError } = await supabase
      .from("perfiles_usuario")
      .upsert(
        {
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
        },
        { onConflict: "id" },
      )
      .select("*")
      .single();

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

    // Registrar metrica inicial solo si aun no existe ninguna metrica previa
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

    // Precargar alarmas por defecto (10:00 AM, 12:00 PM, 4:00 PM) si el usuario no tiene ninguna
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

    // Generar rutina adaptativa semanal a partir del catalogo_ejercicios
    const { data: catalogo } = await supabase
      .from("catalogo_ejercicios")
      .select(
        "id, codigo_dataset, nombre, grupo_muscular, musculo_objetivo, equipamiento_requerido, nivel_dificultad, ruta_animacion",
      );

    let rutinasCreadas = 0;
    if (catalogo && catalogo.length > 0) {
      await supabase
        .from("rutinas_usuario")
        .update({ activa: false })
        .eq("usuario_id", user.id)
        .eq("activa", true);

      const planSemanal = generarPlanSemanalAdaptativo({
        catalogo,
        equipamiento_usuario: input.equipamiento_disponible,
        dias_entrenamiento_semana: input.dias_entrenamiento_semana,
        nivel_experiencia: input.nivel_experiencia,
      });

      for (const dia of planSemanal) {
        const { data: rutinaRow, error: rutinaErr } = await supabase
          .from("rutinas_usuario")
          .insert({
            usuario_id: user.id,
            numero_dia: dia.numero_dia,
            titulo: dia.titulo,
            es_descanso_activo: dia.es_descanso_activo,
            recomendacion_recuperacion: dia.recomendacion_recuperacion,
            activa: true,
          })
          .select("id")
          .single();

        if (!rutinaErr && rutinaRow) {
          rutinasCreadas++;
          if (dia.ejercicios.length > 0) {
            await supabase.from("rutina_ejercicios").insert(
              dia.ejercicios.map((ej) => ({
                rutina_id: rutinaRow.id,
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
    }

    return NextResponse.json(
      {
        ok: true,
        perfil,
        plan_metabolico: plan,
        rutinas_generadas: rutinasCreadas,
      },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
