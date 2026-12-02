import type {
  NivelExperiencia,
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
}

export interface ResultadoPlanMetabolico {
  tmb_kcal: number;
  tdee_estimado_kcal: number;
  deficit_aplicado_kcal: number;
  meta_calorias_diarias: number;
  meta_proteina_gramos: number;
  meta_agua_ml: number;
  meta_pasos_diarios: number;
  peso_referencia_proteina_kg: number;
  advertencia_principiante: string | null;
  recomendaciones_recuperacion: string[];
}

const FACTOR_ACTIVIDAD_POR_DIAS: Record<number, number> = {
  3: 1.375,
  4: 1.45,
  5: 1.52,
  6: 1.58,
  7: 1.65,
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
  } = params;

  // Ecuacion Mifflin-St Jeor
  const baseSexo = sexo === "masculino" ? 5 : -161;
  const tmbKcal = Math.round(
    10 * peso_actual_kg + 6.25 * estatura_cm - 5 * edad + baseSexo,
  );

  const factorActividad =
    FACTOR_ACTIVIDAD_POR_DIAS[dias_entrenamiento_semana] ?? 1.45;
  const tdeeEstimado = Math.round(tmbKcal * factorActividad);

  // Deficit moderado de 400-500 kcal (450 kcal) para recomposicion sin ansiedad extrema
  let deficit = 0;
  if (peso_actual_kg - peso_objetivo_kg > 1.5) {
    deficit = 450;
  } else if (peso_actual_kg < peso_objetivo_kg - 1.5) {
    deficit = -250; // superavit controlado
  }

  const pisoCalorico = sexo === "masculino" ? 1450 : 1250;
  const metaCalorias = Math.max(pisoCalorico, tdeeEstimado - deficit);

  // Proteina ~1.75 g/kg sobre peso actual o peso ajustado si IMC >= 30
  const estaturaM = estatura_cm / 100;
  const imc = peso_actual_kg / (estaturaM * estaturaM);
  const pesoReferencia =
    imc >= 30 && peso_actual_kg > peso_objetivo_kg
      ? Number(
          (
            peso_objetivo_kg +
            0.4 * (peso_actual_kg - peso_objetivo_kg)
          ).toFixed(2),
        )
      : peso_actual_kg;

  const metaProteina = Math.round(pesoReferencia * 1.75);

  // Hidratacion diaria en bloques de 250 ml (2,500 ml a 3,500 ml)
  const aguaCalculada = Math.round((peso_actual_kg * 32) / 250) * 250;
  const metaAguaMl = Math.min(3500, Math.max(2500, aguaCalculada));

  // Pasos diarios base para combatir sedentarismo frente a la PC
  const metaPasosDiarios = dias_entrenamiento_semana <= 4 ? 8500 : 8000;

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
    tdee_estimado_kcal: tdeeEstimado,
    deficit_aplicado_kcal: deficit,
    meta_calorias_diarias: metaCalorias,
    meta_proteina_gramos: metaProteina,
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
