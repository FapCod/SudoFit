-- ==============================================================================
-- 03_funciones_y_triggers.sql
-- Funciones auxiliares de seguridad, sincronizacion automatica y triggers.
-- ==============================================================================

-- 1. Funcion para mantener actualizado_en en actualizaciones
CREATE OR REPLACE FUNCTION public.actualizar_columna_actualizado_en()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.actualizado_en = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_perfiles_usuario_actualizado_en ON public.perfiles_usuario;
CREATE TRIGGER trg_perfiles_usuario_actualizado_en
  BEFORE UPDATE ON public.perfiles_usuario
  FOR EACH ROW
  EXECUTE FUNCTION public.actualizar_columna_actualizado_en();

DROP TRIGGER IF EXISTS trg_alarmas_usuario_actualizado_en ON public.alarmas_usuario;
CREATE TRIGGER trg_alarmas_usuario_actualizado_en
  BEFORE UPDATE ON public.alarmas_usuario
  FOR EACH ROW
  EXECUTE FUNCTION public.actualizar_columna_actualizado_en();

-- 2. Helpers de propiedad para politicas RLS en tablas hijas
CREATE OR REPLACE FUNCTION public.usuario_es_propietario_rutina(p_rutina_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.rutinas_usuario r
    WHERE r.id = p_rutina_id
      AND r.usuario_id = (SELECT auth.uid())
  );
$$;

CREATE OR REPLACE FUNCTION public.usuario_es_propietario_sesion(p_sesion_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.sesiones_entrenamiento s
    WHERE s.id = p_sesion_id
      AND s.usuario_id = (SELECT auth.uid())
  );
$$;

-- 3. Sincronizar peso_actual_kg en perfiles_usuario cuando se registra una metrica
CREATE OR REPLACE FUNCTION public.sincronizar_peso_actual_desde_metrica()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ultima_fecha DATE;
BEGIN
  SELECT MAX(fecha_registro)
  INTO v_ultima_fecha
  FROM public.metricas_corporales
  WHERE usuario_id = NEW.usuario_id;

  IF v_ultima_fecha IS NULL OR NEW.fecha_registro >= v_ultima_fecha THEN
    UPDATE public.perfiles_usuario
    SET peso_actual_kg = NEW.peso_kg
    WHERE id = NEW.usuario_id;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_metricas_corporales_sync_peso ON public.metricas_corporales;
CREATE TRIGGER trg_metricas_corporales_sync_peso
  AFTER INSERT OR UPDATE OF peso_kg, fecha_registro ON public.metricas_corporales
  FOR EACH ROW
  EXECUTE FUNCTION public.sincronizar_peso_actual_desde_metrica();

-- 4. Recalcular resumen diario de nutricion al insertar/editar/eliminar comidas
CREATE OR REPLACE FUNCTION public.recalcular_nutricion_diaria(p_usuario_id UUID, p_fecha DATE)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_calorias INTEGER;
  v_proteina INTEGER;
  v_comida_libre BOOLEAN;
  v_saciedad BOOLEAN;
BEGIN
  SELECT
    COALESCE(SUM(calorias), 0),
    COALESCE(SUM(proteina_gramos), 0),
    COALESCE(BOOL_OR(es_comida_libre), FALSE),
    COALESCE(BOOL_OR(agua_previa_tomada AND mitad_vegetales), FALSE)
  INTO v_calorias, v_proteina, v_comida_libre, v_saciedad
  FROM public.registros_comidas
  WHERE usuario_id = p_usuario_id
    AND fecha = p_fecha;

  INSERT INTO public.registros_diarios (
    usuario_id,
    fecha,
    calorias_consumidas,
    proteina_consumida_gramos,
    comida_libre_usada,
    checklist_saciedad_completado
  )
  VALUES (
    p_usuario_id,
    p_fecha,
    v_calorias,
    v_proteina,
    v_comida_libre,
    v_saciedad
  )
  ON CONFLICT (usuario_id, fecha) DO UPDATE
  SET
    calorias_consumidas = EXCLUDED.calorias_consumidas,
    proteina_consumida_gramos = EXCLUDED.proteina_consumida_gramos,
    comida_libre_usada = EXCLUDED.comida_libre_usada,
    checklist_saciedad_completado = public.registros_diarios.checklist_saciedad_completado OR EXCLUDED.checklist_saciedad_completado;
END;
$$;

CREATE OR REPLACE FUNCTION public.trg_fn_registros_comidas_sync()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM public.recalcular_nutricion_diaria(OLD.usuario_id, OLD.fecha);
    RETURN OLD;
  END IF;

  IF TG_OP = 'UPDATE' AND (OLD.usuario_id <> NEW.usuario_id OR OLD.fecha <> NEW.fecha) THEN
    PERFORM public.recalcular_nutricion_diaria(OLD.usuario_id, OLD.fecha);
  END IF;

  PERFORM public.recalcular_nutricion_diaria(NEW.usuario_id, NEW.fecha);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_registros_comidas_sync ON public.registros_comidas;
CREATE TRIGGER trg_registros_comidas_sync
  AFTER INSERT OR UPDATE OR DELETE ON public.registros_comidas
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_fn_registros_comidas_sync();

-- 5. Recalcular hidratacion diaria al insertar/editar/eliminar vasos o botellas
CREATE OR REPLACE FUNCTION public.recalcular_hidratacion_diaria(p_usuario_id UUID, p_fecha DATE)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_agua_ml INTEGER;
BEGIN
  SELECT COALESCE(SUM(cantidad_ml), 0)
  INTO v_agua_ml
  FROM public.registros_hidratacion
  WHERE usuario_id = p_usuario_id
    AND fecha = p_fecha;

  INSERT INTO public.registros_diarios (
    usuario_id,
    fecha,
    agua_consumida_ml
  )
  VALUES (
    p_usuario_id,
    p_fecha,
    v_agua_ml
  )
  ON CONFLICT (usuario_id, fecha) DO UPDATE
  SET agua_consumida_ml = EXCLUDED.agua_consumida_ml;
END;
$$;

CREATE OR REPLACE FUNCTION public.trg_fn_registros_hidratacion_sync()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM public.recalcular_hidratacion_diaria(OLD.usuario_id, OLD.fecha);
    RETURN OLD;
  END IF;

  IF TG_OP = 'UPDATE' AND (OLD.usuario_id <> NEW.usuario_id OR OLD.fecha <> NEW.fecha) THEN
    PERFORM public.recalcular_hidratacion_diaria(OLD.usuario_id, OLD.fecha);
  END IF;

  PERFORM public.recalcular_hidratacion_diaria(NEW.usuario_id, NEW.fecha);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_registros_hidratacion_sync ON public.registros_hidratacion;
CREATE TRIGGER trg_registros_hidratacion_sync
  AFTER INSERT OR UPDATE OR DELETE ON public.registros_hidratacion
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_fn_registros_hidratacion_sync();
