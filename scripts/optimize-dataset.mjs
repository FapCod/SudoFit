#!/usr/bin/env node
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const DATASET_DIR =
  process.env.SUDOFIT_DATASET_DIR || "D:\\GitHubProyects\\exercises-dataset";
const OUT_DIR =
  process.env.SUDOFIT_ASSETS_OUT_DIR || "D:\\GitHubProyects\\sudofit-assets";
const GITHUB_USER = process.env.SUDOFIT_ASSETS_GITHUB_USER || "FapCod";
const GITHUB_REPO = process.env.SUDOFIT_ASSETS_GITHUB_REPO || "sudofit-assets";
const GITHUB_BRANCH = process.env.SUDOFIT_ASSETS_GITHUB_BRANCH || "main";
const SEED_SQL_PATH = path.resolve(
  process.cwd(),
  "supabase/sql/06_seed_catalogo_ejercicios.sql",
);
const VERSION_CATALOGO = 1;
const CONCURRENCY = Number(process.env.SUDOFIT_OPTIMIZE_CONCURRENCY || 8);

const CDN_BASE = `https://cdn.jsdelivr.net/gh/${GITHUB_USER}/${GITHUB_REPO}@${GITHUB_BRANCH}`;

const BODY_PART_ES = {
  waist: "abdomen",
  "upper legs": "piernas",
  "lower legs": "pantorrillas",
  back: "espalda",
  chest: "pecho",
  "upper arms": "brazos",
  "lower arms": "antebrazos",
  shoulders: "hombros",
  cardio: "cardio",
  neck: "cuello",
};

const MUSCLE_ES = {
  abs: "abdominales",
  quads: "cuadriceps",
  lats: "dorsales",
  calves: "pantorrillas",
  pectorals: "pectorales",
  glutes: "gluteos",
  hamstrings: "isquiotibiales",
  adductors: "aductores",
  abductors: "abductores",
  triceps: "triceps",
  "cardiovascular system": "sistema cardiovascular",
  spine: "zona lumbar",
  "upper back": "espalda alta",
  biceps: "biceps",
  delts: "deltoides",
  forearms: "antebrazos",
  traps: "trapecios",
  "serratus anterior": "serrato anterior",
  "levator scapulae": "elevador de escapula",
  "hip flexors": "flexores de cadera",
  "lower back": "lumbares",
  "rotator cuff": "manguito rotador",
  obliques: "oblicuos",
  soleus: "soleo",
  gastrocnemius: "gemelos",
  rhomboids: "romboides",
  brachialis: "braquial",
  wrists: "munecas",
  ankles: "tobillos",
  core: "core",
  shoulders: "hombros",
  chest: "pecho",
  groin: "ingle",
  shins: "tibiales",
  hands: "manos",
  feet: "pies",
  neck: "cuello",
  sternocleidomastoid: "esternocleidomastoideo",
  "latissimus dorsi": "dorsal ancho",
  "pectoralis major": "pectoral mayor",
  "rectus abdominis": "recto abdominal",
  "erector spinae": "erectores espinales",
  "gluteus maximus": "gluteo mayor",
  "gluteus medius": "gluteo medio",
  "inner thighs": "cara interna del muslo",
  "wrist flexors": "flexores de muneca",
  "wrist extensors": "extensores de muneca",
  grip: "agarre",
  "upper chest": "pecho superior",
  "lower abs": "abdomen inferior",
};

const STOPWORDS_ES = new Set([
  "de",
  "del",
  "la",
  "el",
  "los",
  "las",
  "con",
  "en",
  "a",
  "al",
  "y",
  "o",
  "para",
  "por",
  "sobre",
  "un",
  "una",
  "sin",
  "bajo",
  "hacia",
]);

function stripDiacriticsAndSpecial(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ñ/g, "n")
    .replace(/Ñ/g, "N")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function spanishNameFromSlug(gifUrl, fallbackName) {
  const base = path.basename(gifUrl, path.extname(gifUrl));
  const withoutId = base.replace(/^\d{4}-/, "");
  if (!withoutId) {
    return stripDiacriticsAndSpecial(fallbackName);
  }
  const tokens = withoutId.split("-").filter(Boolean);
  const formatted = tokens
    .map((word, idx) => {
      if (idx > 0 && STOPWORDS_ES.has(word)) {
        return word;
      }
      if (/^\d+$/.test(word)) {
        return word;
      }
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
  return stripDiacriticsAndSpecial(formatted);
}

function translateMuscle(raw) {
  const key = String(raw || "")
    .toLowerCase()
    .trim();
  return MUSCLE_ES[key] || stripDiacriticsAndSpecial(key);
}

function classifyEquipment(record) {
  const eq = String(record.equipment || "")
    .toLowerCase()
    .trim();
  const text =
    `${record.name || ""} ${record.gif_url || ""} ${record.instructions?.es || ""}`.toLowerCase();

  if (eq === "dumbbell") return "mancuernas_regulables";
  if (eq === "barbell" || eq === "olympic barbell" || eq === "ez barbell") {
    return "barra_recta";
  }
  if (eq === "kettlebell") return "pesas_rusas";
  if (eq === "band" || eq === "resistance band") return "bandas";
  if (eq === "wheel roller") return "rueda_abdominal";

  if (eq === "body weight") {
    if (
      /\b(pull[- ]?up|chin[- ]?up|hanging|muscle[- ]?up|dominada|colgado|eslingas)\b/.test(
        text,
      )
    ) {
      return "barra_dominadas";
    }
    if (
      /\b(chair|silla|bulgarian|bulgara|step[- ]?up|escalon|dip|fondo|triceps dip|inverted row|remo invertido|elevated|declinad|inclinad|bench)\b/.test(
        text,
      )
    ) {
      return "silla";
    }
    if (/\b(jump rope|skipping|soga)\b/.test(text)) {
      return "soga_saltar";
    }
    if (
      /\b(stretch|estiramiento|yoga|cat|camel|cobra|child|lying|acostado|crunch|plank|plancha|bridge|puente|floor|suelo|sit[- ]?up)\b/.test(
        text,
      )
    ) {
      return "colchoneta";
    }
    return "ninguno";
  }

  if (eq === "weighted") {
    if (/\b(barbell|barra)\b/.test(text)) return "barra_recta";
    if (/\b(dumbbell|mancuerna)\b/.test(text)) return "mancuernas_regulables";
    return "banco";
  }

  if (eq === "rope" && /\b(jump|salt)\b/.test(text)) {
    return "soga_saltar";
  }

  return "equipo_gimnasio";
}

function inferDifficulty(record, equipamiento) {
  const text = `${record.name || ""} ${record.gif_url || ""}`.toLowerCase();
  if (
    /\b(one arm|single leg|pistol|muscle[- ]?up|archer|planche|handstand|plyo|explosive|dragon flag|human flag|a un brazo|a una pierna|pliometric|arquero)\b/.test(
      text,
    )
  ) {
    return "avanzado";
  }
  if (
    equipamiento === "barra_dominadas" ||
    equipamiento === "barra_recta" ||
    equipamiento === "pesas_rusas" ||
    equipamiento === "rueda_abdominal" ||
    /\b(bulgarian|bulgara|weighted|decline|declinad|incline|inclinad|dip|fondo)\b/.test(
      text,
    )
  ) {
    return "intermedio";
  }
  return "principiante";
}

function buildSafeTechniqueCues(stepsEs, grupoMuscular, equipamiento) {
  const cues = [];
  if (Array.isArray(stepsEs) && stepsEs.length > 0) {
    cues.push(stripDiacriticsAndSpecial(stepsEs[0]));
  }
  cues.push(
    "Mantener columna neutra, abdomen activo y evitar balanceos o impulsos bruscos.",
  );
  if (
    equipamiento === "mancuernas_regulables" ||
    equipamiento === "barra_recta" ||
    equipamiento === "pesas_rusas"
  ) {
    cues.push(
      "Controlar la fase excentrica (bajada en 2-3 segundos) y asegurar collares o agarre firme.",
    );
  } else if (grupoMuscular === "cardio") {
    cues.push(
      "Aterrizar suave sobre la parte media del pie manteniendo respiracion ritmica.",
    );
  } else {
    cues.push(
      "Respirar de forma controlada: inhala en la preparacion y exhala durante el esfuerzo.",
    );
  }
  return cues.slice(0, 3);
}

function sqlEscape(text) {
  return `'${String(text).replace(/'/g, "''")}'`;
}

function sqlJsonb(value) {
  return `${sqlEscape(JSON.stringify(value))}::jsonb`;
}

async function runPool(items, concurrency, worker) {
  let index = 0;
  const results = new Array(items.length);

  async function next() {
    while (index < items.length) {
      const current = index++;
      results[current] = await worker(items[current], current);
    }
  }

  const workers = Array.from(
    { length: Math.min(concurrency, items.length) },
    () => next(),
  );
  await Promise.all(workers);
  return results;
}

async function main() {
  const force = process.argv.includes("--force");
  const jsonPath = path.join(DATASET_DIR, "data", "exercises.json");
  if (!fs.existsSync(jsonPath)) {
    throw new Error(`No se encontro el dataset en ${jsonPath}`);
  }

  const rawText = await fsp.readFile(jsonPath, "utf8");
  const records = JSON.parse(rawText);

  const webpDir = path.join(OUT_DIR, "webp");
  const thumbsDir = path.join(OUT_DIR, "thumbs");
  await fsp.mkdir(webpDir, { recursive: true });
  await fsp.mkdir(thumbsDir, { recursive: true });
  await fsp.mkdir(path.dirname(SEED_SQL_PATH), { recursive: true });

  let originalGifBytes = 0;
  let optimizedWebpBytes = 0;
  let convertedCount = 0;
  let skippedCount = 0;

  const catalogItems = await runPool(records, CONCURRENCY, async (record) => {
    const gifRel = record.gif_url;
    const imgRel = record.image;
    const baseSlug = path
      .basename(gifRel, path.extname(gifRel))
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, "-");

    const srcGifPath = path.join(DATASET_DIR, gifRel);
    const srcImgPath = path.join(DATASET_DIR, imgRel);
    const outWebpPath = path.join(webpDir, `${baseSlug}.webp`);
    const outThumbPath = path.join(thumbsDir, `${baseSlug}.webp`);

    const gifStat = await fsp.stat(srcGifPath);
    originalGifBytes += gifStat.size;

    if (force || !fs.existsSync(outWebpPath)) {
      await sharp(srcGifPath, { animated: true })
        .webp({ quality: 72, effort: 4, loop: 0 })
        .toFile(outWebpPath);
      convertedCount++;
    } else {
      skippedCount++;
    }

    if (force || !fs.existsSync(outThumbPath)) {
      await sharp(srcImgPath)
        .webp({ quality: 78, effort: 4 })
        .toFile(outThumbPath);
    }

    const webpStat = await fsp.stat(outWebpPath);
    optimizedWebpBytes += webpStat.size;

    const grupoMuscular =
      BODY_PART_ES[String(record.body_part || "").toLowerCase()] ||
      stripDiacriticsAndSpecial(record.body_part);
    const equipamientoRequerido = classifyEquipment(record);
    const nivelDificultad = inferDifficulty(record, equipamientoRequerido);
    const stepsEs = (record.instruction_steps?.es || []).map(
      stripDiacriticsAndSpecial,
    );
    const clavesSeguras = buildSafeTechniqueCues(
      stepsEs,
      grupoMuscular,
      equipamientoRequerido,
    );

    return {
      codigo_dataset: String(record.id),
      nombre: spanishNameFromSlug(gifRel, record.name),
      grupo_muscular: grupoMuscular,
      musculo_objetivo: translateMuscle(record.target),
      musculos_secundarios: (record.secondary_muscles || []).map(
        translateMuscle,
      ),
      equipamiento_requerido: equipamientoRequerido,
      equipamiento_dataset: stripDiacriticsAndSpecial(record.equipment),
      nivel_dificultad: nivelDificultad,
      ruta_animacion: `${CDN_BASE}/webp/${baseSlug}.webp`,
      ruta_miniatura: `${CDN_BASE}/thumbs/${baseSlug}.webp`,
      instrucciones_tecnica: stepsEs,
      claves_tecnica_segura: clavesSeguras,
      version_catalogo: VERSION_CATALOGO,
    };
  });

  // Orden determinista por codigo_dataset
  catalogItems.sort((a, b) =>
    a.codigo_dataset.localeCompare(b.codigo_dataset, "en"),
  );

  // Generar manifiesto JSON en sudofit-assets
  const manifest = {
    version_catalogo: VERSION_CATALOGO,
    generado_en: new Date().toISOString(),
    cdn_base: CDN_BASE,
    total_ejercicios: catalogItems.length,
    atribucion: "Gym visual - https://gymvisual.com/",
    ejercicios: catalogItems,
  };
  await fsp.writeFile(
    path.join(OUT_DIR, "catalogo_ejercicios.json"),
    `${JSON.stringify(manifest, null, 2)}\n`,
    "utf8",
  );

  // Copiar NOTICE.md y crear README.md + .gitignore en sudofit-assets
  const noticeSrc = path.join(DATASET_DIR, "NOTICE.md");
  if (fs.existsSync(noticeSrc)) {
    await fsp.copyFile(noticeSrc, path.join(OUT_DIR, "NOTICE.md"));
  }
  await fsp.writeFile(
    path.join(OUT_DIR, ".gitignore"),
    ".DS_Store\nThumbs.db\n",
    "utf8",
  );
  await fsp.writeFile(
    path.join(OUT_DIR, "README.md"),
    `# sudofit-assets

Activos visuales optimizados a **WebP animado** y miniaturas estaticas WebP para la aplicacion PWA **SudoFit**, servidos mediante CDN jsDelivr:

\`\`\`
${CDN_BASE}/webp/<codigo-slug>.webp
${CDN_BASE}/thumbs/<codigo-slug>.webp
\`\`\`

- Total de ejercicios procesados: **${catalogItems.length}**
- Version de catalogo: **${VERSION_CATALOGO}**
- Atribucion multimedia: ver [NOTICE.md](./NOTICE.md) (© Gym visual — https://gymvisual.com/)
`,
    "utf8",
  );

  // Generar SQL seed en lotes de 100 filas para ejecucion segura en Supabase SQL Editor
  const sqlChunks = [
    "-- ==============================================================================",
    "-- 06_seed_catalogo_ejercicios.sql",
    `-- Seed generado automaticamente (${catalogItems.length} ejercicios) desde exercises-dataset`,
    `-- URL CDN jsDelivr: ${CDN_BASE}/webp/...`,
    "-- ==============================================================================",
    "",
  ];

  const BATCH_SIZE = 100;
  for (let i = 0; i < catalogItems.length; i += BATCH_SIZE) {
    const batch = catalogItems.slice(i, i + BATCH_SIZE);
    sqlChunks.push(
      "INSERT INTO public.catalogo_ejercicios (",
      "  codigo_dataset,",
      "  nombre,",
      "  grupo_muscular,",
      "  musculo_objetivo,",
      "  musculos_secundarios,",
      "  equipamiento_requerido,",
      "  equipamiento_dataset,",
      "  nivel_dificultad,",
      "  ruta_animacion,",
      "  ruta_miniatura,",
      "  instrucciones_tecnica,",
      "  claves_tecnica_segura,",
      "  version_catalogo",
      ") VALUES",
    );

    const valuesRows = batch.map((item, idx) => {
      const suffix = idx === batch.length - 1 ? "" : ",";
      return `(${[
        sqlEscape(item.codigo_dataset),
        sqlEscape(item.nombre),
        sqlEscape(item.grupo_muscular),
        sqlEscape(item.musculo_objetivo),
        sqlJsonb(item.musculos_secundarios),
        sqlEscape(item.equipamiento_requerido),
        sqlEscape(item.equipamiento_dataset),
        sqlEscape(item.nivel_dificultad),
        sqlEscape(item.ruta_animacion),
        sqlEscape(item.ruta_miniatura),
        sqlJsonb(item.instrucciones_tecnica),
        sqlJsonb(item.claves_tecnica_segura),
        String(item.version_catalogo),
      ].join(", ")})${suffix}`;
    });

    sqlChunks.push(
      ...valuesRows,
      "ON CONFLICT (codigo_dataset) DO UPDATE SET",
      "  nombre = EXCLUDED.nombre,",
      "  grupo_muscular = EXCLUDED.grupo_muscular,",
      "  musculo_objetivo = EXCLUDED.musculo_objetivo,",
      "  musculos_secundarios = EXCLUDED.musculos_secundarios,",
      "  equipamiento_requerido = EXCLUDED.equipamiento_requerido,",
      "  equipamiento_dataset = EXCLUDED.equipamiento_dataset,",
      "  nivel_dificultad = EXCLUDED.nivel_dificultad,",
      "  ruta_animacion = EXCLUDED.ruta_animacion,",
      "  ruta_miniatura = EXCLUDED.ruta_miniatura,",
      "  instrucciones_tecnica = EXCLUDED.instrucciones_tecnica,",
      "  claves_tecnica_segura = EXCLUDED.claves_tecnica_segura,",
      "  version_catalogo = EXCLUDED.version_catalogo;",
      "",
    );
  }

  await fsp.writeFile(SEED_SQL_PATH, `${sqlChunks.join("\n")}\n`, "utf8");

  // Generar tambien lotes divididos (< 300 KB c/u) para ejecucion segura desde Supabase SQL Editor web
  const lotesDir = path.resolve(
    process.cwd(),
    "supabase/sql/06_seed_lotes",
  );
  await fsp.mkdir(lotesDir, { recursive: true });
  const SQL_FILE_BATCH = 200;
  let parteNum = 1;
  for (let i = 0; i < catalogItems.length; i += SQL_FILE_BATCH) {
    const slice = catalogItems.slice(i, i + SQL_FILE_BATCH);
    const parteName = `06_seed_parte_${String(parteNum).padStart(2, "0")}.sql`;
    const parteLines = [
      `-- Lote ${parteNum} (${slice.length} ejercicios) - Seguro para Supabase SQL Editor`,
      "INSERT INTO public.catalogo_ejercicios (",
      "  codigo_dataset, nombre, grupo_muscular, musculo_objetivo, musculos_secundarios,",
      "  equipamiento_requerido, equipamiento_dataset, nivel_dificultad, ruta_animacion,",
      "  ruta_miniatura, instrucciones_tecnica, claves_tecnica_segura, version_catalogo",
      ") VALUES",
      ...slice.map((item, idx) => {
        const suffix = idx === slice.length - 1 ? "" : ",";
        return `(${[
          sqlEscape(item.codigo_dataset),
          sqlEscape(item.nombre),
          sqlEscape(item.grupo_muscular),
          sqlEscape(item.musculo_objetivo),
          sqlJsonb(item.musculos_secundarios),
          sqlEscape(item.equipamiento_requerido),
          sqlEscape(item.equipamiento_dataset),
          sqlEscape(item.nivel_dificultad),
          sqlEscape(item.ruta_animacion),
          sqlEscape(item.ruta_miniatura),
          sqlJsonb(item.instrucciones_tecnica),
          sqlJsonb(item.claves_tecnica_segura),
          String(item.version_catalogo),
        ].join(", ")})${suffix}`;
      }),
      "ON CONFLICT (codigo_dataset) DO UPDATE SET",
      "  nombre = EXCLUDED.nombre,",
      "  grupo_muscular = EXCLUDED.grupo_muscular,",
      "  musculo_objetivo = EXCLUDED.musculo_objetivo,",
      "  musculos_secundarios = EXCLUDED.musculos_secundarios,",
      "  equipamiento_requerido = EXCLUDED.equipamiento_requerido,",
      "  equipamiento_dataset = EXCLUDED.equipamiento_dataset,",
      "  nivel_dificultad = EXCLUDED.nivel_dificultad,",
      "  ruta_animacion = EXCLUDED.ruta_animacion,",
      "  ruta_miniatura = EXCLUDED.ruta_miniatura,",
      "  instrucciones_tecnica = EXCLUDED.instrucciones_tecnica,",
      "  claves_tecnica_segura = EXCLUDED.claves_tecnica_segura,",
      "  version_catalogo = EXCLUDED.version_catalogo;",
      "",
    ];
    await fsp.writeFile(
      path.join(lotesDir, parteName),
      parteLines.join("\n"),
      "utf8",
    );
    parteNum++;
  }

  const statsResumen = {
    totalEjercicios: catalogItems.length,
    convertidosAhora: convertedCount,
    omitidosExistentes: skippedCount,
    tamanoOriginalGifMB: Number((originalGifBytes / (1024 * 1024)).toFixed(2)),
    tamanoWebpAnimadoMB: Number(
      (optimizedWebpBytes / (1024 * 1024)).toFixed(2),
    ),
    reduccionPorcentaje: Number(
      (((originalGifBytes - optimizedWebpBytes) / originalGifBytes) * 100).toFixed(
        1,
      ),
    ),
    carpetaSalida: OUT_DIR,
    archivoSeedSql: SEED_SQL_PATH,
    ejemploRutaAnimacion: catalogItems[0]?.ruta_animacion,
  };

  process.stdout.write(`${JSON.stringify(statsResumen, null, 2)}\n`);
}

main().catch((err) => {
  process.stderr.write(`Error optimizando dataset: ${err.message}\n`);
  process.exit(1);
});
