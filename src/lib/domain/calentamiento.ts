export interface PasoCalentamiento {
  id: string;
  orden: number;
  titulo: string;
  zona: string;
  duracion_segundos: number;
  instruccion: string;
}

/**
 * Genera una secuencia breve de movilidad articular y activacion neuromuscular
 * adaptada a los grupos musculares de la sesion para prevenir lesiones.
 */
export function generarCalentamientoParaRutina(
  gruposMusculares: string[],
): PasoCalentamiento[] {
  const grupos = new Set(gruposMusculares.map((g) => g.toLowerCase()));
  const pasos: Omit<PasoCalentamiento, "orden">[] = [
    {
      id: "cal-cuello-escapulas",
      titulo: "Movilidad Cervical y Escapular",
      zona: "Cuello y espalda alta",
      duracion_segundos: 45,
      instruccion:
        "Giros suaves de cuello en semicírculo y circulos amplios de hombros hacia atras sin encoger el trapecio. Ideal tras horas frente a la PC.",
    },
  ];

  const trabajaTrenSuperior =
    grupos.has("pecho") ||
    grupos.has("espalda") ||
    grupos.has("hombros") ||
    grupos.has("brazos") ||
    grupos.has("antebrazos");

  const trabajaTrenInferior =
    grupos.has("piernas") ||
    grupos.has("pantorrillas") ||
    grupos.has("abdomen");

  if (trabajaTrenSuperior) {
    pasos.push({
      id: "cal-hombros-torax",
      titulo: "Rotaciones de Hombro y Apertura Toracica",
      zona: "Manguito rotador y pectorales",
      duracion_segundos: 45,
      instruccion:
        "Brazos en cruz haciendo circulos progresivos hacia adelante y atras, seguido de rotaciones externas de hombro con codos pegados al torso.",
    });
  }

  if (trabajaTrenInferior) {
    pasos.push({
      id: "cal-cadera-rodillas",
      titulo: "Movilidad de Cadera y Bisagra sin Peso",
      zona: "Cadera, rodillas y zona lumbar",
      duracion_segundos: 45,
      instruccion:
        "Balanceos controlados de pierna adelante/atras sujetado de una silla y 10 sentadillas lentas sin peso bajando con control.",
    });
  }

  pasos.push({
    id: "cal-activacion-cardio",
    titulo: "Activacion Cardiovascular Suave",
    zona: "Sistema cardiovascular y core",
    duracion_segundos: 45,
    instruccion:
      "Marcha rapida elevando rodillas o pasos laterales con braceo activo manteniendo respiracion nasal ritmica.",
  });

  return pasos.map((p, idx) => ({
    ...p,
    orden: idx + 1,
  }));
}
