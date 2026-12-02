#!/usr/bin/env node
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const content = fs.readFileSync(filePath, "utf8");
  const result = {};
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let val = line.slice(eqIndex + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    result[key] = val;
  }
  return result;
}

async function main() {
  const envLocal = loadEnvFile(path.resolve(process.cwd(), ".env.local"));
  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL || envLocal.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY || envLocal.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    envLocal.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const assetsDir =
    process.env.SUDOFIT_ASSETS_OUT_DIR ||
    envLocal.SUDOFIT_ASSETS_OUT_DIR ||
    "D:\\GitHubProyects\\sudofit-assets";
  const cdnBase = (
    process.env.NEXT_PUBLIC_SUDOFIT_ASSETS_CDN_BASE ||
    envLocal.NEXT_PUBLIC_SUDOFIT_ASSETS_CDN_BASE ||
    "https://cdn.jsdelivr.net/gh/FapCod/sudofit-assets@main"
  ).replace(/\/+$/, "");

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      "Falta configuracion requerida en .env.local para conectar con Supabase.",
    );
  }

  const manifestPath = path.join(assetsDir, "catalogo_ejercicios.json");
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`No se encontro ${manifestPath}. Ejecuta npm run assets:optimize primero.`);
  }

  const manifest = JSON.parse(await fsp.readFile(manifestPath, "utf8"));
  const ejercicios = (manifest.ejercicios || []).map((item) => {
    const webpFile = path.basename(item.ruta_animacion);
    const thumbFile = path.basename(item.ruta_miniatura || item.ruta_animacion);
    return {
      codigo_dataset: item.codigo_dataset,
      nombre: item.nombre,
      grupo_muscular: item.grupo_muscular,
      musculo_objetivo: item.musculo_objetivo,
      musculos_secundarios: item.musculos_secundarios,
      equipamiento_requerido: item.equipamiento_requerido,
      equipamiento_dataset: item.equipamiento_dataset,
      nivel_dificultad: item.nivel_dificultad,
      ruta_animacion: `${cdnBase}/webp/${webpFile}`,
      ruta_miniatura: `${cdnBase}/thumbs/${thumbFile}`,
      instrucciones_tecnica: item.instrucciones_tecnica,
      claves_tecnica_segura: item.claves_tecnica_segura,
      version_catalogo: item.version_catalogo ?? 1,
    };
  });

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Verificar que la tabla catalogo_ejercicios exista y service_role tenga permisos
  const { error: probeErr } = await admin
    .from("catalogo_ejercicios")
    .select("id")
    .limit(1);

  if (probeErr) {
    throw new Error(
      `La tabla catalogo_ejercicios no responde (${probeErr.code || "ERROR"}: ${probeErr.message}). Re-ejecuta 04_politicas_rls.sql en Supabase.`,
    );
  }

  const BATCH_SIZE = 100;
  let procesados = 0;

  for (let i = 0; i < ejercicios.length; i += BATCH_SIZE) {
    const batch = ejercicios.slice(i, i + BATCH_SIZE);
    const { error } = await admin
      .from("catalogo_ejercicios")
      .upsert(batch, { onConflict: "codigo_dataset" });

    if (error) {
      throw new Error(
        `Fallo upsert en lote ${Math.floor(i / BATCH_SIZE) + 1}: ${error.message}`,
      );
    }
    procesados += batch.length;
  }

  const { count: totalEnTabla } = await admin
    .from("catalogo_ejercicios")
    .select("id", { count: "exact", head: true });

  // Verificar bucket privado fotos_progreso y existencia de las 13 tablas
  const { data: bucketInfo } = await admin.storage.getBucket("fotos_progreso");

  const tablas = [
    "perfiles_usuario",
    "alarmas_usuario",
    "catalogo_ejercicios",
    "rutinas_usuario",
    "rutina_ejercicios",
    "sesiones_entrenamiento",
    "registro_series",
    "plantillas_comidas",
    "registros_diarios",
    "registros_comidas",
    "registros_hidratacion",
    "ajustes_caloricos_tdee",
    "metricas_corporales",
  ];

  const estadoTablas = {};
  for (const tabla of tablas) {
    const { error } = await admin
      .from(tabla)
      .select("*", { count: "exact", head: true });
    estadoTablas[tabla] = !error;
  }

  // Verificar que el cliente anonimo NO pueda leer datos privados ni catalogo sin sesion
  let bloqueoAnonimoCorrecto = null;
  if (anonKey) {
    const anonClient = createClient(supabaseUrl, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const [perfilAnon, catalogoAnon] = await Promise.all([
      anonClient.from("perfiles_usuario").select("id").limit(1),
      anonClient.from("catalogo_ejercicios").select("id").limit(1),
    ]);
    bloqueoAnonimoCorrecto = {
      perfiles_bloqueado_sin_sesion: Boolean(perfilAnon.error),
      catalogo_bloqueado_sin_sesion: Boolean(catalogoAnon.error),
    };
  }

  const resumen = {
    ejercicios_procesados: procesados,
    total_en_catalogo_ejercicios: totalEnTabla ?? 0,
    bucket_fotos_progreso: bucketInfo
      ? { existe: true, publico: bucketInfo.public }
      : { existe: false },
    tablas_verificadas: estadoTablas,
    seguridad_anonimo: bloqueoAnonimoCorrecto,
    ejemplo_cdn: ejercicios[0]?.ruta_animacion ?? null,
  };

  process.stdout.write(`${JSON.stringify(resumen, null, 2)}\n`);
}

main().catch((err) => {
  process.stderr.write(`Error en seed de Supabase: ${err.message}\n`);
  process.exit(1);
});
