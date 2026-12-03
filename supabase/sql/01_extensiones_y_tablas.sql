-- ==============================================================================
-- 01_extensiones_y_tablas.sql
-- Esquema relacional de SudoFit para Supabase / PostgreSQL
-- Regla estricta: identificadores en espanol, snake_case, sin tildes ni letra n.
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Perfiles de usuario (vinculado 1:1 a auth.users de Supabase)
CREATE TABLE IF NOT EXISTS public.perfiles_usuario (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nombre_completo TEXT NOT NULL CHECK (char_length(trim(nombre_completo)) >= 2),
  edad INTEGER NOT NULL CHECK (edad BETWEEN 14 AND 110),
  sexo TEXT NOT NULL CHECK (sexo IN ('masculino', 'femenino')),
  estatura_cm INTEGER NOT NULL CHECK (estatura_cm BETWEEN 100 AND 250),
  peso_inicial_kg NUMERIC(5,2) NOT NULL CHECK (peso_inicial_kg > 25 AND peso_inicial_kg < 400),
  peso_actual_kg NUMERIC(5,2) NOT NULL CHECK (peso_actual_kg > 25 AND peso_actual_kg < 400),
  peso_objetivo_kg NUMERIC(5,2) NOT NULL CHECK (peso_objetivo_kg > 25 AND peso_objetivo_kg < 400),
  nivel_experiencia TEXT NOT NULL CHECK (nivel_experiencia IN ('principiante', 'intermedio', 'avanzado')),
  dias_entrenamiento_semana INTEGER NOT NULL CHECK (dias_entrenamiento_semana BETWEEN 3 AND 7),
  equipamiento_disponible JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(equipamiento_disponible) = 'array'),
  equipo_personalizado TEXT,
  inventario_discos JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(inventario_discos) = 'object'),
  meta_calorias_diarias INTEGER NOT NULL CHECK (meta_calorias_diarias BETWEEN 1000 AND 8000),
  meta_proteina_gramos INTEGER NOT NULL CHECK (meta_proteina_gramos BETWEEN 30 AND 500),
  meta_agua_ml INTEGER NOT NULL DEFAULT 2500 CHECK (meta_agua_ml BETWEEN 500 AND 10000),
  meta_pasos_diarios INTEGER NOT NULL DEFAULT 8000 CHECK (meta_pasos_diarios BETWEEN 1000 AND 50000),
  unidad_peso TEXT NOT NULL DEFAULT 'kg' CHECK (unidad_peso IN ('kg', 'lb')),
  unidad_cargas_gym TEXT NOT NULL DEFAULT 'kg' CHECK (unidad_cargas_gym IN ('kg', 'lb')),
  objetivo_entrenamiento TEXT NOT NULL DEFAULT 'recomposicion' CHECK (objetivo_entrenamiento IN ('ganar_musculo', 'recomposicion', 'ganar_fuerza')),
  dias_semana_preferidos JSONB NOT NULL DEFAULT '[1,2,4,5]'::jsonb,
  minutos_por_sesion INTEGER NOT NULL DEFAULT 45 CHECK (minutos_por_sesion BETWEEN 20 AND 150),
  molestias_zonas JSONB NOT NULL DEFAULT '[]'::jsonb,
  division_preferida TEXT NOT NULL DEFAULT 'auto' CHECK (division_preferida IN ('auto', 'full_body', 'torso_pierna', 'ppl')),
  musculos_prioritarios JSONB NOT NULL DEFAULT '[]'::jsonb,
  lugar_entrenamiento TEXT NOT NULL DEFAULT 'casa' CHECK (lugar_entrenamiento IN ('casa', 'gimnasio', 'calistenia')),
  actividad_diaria TEXT NOT NULL DEFAULT 'baja' CHECK (actividad_diaria IN ('baja', 'media', 'alta')),
  ritmo_objetivo TEXT NOT NULL DEFAULT 'recomposicion' CHECK (ritmo_objetivo IN ('bajar_grasa', 'recomposicion', 'mantener', 'ganar_musculo')),
  dia_inicio_rutina INTEGER NOT NULL DEFAULT 1 CHECK (dia_inicio_rutina BETWEEN 1 AND 7),
  meta_carbohidratos_gramos INTEGER NOT NULL DEFAULT 220 CHECK (meta_carbohidratos_gramos BETWEEN 20 AND 900),
  meta_grasas_gramos INTEGER NOT NULL DEFAULT 65 CHECK (meta_grasas_gramos BETWEEN 20 AND 300),
  preferencias_tablero JSONB NOT NULL DEFAULT '{}'::jsonb,
  zona_horaria TEXT NOT NULL DEFAULT 'America/Lima',
  onboarding_completado BOOLEAN NOT NULL DEFAULT TRUE,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Alarmas internas programadas por el usuario en la app
CREATE TABLE IF NOT EXISTS public.alarmas_usuario (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID NOT NULL REFERENCES public.perfiles_usuario(id) ON DELETE CASCADE,
  etiqueta TEXT NOT NULL CHECK (char_length(trim(etiqueta)) >= 2),
  hora_alarma TIME NOT NULL,
  dias_semana JSONB NOT NULL DEFAULT '[1,2,3,4,5]'::jsonb CHECK (jsonb_typeof(dias_semana) = 'array'),
  sonido_activo BOOLEAN NOT NULL DEFAULT TRUE,
  activa BOOLEAN NOT NULL DEFAULT TRUE,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Catalogo maestro de ejercicios (sincronizable a cache local IndexedDB)
CREATE TABLE IF NOT EXISTS public.catalogo_ejercicios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo_dataset TEXT UNIQUE NOT NULL,
  nombre TEXT NOT NULL,
  grupo_muscular TEXT NOT NULL,
  musculo_objetivo TEXT NOT NULL DEFAULT '',
  musculos_secundarios JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(musculos_secundarios) = 'array'),
  equipamiento_requerido TEXT NOT NULL,
  equipamiento_dataset TEXT NOT NULL DEFAULT '',
  nivel_dificultad TEXT NOT NULL CHECK (nivel_dificultad IN ('principiante', 'intermedio', 'avanzado')),
  ruta_animacion TEXT NOT NULL,
  ruta_miniatura TEXT NOT NULL DEFAULT '',
  instrucciones_tecnica JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(instrucciones_tecnica) = 'array'),
  claves_tecnica_segura JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(claves_tecnica_segura) = 'array'),
  version_catalogo INTEGER NOT NULL DEFAULT 1,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Rutinas asignadas al usuario
CREATE TABLE IF NOT EXISTS public.rutinas_usuario (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID NOT NULL REFERENCES public.perfiles_usuario(id) ON DELETE CASCADE,
  numero_dia INTEGER NOT NULL CHECK (numero_dia BETWEEN 1 AND 7),
  titulo TEXT NOT NULL,
  es_descanso_activo BOOLEAN NOT NULL DEFAULT FALSE,
  recomendacion_recuperacion TEXT,
  activa BOOLEAN NOT NULL DEFAULT TRUE,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Ejercicios dentro de cada rutina del usuario
CREATE TABLE IF NOT EXISTS public.rutina_ejercicios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rutina_id UUID NOT NULL REFERENCES public.rutinas_usuario(id) ON DELETE CASCADE,
  ejercicio_id UUID NOT NULL REFERENCES public.catalogo_ejercicios(id) ON DELETE RESTRICT,
  orden INTEGER NOT NULL CHECK (orden >= 1),
  series_objetivo INTEGER NOT NULL CHECK (series_objetivo BETWEEN 1 AND 20),
  repeticiones_min INTEGER NOT NULL CHECK (repeticiones_min >= 1),
  repeticiones_max INTEGER NOT NULL CHECK (repeticiones_max >= repeticiones_min),
  descanso_segundos INTEGER NOT NULL DEFAULT 60 CHECK (descanso_segundos BETWEEN 15 AND 600)
);

-- 6. Sesiones de entrenamiento realizadas
CREATE TABLE IF NOT EXISTS public.sesiones_entrenamiento (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID NOT NULL REFERENCES public.perfiles_usuario(id) ON DELETE CASCADE,
  rutina_id UUID NOT NULL REFERENCES public.rutinas_usuario(id) ON DELETE RESTRICT,
  iniciada_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finalizada_en TIMESTAMPTZ,
  notas TEXT
);

-- 7. Registro detallado por serie
CREATE TABLE IF NOT EXISTS public.registro_series (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sesion_id UUID NOT NULL REFERENCES public.sesiones_entrenamiento(id) ON DELETE CASCADE,
  ejercicio_id UUID NOT NULL REFERENCES public.catalogo_ejercicios(id) ON DELETE RESTRICT,
  numero_serie INTEGER NOT NULL CHECK (numero_serie >= 1),
  peso_usado_kg NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (peso_usado_kg >= 0),
  repeticiones_completadas INTEGER NOT NULL CHECK (repeticiones_completadas >= 0),
  esfuerzo_percibido INTEGER CHECK (esfuerzo_percibido BETWEEN 1 AND 10),
  registrado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Plantillas de comidas frecuentes del usuario
CREATE TABLE IF NOT EXISTS public.plantillas_comidas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID NOT NULL REFERENCES public.perfiles_usuario(id) ON DELETE CASCADE,
  nombre_plato TEXT NOT NULL CHECK (char_length(trim(nombre_plato)) >= 2),
  calorias INTEGER NOT NULL CHECK (calorias >= 0 AND calorias <= 5000),
  proteina_gramos INTEGER NOT NULL CHECK (proteina_gramos >= 0 AND proteina_gramos <= 300),
  indice_saciedad INTEGER NOT NULL DEFAULT 4 CHECK (indice_saciedad BETWEEN 1 AND 5),
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Registro diario consolidado (nutricion, hidratacion y sedentarismo)
CREATE TABLE IF NOT EXISTS public.registros_diarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID NOT NULL REFERENCES public.perfiles_usuario(id) ON DELETE CASCADE,
  fecha DATE NOT NULL,
  calorias_consumidas INTEGER NOT NULL DEFAULT 0 CHECK (calorias_consumidas >= 0),
  proteina_consumida_gramos INTEGER NOT NULL DEFAULT 0 CHECK (proteina_consumida_gramos >= 0),
  agua_consumida_ml INTEGER NOT NULL DEFAULT 0 CHECK (agua_consumida_ml >= 0),
  pausas_activas_completadas INTEGER NOT NULL DEFAULT 0 CHECK (pausas_activas_completadas >= 0),
  pasos_diarios INTEGER NOT NULL DEFAULT 0 CHECK (pasos_diarios >= 0),
  comida_libre_usada BOOLEAN NOT NULL DEFAULT FALSE,
  checklist_saciedad_completado BOOLEAN NOT NULL DEFAULT FALSE,
  UNIQUE (usuario_id, fecha)
);

-- 10. Registro granular de comidas del dia (con saciedad y protocolo anti-ansiedad)
CREATE TABLE IF NOT EXISTS public.registros_comidas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID NOT NULL REFERENCES public.perfiles_usuario(id) ON DELETE CASCADE,
  fecha DATE NOT NULL DEFAULT CURRENT_DATE,
  nombre_plato TEXT NOT NULL CHECK (char_length(trim(nombre_plato)) >= 2),
  calorias INTEGER NOT NULL CHECK (calorias >= 0 AND calorias <= 5000),
  proteina_gramos INTEGER NOT NULL CHECK (proteina_gramos >= 0 AND proteina_gramos <= 300),
  indice_saciedad INTEGER NOT NULL DEFAULT 4 CHECK (indice_saciedad BETWEEN 1 AND 5),
  agua_previa_tomada BOOLEAN NOT NULL DEFAULT FALSE,
  mitad_vegetales BOOLEAN NOT NULL DEFAULT FALSE,
  es_comida_libre BOOLEAN NOT NULL DEFAULT FALSE,
  plantilla_id UUID REFERENCES public.plantillas_comidas(id) ON DELETE SET NULL,
  registrado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Registro granular de hidratacion (vasos de 250 ml o botellas de 1L/2.5L/3L)
CREATE TABLE IF NOT EXISTS public.registros_hidratacion (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID NOT NULL REFERENCES public.perfiles_usuario(id) ON DELETE CASCADE,
  fecha DATE NOT NULL DEFAULT CURRENT_DATE,
  tipo_recipiente TEXT NOT NULL CHECK (
    tipo_recipiente IN ('vaso', 'botella_1l', 'botella_2_5l', 'botella_3l', 'personalizado')
  ),
  cantidad_ml INTEGER NOT NULL CHECK (cantidad_ml > 0 AND cantidad_ml <= 5000),
  registrado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Historial de ajustes automaticos de TDEE (cada 14 dias)
CREATE TABLE IF NOT EXISTS public.ajustes_caloricos_tdee (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID NOT NULL REFERENCES public.perfiles_usuario(id) ON DELETE CASCADE,
  fecha_evaluacion DATE NOT NULL DEFAULT CURRENT_DATE,
  peso_promedio_semana_1 NUMERIC(5,2) NOT NULL,
  peso_promedio_semana_2 NUMERIC(5,2) NOT NULL,
  adherencia_porcentaje NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (adherencia_porcentaje BETWEEN 0 AND 100),
  calorias_anteriores INTEGER NOT NULL CHECK (calorias_anteriores BETWEEN 1000 AND 8000),
  calorias_sugeridas INTEGER NOT NULL CHECK (calorias_sugeridas BETWEEN 1000 AND 8000),
  pasos_sugeridos INTEGER CHECK (pasos_sugeridos IS NULL OR pasos_sugeridos BETWEEN 1000 AND 50000),
  tipo_ajuste_elegido TEXT CHECK (
    tipo_ajuste_elegido IS NULL OR tipo_ajuste_elegido IN ('reducir_calorias', 'aumentar_pasos', 'mantener')
  ),
  aceptado_por_usuario BOOLEAN,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. Metricas corporales y evidencia fotografica privada
CREATE TABLE IF NOT EXISTS public.metricas_corporales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID NOT NULL REFERENCES public.perfiles_usuario(id) ON DELETE CASCADE,
  fecha_registro DATE NOT NULL DEFAULT CURRENT_DATE,
  peso_kg NUMERIC(5,2) NOT NULL CHECK (peso_kg > 25 AND peso_kg < 400),
  cintura_cm NUMERIC(5,2) CHECK (cintura_cm IS NULL OR (cintura_cm > 30 AND cintura_cm < 250)),
  ruta_foto_frente TEXT,
  ruta_foto_perfil TEXT,
  ruta_foto_espalda TEXT,
  aviso_seguridad_aceptado BOOLEAN NOT NULL DEFAULT FALSE,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
