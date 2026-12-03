import type {
  DivisionPreferida,
  EquipamientoHogar,
  LugarEntrenamiento,
  MolestiaZona,
  MusculoPrioritario,
  NivelExperiencia,
  ObjetivoEntrenamiento,
} from "@/types/database";

export interface EjercicioCatalogoMin {
  id: string;
  codigo_dataset: string;
  nombre: string;
  grupo_muscular: string;
  musculo_objetivo: string;
  equipamiento_requerido: string;
  equipamiento_dataset?: string | null;
  nivel_dificultad: NivelExperiencia;
  ruta_animacion: string;
  instrucciones_tecnica?: string[] | null;
}

export interface EjercicioAsignadoPlan {
  ejercicio_id: string;
  orden: number;
  series_objetivo: number;
  repeticiones_min: number;
  repeticiones_max: number;
  descanso_segundos: number;
  motivo_sustitucion?: string;
}

export interface DiaRutinaGenerada {
  numero_dia: number;
  titulo: string;
  es_descanso_activo: boolean;
  recomendacion_recuperacion: string | null;
  duracion_estimada_min: number;
  ejercicios: EjercicioAsignadoPlan[];
}

export interface ResumenPlanAdaptativo {
  dias: DiaRutinaGenerada[];
  division_aplicada: Exclude<DivisionPreferida, "auto">;
  duracion_estimada_min_promedio: number;
  total_series_semanales: number;
  total_ejercicios_unicos: number;
  volumen_por_musculo: Record<string, number>;
  explicaciones_adaptacion: string[];
}

export interface ParametrosPlanAdaptativo {
  catalogo: EjercicioCatalogoMin[];
  equipamiento_usuario: EquipamientoHogar[] | string[];
  dias_entrenamiento_semana: number;
  nivel_experiencia: NivelExperiencia;
  edad?: number;
  objetivo_entrenamiento?: ObjetivoEntrenamiento;
  minutos_por_sesion?: number;
  molestias_zonas?: MolestiaZona[];
  division_preferida?: DivisionPreferida;
  musculos_prioritarios?: MusculoPrioritario[];
  lugar_entrenamiento?: LugarEntrenamiento;
}

interface SlotEntrenamiento {
  grupos: string[];
  palabrasClavePreferidas: string[];
  equiposPreferidos: string[];
  series: number;
  repsMin: number;
  repsMax: number;
  descanso: number;
  esCompuesto?: boolean;
}

interface PlantillaDia {
  titulo: string;
  descansoActivo?: boolean;
  recomendacion?: string;
  slots: SlotEntrenamiento[];
}

/**
 * Traduce los checkboxes de equipamiento del usuario hacia categorias compatibles
 * del catalogo_ejercicios, incluyendo equivalencias biomecanicas en casa, gym y calistenia.
 */
export function resolverEquipamientoCompatible(
  equipamientoUsuario: string[],
  lugarEntrenamiento?: LugarEntrenamiento,
): Set<string> {
  const compatibles = new Set<string>(["ninguno", "colchoneta"]);

  for (const eq of equipamientoUsuario) {
    compatibles.add(eq);
    if (eq === "barra_conectora" || eq === "barra_w") {
      compatibles.add("barra_recta");
    }
    if (eq === "banco") {
      compatibles.add("silla");
    }
    if (eq === "soportes_flexiones") {
      compatibles.add("ninguno");
    }
    if (eq === "paralelas") {
      compatibles.add("ninguno");
      compatibles.add("soportes_flexiones");
    }
    if (eq === "anillas") {
      compatibles.add("barra_dominadas");
      compatibles.add("bandas");
    }
    if (eq === "poleas") {
      compatibles.add("bandas");
      compatibles.add("barra_dominadas");
    }
    if (eq === "maquina_pecho") {
      compatibles.add("mancuernas_regulables");
      compatibles.add("banco");
    }
    if (eq === "maquina_espalda") {
      compatibles.add("barra_dominadas");
      compatibles.add("bandas");
    }
    if (eq === "maquina_prensa" || eq === "maquina_piernas") {
      compatibles.add("mancuernas_regulables");
      compatibles.add("silla");
    }
    if (eq === "maquina_smith") {
      compatibles.add("barra_recta");
    }
  }

  if (lugarEntrenamiento === "gimnasio" && equipamientoUsuario.length === 0) {
    compatibles.add("mancuernas_regulables");
    compatibles.add("barra_recta");
    compatibles.add("banco");
  }

  return compatibles;
}

function slot(
  grupos: string[],
  palabrasClavePreferidas: string[],
  series: number,
  repsMin: number,
  repsMax: number,
  descanso: number,
  esCompuesto = false,
  equiposPreferidos: string[] = [
    "mancuernas_regulables",
    "barra_recta",
    "barra_dominadas",
    "pesas_rusas",
    "bandas",
    "silla",
    "ninguno",
    "colchoneta",
  ],
): SlotEntrenamiento {
  return {
    grupos,
    palabrasClavePreferidas,
    equiposPreferidos,
    series,
    repsMin,
    repsMax,
    descanso,
    esCompuesto,
  };
}

const DIA_DESCANSO_ACTIVO: PlantillaDia = {
  titulo: "Descanso Activo, Movilidad y Masaje Miofascial",
  descansoActivo: true,
  recomendacion:
    "Caminata ligera 35-45 min + movilidad cervical/toracica + automasaje descontracturante en cuello, espalda alta y zona lumbar.",
  slots: [],
};

function crearPlantillasBase(): {
  fullA: PlantillaDia;
  fullB: PlantillaDia;
  fullC: PlantillaDia;
  torsoA: PlantillaDia;
  torsoB: PlantillaDia;
  piernaA: PlantillaDia;
  piernaB: PlantillaDia;
  empuje: PlantillaDia;
  traccion: PlantillaDia;
  metabolico: PlantillaDia;
} {
  return {
    fullA: {
      titulo: "Cuerpo Completo A (Empuje y Pierna)",
      slots: [
        slot(["piernas"], ["sentadilla", "squat", "lunge", "zancada"], 3, 10, 15, 75, true),
        slot(["pecho"], ["flexion", "push-up", "press", "apertura"], 3, 8, 14, 60, true),
        slot(["espalda"], ["remo", "dominada", "pulldown", "superman"], 3, 8, 14, 60, true),
        slot(["hombros"], ["press", "elevacion", "pica", "pike"], 3, 10, 15, 60, false),
        slot(["abdomen"], ["plancha", "abdominal", "crunch"], 3, 12, 20, 45, false),
      ],
    },
    fullB: {
      titulo: "Cuerpo Completo B (Traccion, Gluteo y Core)",
      slots: [
        slot(["piernas"], ["puente", "bulgara", "peso muerto", "deadlift"], 3, 10, 15, 75, true),
        slot(["espalda"], ["dominada", "remo", "row", "pull"], 3, 8, 14, 60, true),
        slot(["pecho", "brazos"], ["fondo", "dip", "flexion", "curl"], 3, 8, 15, 60, false),
        slot(["brazos"], ["curl", "triceps", "extension"], 3, 10, 15, 45, false),
        slot(["abdomen", "cardio"], ["bicicleta", "mountain", "burpee", "salto"], 3, 12, 20, 45, false),
      ],
    },
    fullC: {
      titulo: "Cuerpo Completo C (Metabolico y Postura)",
      slots: [
        slot(["piernas"], ["zancada", "sentadilla", "step", "escalon"], 3, 10, 16, 60, true),
        slot(["espalda"], ["remo", "pajaro", "face pull", "espalda"], 3, 10, 15, 60, true),
        slot(["pecho"], ["flexion", "press", "fondos"], 3, 8, 15, 60, true),
        slot(["pantorrillas", "piernas"], ["pantorrilla", "gemelo", "calf"], 3, 15, 22, 45, false),
        slot(["abdomen"], ["plancha", "rueda", "elevacion de piernas"], 3, 12, 20, 45, false),
      ],
    },
    torsoA: {
      titulo: "Torso A (Empuje, Dorsal y Hombros)",
      slots: [
        slot(["pecho"], ["press", "flexion", "push-up"], 3, 8, 14, 75, true),
        slot(["espalda"], ["remo", "dominada", "pull"], 3, 8, 14, 75, true),
        slot(["hombros"], ["elevacion lateral", "press", "pica"], 3, 10, 15, 60, false),
        slot(["brazos"], ["triceps", "extension", "fondo"], 2, 10, 15, 50, false),
        slot(["brazos"], ["curl", "martillo", "biceps"], 2, 10, 15, 50, false),
        slot(["abdomen"], ["plancha", "crunch", "inverso"], 2, 12, 20, 45, false),
      ],
    },
    torsoB: {
      titulo: "Torso B (Traccion, Pecho y Postura)",
      slots: [
        slot(["espalda"], ["dominada", "remo", "australiano"], 3, 8, 14, 75, true),
        slot(["pecho"], ["inclinad", "flexion", "apertura"], 3, 10, 15, 60, true),
        slot(["hombros", "espalda"], ["pajaro", "posterior", "press"], 3, 12, 16, 55, false),
        slot(["brazos"], ["curl", "biceps", "concentrado"], 2, 10, 15, 50, false),
        slot(["brazos"], ["triceps", "extension", "patada"], 2, 10, 15, 50, false),
        slot(["abdomen"], ["elevacion de piernas", "bicicleta", "plancha"], 2, 12, 20, 45, false),
      ],
    },
    piernaA: {
      titulo: "Pierna A (Cuadriceps y Core)",
      slots: [
        slot(["piernas"], ["sentadilla", "bulgara", "squat", "prensa"], 4, 8, 14, 90, true),
        slot(["piernas"], ["zancada", "lunge", "step"], 3, 10, 15, 65, false),
        slot(["piernas"], ["puente", "extension", "cuadriceps"], 3, 12, 16, 60, false),
        slot(["pantorrillas", "piernas"], ["gemelo", "pantorrilla", "talon"], 3, 15, 22, 45, false),
        slot(["abdomen"], ["plancha", "crunch"], 3, 12, 20, 45, false),
      ],
    },
    piernaB: {
      titulo: "Pierna B (Cadena Posterior y Gluteo)",
      slots: [
        slot(["piernas"], ["puente", "hip thrust", "peso muerto", "deadlift"], 4, 8, 14, 90, true),
        slot(["piernas"], ["bulgara", "zancada", "femoral"], 3, 10, 15, 70, false),
        slot(["piernas"], ["sentadilla", "abduccion", "escalon"], 3, 12, 16, 60, false),
        slot(["pantorrillas", "piernas"], ["pantorrilla", "gemelo", "calf"], 3, 15, 22, 45, false),
        slot(["abdomen"], ["bicicleta", "mountain", "rueda"], 3, 12, 20, 45, false),
      ],
    },
    empuje: {
      titulo: "Empuje (Pecho, Hombros y Triceps)",
      slots: [
        slot(["pecho"], ["press", "flexion", "push-up"], 4, 8, 14, 75, true),
        slot(["pecho"], ["inclinad", "apertura", "fondo"], 3, 10, 15, 60, false),
        slot(["hombros"], ["press", "elevacion lateral", "pica"], 3, 10, 15, 60, false),
        slot(["brazos"], ["triceps", "fondo", "extension"], 3, 10, 15, 45, false),
        slot(["abdomen"], ["plancha", "abdominal"], 3, 12, 20, 45, false),
      ],
    },
    traccion: {
      titulo: "Traccion (Espalda, Biceps y Postura)",
      slots: [
        slot(["espalda"], ["dominada", "remo", "pull"], 4, 8, 12, 75, true),
        slot(["espalda"], ["remo", "pullover", "hiperextension"], 3, 10, 15, 60, false),
        slot(["hombros", "espalda"], ["posterior", "pajaro", "encogimiento"], 3, 12, 16, 45, false),
        slot(["brazos"], ["curl", "biceps", "martillo"], 3, 10, 15, 45, false),
        slot(["abdomen"], ["elevacion de piernas", "crunch"], 3, 12, 20, 45, false),
      ],
    },
    metabolico: {
      titulo: "Cardio Metabolico, Movilidad y Core",
      slots: [
        slot(["cardio"], ["salto", "burpee", "jumping", "rodilla"], 3, 20, 30, 45, false),
        slot(["piernas"], ["sentadilla", "zancada"], 3, 12, 18, 60, true),
        slot(["abdomen"], ["plancha", "bicicleta", "toque"], 3, 15, 25, 45, false),
        slot(["espalda"], ["estiramiento", "superman", "cobra"], 3, 10, 15, 45, false),
      ],
    },
  };
}

export function resolverDivisionEfectiva(
  dias: number,
  divisionPreferida: DivisionPreferida = "auto",
): Exclude<DivisionPreferida, "auto"> {
  if (divisionPreferida !== "auto") {
    return divisionPreferida;
  }
  if (dias <= 3) return "full_body";
  if (dias === 4) return "torso_pierna";
  return "ppl";
}

function construirPlantillasParaDias(
  dias: number,
  nivel: NivelExperiencia,
  divisionPreferida: DivisionPreferida = "auto",
): { division: Exclude<DivisionPreferida, "auto">; plantillas: PlantillaDia[] } {
  const b = crearPlantillasBase();
  const division = resolverDivisionEfectiva(dias, divisionPreferida);

  if (division === "full_body") {
    const ciclo = [b.fullA, b.fullB, b.fullC];
    const plantillas: PlantillaDia[] = [];
    for (let i = 0; i < dias; i++) {
      if (nivel === "principiante" && dias >= 6 && (i === 2 || i === 5)) {
        plantillas.push({
          ...DIA_DESCANSO_ACTIVO,
          titulo: `Dia ${i + 1}: Descanso Activo Preventivo`,
        });
      } else {
        const base = ciclo[i % ciclo.length];
        plantillas.push({ ...base, titulo: `Dia ${i + 1}: ${base.titulo}` });
      }
    }
    return { division, plantillas };
  }

  if (division === "torso_pierna") {
    const ciclo = [b.torsoA, b.piernaA, b.torsoB, b.piernaB];
    const plantillas: PlantillaDia[] = [];
    for (let i = 0; i < dias; i++) {
      if (nivel === "principiante" && dias >= 6 && (i === 2 || i === 5)) {
        plantillas.push({
          ...DIA_DESCANSO_ACTIVO,
          titulo: `Dia ${i + 1}: Descanso Activo y Movilidad`,
        });
      } else {
        const base = ciclo[i % ciclo.length];
        plantillas.push({ ...base, titulo: `Dia ${i + 1}: ${base.titulo}` });
      }
    }
    return { division, plantillas };
  }

  // PPL (Empuje / Traccion / Pierna)
  if (dias === 3) {
    return {
      division,
      plantillas: [
        { ...b.empuje, titulo: `Dia 1: ${b.empuje.titulo}` },
        { ...b.traccion, titulo: `Dia 2: ${b.traccion.titulo}` },
        { ...b.piernaA, titulo: `Dia 3: ${b.piernaA.titulo}` },
      ],
    };
  }
  if (dias === 4) {
    return {
      division,
      plantillas: [
        { ...b.empuje, titulo: `Dia 1: ${b.empuje.titulo}` },
        { ...b.traccion, titulo: `Dia 2: ${b.traccion.titulo}` },
        { ...b.piernaA, titulo: `Dia 3: ${b.piernaA.titulo}` },
        { ...b.fullA, titulo: "Dia 4: Cuerpo Completo (Refuerzo)" },
      ],
    };
  }
  if (dias === 5) {
    return {
      division,
      plantillas: [
        { ...b.empuje, titulo: "Dia 1: Empuje Superior" },
        { ...b.traccion, titulo: "Dia 2: Traccion y Postura" },
        { ...b.piernaA, titulo: "Dia 3: Pierna Completa" },
        { ...DIA_DESCANSO_ACTIVO, titulo: "Dia 4: Recuperacion Activa y Movilidad" },
        { ...b.fullA, titulo: "Dia 5: Cuerpo Completo Metabolico" },
      ],
    };
  }
  if (dias === 6) {
    if (nivel === "principiante") {
      return {
        division,
        plantillas: [
          { ...b.empuje, titulo: "Dia 1: Empuje" },
          { ...b.traccion, titulo: "Dia 2: Traccion" },
          { ...DIA_DESCANSO_ACTIVO, titulo: "Dia 3: Descanso Activo Preventivo" },
          { ...b.piernaA, titulo: "Dia 4: Pierna" },
          { ...b.metabolico, titulo: "Dia 5: Metabolico y Core" },
          { ...DIA_DESCANSO_ACTIVO, titulo: "Dia 6: Movilidad y Caminata" },
        ],
      };
    }
    return {
      division,
      plantillas: [
        { ...b.empuje, titulo: "Dia 1: Empuje A" },
        { ...b.traccion, titulo: "Dia 2: Traccion A" },
        { ...b.piernaA, titulo: "Dia 3: Pierna A" },
        { ...b.empuje, titulo: "Dia 4: Empuje B" },
        { ...b.traccion, titulo: "Dia 5: Traccion B" },
        { ...b.piernaB, titulo: "Dia 6: Pierna B" },
      ],
    };
  }

  return {
    division,
    plantillas: [
      { ...b.empuje, titulo: "Dia 1: Empuje A" },
      { ...b.traccion, titulo: "Dia 2: Traccion A" },
      { ...b.piernaA, titulo: "Dia 3: Pierna A" },
      { ...DIA_DESCANSO_ACTIVO, titulo: "Dia 4: Recuperacion Activa y Descarga Postural" },
      { ...b.empuje, titulo: "Dia 5: Empuje B" },
      { ...b.traccion, titulo: "Dia 6: Traccion B" },
      {
        ...(nivel === "principiante" ? DIA_DESCANSO_ACTIVO : b.metabolico),
        titulo:
          nivel === "principiante"
            ? "Dia 7: Descanso Activo y Caminata"
            : "Dia 7: Metabolico Ligero y Movilidad",
      },
    ],
  };
}

const PENALIZACIONES_MOLESTIA: Record<
  Exclude<MolestiaZona, "ninguna">,
  { excluir: string[]; penalizar: string[] }
> = {
  hombro: {
    excluir: ["trasnuca", "fondo", "dip", "handstand", "pino", "arnold"],
    penalizar: ["militar", "press de hombros", "pica", "pike", "pullover"],
  },
  zona_lumbar: {
    excluir: ["peso muerto", "deadlift", "buenos dias", "good morning", "hiperextension"],
    penalizar: ["sentadilla con barra", "remo inclinado con barra", "clean"],
  },
  rodilla: {
    excluir: ["salto", "burpee", "box jump", "pistol", "sissy"],
    penalizar: ["sentadilla profunda", "zancada", "lunge", "bulgara"],
  },
  codo_muneca: {
    excluir: ["rompecraneos", "skullcrusher", "trasnuca", "diamante"],
    penalizar: ["curl con barra recta", "flexiones cerradas", "dominada supina"],
  },
};

function esExcluidoPorMolestias(
  nombreLower: string,
  molestias: MolestiaZona[],
): boolean {
  for (const m of molestias) {
    if (m === "ninguna") continue;
    const regla = PENALIZACIONES_MOLESTIA[m];
    if (regla?.excluir.some((kw) => nombreLower.includes(kw))) {
      return true;
    }
  }
  return false;
}

function calcularPenalizacionMolestias(
  nombreLower: string,
  molestias: MolestiaZona[],
): number {
  let delta = 0;
  for (const m of molestias) {
    if (m === "ninguna") continue;
    const regla = PENALIZACIONES_MOLESTIA[m];
    if (!regla) continue;
    if (regla.excluir.some((kw) => nombreLower.includes(kw))) {
      delta -= 220;
    } else if (regla.penalizar.some((kw) => nombreLower.includes(kw))) {
      delta -= 65;
    }
  }
  return delta;
}

const MAPEO_PRIORIDAD_A_GRUPOS: Record<
  Exclude<MusculoPrioritario, "todo_cuerpo">,
  { grupos: string[]; keywords: string[] }
> = {
  pecho: { grupos: ["pecho"], keywords: ["press", "flexion", "apertura"] },
  espalda: { grupos: ["espalda"], keywords: ["remo", "dominada", "dorsal"] },
  hombros: { grupos: ["hombros"], keywords: ["elevacion", "press", "deltoide", "pajaro"] },
  biceps: { grupos: ["brazos"], keywords: ["curl", "biceps", "martillo"] },
  triceps: { grupos: ["brazos"], keywords: ["triceps", "extension", "fondo"] },
  abdomen: { grupos: ["abdomen"], keywords: ["plancha", "crunch", "abdominal", "rueda"] },
  cuadriceps: { grupos: ["piernas"], keywords: ["sentadilla", "bulgara", "zancada", "prensa"] },
  isquios: { grupos: ["piernas"], keywords: ["femoral", "peso muerto", "isquio"] },
  gluteos: { grupos: ["piernas"], keywords: ["puente", "hip thrust", "gluteo", "bulgara"] },
  gemelos: { grupos: ["pantorrillas", "piernas"], keywords: ["gemelo", "pantorrilla", "talon"] },
};

function coincideSlotConPrioridad(
  slotActual: SlotEntrenamiento,
  prioridades: MusculoPrioritario[],
): boolean {
  for (const p of prioridades) {
    if (p === "todo_cuerpo") continue;
    const map = MAPEO_PRIORIDAD_A_GRUPOS[p];
    if (!map) continue;
    if (map.grupos.some((g) => slotActual.grupos.includes(g))) {
      if (
        p === "biceps" ||
        p === "triceps" ||
        p === "cuadriceps" ||
        p === "isquios" ||
        p === "gluteos"
      ) {
        if (
          map.keywords.some((kw) =>
            slotActual.palabrasClavePreferidas.some((pk) => pk.includes(kw)),
          )
        ) {
          return true;
        }
      } else {
        return true;
      }
    }
  }
  return false;
}

const PATRONES_SILLA_O_BANCO = [
  "en silla",
  "sobre silla",
  "silla firme",
  "bajo mesa",
  "fondos en banco",
  "extension de cadera en banco",
];

const PATRONES_BANCO_ESTRICTO = [
  "press de banca",
  "press banca",
  "en banca",
  "banca con",
  "banco plano",
  "banco inclinado",
  "banco declinado",
  "en un banco",
  "en el banco",
  "en banco",
  "sobre un banco",
  "sobre el banco",
  "desde banco",
  "al banco",
  "banqueta",
  "bench",
  "predicador",
  "scott",
];

/**
 * Verifica de forma estricta tanto el equipamiento principal como las superficies
 * y accesorios mencionados en el nombre o en las instrucciones tecnicas.
 */
export function cumpleEquipamientoCompleto(
  ejercicio: EjercicioCatalogoMin,
  compatibles: Set<string>,
): boolean {
  if (!compatibles.has(ejercicio.equipamiento_requerido)) {
    return false;
  }

  const nombreLower = ejercicio.nombre.toLowerCase();
  const textoInstrucciones = (ejercicio.instrucciones_tecnica ?? [])
    .join(" ")
    .toLowerCase();
  const textoCompleto = `${nombreLower} ${textoInstrucciones}`;
  const dataset = (ejercicio.equipamiento_dataset ?? "").toLowerCase();

  if (dataset === "barbell") {
    if (
      !compatibles.has("barra_recta") &&
      !compatibles.has("barra_conectora")
    ) {
      return false;
    }
  } else if (dataset === "cable") {
    if (!compatibles.has("poleas") && !compatibles.has("bandas")) {
      return false;
    }
  } else if (dataset === "kettlebell" && !compatibles.has("pesas_rusas")) {
    return false;
  }

  // Superficies elevadas que admiten silla o banco
  const admiteSilla = PATRONES_SILLA_O_BANCO.some((p) =>
    textoCompleto.includes(p),
  );
  if (admiteSilla && !compatibles.has("banco") && !compatibles.has("silla")) {
    return false;
  }

  // Banco estricto (press de banca, banco inclinado/declinado, acostarse en banco)
  const diceSuelo =
    textoCompleto.includes("en el suelo") ||
    textoCompleto.includes("en suelo") ||
    textoCompleto.includes("sobre una colchoneta") ||
    textoCompleto.includes("floor press");

  const requiereBancoEstricto =
    !admiteSilla &&
    PATRONES_BANCO_ESTRICTO.some((p) => textoCompleto.includes(p)) &&
    !(diceSuelo && !nombreLower.includes("banca") && !nombreLower.includes("banco"));

  if (requiereBancoEstricto && !compatibles.has("banco")) {
    return false;
  }

  // Fallback generico si menciona "banco" o "silla" en cualquier contexto sin banco ni silla
  if (
    !compatibles.has("banco") &&
    !compatibles.has("silla") &&
    (textoCompleto.includes("banco") ||
      textoCompleto.includes("banqueta") ||
      textoCompleto.includes("silla"))
  ) {
    return false;
  }

  // Equipos secundarios adicionales en texto
  if (
    (textoCompleto.includes("barra de dominadas") ||
      textoCompleto.includes("cuelgate de una barra")) &&
    !compatibles.has("barra_dominadas") &&
    !compatibles.has("anillas")
  ) {
    return false;
  }
  if (
    (textoCompleto.includes("banda elastica") ||
      textoCompleto.includes("banda de resistencia")) &&
    !compatibles.has("bandas")
  ) {
    return false;
  }
  if (
    textoCompleto.includes("rueda abdominal") &&
    !compatibles.has("rueda_abdominal")
  ) {
    return false;
  }
  if (
    (textoCompleto.includes("fitball") ||
      textoCompleto.includes("balon medicinal") ||
      textoCompleto.includes("pelota suiza")) &&
    !compatibles.has("equipo_gimnasio")
  ) {
    return false;
  }

  return true;
}

function puntuarEjercicio(
  ejercicio: EjercicioCatalogoMin,
  slotActual: SlotEntrenamiento,
  nivelUsuario: NivelExperiencia,
  equipamientoUsuario: Set<string>,
  molestias: MolestiaZona[],
): number {
  let score = 0;
  const nombreLower = ejercicio.nombre.toLowerCase();

  if (slotActual.grupos.includes(ejercicio.grupo_muscular)) {
    score += 40;
  }

  for (const kw of slotActual.palabrasClavePreferidas) {
    if (nombreLower.includes(kw)) {
      score += 25;
    }
  }

  const eq = ejercicio.equipamiento_requerido;
  if (equipamientoUsuario.has(eq) && eq !== "ninguno" && eq !== "colchoneta") {
    score += 18;
  } else if (eq === "silla" && equipamientoUsuario.has("silla")) {
    score += 14;
  } else if (eq === "ninguno" || eq === "colchoneta") {
    score += 8;
  }

  // Si el usuario no tiene banco, priorizar variantes explicitas en suelo o de pie
  if (!equipamientoUsuario.has("banco")) {
    if (
      nombreLower.includes("suelo") ||
      nombreLower.includes("floor") ||
      nombreLower.includes("piso") ||
      nombreLower.includes("colchoneta") ||
      nombreLower.includes("flexion") ||
      nombreLower.includes("push-up")
    ) {
      score += 22;
    }
    if (
      equipamientoUsuario.has("soportes_flexiones") &&
      (nombreLower.includes("flexion") || nombreLower.includes("push-up"))
    ) {
      score += 12;
    }
  }

  if (ejercicio.nivel_dificultad === nivelUsuario) {
    score += 10;
  } else if (
    nivelUsuario === "principiante" &&
    ejercicio.nivel_dificultad === "avanzado"
  ) {
    score -= 30;
  }

  score += calcularPenalizacionMolestias(nombreLower, molestias);
  return score;
}

function calcularRangosPorObjetivo(
  slotActual: SlotEntrenamiento,
  objetivo: ObjetivoEntrenamiento,
  edad?: number,
): { repsMin: number; repsMax: number; descanso: number } {
  const esMenor = typeof edad === "number" && edad < 18;
  if (objetivo === "ganar_fuerza" && !esMenor) {
    if (slotActual.esCompuesto) {
      return {
        repsMin: 4,
        repsMax: 8,
        descanso: Math.max(90, slotActual.descanso + 30),
      };
    }
    return {
      repsMin: 6,
      repsMax: 10,
      descanso: Math.max(60, slotActual.descanso + 15),
    };
  }
  if (objetivo === "ganar_musculo") {
    return {
      repsMin: Math.max(8, slotActual.repsMin),
      repsMax: Math.min(12, Math.max(10, slotActual.repsMax)),
      descanso: slotActual.descanso,
    };
  }
  return {
    repsMin: slotActual.repsMin,
    repsMax: slotActual.repsMax,
    descanso: slotActual.descanso,
  };
}

function estimarDuracionMin(ejercicios: EjercicioAsignadoPlan[]): number {
  if (ejercicios.length === 0) return 30;
  const totalSeg = ejercicios.reduce(
    (acc, ej) => acc + ej.series_objetivo * (38 + ej.descanso_segundos) + 45,
    240, // 4 min calentamiento y transiciones
  );
  return Math.max(15, Math.round(totalSeg / 60));
}

function ajustarSlotsPorTiempo(
  slots: SlotEntrenamiento[],
  minutosDisponibles: number,
): SlotEntrenamiento[] {
  if (minutosDisponibles <= 25) {
    return slots.slice(0, 4).map((s) => ({
      ...s,
      series: Math.min(2, s.series),
      descanso: Math.min(60, s.descanso),
    }));
  }
  if (minutosDisponibles <= 35) {
    return slots.slice(0, 5).map((s, idx) => ({
      ...s,
      series: idx < 2 ? Math.min(3, s.series) : 2,
      descanso: Math.min(70, s.descanso),
    }));
  }
  if (minutosDisponibles <= 50) {
    return slots.slice(0, 5);
  }
  return slots;
}

/**
 * Construye el plan semanal adaptativo completo junto con metricas y explicaciones
 * transparentes ("Como se adapto a ti").
 */
export function generarResumenPlanAdaptativo(
  params: ParametrosPlanAdaptativo,
): ResumenPlanAdaptativo {
  const {
    catalogo,
    equipamiento_usuario,
    dias_entrenamiento_semana,
    nivel_experiencia,
    edad,
    objetivo_entrenamiento = "recomposicion",
    minutos_por_sesion = 45,
    molestias_zonas = [],
    division_preferida = "auto",
    musculos_prioritarios = [],
    lugar_entrenamiento = "casa",
  } = params;

  const compatibles = resolverEquipamientoCompatible(
    equipamiento_usuario,
    lugar_entrenamiento,
  );
  const elegibles = catalogo.filter((ej) =>
    cumpleEquipamientoCompleto(ej, compatibles),
  );

  const baseElegibles =
    elegibles.length > 0
      ? elegibles
      : catalogo.filter(
          (ej) =>
            (ej.equipamiento_requerido === "ninguno" ||
              ej.equipamiento_requerido === "colchoneta") &&
            cumpleEquipamientoCompleto(ej, compatibles),
        );

  const sinAltoRiesgo = baseElegibles.filter(
    (ej) => !esExcluidoPorMolestias(ej.nombre.toLowerCase(), molestias_zonas),
  );

  const pool = sinAltoRiesgo.length > 0 ? sinAltoRiesgo : baseElegibles;

  const { division, plantillas } = construirPlantillasParaDias(
    dias_entrenamiento_semana,
    nivel_experiencia,
    division_preferida,
  );

  const volumenPorMusculo: Record<string, number> = {};
  const idsUnicos = new Set<string>();
  let totalSeriesSemanales = 0;

  const dias: DiaRutinaGenerada[] = plantillas.map((dia, indexDia) => {
    if (dia.descansoActivo || dia.slots.length === 0) {
      return {
        numero_dia: indexDia + 1,
        titulo: dia.titulo,
        es_descanso_activo: true,
        recomendacion_recuperacion: dia.recomendacion ?? null,
        duracion_estimada_min: 30,
        ejercicios: [],
      };
    }

    const slotsAjustados = ajustarSlotsPorTiempo(dia.slots, minutos_por_sesion);
    const usadosEnDia = new Set<string>();
    const ejerciciosDia: EjercicioAsignadoPlan[] = [];

    slotsAjustados.forEach((slotActual, idxSlot) => {
      const candidatos = pool
        .filter(
          (ej) =>
            !usadosEnDia.has(ej.id) &&
            slotActual.grupos.includes(ej.grupo_muscular),
        )
        .sort(
          (a, b) =>
            puntuarEjercicio(
              b,
              slotActual,
              nivel_experiencia,
              compatibles,
              molestias_zonas,
            ) -
            puntuarEjercicio(
              a,
              slotActual,
              nivel_experiencia,
              compatibles,
              molestias_zonas,
            ),
        );

      const elegido =
        candidatos[0] ?? pool.find((ej) => !usadosEnDia.has(ej.id));

      if (!elegido) return;

      usadosEnDia.add(elegido.id);
      idsUnicos.add(elegido.id);

      let series =
        nivel_experiencia === "principiante"
          ? Math.min(3, slotActual.series)
          : slotActual.series;

      if (
        coincideSlotConPrioridad(slotActual, musculos_prioritarios) &&
        series < 4 &&
        minutos_por_sesion >= 35
      ) {
        series += 1;
      }

      const rangos = calcularRangosPorObjetivo(
        slotActual,
        objetivo_entrenamiento,
        edad,
      );

      totalSeriesSemanales += series;
      volumenPorMusculo[elegido.grupo_muscular] =
        (volumenPorMusculo[elegido.grupo_muscular] ?? 0) + series;

      ejerciciosDia.push({
        ejercicio_id: elegido.id,
        orden: idxSlot + 1,
        series_objetivo: series,
        repeticiones_min: rangos.repsMin,
        repeticiones_max: rangos.repsMax,
        descanso_segundos: rangos.descanso,
      });
    });

    return {
      numero_dia: indexDia + 1,
      titulo: dia.titulo,
      es_descanso_activo: false,
      recomendacion_recuperacion: null,
      duracion_estimada_min: estimarDuracionMin(ejerciciosDia),
      ejercicios: ejerciciosDia,
    };
  });

  const diasActivos = dias.filter((d) => !d.es_descanso_activo);
  const duracionPromedio =
    diasActivos.length > 0
      ? Math.round(
          diasActivos.reduce((acc, d) => acc + d.duracion_estimada_min, 0) /
            diasActivos.length,
        )
      : minutos_por_sesion;

  const explicaciones: string[] = [];
  const molestiasReales = molestias_zonas.filter((m) => m !== "ninguna");
  if (molestiasReales.length > 0) {
    explicaciones.push(
      `Molestias (${molestiasReales.join(", ").replaceAll("_", " ")}): se excluyeron ejercicios de alto riesgo articular y se priorizaron variantes seguras.`,
    );
  }
  if (typeof edad === "number" && edad < 18) {
    explicaciones.push(
      "Menor de 18 anos: se priorizo tecnica limpia (6 repeticiones o mas) antes que cargas maximas.",
    );
  }
  if (nivel_experiencia === "principiante") {
    explicaciones.push(
      "Principiante: volumen contenido por musculo para recuperar bien y progresar tecnica cada semana.",
    );
  }
  if (objetivo_entrenamiento === "recomposicion") {
    explicaciones.push(
      "Recomposicion: mantén tus cargas en fuerza mientras combinas déficit calórico leve y pasos diarios.",
    );
  } else if (objetivo_entrenamiento === "ganar_fuerza") {
    explicaciones.push(
      "Ganar fuerza: rangos bajos en basicos y descansos amplios para mover mas kilos con buena forma.",
    );
  } else {
    explicaciones.push(
      "Ganar musculo: trabajo en 8-12 repeticiones cerca del fallo tecnico con control excentrico.",
    );
  }
  const focosReales = musculos_prioritarios.filter((m) => m !== "todo_cuerpo");
  if (focosReales.length > 0) {
    explicaciones.push(
      `Enfasis prioritario en: ${focosReales.join(", ")} (+volumen semanal asignado).`,
    );
  }
  explicaciones.push(
    `Sesiones ajustadas a tu disponibilidad de ~${minutos_por_sesion} min (${lugar_entrenamiento}).`,
  );

  return {
    dias,
    division_aplicada: division,
    duracion_estimada_min_promedio: duracionPromedio,
    total_series_semanales: totalSeriesSemanales,
    total_ejercicios_unicos: idsUnicos.size,
    volumen_por_musculo: volumenPorMusculo,
    explicaciones_adaptacion: explicaciones,
  };
}

/**
 * Wrapper retrocompatible que retorna el arreglo de dias generados.
 */
export function generarPlanSemanalAdaptativo(
  params: ParametrosPlanAdaptativo,
): DiaRutinaGenerada[] {
  return generarResumenPlanAdaptativo(params).dias;
}

export interface SerieRegistradaEval {
  numero_serie: number;
  peso_usado_kg: number;
  repeticiones_completadas: number;
  esfuerzo_percibido?: number | null;
}

export interface EvaluacionSobrecarga {
  listo_para_progresar: boolean;
  series_completadas: number;
  series_objetivo: number;
  peso_actual_sugerido_kg: number;
  peso_proximo_sugerido_kg: number | null;
  mensaje: string;
}

/**
 * Evalua si el usuario alcanzo el tope de repeticiones objetivo en todas sus series
 * para recomendar sobrecarga progresiva en la siguiente sesion (RF-02.3).
 */
export function evaluarSobrecargaProgresiva(params: {
  series_objetivo: number;
  repeticiones_max: number;
  series_registradas: SerieRegistradaEval[];
}): EvaluacionSobrecarga {
  const { series_objetivo, repeticiones_max, series_registradas } = params;

  if (series_registradas.length === 0) {
    return {
      listo_para_progresar: false,
      series_completadas: 0,
      series_objetivo,
      peso_actual_sugerido_kg: 0,
      peso_proximo_sugerido_kg: null,
      mensaje: "Registra tus series para evaluar sobrecarga progresiva.",
    };
  }

  const pesoMax = Math.max(
    ...series_registradas.map((s) => Number(s.peso_usado_kg || 0)),
  );

  const todasAlcanzanTope =
    series_registradas.length >= series_objetivo &&
    series_registradas
      .slice(0, series_objetivo)
      .every((s) => s.repeticiones_completadas >= repeticiones_max);

  if (todasAlcanzanTope) {
    const incremento = pesoMax > 0 ? (pesoMax >= 20 ? 2.5 : 1.25) : 0;
    const proximoPeso =
      pesoMax > 0 ? Number((pesoMax + incremento).toFixed(2)) : null;

    return {
      listo_para_progresar: true,
      series_completadas: series_registradas.length,
      series_objetivo,
      peso_actual_sugerido_kg: pesoMax,
      peso_proximo_sugerido_kg: proximoPeso,
      mensaje:
        proximoPeso !== null
          ? `Alcanzaste ${repeticiones_max}+ repeticiones en todas tus series. Sube a ${proximoPeso} kg en tu proxima sesion.`
          : `Alcanzaste ${repeticiones_max}+ repeticiones en todas tus series. Pasa a una variante de mayor palanca o menor descanso en tu proxima sesion.`,
    };
  }

  return {
    listo_para_progresar: false,
    series_completadas: series_registradas.length,
    series_objetivo,
    peso_actual_sugerido_kg: pesoMax,
    peso_proximo_sugerido_kg: null,
    mensaje: `Mantén ${pesoMax > 0 ? `${pesoMax} kg` : "la variante actual"} hasta completar ${series_objetivo} series de ${repeticiones_max} repeticiones limpias.`,
  };
}
