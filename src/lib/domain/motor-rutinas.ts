import type { EquipamientoHogar, NivelExperiencia } from "@/types/database";

export interface EjercicioCatalogoMin {
  id: string;
  codigo_dataset: string;
  nombre: string;
  grupo_muscular: string;
  musculo_objetivo: string;
  equipamiento_requerido: string;
  nivel_dificultad: NivelExperiencia;
  ruta_animacion: string;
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
  ejercicios: EjercicioAsignadoPlan[];
}

interface SlotEntrenamiento {
  grupos: string[];
  palabrasClavePreferidas: string[];
  equiposPreferidos: string[];
  series: number;
  repsMin: number;
  repsMax: number;
  descanso: number;
}

/**
 * Traduce los checkboxes de equipamiento del usuario hacia categorias compatibles
 * del catalogo_ejercicios, incluyendo equivalencias biomecanicas en casa.
 */
export function resolverEquipamientoCompatible(
  equipamientoUsuario: string[],
): Set<string> {
  const compatibles = new Set<string>(["ninguno", "colchoneta"]);

  for (const eq of equipamientoUsuario) {
    compatibles.add(eq);
    if (eq === "barra_conectora") {
      compatibles.add("barra_recta");
    }
    if (eq === "banco") {
      compatibles.add("silla");
    }
    if (eq === "soportes_flexiones") {
      compatibles.add("ninguno");
    }
  }

  return compatibles;
}

const PLANTILLAS_DIVISION: Record<
  number,
  Array<{
    titulo: string;
    descansoActivo?: boolean;
    recomendacion?: string;
    slots: SlotEntrenamiento[];
  }>
> = {
  3: [
    {
      titulo: "Dia 1: Cuerpo Completo A (Empuje y Pierna)",
      slots: [
        slot(["piernas"], ["sentadilla", "squat", "lunge", "zancada"], 3, 10, 15, 75),
        slot(["pecho"], ["flexion", "push-up", "press", "apertura"], 3, 8, 14, 60),
        slot(["espalda"], ["remo", "dominada", "pulldown", "superman"], 3, 8, 14, 60),
        slot(["hombros"], ["press", "elevacion", "pica", "pike"], 3, 10, 15, 60),
        slot(["abdomen"], ["plancha", "abdominal", "crunch"], 3, 12, 20, 45),
      ],
    },
    {
      titulo: "Dia 2: Cuerpo Completo B (Traccion, Gluteo y Core)",
      slots: [
        slot(["piernas"], ["puente", "bulgara", "peso muerto", "deadlift"], 3, 10, 15, 75),
        slot(["espalda"], ["dominada", "remo", "row", "pull"], 3, 8, 14, 60),
        slot(["pecho", "brazos"], ["fondo", "dip", "flexion", "curl"], 3, 8, 15, 60),
        slot(["brazos"], ["curl", "triceps", "extension"], 3, 10, 15, 45),
        slot(["abdomen", "cardio"], ["bicicleta", "mountain", "burpee", "salto"], 3, 12, 20, 45),
      ],
    },
    {
      titulo: "Dia 3: Cuerpo Completo C (Metabolico y Postura)",
      slots: [
        slot(["piernas"], ["zancada", "sentadilla", "step", "escalon"], 3, 10, 16, 60),
        slot(["espalda"], ["remo", "pajaro", "face pull", "espalda"], 3, 10, 15, 60),
        slot(["pecho"], ["flexion", "press", "fondos"], 3, 8, 15, 60),
        slot(["pantorrillas", "piernas"], ["pantorrilla", "gemelo", "calf"], 3, 15, 22, 45),
        slot(["abdomen"], ["plancha", "rueda", "elevacion de piernas"], 3, 12, 20, 45),
      ],
    },
  ],
};

function slot(
  grupos: string[],
  palabrasClavePreferidas: string[],
  series: number,
  repsMin: number,
  repsMax: number,
  descanso: number,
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
  };
}

function construirPlantillasParaDias(
  dias: number,
  nivel: NivelExperiencia,
): Array<{
  titulo: string;
  descansoActivo?: boolean;
  recomendacion?: string;
  slots: SlotEntrenamiento[];
}> {
  if (dias === 3) {
    return PLANTILLAS_DIVISION[3];
  }

  const diaEmpuje = {
    titulo: "Empuje (Pecho, Hombros y Triceps)",
    slots: [
      slot(["pecho"], ["press", "flexion", "push-up"], 4, 8, 14, 75),
      slot(["pecho"], ["inclinad", "apertura", "fondo"], 3, 10, 15, 60),
      slot(["hombros"], ["press", "elevacion lateral", "pica"], 3, 10, 15, 60),
      slot(["brazos"], ["triceps", "fondo", "extension"], 3, 10, 15, 45),
      slot(["abdomen"], ["plancha", "abdominal"], 3, 12, 20, 45),
    ],
  };

  const diaTraccion = {
    titulo: "Traccion (Espalda, Biceps y Postura)",
    slots: [
      slot(["espalda"], ["dominada", "remo", "pull"], 4, 8, 12, 75),
      slot(["espalda"], ["remo", "pullover", "hiperextension"], 3, 10, 15, 60),
      slot(["hombros", "espalda"], ["posterior", "pajaro", "encogimiento"], 3, 12, 16, 45),
      slot(["brazos"], ["curl", "biceps", "martillo"], 3, 10, 15, 45),
      slot(["abdomen"], ["elevacion de piernas", "crunch"], 3, 12, 20, 45),
    ],
  };

  const diaPierna = {
    titulo: "Pierna y Core (Cuadriceps, Gluteo e Isquios)",
    slots: [
      slot(["piernas"], ["sentadilla", "bulgara", "squat"], 4, 8, 14, 90),
      slot(["piernas"], ["peso muerto", "puente", "hip thrust"], 3, 10, 15, 75),
      slot(["piernas"], ["zancada", "lunge", "step"], 3, 10, 15, 60),
      slot(["pantorrillas"], ["gemelo", "pantorrilla", "talon"], 4, 15, 25, 45),
      slot(["abdomen"], ["plancha", "bicicleta"], 3, 15, 25, 45),
    ],
  };

  const diaDescansoActivo = {
    titulo: "Descanso Activo, Movilidad y Masaje Miofascial",
    descansoActivo: true,
    recomendacion:
      "Caminata ligera 35-45 min + movilidad cervical/toracica + automasaje descontracturante en cuello, espalda alta y zona lumbar.",
    slots: [],
  };

  const diaMetabolico = {
    titulo: "Cardio Metabolico, Movilidad y Core",
    slots: [
      slot(["cardio"], ["salto", "burpee", "jumping", "rodilla"], 3, 20, 30, 45),
      slot(["piernas"], ["sentadilla", "zancada"], 3, 12, 18, 60),
      slot(["abdomen"], ["plancha", "bicicleta", "toque"], 3, 15, 25, 45),
      slot(["espalda"], ["estiramiento", "superman", "cobra"], 3, 10, 15, 45),
    ],
  };

  if (dias === 4) {
    return [
      { ...diaEmpuje, titulo: "Dia 1: Empuje (Pecho, Hombros y Triceps)" },
      { ...diaTraccion, titulo: "Dia 2: Traccion (Espalda, Biceps y Postura)" },
      { ...diaPierna, titulo: "Dia 3: Pierna y Core" },
      { ...diaMetabolico, titulo: "Dia 4: Metabolico, Core y Movilidad" },
    ];
  }

  if (dias === 5) {
    return [
      { ...diaEmpuje, titulo: "Dia 1: Empuje Superior" },
      { ...diaTraccion, titulo: "Dia 2: Traccion y Postura" },
      { ...diaPierna, titulo: "Dia 3: Pierna Completa" },
      { ...diaDescansoActivo, titulo: "Dia 4: Recuperacion Activa y Movilidad" },
      { ...PLANTILLAS_DIVISION[3][0], titulo: "Dia 5: Cuerpo Completo Metabolico" },
    ];
  }

  if (dias === 6) {
    if (nivel === "principiante") {
      return [
        { ...diaEmpuje, titulo: "Dia 1: Empuje" },
        { ...diaTraccion, titulo: "Dia 2: Traccion" },
        { ...diaDescansoActivo, titulo: "Dia 3: Descanso Activo Preventivo" },
        { ...diaPierna, titulo: "Dia 4: Pierna" },
        { ...diaMetabolico, titulo: "Dia 5: Metabolico y Core" },
        { ...diaDescansoActivo, titulo: "Dia 6: Movilidad y Caminata" },
      ];
    }
    return [
      { ...diaEmpuje, titulo: "Dia 1: Empuje A" },
      { ...diaTraccion, titulo: "Dia 2: Traccion A" },
      { ...diaPierna, titulo: "Dia 3: Pierna A" },
      { ...diaEmpuje, titulo: "Dia 4: Empuje B" },
      { ...diaTraccion, titulo: "Dia 5: Traccion B" },
      { ...diaPierna, titulo: "Dia 6: Pierna B" },
    ];
  }

  // 7 dias: siempre incluye al menos 1-2 dias de recuperacion activa
  return [
    { ...diaEmpuje, titulo: "Dia 1: Empuje A" },
    { ...diaTraccion, titulo: "Dia 2: Traccion A" },
    { ...diaPierna, titulo: "Dia 3: Pierna A" },
    { ...diaDescansoActivo, titulo: "Dia 4: Recuperacion Activa y Descarga Postural" },
    { ...diaEmpuje, titulo: "Dia 5: Empuje B" },
    { ...diaTraccion, titulo: "Dia 6: Traccion B" },
    {
      ...(nivel === "principiante" ? diaDescansoActivo : diaMetabolico),
      titulo:
        nivel === "principiante"
          ? "Dia 7: Descanso Activo y Caminata"
          : "Dia 7: Metabolico Ligero y Movilidad",
    },
  ];
}

function puntuarEjercicio(
  ejercicio: EjercicioCatalogoMin,
  slotActual: SlotEntrenamiento,
  nivelUsuario: NivelExperiencia,
  equipamientoUsuario: Set<string>,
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

  // Priorizar equipamiento real del usuario sobre peso corporal puro si dispone de pesas/barra
  const eq = ejercicio.equipamiento_requerido;
  if (equipamientoUsuario.has(eq) && eq !== "ninguno" && eq !== "colchoneta") {
    score += 18;
  } else if (eq === "silla" && equipamientoUsuario.has("silla")) {
    score += 14;
  } else if (eq === "ninguno" || eq === "colchoneta") {
    score += 8;
  }

  if (ejercicio.nivel_dificultad === nivelUsuario) {
    score += 10;
  } else if (
    nivelUsuario === "principiante" &&
    ejercicio.nivel_dificultad === "avanzado"
  ) {
    score -= 30;
  }

  return score;
}

/**
 * Construye una rutina semanal de 3 a 7 dias filtrando estrictamente por el equipamiento
 * disponible en casa del usuario y sustituyendo biomecanicamente cuando falta equipo.
 */
export function generarPlanSemanalAdaptativo(params: {
  catalogo: EjercicioCatalogoMin[];
  equipamiento_usuario: EquipamientoHogar[] | string[];
  dias_entrenamiento_semana: number;
  nivel_experiencia: NivelExperiencia;
}): DiaRutinaGenerada[] {
  const {
    catalogo,
    equipamiento_usuario,
    dias_entrenamiento_semana,
    nivel_experiencia,
  } = params;

  const compatibles = resolverEquipamientoCompatible(equipamiento_usuario);
  const elegibles = catalogo.filter((ej) =>
    compatibles.has(ej.equipamiento_requerido),
  );

  const pool =
    elegibles.length > 0
      ? elegibles
      : catalogo.filter(
          (ej) =>
            ej.equipamiento_requerido === "ninguno" ||
            ej.equipamiento_requerido === "colchoneta",
        );

  const plantillas = construirPlantillasParaDias(
    dias_entrenamiento_semana,
    nivel_experiencia,
  );

  return plantillas.map((dia, indexDia) => {
    if (dia.descansoActivo || dia.slots.length === 0) {
      return {
        numero_dia: indexDia + 1,
        titulo: dia.titulo,
        es_descanso_activo: true,
        recomendacion_recuperacion: dia.recomendacion ?? null,
        ejercicios: [],
      };
    }

    const usadosEnDia = new Set<string>();
    const ejerciciosDia: EjercicioAsignadoPlan[] = [];

    dia.slots.forEach((slotActual, idxSlot) => {
      const candidatos = pool
        .filter(
          (ej) =>
            !usadosEnDia.has(ej.id) &&
            slotActual.grupos.includes(ej.grupo_muscular),
        )
        .sort(
          (a, b) =>
            puntuarEjercicio(b, slotActual, nivel_experiencia, compatibles) -
            puntuarEjercicio(a, slotActual, nivel_experiencia, compatibles),
        );

      const elegido =
        candidatos[0] ?? pool.find((ej) => !usadosEnDia.has(ej.id));

      if (!elegido) return;

      usadosEnDia.add(elegido.id);
      ejerciciosDia.push({
        ejercicio_id: elegido.id,
        orden: idxSlot + 1,
        series_objetivo:
          nivel_experiencia === "principiante"
            ? Math.min(3, slotActual.series)
            : slotActual.series,
        repeticiones_min: slotActual.repsMin,
        repeticiones_max: slotActual.repsMax,
        descanso_segundos: slotActual.descanso,
      });
    });

    return {
      numero_dia: indexDia + 1,
      titulo: dia.titulo,
      es_descanso_activo: false,
      recomendacion_recuperacion: null,
      ejercicios: ejerciciosDia,
    };
  });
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
    const proximoPeso = pesoMax > 0 ? Number((pesoMax + incremento).toFixed(2)) : null;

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
    mensaje: `Manten ${pesoMax > 0 ? `${pesoMax} kg` : "la variante actual"} hasta completar ${series_objetivo} series de ${repeticiones_max} repeticiones limpias.`,
  };
}
