import type { SupabaseClient } from "@supabase/supabase-js";
import {
  generarResumenPlanAdaptativo,
  type ResumenPlanAdaptativo,
} from "@/lib/domain/motor-rutinas";
import type {
  Database,
  DivisionPreferida,
  EquipamientoHogar,
  LugarEntrenamiento,
  MolestiaZona,
  MusculoPrioritario,
  NivelExperiencia,
  ObjetivoEntrenamiento,
} from "@/types/database";

export function esErrorColumnaFaltante(
  error: { code?: string; message?: string } | null,
): boolean {
  if (!error) return false;
  return (
    error.code === "PGRST204" ||
    error.code === "42703" ||
    Boolean(error.message?.includes("schema cache"))
  );
}

export async function generarYGuardarRutinasUsuario(
  supabase: SupabaseClient<Database>,
  params: {
    usuario_id: string;
    equipamiento_disponible: EquipamientoHogar[] | string[];
    dias_entrenamiento_semana: number;
    nivel_experiencia: NivelExperiencia;
    edad?: number;
    objetivo_entrenamiento?: ObjetivoEntrenamiento;
    minutos_por_sesion?: number;
    molestias_zonas?: MolestiaZona[];
    division_preferida?: DivisionPreferida;
    musculos_prioritarios?: MusculoPrioritario[];
    lugar_entrenamiento?: LugarEntrenamiento;
  },
): Promise<{
  rutinasCreadas: number;
  rutinasFilas: Array<Database["public"]["Tables"]["rutinas_usuario"]["Row"]>;
  resumenPlan: (ResumenPlanAdaptativo & {
    dias_detalle: Array<{
      numero_dia: number;
      titulo: string;
      es_descanso_activo: boolean;
      duracion_estimada_min: number;
      series_totales: number;
      ejercicios: Array<{
        ejercicio_id: string;
        nombre: string;
        grupo_muscular: string;
        series_objetivo: number;
        repeticiones_min: number;
        repeticiones_max: number;
        descanso_segundos: number;
      }>;
    }>;
  }) | null;
  migracionPendiente: boolean;
}> {
  const { data: catalogo } = await supabase
    .from("catalogo_ejercicios")
    .select(
      "id, codigo_dataset, nombre, grupo_muscular, musculo_objetivo, equipamiento_requerido, equipamiento_dataset, nivel_dificultad, ruta_animacion, instrucciones_tecnica",
    );

  if (!catalogo || catalogo.length === 0) {
    return {
      rutinasCreadas: 0,
      rutinasFilas: [],
      resumenPlan: null,
      migracionPendiente: false,
    };
  }

  await supabase
    .from("rutinas_usuario")
    .update({ activa: false })
    .eq("usuario_id", params.usuario_id)
    .eq("activa", true);

  const plan = generarResumenPlanAdaptativo({
    catalogo,
    equipamiento_usuario: params.equipamiento_disponible,
    dias_entrenamiento_semana: params.dias_entrenamiento_semana,
    nivel_experiencia: params.nivel_experiencia,
    edad: params.edad,
    objetivo_entrenamiento: params.objetivo_entrenamiento,
    minutos_por_sesion: params.minutos_por_sesion,
    molestias_zonas: params.molestias_zonas,
    division_preferida: params.division_preferida,
    musculos_prioritarios: params.musculos_prioritarios,
    lugar_entrenamiento: params.lugar_entrenamiento,
  });

  const mapaCatalogo = new Map(catalogo.map((c) => [c.id, c]));
  const rutinasFilas: Array<
    Database["public"]["Tables"]["rutinas_usuario"]["Row"]
  > = [];
  let migracionPendiente = false;

  for (const dia of plan.dias) {
    const { data: initialRow, error: rutinaErr } = await supabase
      .from("rutinas_usuario")
      .insert({
        usuario_id: params.usuario_id,
        numero_dia: dia.numero_dia,
        titulo: dia.titulo,
        es_descanso_activo: dia.es_descanso_activo,
        recomendacion_recuperacion: dia.recomendacion_recuperacion,
        duracion_estimada_min: dia.duracion_estimada_min,
        activa: true,
      })
      .select("*")
      .single();
    let row = initialRow;

    if (esErrorColumnaFaltante(rutinaErr)) {
      migracionPendiente = true;
      const retry = await supabase
        .from("rutinas_usuario")
        .insert({
          usuario_id: params.usuario_id,
          numero_dia: dia.numero_dia,
          titulo: dia.titulo,
          es_descanso_activo: dia.es_descanso_activo,
          recomendacion_recuperacion: dia.recomendacion_recuperacion,
          activa: true,
        })
        .select("*")
        .single();
      row = retry.data;
    }

    if (row) {
      rutinasFilas.push(row);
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

  return {
    rutinasCreadas: rutinasFilas.length,
    rutinasFilas,
    resumenPlan: {
      ...plan,
      dias_detalle: plan.dias.map((dia) => ({
        numero_dia: dia.numero_dia,
        titulo: dia.titulo,
        es_descanso_activo: dia.es_descanso_activo,
        duracion_estimada_min: dia.duracion_estimada_min,
        series_totales: dia.ejercicios.reduce(
          (acc, ej) => acc + ej.series_objetivo,
          0,
        ),
        ejercicios: dia.ejercicios.map((ej) => {
          const cat = mapaCatalogo.get(ej.ejercicio_id);
          return {
            ejercicio_id: ej.ejercicio_id,
            nombre: cat?.nombre ?? "Ejercicio",
            grupo_muscular: cat?.grupo_muscular ?? "general",
            series_objetivo: ej.series_objetivo,
            repeticiones_min: ej.repeticiones_min,
            repeticiones_max: ej.repeticiones_max,
            descanso_segundos: ej.descanso_segundos,
          };
        }),
      })),
    },
    migracionPendiente,
  };
}
