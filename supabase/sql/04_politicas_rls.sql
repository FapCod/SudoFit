-- ==============================================================================
-- 04_politicas_rls.sql
-- Row Level Security (RLS) estricto en todas las tablas de SudoFit.
-- Ningun usuario anonimo puede leer ni escribir tablas privadas.
-- Ningun usuario autenticado puede ver o modificar registros ajenos.
-- ==============================================================================

-- 1. Revocar accesos por defecto a anon/PUBLIC y otorgar permisos explicitos a authenticated y service_role
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM anon;

GRANT USAGE ON SCHEMA public TO authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO service_role;

GRANT SELECT ON public.catalogo_ejercicios TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.perfiles_usuario,
  public.alarmas_usuario,
  public.rutinas_usuario,
  public.rutina_ejercicios,
  public.sesiones_entrenamiento,
  public.registro_series,
  public.plantillas_comidas,
  public.registros_diarios,
  public.registros_comidas,
  public.registros_hidratacion,
  public.ajustes_caloricos_tdee,
  public.metricas_corporales
TO authenticated;

GRANT EXECUTE ON FUNCTION
  public.usuario_es_propietario_rutina(UUID),
  public.usuario_es_propietario_sesion(UUID)
TO authenticated;

-- 2. Activar RLS en TODAS las tablas
ALTER TABLE public.perfiles_usuario ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alarmas_usuario ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.catalogo_ejercicios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rutinas_usuario ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rutina_ejercicios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sesiones_entrenamiento ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.registro_series ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plantillas_comidas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.registros_diarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.registros_comidas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.registros_hidratacion ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ajustes_caloricos_tdee ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.metricas_corporales ENABLE ROW LEVEL SECURITY;

-- 3. Politicas para perfiles_usuario
DROP POLICY IF EXISTS "perfiles_usuario_select_propio" ON public.perfiles_usuario;
CREATE POLICY "perfiles_usuario_select_propio"
  ON public.perfiles_usuario FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = id);

DROP POLICY IF EXISTS "perfiles_usuario_insert_propio" ON public.perfiles_usuario;
CREATE POLICY "perfiles_usuario_insert_propio"
  ON public.perfiles_usuario FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = id);

DROP POLICY IF EXISTS "perfiles_usuario_update_propio" ON public.perfiles_usuario;
CREATE POLICY "perfiles_usuario_update_propio"
  ON public.perfiles_usuario FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = id)
  WITH CHECK ((SELECT auth.uid()) = id);

DROP POLICY IF EXISTS "perfiles_usuario_delete_propio" ON public.perfiles_usuario;
CREATE POLICY "perfiles_usuario_delete_propio"
  ON public.perfiles_usuario FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = id);

-- 4. Politicas para alarmas_usuario
DROP POLICY IF EXISTS "alarmas_usuario_select_propio" ON public.alarmas_usuario;
CREATE POLICY "alarmas_usuario_select_propio"
  ON public.alarmas_usuario FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = usuario_id);

DROP POLICY IF EXISTS "alarmas_usuario_insert_propio" ON public.alarmas_usuario;
CREATE POLICY "alarmas_usuario_insert_propio"
  ON public.alarmas_usuario FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = usuario_id);

DROP POLICY IF EXISTS "alarmas_usuario_update_propio" ON public.alarmas_usuario;
CREATE POLICY "alarmas_usuario_update_propio"
  ON public.alarmas_usuario FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = usuario_id)
  WITH CHECK ((SELECT auth.uid()) = usuario_id);

DROP POLICY IF EXISTS "alarmas_usuario_delete_propio" ON public.alarmas_usuario;
CREATE POLICY "alarmas_usuario_delete_propio"
  ON public.alarmas_usuario FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = usuario_id);

-- 5. Politicas para catalogo_ejercicios (solo lectura para usuarios autenticados; escritura exclusiva service_role/admin)
DROP POLICY IF EXISTS "catalogo_ejercicios_select_autenticado" ON public.catalogo_ejercicios;
CREATE POLICY "catalogo_ejercicios_select_autenticado"
  ON public.catalogo_ejercicios FOR SELECT TO authenticated
  USING (TRUE);

-- 6. Politicas para rutinas_usuario
DROP POLICY IF EXISTS "rutinas_usuario_select_propio" ON public.rutinas_usuario;
CREATE POLICY "rutinas_usuario_select_propio"
  ON public.rutinas_usuario FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = usuario_id);

DROP POLICY IF EXISTS "rutinas_usuario_insert_propio" ON public.rutinas_usuario;
CREATE POLICY "rutinas_usuario_insert_propio"
  ON public.rutinas_usuario FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = usuario_id);

DROP POLICY IF EXISTS "rutinas_usuario_update_propio" ON public.rutinas_usuario;
CREATE POLICY "rutinas_usuario_update_propio"
  ON public.rutinas_usuario FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = usuario_id)
  WITH CHECK ((SELECT auth.uid()) = usuario_id);

DROP POLICY IF EXISTS "rutinas_usuario_delete_propio" ON public.rutinas_usuario;
CREATE POLICY "rutinas_usuario_delete_propio"
  ON public.rutinas_usuario FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = usuario_id);

-- 7. Politicas para rutina_ejercicios (propiedad validada via rutinas_usuario)
DROP POLICY IF EXISTS "rutina_ejercicios_select_propio" ON public.rutina_ejercicios;
CREATE POLICY "rutina_ejercicios_select_propio"
  ON public.rutina_ejercicios FOR SELECT TO authenticated
  USING (public.usuario_es_propietario_rutina(rutina_id));

DROP POLICY IF EXISTS "rutina_ejercicios_insert_propio" ON public.rutina_ejercicios;
CREATE POLICY "rutina_ejercicios_insert_propio"
  ON public.rutina_ejercicios FOR INSERT TO authenticated
  WITH CHECK (public.usuario_es_propietario_rutina(rutina_id));

DROP POLICY IF EXISTS "rutina_ejercicios_update_propio" ON public.rutina_ejercicios;
CREATE POLICY "rutina_ejercicios_update_propio"
  ON public.rutina_ejercicios FOR UPDATE TO authenticated
  USING (public.usuario_es_propietario_rutina(rutina_id))
  WITH CHECK (public.usuario_es_propietario_rutina(rutina_id));

DROP POLICY IF EXISTS "rutina_ejercicios_delete_propio" ON public.rutina_ejercicios;
CREATE POLICY "rutina_ejercicios_delete_propio"
  ON public.rutina_ejercicios FOR DELETE TO authenticated
  USING (public.usuario_es_propietario_rutina(rutina_id));

-- 8. Politicas para sesiones_entrenamiento
DROP POLICY IF EXISTS "sesiones_entrenamiento_select_propio" ON public.sesiones_entrenamiento;
CREATE POLICY "sesiones_entrenamiento_select_propio"
  ON public.sesiones_entrenamiento FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = usuario_id);

DROP POLICY IF EXISTS "sesiones_entrenamiento_insert_propio" ON public.sesiones_entrenamiento;
CREATE POLICY "sesiones_entrenamiento_insert_propio"
  ON public.sesiones_entrenamiento FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = usuario_id
    AND public.usuario_es_propietario_rutina(rutina_id)
  );

DROP POLICY IF EXISTS "sesiones_entrenamiento_update_propio" ON public.sesiones_entrenamiento;
CREATE POLICY "sesiones_entrenamiento_update_propio"
  ON public.sesiones_entrenamiento FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = usuario_id)
  WITH CHECK (
    (SELECT auth.uid()) = usuario_id
    AND public.usuario_es_propietario_rutina(rutina_id)
  );

DROP POLICY IF EXISTS "sesiones_entrenamiento_delete_propio" ON public.sesiones_entrenamiento;
CREATE POLICY "sesiones_entrenamiento_delete_propio"
  ON public.sesiones_entrenamiento FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = usuario_id);

-- 9. Politicas para registro_series (propiedad validada via sesiones_entrenamiento)
DROP POLICY IF EXISTS "registro_series_select_propio" ON public.registro_series;
CREATE POLICY "registro_series_select_propio"
  ON public.registro_series FOR SELECT TO authenticated
  USING (public.usuario_es_propietario_sesion(sesion_id));

DROP POLICY IF EXISTS "registro_series_insert_propio" ON public.registro_series;
CREATE POLICY "registro_series_insert_propio"
  ON public.registro_series FOR INSERT TO authenticated
  WITH CHECK (public.usuario_es_propietario_sesion(sesion_id));

DROP POLICY IF EXISTS "registro_series_update_propio" ON public.registro_series;
CREATE POLICY "registro_series_update_propio"
  ON public.registro_series FOR UPDATE TO authenticated
  USING (public.usuario_es_propietario_sesion(sesion_id))
  WITH CHECK (public.usuario_es_propietario_sesion(sesion_id));

DROP POLICY IF EXISTS "registro_series_delete_propio" ON public.registro_series;
CREATE POLICY "registro_series_delete_propio"
  ON public.registro_series FOR DELETE TO authenticated
  USING (public.usuario_es_propietario_sesion(sesion_id));

-- 10. Politicas para plantillas_comidas
DROP POLICY IF EXISTS "plantillas_comidas_select_propio" ON public.plantillas_comidas;
CREATE POLICY "plantillas_comidas_select_propio"
  ON public.plantillas_comidas FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = usuario_id);

DROP POLICY IF EXISTS "plantillas_comidas_insert_propio" ON public.plantillas_comidas;
CREATE POLICY "plantillas_comidas_insert_propio"
  ON public.plantillas_comidas FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = usuario_id);

DROP POLICY IF EXISTS "plantillas_comidas_update_propio" ON public.plantillas_comidas;
CREATE POLICY "plantillas_comidas_update_propio"
  ON public.plantillas_comidas FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = usuario_id)
  WITH CHECK ((SELECT auth.uid()) = usuario_id);

DROP POLICY IF EXISTS "plantillas_comidas_delete_propio" ON public.plantillas_comidas;
CREATE POLICY "plantillas_comidas_delete_propio"
  ON public.plantillas_comidas FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = usuario_id);

-- 11. Politicas para registros_diarios
DROP POLICY IF EXISTS "registros_diarios_select_propio" ON public.registros_diarios;
CREATE POLICY "registros_diarios_select_propio"
  ON public.registros_diarios FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = usuario_id);

DROP POLICY IF EXISTS "registros_diarios_insert_propio" ON public.registros_diarios;
CREATE POLICY "registros_diarios_insert_propio"
  ON public.registros_diarios FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = usuario_id);

DROP POLICY IF EXISTS "registros_diarios_update_propio" ON public.registros_diarios;
CREATE POLICY "registros_diarios_update_propio"
  ON public.registros_diarios FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = usuario_id)
  WITH CHECK ((SELECT auth.uid()) = usuario_id);

DROP POLICY IF EXISTS "registros_diarios_delete_propio" ON public.registros_diarios;
CREATE POLICY "registros_diarios_delete_propio"
  ON public.registros_diarios FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = usuario_id);

-- 12. Politicas para registros_comidas
DROP POLICY IF EXISTS "registros_comidas_select_propio" ON public.registros_comidas;
CREATE POLICY "registros_comidas_select_propio"
  ON public.registros_comidas FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = usuario_id);

DROP POLICY IF EXISTS "registros_comidas_insert_propio" ON public.registros_comidas;
CREATE POLICY "registros_comidas_insert_propio"
  ON public.registros_comidas FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = usuario_id);

DROP POLICY IF EXISTS "registros_comidas_update_propio" ON public.registros_comidas;
CREATE POLICY "registros_comidas_update_propio"
  ON public.registros_comidas FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = usuario_id)
  WITH CHECK ((SELECT auth.uid()) = usuario_id);

DROP POLICY IF EXISTS "registros_comidas_delete_propio" ON public.registros_comidas;
CREATE POLICY "registros_comidas_delete_propio"
  ON public.registros_comidas FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = usuario_id);

-- 13. Politicas para registros_hidratacion
DROP POLICY IF EXISTS "registros_hidratacion_select_propio" ON public.registros_hidratacion;
CREATE POLICY "registros_hidratacion_select_propio"
  ON public.registros_hidratacion FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = usuario_id);

DROP POLICY IF EXISTS "registros_hidratacion_insert_propio" ON public.registros_hidratacion;
CREATE POLICY "registros_hidratacion_insert_propio"
  ON public.registros_hidratacion FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = usuario_id);

DROP POLICY IF EXISTS "registros_hidratacion_update_propio" ON public.registros_hidratacion;
CREATE POLICY "registros_hidratacion_update_propio"
  ON public.registros_hidratacion FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = usuario_id)
  WITH CHECK ((SELECT auth.uid()) = usuario_id);

DROP POLICY IF EXISTS "registros_hidratacion_delete_propio" ON public.registros_hidratacion;
CREATE POLICY "registros_hidratacion_delete_propio"
  ON public.registros_hidratacion FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = usuario_id);

-- 14. Politicas para ajustes_caloricos_tdee
DROP POLICY IF EXISTS "ajustes_tdee_select_propio" ON public.ajustes_caloricos_tdee;
CREATE POLICY "ajustes_tdee_select_propio"
  ON public.ajustes_caloricos_tdee FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = usuario_id);

DROP POLICY IF EXISTS "ajustes_tdee_insert_propio" ON public.ajustes_caloricos_tdee;
CREATE POLICY "ajustes_tdee_insert_propio"
  ON public.ajustes_caloricos_tdee FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = usuario_id);

DROP POLICY IF EXISTS "ajustes_tdee_update_propio" ON public.ajustes_caloricos_tdee;
CREATE POLICY "ajustes_tdee_update_propio"
  ON public.ajustes_caloricos_tdee FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = usuario_id)
  WITH CHECK ((SELECT auth.uid()) = usuario_id);

DROP POLICY IF EXISTS "ajustes_tdee_delete_propio" ON public.ajustes_caloricos_tdee;
CREATE POLICY "ajustes_tdee_delete_propio"
  ON public.ajustes_caloricos_tdee FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = usuario_id);

-- 15. Politicas para metricas_corporales
DROP POLICY IF EXISTS "metricas_corporales_select_propio" ON public.metricas_corporales;
CREATE POLICY "metricas_corporales_select_propio"
  ON public.metricas_corporales FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = usuario_id);

DROP POLICY IF EXISTS "metricas_corporales_insert_propio" ON public.metricas_corporales;
CREATE POLICY "metricas_corporales_insert_propio"
  ON public.metricas_corporales FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = usuario_id);

DROP POLICY IF EXISTS "metricas_corporales_update_propio" ON public.metricas_corporales;
CREATE POLICY "metricas_corporales_update_propio"
  ON public.metricas_corporales FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = usuario_id)
  WITH CHECK ((SELECT auth.uid()) = usuario_id);

DROP POLICY IF EXISTS "metricas_corporales_delete_propio" ON public.metricas_corporales;
CREATE POLICY "metricas_corporales_delete_propio"
  ON public.metricas_corporales FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = usuario_id);
