-- ==============================================================================
-- 07_migracion_flujo_adaptativo.sql
-- Migracion idempotente para habilitar el flujo adaptativo completo de SudoFit
-- (unidades kg/lb, objetivos, dias exactos, minutos por sesion, molestias,
-- division preferida, musculos foco, lugar/maquinas, macros y RIR/dureza).
-- Ejecuta este script una sola vez en el SQL Editor de Supabase.
-- ==============================================================================

ALTER TABLE public.perfiles_usuario
  ADD COLUMN IF NOT EXISTS unidad_peso TEXT NOT NULL DEFAULT 'kg' CHECK (unidad_peso IN ('kg', 'lb')),
  ADD COLUMN IF NOT EXISTS unidad_cargas_gym TEXT NOT NULL DEFAULT 'kg' CHECK (unidad_cargas_gym IN ('kg', 'lb')),
  ADD COLUMN IF NOT EXISTS objetivo_entrenamiento TEXT NOT NULL DEFAULT 'recomposicion' CHECK (objetivo_entrenamiento IN ('ganar_musculo', 'recomposicion', 'ganar_fuerza')),
  ADD COLUMN IF NOT EXISTS dias_semana_preferidos JSONB NOT NULL DEFAULT '[1,2,4,5]'::jsonb,
  ADD COLUMN IF NOT EXISTS minutos_por_sesion INTEGER NOT NULL DEFAULT 45 CHECK (minutos_por_sesion BETWEEN 20 AND 150),
  ADD COLUMN IF NOT EXISTS molestias_zonas JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS division_preferida TEXT NOT NULL DEFAULT 'auto' CHECK (division_preferida IN ('auto', 'full_body', 'torso_pierna', 'ppl')),
  ADD COLUMN IF NOT EXISTS musculos_prioritarios JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS lugar_entrenamiento TEXT NOT NULL DEFAULT 'casa' CHECK (lugar_entrenamiento IN ('casa', 'gimnasio', 'calistenia')),
  ADD COLUMN IF NOT EXISTS actividad_diaria TEXT NOT NULL DEFAULT 'baja' CHECK (actividad_diaria IN ('baja', 'media', 'alta')),
  ADD COLUMN IF NOT EXISTS ritmo_objetivo TEXT NOT NULL DEFAULT 'recomposicion' CHECK (ritmo_objetivo IN ('bajar_grasa', 'recomposicion', 'mantener', 'ganar_musculo')),
  ADD COLUMN IF NOT EXISTS dia_inicio_rutina INTEGER NOT NULL DEFAULT 1 CHECK (dia_inicio_rutina BETWEEN 1 AND 7),
  ADD COLUMN IF NOT EXISTS meta_carbohidratos_gramos INTEGER NOT NULL DEFAULT 220 CHECK (meta_carbohidratos_gramos BETWEEN 20 AND 900),
  ADD COLUMN IF NOT EXISTS meta_grasas_gramos INTEGER NOT NULL DEFAULT 65 CHECK (meta_grasas_gramos BETWEEN 20 AND 300),
  ADD COLUMN IF NOT EXISTS preferencias_tablero JSONB NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.rutinas_usuario
  ADD COLUMN IF NOT EXISTS duracion_estimada_min INTEGER NOT NULL DEFAULT 45 CHECK (duracion_estimada_min BETWEEN 10 AND 180);

ALTER TABLE public.sesiones_entrenamiento
  ADD COLUMN IF NOT EXISTS dureza_percibida INTEGER CHECK (dureza_percibida IS NULL OR (dureza_percibida BETWEEN 1 AND 10)),
  ADD COLUMN IF NOT EXISTS readiness_puntaje INTEGER CHECK (readiness_puntaje IS NULL OR (readiness_puntaje BETWEEN 1 AND 10));

ALTER TABLE public.registro_series
  ADD COLUMN IF NOT EXISTS rir_restante INTEGER CHECK (rir_restante IS NULL OR (rir_restante BETWEEN 0 AND 10)),
  ADD COLUMN IF NOT EXISTS conexion_muscular TEXT CHECK (conexion_muscular IS NULL OR conexion_muscular IN ('buena', 'regular', 'molestia'));

-- Ejercicios especificos en suelo / colchoneta con mancuernas (sin necesidad de banco)
INSERT INTO public.catalogo_ejercicios (
  codigo_dataset, nombre, grupo_muscular, musculo_objetivo, musculos_secundarios,
  equipamiento_requerido, equipamiento_dataset, nivel_dificultad, ruta_animacion,
  ruta_miniatura, instrucciones_tecnica, claves_tecnica_segura, version_catalogo
) VALUES
(
  '9901',
  'Press de Pecho en el Suelo con Mancuernas (Floor Press)',
  'pecho',
  'pectorales',
  '["triceps","hombros"]'::jsonb,
  'mancuernas_regulables',
  'dumbbell',
  'principiante',
  'https://cdn.jsdelivr.net/gh/FapCod/sudofit-assets@main/webp/0340-press-tumbado-con-agarre-neutro-con-mancuernas.webp',
  'https://cdn.jsdelivr.net/gh/FapCod/sudofit-assets@main/thumbs/0340-press-tumbado-con-agarre-neutro-con-mancuernas.webp',
  '["Tumbate boca arriba sobre una colchoneta en el suelo con las rodillas flexionadas y los pies firmes en el piso.","Sosten una mancuerna en cada mano con los codos a 45 grados del torso.","Baja controlando hasta que la parte posterior de los brazos toque suavemente el suelo.","Pausa un segundo sin rebotar y empuja las mancuernas hacia arriba hasta extender los codos."]'::jsonb,
  '["Mantén los omóplatos (parte alta de la espalda) apoyados en la colchoneta y la espalda baja firme.","Evita golpear los codos contra el suelo en la bajada controlada (2-3 segundos)."]'::jsonb,
  2
),
(
  '9902',
  'Aperturas en el Suelo con Mancuernas',
  'pecho',
  'pectorales',
  '["hombros"]'::jsonb,
  'mancuernas_regulables',
  'dumbbell',
  'principiante',
  'https://cdn.jsdelivr.net/gh/FapCod/sudofit-assets@main/webp/0308-aperturas-con-mancuernas.webp',
  'https://cdn.jsdelivr.net/gh/FapCod/sudofit-assets@main/thumbs/0308-aperturas-con-mancuernas.webp',
  '["Recuestate boca arriba sobre una colchoneta en el suelo con rodillas flexionadas.","Sosten las mancuernas sobre el pecho con palmas enfrentadas y codos ligeramente flexionados.","Abre los brazos hacia los lados en arco hasta que la parte posterior de los brazos roce el suelo.","Vuelve a juntar las mancuernas contrayendo el pecho sin bloquear los codos."]'::jsonb,
  '["El suelo limita de forma segura el estiramiento excesivo del hombro anterior.","Mantener ligero doblez fijo en los codos durante todo el recorrido."]'::jsonb,
  2
)
ON CONFLICT (codigo_dataset) DO NOTHING;
