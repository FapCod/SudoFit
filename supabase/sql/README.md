# Scripts SQL Ordenados - SudoFit (Supabase / PostgreSQL)

Ejecutar los archivos en estricto orden numerico desde el **SQL Editor** de Supabase (o via CLI) para garantizar integridad referencial, indices, triggers, seguridad RLS y almacenamiento privado sin errores:

1. `01_extensiones_y_tablas.sql` — Extension `pgcrypto` y creacion de las 13 tablas (`snake_case`, espanol sin tildes ni `n`).
2. `02_indices.sql` — Indices sobre todas las llaves foraneas, rutas de consulta frecuentes y columnas JSONB.
3. `03_funciones_y_triggers.sql` — Triggers de `actualizado_en`, helpers `SECURITY DEFINER` para RLS, sincronizacion de peso actual y recálculo atomico diario de calorias/proteina/hidratacion.
4. `04_politicas_rls.sql` — Revocacion de permisos a `anon`, activacion de Row Level Security (`ENABLE ROW LEVEL SECURITY`) en las 13 tablas y politicas estrictas de propiedad por `auth.uid()`.
5. `05_storage_privado.sql` — Bucket privado `fotos_progreso` (`public = false`) y politicas RLS en `storage.objects` restringidas a la carpeta `<auth.uid()>/...`.
6. `06_seed_catalogo_ejercicios.sql` — Generado automaticamente por `npm run assets:optimize` a partir de `D:\GitHubProyects\exercises-dataset`, con URLs CDN de jsDelivr (`https://cdn.jsdelivr.net/gh/FapCod/sudofit-assets@main/...`).
   - **Nota sobre limite de tamano en SQL Editor**: Como el catalogo completo tiene 1,324 ejercicios (~1.7 MB), puedes cargarlo de dos formas:
     - **Opcion rapida (recomendada)**: ejecutar `npm run db:seed` desde la terminal del proyecto (inserta los 1,324 ejercicios en lotes de 100 usando `.env.local` y verifica todas las tablas/RLS).
     - **Opcion SQL Editor manual**: ejecutar los archivos divididos en `supabase/sql/06_seed_lotes/06_seed_parte_01.sql` hasta `06_seed_parte_07.sql` (< 300 KB cada uno).
