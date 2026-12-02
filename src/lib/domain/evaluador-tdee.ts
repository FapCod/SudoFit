export interface MetricaPesoEntrada {
  fecha_registro: string;
  peso_kg: number;
  cintura_cm?: number | null;
}

export interface RegistroDiarioCaloriasEntrada {
  fecha: string;
  calorias_consumidas: number;
}

export interface ResultadoEvaluacionTdee {
  requiere_evaluacion: boolean;
  motivo_omision: string | null;
  debe_proponer_ajuste: boolean;
  peso_promedio_semana_1: number;
  peso_promedio_semana_2: number;
  diferencia_peso_kg: number;
  adherencia_porcentaje: number;
  calorias_anteriores: number;
  calorias_sugeridas: number;
  pasos_anteriores: number;
  pasos_sugeridos: number;
  mensaje_notificacion: string;
}

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

function promedio(valores: number[]): number {
  if (valores.length === 0) return 0;
  return valores.reduce((acc, v) => acc + v, 0) / valores.length;
}

function restarDiasIso(fechaIso: string, dias: number): string {
  const dt = new Date(`${fechaIso}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() - dias);
  return dt.toISOString().slice(0, 10);
}

function diasEntreIso(desdeIso: string, hastaIso: string): number {
  const d1 = new Date(`${desdeIso}T00:00:00Z`).getTime();
  const d2 = new Date(`${hastaIso}T00:00:00Z`).getTime();
  return Math.floor((d2 - d1) / (1000 * 60 * 60 * 24));
}

/**
 * Evalua cada 14 dias el promedio movil de peso (Semana 2 vs Semana 1) y la adherencia
 * para proponer reduccion automatica de 100 kcal o +1,500 pasos diarios (RF-05).
 */
export function evaluarTdeeQuincenal(params: {
  fecha_referencia: string;
  fecha_creacion_perfil: string;
  ultima_evaluacion_fecha: string | null;
  calorias_actuales: number;
  pasos_actuales: number;
  piso_calorico_kcal: number;
  metricas: MetricaPesoEntrada[];
  registros_diarios: RegistroDiarioCaloriasEntrada[];
}): ResultadoEvaluacionTdee {
  const {
    fecha_referencia,
    fecha_creacion_perfil,
    ultima_evaluacion_fecha,
    calorias_actuales,
    pasos_actuales,
    piso_calorico_kcal,
    metricas,
    registros_diarios,
  } = params;

  const fechaBase = ultima_evaluacion_fecha ?? fecha_creacion_perfil.slice(0, 10);
  const diasTranscurridos = diasEntreIso(fechaBase, fecha_referencia);

  if (diasTranscurridos < 14) {
    return {
      requiere_evaluacion: false,
      motivo_omision: `Faltan ${14 - diasTranscurridos} dias para completar el ciclo de 14 dias.`,
      debe_proponer_ajuste: false,
      peso_promedio_semana_1: 0,
      peso_promedio_semana_2: 0,
      diferencia_peso_kg: 0,
      adherencia_porcentaje: 0,
      calorias_anteriores: calorias_actuales,
      calorias_sugeridas: calorias_actuales,
      pasos_anteriores: pasos_actuales,
      pasos_sugeridos: pasos_actuales,
      mensaje_notificacion: "",
    };
  }

  const inicioVentana = restarDiasIso(fecha_referencia, 13);
  const corteSemana = restarDiasIso(fecha_referencia, 6);

  const pesosSemana1 = metricas
    .filter((m) => m.fecha_registro >= inicioVentana && m.fecha_registro < corteSemana)
    .map((m) => Number(m.peso_kg));

  const pesosSemana2 = metricas
    .filter((m) => m.fecha_registro >= corteSemana && m.fecha_registro <= fecha_referencia)
    .map((m) => Number(m.peso_kg));

  if (pesosSemana1.length === 0 || pesosSemana2.length === 0) {
    return {
      requiere_evaluacion: false,
      motivo_omision:
        "Se requieren registros de peso en ambas semanas (dias 1-7 y dias 8-14) para calcular el promedio movil.",
      debe_proponer_ajuste: false,
      peso_promedio_semana_1: 0,
      peso_promedio_semana_2: 0,
      diferencia_peso_kg: 0,
      adherencia_porcentaje: 0,
      calorias_anteriores: calorias_actuales,
      calorias_sugeridas: calorias_actuales,
      pasos_anteriores: pasos_actuales,
      pasos_sugeridos: pasos_actuales,
      mensaje_notificacion: "",
    };
  }

  const avgS1 = round2(promedio(pesosSemana1));
  const avgS2 = round2(promedio(pesosSemana2));
  const perdidaKg = round2(avgS1 - avgS2);

  // Adherencia: porcentaje de los 14 dias donde registro comidas dentro de rango razonable
  const limiteInferior = calorias_actuales * 0.65;
  const limiteSuperior = calorias_actuales * 1.15;
  const diasAdherentes = registros_diarios.filter(
    (r) =>
      r.fecha >= inicioVentana &&
      r.fecha <= fecha_referencia &&
      r.calorias_consumidas >= limiteInferior &&
      r.calorias_consumidas <= limiteSuperior,
  ).length;

  const adherenciaPct = round2((diasAdherentes / 14) * 100);
  const estancamientoConAdherencia = adherenciaPct >= 80 && perdidaKg < 0.5;

  const caloriasSugeridas = estancamientoConAdherencia
    ? Math.max(piso_calorico_kcal, calorias_actuales - 100)
    : calorias_actuales;

  const pasosSugeridos = estancamientoConAdherencia
    ? pasos_actuales + 1500
    : pasos_actuales;

  const mensaje = estancamientoConAdherencia
    ? `Tu adherencia en 14 dias fue del ${adherenciaPct}%, pero el peso promedio bajo ${perdidaKg} kg (< 0.5 kg). Sugerimos reducir 100 kcal (a ${caloriasSugeridas} kcal/dia) o sumar +1,500 pasos diarios (a ${pasosSugeridos} pasos).`
    : `Progreso adecuado en 14 dias (perdida promedio: ${perdidaKg} kg, adherencia: ${adherenciaPct}%). Manten tus calorias y pasos actuales.`;

  return {
    requiere_evaluacion: true,
    motivo_omision: null,
    debe_proponer_ajuste: estancamientoConAdherencia,
    peso_promedio_semana_1: avgS1,
    peso_promedio_semana_2: avgS2,
    diferencia_peso_kg: perdidaKg,
    adherencia_porcentaje: adherenciaPct,
    calorias_anteriores: calorias_actuales,
    calorias_sugeridas: caloriasSugeridas,
    pasos_anteriores: pasos_actuales,
    pasos_sugeridos: pasosSugeridos,
    mensaje_notificacion: mensaje,
  };
}

export interface PuntoTendenciaBiometrica {
  fecha_registro: string;
  peso_kg: number;
  cintura_cm: number | null;
  media_movil_7d_peso_kg: number;
  media_movil_7d_cintura_cm: number | null;
}

/**
 * Calcula serie historica ordenada con linea de tendencia movil de 7 dias (RF-07.1).
 */
export function calcularTendenciaMovil7Dias(
  registros: MetricaPesoEntrada[],
): PuntoTendenciaBiometrica[] {
  const ordenados = [...registros].sort((a, b) =>
    a.fecha_registro.localeCompare(b.fecha_registro),
  );

  return ordenados.map((actual, idx) => {
    const fechaCorte = restarDiasIso(actual.fecha_registro, 6);
    const ventana = ordenados
      .slice(0, idx + 1)
      .filter((item) => item.fecha_registro >= fechaCorte);

    const mediaPeso = round2(
      promedio(ventana.map((item) => Number(item.peso_kg))),
    );

    const cinturas = ventana
      .map((item) => item.cintura_cm)
      .filter((c): c is number => typeof c === "number" && Number.isFinite(c));

    const mediaCintura =
      cinturas.length > 0 ? round2(promedio(cinturas)) : null;

    return {
      fecha_registro: actual.fecha_registro,
      peso_kg: Number(actual.peso_kg),
      cintura_cm:
        actual.cintura_cm !== undefined && actual.cintura_cm !== null
          ? Number(actual.cintura_cm)
          : null,
      media_movil_7d_peso_kg: mediaPeso,
      media_movil_7d_cintura_cm: mediaCintura,
    };
  });
}
