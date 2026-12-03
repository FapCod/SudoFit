import type {
  ActividadDiaria,
  NivelExperiencia,
  RitmoObjetivo,
  SexoBiologico,
} from "@/types/database";

export interface ParametrosPlanMetabolico {
  edad: number;
  sexo: SexoBiologico;
  estatura_cm: number;
  peso_actual_kg: number;
  peso_objetivo_kg: number;
  nivel_experiencia: NivelExperiencia;
  dias_entrenamiento_semana: number;
  actividad_diaria?: ActividadDiaria;
  ritmo_objetivo?: RitmoObjetivo;
}

export interface ResultadoPlanMetabolico {
  tmb_kcal: number;
  factor_actividad: number;
  tdee_estimado_kcal: number;
  deficit_aplicado_kcal: number;
  meta_calorias_diarias: number;
  meta_proteina_gramos: number;
  meta_carbohidratos_gramos: number;
  meta_grasas_gramos: number;
  meta_agua_ml: number;
  meta_pasos_diarios: number;
  peso_referencia_proteina_kg: number;
  advertencia_principiante: string | null;
  recomendaciones_recuperacion: string[];
}

const FACTOR_POR_ACTIVIDAD_DIARIA: Record<ActividadDiaria, number> = {
  baja: 1.35, // Trabajo remoto sedentario frente a PC
  media: 1.48,
  alta: 1.62,
};

export function calcularPlanMetabolico(
  params: ParametrosPlanMetabolico,
): ResultadoPlanMetabolico {
  const {
    edad,
    sexo,
    estatura_cm,
    peso_actual_kg,
    peso_objetivo_kg,
    nivel_experiencia,
    dias_entrenamiento_semana,
    actividad_diaria = "baja",
    ritmo_objetivo,
  } = params;

  // 1. TMB exacta (Mifflin-St Jeor)
  const baseSexo = sexo === "masculino" ? 5 : -161;
  const tmbKcal = Math.round(
    10 * peso_actual_kg + 6.25 * estatura_cm - 5 * edad + baseSexo,
  );

  // 2. Factor de actividad sedentario remoto (1.35 base)
  const factorActividad = FACTOR_POR_ACTIVIDAD_DIARIA[actividad_diaria] ?? 1.35;
  const tdeeEstimado = Math.round(tmbKcal * factorActividad);

  // 3. Deficit calorico: -550 kcal si peso_actual > peso_objetivo (con piso seguro 1,600 kcal)
  let deficit = 0;
  if (ritmo_objetivo === "ganar_musculo") {
    deficit = -250;
  } else if (ritmo_objetivo === "mantener") {
    deficit = 0;
  } else if (ritmo_objetivo === "bajar_grasa") {
    deficit = 550;
  } else if (peso_actual_kg > peso_objetivo_kg + 0.5) {
    deficit = 550;
  } else if (peso_actual_kg < peso_objetivo_kg - 1.5) {
    deficit = -250;
  }

  const pisoCalorico = 1600;
  const metaCalorias = Math.max(pisoCalorico, tdeeEstimado - deficit);

  // 4. Proteina objetivo: peso_objetivo_kg * 2.1 g/dia para preservar masa muscular
  const pesoReferencia =
    peso_objetivo_kg > 0 ? peso_objetivo_kg : peso_actual_kg;
  const metaProteina = Math.round(pesoReferencia * 2.1);

  const metaGrasas = Math.min(
    140,
    Math.max(40, Math.round(pesoReferencia * 0.8)),
  );
  const kcalRestantes = Math.max(
    200,
    metaCalorias - metaProteina * 4 - metaGrasas * 9,
  );
  const metaCarbohidratos = Math.round(kcalRestantes / 4);

  // Hidratacion diaria en bloques de 250 ml (2,500 ml a 3,500 ml)
  const aguaCalculada = Math.round((peso_actual_kg * 32) / 250) * 250;
  const metaAguaMl = Math.min(3500, Math.max(2500, aguaCalculada));

  // Pasos diarios base segun actividad diaria
  let metaPasosDiarios = dias_entrenamiento_semana <= 4 ? 8500 : 8000;
  if (actividad_diaria === "baja") {
    metaPasosDiarios = 7500;
  } else if (actividad_diaria === "media") {
    metaPasosDiarios = 9000;
  } else if (actividad_diaria === "alta") {
    metaPasosDiarios = 11000;
  }

  let advertenciaPrincipiante: string | null = null;
  if (nivel_experiencia === "principiante" && dias_entrenamiento_semana >= 6) {
    advertenciaPrincipiante =
      "Como estas iniciando en entrenamiento de fuerza, entrenar 6 o 7 dias seguidos eleva el riesgo de fatiga del sistema nervioso y sobrecarga articular. Recomendamos comenzar con 3 o 4 dias efectivos e incluir dias de descanso activo.";
  }

  const recomendacionesRecuperacion = [
    "Caminata ligera de 30 a 45 minutos al aire libre para elevar el gasto diario sin impacto articular.",
    "Movilidad articular de cadera, hombros y columna toracica (10 minutos) para contrarrestar la postura sentado.",
    "Automasaje miofascial con pelota de tenis o masaje descontracturante en cuello, trapecio superior y zona lumbar.",
  ];

  return {
    tmb_kcal: tmbKcal,
    factor_actividad: factorActividad,
    tdee_estimado_kcal: tdeeEstimado,
    deficit_aplicado_kcal: deficit,
    meta_calorias_diarias: metaCalorias,
    meta_proteina_gramos: metaProteina,
    meta_carbohidratos_gramos: metaCarbohidratos,
    meta_grasas_gramos: metaGrasas,
    meta_agua_ml: metaAguaMl,
    meta_pasos_diarios: metaPasosDiarios,
    peso_referencia_proteina_kg: pesoReferencia,
    advertencia_principiante: advertenciaPrincipiante,
    recomendaciones_recuperacion: recomendacionesRecuperacion,
  };
}

export const ML_POR_RECIPIENTE: Record<
  "vaso" | "botella_1l" | "botella_2_5l" | "botella_3l",
  number
> = {
  vaso: 250,
  botella_1l: 1000,
  botella_2_5l: 2500,
  botella_3l: 3000,
};

export function resolverMlPorRecipiente(
  tipo: "vaso" | "botella_1l" | "botella_2_5l" | "botella_3l" | "personalizado",
  cantidadPersonalizada?: number,
): number {
  if (tipo === "personalizado") {
    return Math.max(50, Math.min(5000, Math.round(cantidadPersonalizada ?? 250)));
  }
  return ML_POR_RECIPIENTE[tipo];
}
