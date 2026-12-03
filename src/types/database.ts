export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type NivelExperiencia = "principiante" | "intermedio" | "avanzado";
export type SexoBiologico = "masculino" | "femenino";
export type UnidadPeso = "kg" | "lb";
export type ObjetivoEntrenamiento =
  | "ganar_musculo"
  | "recomposicion"
  | "ganar_fuerza";
export type MolestiaZona =
  | "ninguna"
  | "hombro"
  | "zona_lumbar"
  | "rodilla"
  | "codo_muneca";
export type DivisionPreferida = "auto" | "full_body" | "torso_pierna" | "ppl";
export type MusculoPrioritario =
  | "todo_cuerpo"
  | "pecho"
  | "espalda"
  | "hombros"
  | "biceps"
  | "triceps"
  | "abdomen"
  | "cuadriceps"
  | "isquios"
  | "gluteos"
  | "gemelos";
export type LugarEntrenamiento = "casa" | "gimnasio" | "calistenia";
export type ActividadDiaria = "baja" | "media" | "alta";
export type RitmoObjetivo =
  | "bajar_grasa"
  | "recomposicion"
  | "mantener"
  | "ganar_musculo";
export type ConexionMuscular = "buena" | "regular" | "molestia";

export type EquipamientoHogar =
  | "ninguno"
  | "silla"
  | "colchoneta"
  | "bandas"
  | "soportes_flexiones"
  | "barra_dominadas"
  | "barra_recta"
  | "mancuernas_regulables"
  | "barra_conectora"
  | "pesas_rusas"
  | "banco"
  | "rueda_abdominal"
  | "soga_saltar"
  | "barra_w"
  | "poleas"
  | "maquina_prensa"
  | "maquina_pecho"
  | "maquina_espalda"
  | "maquina_piernas"
  | "maquina_smith"
  | "paralelas"
  | "anillas";

export interface DiscoInventario {
  peso_kg: number;
  cantidad: number;
}

export interface InventarioDiscos {
  barra_corta_kg?: number;
  barra_recta_kg?: number;
  barra_conectora_kg?: number;
  discos: DiscoInventario[];
}

export type TipoRecipienteHidratacion =
  | "vaso"
  | "botella_1l"
  | "botella_2_5l"
  | "botella_3l"
  | "personalizado";

export type TipoAjusteTdee =
  | "reducir_calorias"
  | "aumentar_pasos"
  | "mantener";

export interface Database {
  public: {
    Tables: {
      perfiles_usuario: {
        Row: {
          id: string;
          nombre_completo: string;
          edad: number;
          sexo: SexoBiologico;
          estatura_cm: number;
          peso_inicial_kg: number;
          peso_actual_kg: number;
          peso_objetivo_kg: number;
          nivel_experiencia: NivelExperiencia;
          dias_entrenamiento_semana: number;
          equipamiento_disponible: string[];
          equipo_personalizado: string | null;
          inventario_discos: InventarioDiscos;
          meta_calorias_diarias: number;
          meta_proteina_gramos: number;
          meta_agua_ml: number;
          meta_pasos_diarios: number;
          unidad_peso?: UnidadPeso;
          unidad_cargas_gym?: UnidadPeso;
          objetivo_entrenamiento?: ObjetivoEntrenamiento;
          dias_semana_preferidos?: number[];
          minutos_por_sesion?: number;
          molestias_zonas?: MolestiaZona[];
          division_preferida?: DivisionPreferida;
          musculos_prioritarios?: MusculoPrioritario[];
          lugar_entrenamiento?: LugarEntrenamiento;
          actividad_diaria?: ActividadDiaria;
          ritmo_objetivo?: RitmoObjetivo;
          dia_inicio_rutina?: number;
          meta_carbohidratos_gramos?: number;
          meta_grasas_gramos?: number;
          preferencias_tablero?: Record<string, Json>;
          zona_horaria: string;
          onboarding_completado: boolean;
          creado_en: string;
          actualizado_en: string;
        };
        Insert: {
          id: string;
          nombre_completo: string;
          edad: number;
          sexo: SexoBiologico;
          estatura_cm: number;
          peso_inicial_kg: number;
          peso_actual_kg: number;
          peso_objetivo_kg: number;
          nivel_experiencia: NivelExperiencia;
          dias_entrenamiento_semana: number;
          equipamiento_disponible?: string[];
          equipo_personalizado?: string | null;
          inventario_discos?: InventarioDiscos;
          meta_calorias_diarias: number;
          meta_proteina_gramos: number;
          meta_agua_ml?: number;
          meta_pasos_diarios?: number;
          unidad_peso?: UnidadPeso;
          unidad_cargas_gym?: UnidadPeso;
          objetivo_entrenamiento?: ObjetivoEntrenamiento;
          dias_semana_preferidos?: number[];
          minutos_por_sesion?: number;
          molestias_zonas?: MolestiaZona[];
          division_preferida?: DivisionPreferida;
          musculos_prioritarios?: MusculoPrioritario[];
          lugar_entrenamiento?: LugarEntrenamiento;
          actividad_diaria?: ActividadDiaria;
          ritmo_objetivo?: RitmoObjetivo;
          dia_inicio_rutina?: number;
          meta_carbohidratos_gramos?: number;
          meta_grasas_gramos?: number;
          preferencias_tablero?: Record<string, Json>;
          zona_horaria?: string;
          onboarding_completado?: boolean;
          creado_en?: string;
          actualizado_en?: string;
        };
        Update: {
          id?: string;
          nombre_completo?: string;
          edad?: number;
          sexo?: SexoBiologico;
          estatura_cm?: number;
          peso_inicial_kg?: number;
          peso_actual_kg?: number;
          peso_objetivo_kg?: number;
          nivel_experiencia?: NivelExperiencia;
          dias_entrenamiento_semana?: number;
          equipamiento_disponible?: string[];
          equipo_personalizado?: string | null;
          inventario_discos?: InventarioDiscos;
          meta_calorias_diarias?: number;
          meta_proteina_gramos?: number;
          meta_agua_ml?: number;
          meta_pasos_diarios?: number;
          unidad_peso?: UnidadPeso;
          unidad_cargas_gym?: UnidadPeso;
          objetivo_entrenamiento?: ObjetivoEntrenamiento;
          dias_semana_preferidos?: number[];
          minutos_por_sesion?: number;
          molestias_zonas?: MolestiaZona[];
          division_preferida?: DivisionPreferida;
          musculos_prioritarios?: MusculoPrioritario[];
          lugar_entrenamiento?: LugarEntrenamiento;
          actividad_diaria?: ActividadDiaria;
          ritmo_objetivo?: RitmoObjetivo;
          dia_inicio_rutina?: number;
          meta_carbohidratos_gramos?: number;
          meta_grasas_gramos?: number;
          preferencias_tablero?: Record<string, Json>;
          zona_horaria?: string;
          onboarding_completado?: boolean;
          actualizado_en?: string;
        };
        Relationships: [];
      };
      alarmas_usuario: {
        Row: {
          id: string;
          usuario_id: string;
          etiqueta: string;
          hora_alarma: string;
          dias_semana: number[];
          sonido_activo: boolean;
          activa: boolean;
          creado_en: string;
          actualizado_en: string;
        };
        Insert: {
          id?: string;
          usuario_id: string;
          etiqueta: string;
          hora_alarma: string;
          dias_semana?: number[];
          sonido_activo?: boolean;
          activa?: boolean;
          creado_en?: string;
          actualizado_en?: string;
        };
        Update: {
          etiqueta?: string;
          hora_alarma?: string;
          dias_semana?: number[];
          sonido_activo?: boolean;
          activa?: boolean;
          actualizado_en?: string;
        };
        Relationships: [];
      };
      catalogo_ejercicios: {
        Row: {
          id: string;
          codigo_dataset: string;
          nombre: string;
          grupo_muscular: string;
          musculo_objetivo: string;
          musculos_secundarios: string[];
          equipamiento_requerido: string;
          equipamiento_dataset: string;
          nivel_dificultad: NivelExperiencia;
          ruta_animacion: string;
          ruta_miniatura: string;
          instrucciones_tecnica: string[];
          claves_tecnica_segura: string[];
          version_catalogo: number;
          creado_en: string;
        };
        Insert: {
          id?: string;
          codigo_dataset: string;
          nombre: string;
          grupo_muscular: string;
          musculo_objetivo?: string;
          musculos_secundarios?: string[];
          equipamiento_requerido: string;
          equipamiento_dataset?: string;
          nivel_dificultad: NivelExperiencia;
          ruta_animacion: string;
          ruta_miniatura?: string;
          instrucciones_tecnica?: string[];
          claves_tecnica_segura?: string[];
          version_catalogo?: number;
          creado_en?: string;
        };
        Update: {
          nombre?: string;
          grupo_muscular?: string;
          musculo_objetivo?: string;
          musculos_secundarios?: string[];
          equipamiento_requerido?: string;
          equipamiento_dataset?: string;
          nivel_dificultad?: NivelExperiencia;
          ruta_animacion?: string;
          ruta_miniatura?: string;
          instrucciones_tecnica?: string[];
          claves_tecnica_segura?: string[];
          version_catalogo?: number;
        };
        Relationships: [];
      };
      rutinas_usuario: {
        Row: {
          id: string;
          usuario_id: string;
          numero_dia: number;
          titulo: string;
          es_descanso_activo: boolean;
          recomendacion_recuperacion: string | null;
          duracion_estimada_min?: number;
          activa: boolean;
          creado_en: string;
        };
        Insert: {
          id?: string;
          usuario_id: string;
          numero_dia: number;
          titulo: string;
          es_descanso_activo?: boolean;
          recomendacion_recuperacion?: string | null;
          duracion_estimada_min?: number;
          activa?: boolean;
          creado_en?: string;
        };
        Update: {
          numero_dia?: number;
          titulo?: string;
          es_descanso_activo?: boolean;
          recomendacion_recuperacion?: string | null;
          duracion_estimada_min?: number;
          activa?: boolean;
        };
        Relationships: [];
      };
      rutina_ejercicios: {
        Row: {
          id: string;
          rutina_id: string;
          ejercicio_id: string;
          orden: number;
          series_objetivo: number;
          repeticiones_min: number;
          repeticiones_max: number;
          descanso_segundos: number;
        };
        Insert: {
          id?: string;
          rutina_id: string;
          ejercicio_id: string;
          orden: number;
          series_objetivo: number;
          repeticiones_min: number;
          repeticiones_max: number;
          descanso_segundos?: number;
        };
        Update: {
          ejercicio_id?: string;
          orden?: number;
          series_objetivo?: number;
          repeticiones_min?: number;
          repeticiones_max?: number;
          descanso_segundos?: number;
        };
        Relationships: [];
      };
      sesiones_entrenamiento: {
        Row: {
          id: string;
          usuario_id: string;
          rutina_id: string;
          iniciada_en: string;
          finalizada_en: string | null;
          notas: string | null;
          dureza_percibida?: number | null;
          readiness_puntaje?: number | null;
        };
        Insert: {
          id?: string;
          usuario_id: string;
          rutina_id: string;
          iniciada_en?: string;
          finalizada_en?: string | null;
          notas?: string | null;
          dureza_percibida?: number | null;
          readiness_puntaje?: number | null;
        };
        Update: {
          finalizada_en?: string | null;
          notas?: string | null;
          dureza_percibida?: number | null;
          readiness_puntaje?: number | null;
        };
        Relationships: [];
      };
      registro_series: {
        Row: {
          id: string;
          sesion_id: string;
          ejercicio_id: string;
          numero_serie: number;
          peso_usado_kg: number;
          repeticiones_completadas: number;
          esfuerzo_percibido: number | null;
          rir_restante?: number | null;
          conexion_muscular?: ConexionMuscular | null;
          registrado_en: string;
        };
        Insert: {
          id?: string;
          sesion_id: string;
          ejercicio_id: string;
          numero_serie: number;
          peso_usado_kg?: number;
          repeticiones_completadas: number;
          esfuerzo_percibido?: number | null;
          rir_restante?: number | null;
          conexion_muscular?: ConexionMuscular | null;
          registrado_en?: string;
        };
        Update: {
          peso_usado_kg?: number;
          repeticiones_completadas?: number;
          esfuerzo_percibido?: number | null;
          rir_restante?: number | null;
          conexion_muscular?: ConexionMuscular | null;
        };
        Relationships: [];
      };
      plantillas_comidas: {
        Row: {
          id: string;
          usuario_id: string;
          nombre_plato: string;
          calorias: number;
          proteina_gramos: number;
          indice_saciedad: number;
          creado_en: string;
        };
        Insert: {
          id?: string;
          usuario_id: string;
          nombre_plato: string;
          calorias: number;
          proteina_gramos: number;
          indice_saciedad?: number;
          creado_en?: string;
        };
        Update: {
          nombre_plato?: string;
          calorias?: number;
          proteina_gramos?: number;
          indice_saciedad?: number;
        };
        Relationships: [];
      };
      registros_diarios: {
        Row: {
          id: string;
          usuario_id: string;
          fecha: string;
          calorias_consumidas: number;
          proteina_consumida_gramos: number;
          agua_consumida_ml: number;
          pausas_activas_completadas: number;
          pasos_diarios: number;
          comida_libre_usada: boolean;
          checklist_saciedad_completado: boolean;
        };
        Insert: {
          id?: string;
          usuario_id: string;
          fecha: string;
          calorias_consumidas?: number;
          proteina_consumida_gramos?: number;
          agua_consumida_ml?: number;
          pausas_activas_completadas?: number;
          pasos_diarios?: number;
          comida_libre_usada?: boolean;
          checklist_saciedad_completado?: boolean;
        };
        Update: {
          calorias_consumidas?: number;
          proteina_consumida_gramos?: number;
          agua_consumida_ml?: number;
          pausas_activas_completadas?: number;
          pasos_diarios?: number;
          comida_libre_usada?: boolean;
          checklist_saciedad_completado?: boolean;
        };
        Relationships: [];
      };
      registros_comidas: {
        Row: {
          id: string;
          usuario_id: string;
          fecha: string;
          nombre_plato: string;
          calorias: number;
          proteina_gramos: number;
          indice_saciedad: number;
          agua_previa_tomada: boolean;
          mitad_vegetales: boolean;
          es_comida_libre: boolean;
          plantilla_id: string | null;
          registrado_en: string;
        };
        Insert: {
          id?: string;
          usuario_id: string;
          fecha?: string;
          nombre_plato: string;
          calorias: number;
          proteina_gramos: number;
          indice_saciedad?: number;
          agua_previa_tomada?: boolean;
          mitad_vegetales?: boolean;
          es_comida_libre?: boolean;
          plantilla_id?: string | null;
          registrado_en?: string;
        };
        Update: {
          nombre_plato?: string;
          calorias?: number;
          proteina_gramos?: number;
          indice_saciedad?: number;
          agua_previa_tomada?: boolean;
          mitad_vegetales?: boolean;
          es_comida_libre?: boolean;
        };
        Relationships: [];
      };
      registros_hidratacion: {
        Row: {
          id: string;
          usuario_id: string;
          fecha: string;
          tipo_recipiente: TipoRecipienteHidratacion;
          cantidad_ml: number;
          registrado_en: string;
        };
        Insert: {
          id?: string;
          usuario_id: string;
          fecha?: string;
          tipo_recipiente: TipoRecipienteHidratacion;
          cantidad_ml: number;
          registrado_en?: string;
        };
        Update: {
          tipo_recipiente?: TipoRecipienteHidratacion;
          cantidad_ml?: number;
        };
        Relationships: [];
      };
      ajustes_caloricos_tdee: {
        Row: {
          id: string;
          usuario_id: string;
          fecha_evaluacion: string;
          peso_promedio_semana_1: number;
          peso_promedio_semana_2: number;
          adherencia_porcentaje: number;
          calorias_anteriores: number;
          calorias_sugeridas: number;
          pasos_sugeridos: number | null;
          tipo_ajuste_elegido: TipoAjusteTdee | null;
          aceptado_por_usuario: boolean | null;
          creado_en: string;
        };
        Insert: {
          id?: string;
          usuario_id: string;
          fecha_evaluacion?: string;
          peso_promedio_semana_1: number;
          peso_promedio_semana_2: number;
          adherencia_porcentaje?: number;
          calorias_anteriores: number;
          calorias_sugeridas: number;
          pasos_sugeridos?: number | null;
          tipo_ajuste_elegido?: TipoAjusteTdee | null;
          aceptado_por_usuario?: boolean | null;
          creado_en?: string;
        };
        Update: {
          tipo_ajuste_elegido?: TipoAjusteTdee | null;
          aceptado_por_usuario?: boolean | null;
        };
        Relationships: [];
      };
      metricas_corporales: {
        Row: {
          id: string;
          usuario_id: string;
          fecha_registro: string;
          peso_kg: number;
          cintura_cm: number | null;
          ruta_foto_frente: string | null;
          ruta_foto_perfil: string | null;
          ruta_foto_espalda: string | null;
          aviso_seguridad_aceptado: boolean;
          creado_en: string;
        };
        Insert: {
          id?: string;
          usuario_id: string;
          fecha_registro?: string;
          peso_kg: number;
          cintura_cm?: number | null;
          ruta_foto_frente?: string | null;
          ruta_foto_perfil?: string | null;
          ruta_foto_espalda?: string | null;
          aviso_seguridad_aceptado?: boolean;
          creado_en?: string;
        };
        Update: {
          peso_kg?: number;
          cintura_cm?: number | null;
          ruta_foto_frente?: string | null;
          ruta_foto_perfil?: string | null;
          ruta_foto_espalda?: string | null;
          aviso_seguridad_aceptado?: boolean;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      usuario_es_propietario_rutina: {
        Args: { p_rutina_id: string };
        Returns: boolean;
      };
      usuario_es_propietario_sesion: {
        Args: { p_sesion_id: string };
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
