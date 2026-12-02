-- ==============================================================================
-- 05_storage_privado.sql
-- Configuracion de bucket privado para fotos de progreso y sus politicas RLS.
-- Todas las fotos viven en carpetas <auth.uid()>/<metrica_id>/<vista>.webp
-- y solo se consultan mediante Signed URLs temporales.
-- ==============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'fotos_progreso',
  'fotos_progreso',
  FALSE,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET
  public = FALSE,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

DROP POLICY IF EXISTS "fotos_progreso_select_propio" ON storage.objects;
CREATE POLICY "fotos_progreso_select_propio"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'fotos_progreso'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

DROP POLICY IF EXISTS "fotos_progreso_insert_propio" ON storage.objects;
CREATE POLICY "fotos_progreso_insert_propio"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'fotos_progreso'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

DROP POLICY IF EXISTS "fotos_progreso_update_propio" ON storage.objects;
CREATE POLICY "fotos_progreso_update_propio"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'fotos_progreso'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  )
  WITH CHECK (
    bucket_id = 'fotos_progreso'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

DROP POLICY IF EXISTS "fotos_progreso_delete_propio" ON storage.objects;
CREATE POLICY "fotos_progreso_delete_propio"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'fotos_progreso'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );
