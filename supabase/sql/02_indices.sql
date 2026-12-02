-- ==============================================================================
-- 02_indices.sql
-- Indices sobre llaves foraneas, rutas frecuentes de consulta y campos JSONB.
-- ==============================================================================

-- 1. perfiles_usuario
CREATE INDEX IF NOT EXISTS idx_perfiles_usuario_equipamiento_gin
  ON public.perfiles_usuario USING GIN (equipamiento_disponible);

-- 2. alarmas_usuario
CREATE INDEX IF NOT EXISTS idx_alarmas_usuario_usuario_id
  ON public.alarmas_usuario (usuario_id);

CREATE INDEX IF NOT EXISTS idx_alarmas_usuario_activas
  ON public.alarmas_usuario (usuario_id, hora_alarma)
  WHERE activa = TRUE;

-- 3. catalogo_ejercicios
CREATE INDEX IF NOT EXISTS idx_catalogo_ejercicios_equipo_grupo
  ON public.catalogo_ejercicios (equipamiento_requerido, grupo_muscular);

CREATE INDEX IF NOT EXISTS idx_catalogo_ejercicios_nivel
  ON public.catalogo_ejercicios (nivel_dificultad);

CREATE INDEX IF NOT EXISTS idx_catalogo_ejercicios_version
  ON public.catalogo_ejercicios (version_catalogo);

-- 4. rutinas_usuario
CREATE INDEX IF NOT EXISTS idx_rutinas_usuario_usuario_id
  ON public.rutinas_usuario (usuario_id);

CREATE INDEX IF NOT EXISTS idx_rutinas_usuario_activas_dia
  ON public.rutinas_usuario (usuario_id, numero_dia)
  WHERE activa = TRUE;

-- 5. rutina_ejercicios
CREATE INDEX IF NOT EXISTS idx_rutina_ejercicios_rutina_orden
  ON public.rutina_ejercicios (rutina_id, orden);

CREATE INDEX IF NOT EXISTS idx_rutina_ejercicios_ejercicio_id
  ON public.rutina_ejercicios (ejercicio_id);

-- 6. sesiones_entrenamiento
CREATE INDEX IF NOT EXISTS idx_sesiones_entrenamiento_usuario_fecha
  ON public.sesiones_entrenamiento (usuario_id, iniciada_en DESC);

CREATE INDEX IF NOT EXISTS idx_sesiones_entrenamiento_rutina_id
  ON public.sesiones_entrenamiento (rutina_id);

-- 7. registro_series
CREATE INDEX IF NOT EXISTS idx_registro_series_sesion_ejercicio
  ON public.registro_series (sesion_id, ejercicio_id, numero_serie);

CREATE INDEX IF NOT EXISTS idx_registro_series_ejercicio_fecha
  ON public.registro_series (ejercicio_id, registrado_en DESC);

-- 8. plantillas_comidas
CREATE INDEX IF NOT EXISTS idx_plantillas_comidas_usuario_id
  ON public.plantillas_comidas (usuario_id, creado_en DESC);

-- 9. registros_diarios
CREATE INDEX IF NOT EXISTS idx_registros_diarios_usuario_fecha
  ON public.registros_diarios (usuario_id, fecha DESC);

-- 10. registros_comidas
CREATE INDEX IF NOT EXISTS idx_registros_comidas_usuario_fecha
  ON public.registros_comidas (usuario_id, fecha DESC, registrado_en DESC);

CREATE INDEX IF NOT EXISTS idx_registros_comidas_plantilla_id
  ON public.registros_comidas (plantilla_id)
  WHERE plantilla_id IS NOT NULL;

-- 11. registros_hidratacion
CREATE INDEX IF NOT EXISTS idx_registros_hidratacion_usuario_fecha
  ON public.registros_hidratacion (usuario_id, fecha DESC, registrado_en DESC);

-- 12. ajustes_caloricos_tdee
CREATE INDEX IF NOT EXISTS idx_ajustes_tdee_usuario_fecha
  ON public.ajustes_caloricos_tdee (usuario_id, fecha_evaluacion DESC);

-- 13. metricas_corporales
CREATE INDEX IF NOT EXISTS idx_metricas_corporales_usuario_fecha
  ON public.metricas_corporales (usuario_id, fecha_registro DESC, creado_en DESC);
