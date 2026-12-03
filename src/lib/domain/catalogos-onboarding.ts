import type {
  DivisionPreferida,
  EquipamientoHogar,
  LugarEntrenamiento,
  MolestiaZona,
  MusculoPrioritario,
  NivelExperiencia,
  ObjetivoEntrenamiento,
  RitmoObjetivo,
} from "@/types/database";

export interface OpcionDiaSemana {
  numero: number;
  nombre: string;
  corto: string;
  letra: string;
}

export const DIAS_SEMANA_OPCIONES: OpcionDiaSemana[] = [
  { numero: 1, nombre: "Lunes", corto: "LUN", letra: "L" },
  { numero: 2, nombre: "Martes", corto: "MAR", letra: "M" },
  { numero: 3, nombre: "Miércoles", corto: "MIÉ", letra: "X" },
  { numero: 4, nombre: "Jueves", corto: "JUE", letra: "J" },
  { numero: 5, nombre: "Viernes", corto: "VIE", letra: "V" },
  { numero: 6, nombre: "Sábado", corto: "SÁB", letra: "S" },
  { numero: 7, nombre: "Domingo", corto: "DOM", letra: "D" },
];

export const OBJETIVOS_OPCIONES: Array<{
  id: ObjetivoEntrenamiento;
  titulo: string;
  descripcion: string;
  ritmoDefault: RitmoObjetivo;
}> = [
  {
    id: "ganar_musculo",
    titulo: "Ganar músculo",
    descripcion: "Series de 8 a 12 reps, las justas para crecer.",
    ritmoDefault: "ganar_musculo",
  },
  {
    id: "recomposicion",
    titulo: "Bajar grasa sin perder músculo",
    descripcion: "Mantienes las cargas mientras comes un poco menos.",
    ritmoDefault: "recomposicion",
  },
  {
    id: "ganar_fuerza",
    titulo: "Ganar fuerza",
    descripcion: "Básicos pesados de 4–8 reps y más descanso.",
    ritmoDefault: "mantener",
  },
];

export const EXPERIENCIAS_OPCIONES: Array<{
  id: NivelExperiencia;
  titulo: string;
  barras: number;
  rangoSeries: string;
  detalle: string;
  pie: string;
}> = [
  {
    id: "principiante",
    titulo: "Estoy empezando",
    barras: 1,
    rangoSeries: "5-10",
    detalle:
      "Menos de 1 año entrenando. Arrancamos sin prisa. Tu plan: series por semana para cada músculo.",
    pie: "Menos series: alcanzan para crecer mientras aprendes la técnica.",
  },
  {
    id: "intermedio",
    titulo: "Intermedio",
    barras: 2,
    rangoSeries: "10-16",
    detalle:
      "De 1 a 3 años entrenando con técnica sólida. Volumen equilibrado por músculo.",
    pie: "Suficiente estímulo semanal para progresar cargas sin sobreentrenar.",
  },
  {
    id: "avanzado",
    titulo: "Avanzado",
    barras: 3,
    rangoSeries: "14-20",
    detalle:
      "Más de 3 años entrenando. Volumen alto y manejo cercano al fallo técnico.",
    pie: "Requiere controlar descanso, RIR y semanas livianas periódicas.",
  },
];

export const MOLESTIAS_OPCIONES: Array<{
  id: MolestiaZona;
  titulo: string;
}> = [
  { id: "ninguna", titulo: "Ninguna" },
  { id: "hombro", titulo: "Hombro" },
  { id: "zona_lumbar", titulo: "Zona lumbar" },
  { id: "rodilla", titulo: "Rodilla" },
  { id: "codo_muneca", titulo: "Codo o muñeca" },
];

export const DIVISIONES_OPCIONES: Array<{
  id: DivisionPreferida;
  titulo: string;
  descripcion: string;
}> = [
  {
    id: "auto",
    titulo: "Recomiéndame",
    descripcion: "Elegimos la distribución según tus días por semana.",
  },
  {
    id: "full_body",
    titulo: "Cuerpo completo",
    descripcion:
      "Todo el cuerpo en cada sesión: cada músculo se entrena varias veces por semana.",
  },
  {
    id: "torso_pierna",
    titulo: "Torso / Pierna",
    descripcion: "Alterna tren superior e inferior. Equilibrada y fácil de seguir.",
  },
  {
    id: "ppl",
    titulo: "Empuje / Tracción / Pierna",
    descripcion:
      "Separa por tipo de movimiento. Sesiones más enfocadas en pocos músculos.",
  },
];

export function previsualizarSplit(
  division: DivisionPreferida,
  cantidadDias: number,
): string {
  const efectiva =
    division === "auto"
      ? cantidadDias <= 3
        ? "full_body"
        : cantidadDias === 4
          ? "torso_pierna"
          : "ppl"
      : division;

  if (efectiva === "full_body") {
    const labels = ["COMPLETO A", "COMPLETO B", "COMPLETO C"];
    return Array.from(
      { length: cantidadDias },
      (_, idx) => labels[idx % labels.length],
    ).join(" · ");
  }

  if (efectiva === "torso_pierna") {
    const labels = ["TORSO A", "PIERNA A", "TORSO B", "PIERNA B"];
    return Array.from(
      { length: cantidadDias },
      (_, idx) => labels[idx % labels.length],
    ).join(" · ");
  }

  if (cantidadDias === 3) return "EMPUJE · TRACCIÓN · PIERNAS";
  if (cantidadDias === 4) return "EMPUJE · TRACCIÓN · PIERNAS · COMPLETO A";
  if (cantidadDias === 5) {
    return "EMPUJE · TRACCIÓN · PIERNAS · DESCANSO ACTIVO · COMPLETO";
  }
  return "EMPUJE A · TRACCIÓN A · PIERNAS A · EMPUJE B · TRACCIÓN B · PIERNAS B";
}

export const MUSCULOS_FOCO_OPCIONES: Array<{
  id: MusculoPrioritario;
  titulo: string;
}> = [
  { id: "todo_cuerpo", titulo: "Todo el cuerpo" },
  { id: "pecho", titulo: "Pecho" },
  { id: "espalda", titulo: "Espalda" },
  { id: "hombros", titulo: "Hombros" },
  { id: "biceps", titulo: "Bíceps" },
  { id: "triceps", titulo: "Tríceps" },
  { id: "abdomen", titulo: "Abdomen" },
  { id: "cuadriceps", titulo: "Cuádriceps" },
  { id: "isquios", titulo: "Isquios" },
  { id: "gluteos", titulo: "Glúteos" },
  { id: "gemelos", titulo: "Gemelos" },
];

export const LUGARES_ENTRENAMIENTO_OPCIONES: Array<{
  id: LugarEntrenamiento;
  titulo: string;
  descripcion: string;
  ejemplos: string[];
}> = [
  {
    id: "gimnasio",
    titulo: "En un gimnasio",
    descripcion: "Máquinas, poleas, mancuernas y barras.",
    ejemplos: [
      "Press en máquina o banca",
      "Jalón / Dominadas",
      "Prensa o sentadilla",
      "Elevaciones laterales",
    ],
  },
  {
    id: "casa",
    titulo: "En casa",
    descripcion: "Mancuernas, un banco o una barra en la puerta.",
    ejemplos: [
      "Sentadilla goblet",
      "Press inclinado con mancuernas",
      "Remo unilateral o en silla",
      "Flexiones de brazos",
    ],
  },
  {
    id: "calistenia",
    titulo: "Calistenia",
    descripcion: "Con tu peso, en una plaza o un parque.",
    ejemplos: [
      "Dominadas o australianas",
      "Fondos en paralelas",
      "Sentadilla búlgara",
      "Flexiones en pica",
    ],
  },
];

export interface ItemEquipamientoUi {
  id: EquipamientoHogar;
  titulo: string;
  descripcion: string;
  categoria: "Peso libre" | "Calistenia" | "Accesorios" | "Máquinas y poleas";
}

export const CATALOGO_EQUIPAMIENTO_UI: ItemEquipamientoUi[] = [
  {
    id: "mancuernas_regulables",
    titulo: "Mancuernas regulables",
    descripcion: "Juego de mancuernas con discos ajustables o fijas.",
    categoria: "Peso libre",
  },
  {
    id: "barra_recta",
    titulo: "Barra recta / olímpica y discos",
    descripcion: "Barra recta con discos para básicos y empujes.",
    categoria: "Peso libre",
  },
  {
    id: "barra_conectora",
    titulo: "Barra conectora",
    descripcion: "Convierte tus mancuernas regulables en barra.",
    categoria: "Peso libre",
  },
  {
    id: "barra_w",
    titulo: "Barra W (Z)",
    descripcion: "Barra con curvas más cómoda para muñecas en bíceps y tríceps.",
    categoria: "Peso libre",
  },
  {
    id: "pesas_rusas",
    titulo: "Pesas rusas (Kettlebells)",
    descripcion: "Ideales para swings, goblet squat y trabajo unilateral.",
    categoria: "Peso libre",
  },
  {
    id: "banco",
    titulo: "Banco regulable",
    descripcion: "Respaldo plano e inclinable para empujes y remos.",
    categoria: "Peso libre",
  },
  {
    id: "barra_dominadas",
    titulo: "Barra de dominadas",
    descripcion: "Barra fija alta en gimnasio, plaza o marco de puerta.",
    categoria: "Calistenia",
  },
  {
    id: "paralelas",
    titulo: "Paralelas para fondos",
    descripcion: "Barras paralelas fijas para fondos y abdomen.",
    categoria: "Calistenia",
  },
  {
    id: "anillas",
    titulo: "Anillas de gimnasia",
    descripcion: "Para remos, fondos y flexiones inestables.",
    categoria: "Calistenia",
  },
  {
    id: "soportes_flexiones",
    titulo: "Soportes de flexiones",
    descripcion: "Agarre neutro para proteger muñecas y ganar rango.",
    categoria: "Calistenia",
  },
  {
    id: "silla",
    titulo: "Silla firme o mesa",
    descripcion: "Útil para búlgaras, fondos, flexiones inclinadas y remo.",
    categoria: "Accesorios",
  },
  {
    id: "colchoneta",
    titulo: "Colchoneta o mat",
    descripcion: "Superficie cómoda para abdomen, glúteo y movilidad.",
    categoria: "Accesorios",
  },
  {
    id: "bandas",
    titulo: "Bandas elásticas",
    descripcion: "Resistencia progresiva para jalones, aperturas y asistencia.",
    categoria: "Accesorios",
  },
  {
    id: "rueda_abdominal",
    titulo: "Rueda abdominal",
    descripcion: "Trabajo intenso de estabilidad del core.",
    categoria: "Accesorios",
  },
  {
    id: "soga_saltar",
    titulo: "Soga de saltar",
    descripcion: "Cardio metabólico y calentamiento en poco espacio.",
    categoria: "Accesorios",
  },
  {
    id: "poleas",
    titulo: "Poleas (alta / baja / cruce)",
    descripcion: "Tensión constante para dorsal, tríceps, bíceps y pecho.",
    categoria: "Máquinas y poleas",
  },
  {
    id: "maquina_pecho",
    titulo: "Máquina de pecho convergente",
    descripcion: "Empuje guiado y seguro sin sobrecargar hombros.",
    categoria: "Máquinas y poleas",
  },
  {
    id: "maquina_espalda",
    titulo: "Máquina de jalón / remo guiado",
    descripcion: "Remo con apoyo en pecho o jalón en máquina.",
    categoria: "Máquinas y poleas",
  },
  {
    id: "maquina_prensa",
    titulo: "Prensa / Hack de piernas",
    descripcion: "Cuádriceps y glúteo sin cargar la columna lumbar.",
    categoria: "Máquinas y poleas",
  },
  {
    id: "maquina_piernas",
    titulo: "Sillón cuádriceps / camilla femoral",
    descripcion: "Aislamiento guiado para pierna anterior y posterior.",
    categoria: "Máquinas y poleas",
  },
  {
    id: "maquina_smith",
    titulo: "Máquina Smith (Multipower)",
    descripcion: "Barra guiada con topes de seguridad.",
    categoria: "Máquinas y poleas",
  },
];

export const ATAJOS_EQUIPAMIENTO: Array<{
  id: string;
  titulo: string;
  items: EquipamientoHogar[];
}> = [
  {
    id: "solo_piso",
    titulo: "Solo peso corporal",
    items: ["ninguno", "colchoneta", "silla"],
  },
  {
    id: "casa_mancuernas",
    titulo: "Casa (mancuernas + banco)",
    items: [
      "mancuernas_regulables",
      "barra_conectora",
      "banco",
      "silla",
      "colchoneta",
      "bandas",
    ],
  },
  {
    id: "calistenia_parque",
    titulo: "Calistenia (barra y paralelas)",
    items: ["barra_dominadas", "paralelas", "bandas", "colchoneta"],
  },
  {
    id: "gimnasio_completo",
    titulo: "Gimnasio completo",
    items: [
      "mancuernas_regulables",
      "barra_recta",
      "barra_w",
      "banco",
      "barra_dominadas",
      "paralelas",
      "poleas",
      "maquina_pecho",
      "maquina_espalda",
      "maquina_prensa",
      "maquina_piernas",
      "maquina_smith",
    ],
  },
];

/**
 * Calcula las proximas fechas reales para los dias elegidos por el usuario (1=Lun..7=Dom).
 */
export function calcularProximosEntrenos<T extends { numero_dia: number }>(
  diasRutina: T[],
  diasSemanaPreferidos: number[],
  diaInicioRutina = 1,
  fechaBase: Date = new Date(),
): Array<{
  rutina: T;
  etiquetaDia: string;
  numeroDiaMes: number;
  esHoy: boolean;
}> {
  if (diasRutina.length === 0) return [];
  const preferidos =
    diasSemanaPreferidos.length > 0
      ? [...diasSemanaPreferidos].sort((a, b) => a - b)
      : [1, 2, 4, 5];

  const ordenadas = [
    ...diasRutina.filter((d) => d.numero_dia >= diaInicioRutina),
    ...diasRutina.filter((d) => d.numero_dia < diaInicioRutina),
  ];

  // Buscar proximas fechas coincidentes desde hoy (hasta 21 dias hacia adelante)
  const fechas: Date[] = [];
  for (let offset = 0; offset < 28 && fechas.length < ordenadas.length; offset++) {
    const candidata = new Date(fechaBase);
    candidata.setDate(fechaBase.getDate() + offset);
    const isoDay = candidata.getDay() === 0 ? 7 : candidata.getDay();
    if (preferidos.includes(isoDay)) {
      fechas.push(candidata);
    }
  }

  return ordenadas.map((rutina, idx) => {
    const f = fechas[idx] ?? fechaBase;
    const isoDay = f.getDay() === 0 ? 7 : f.getDay();
    const esHoy =
      f.getFullYear() === fechaBase.getFullYear() &&
      f.getMonth() === fechaBase.getMonth() &&
      f.getDate() === fechaBase.getDate();
    const opt = DIAS_SEMANA_OPCIONES.find((d) => d.numero === isoDay);
    return {
      rutina,
      etiquetaDia: esHoy ? "HOY" : (opt?.corto ?? "DÍA"),
      numeroDiaMes: f.getDate(),
      esHoy,
    };
  });
}
