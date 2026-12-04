export const VERSION_CATALOGO_ESTATICO = 1;

export interface SnackSaciedad {
  id: string;
  nombre: string;
  porcion: string;
  calorias: number;
  proteina_gramos: number;
  indice_saciedad: number;
  nota_pc: string;
}

export const SNACKS_ALTA_SACIEDAD: SnackSaciedad[] = [
  {
    id: "snack-yogur-griego",
    nombre: "Yogur griego natural sin azucar + fresas",
    porcion: "170 g + 80 g",
    calorias: 135,
    proteina_gramos: 17,
    indice_saciedad: 5,
    nota_pc: "Alta densidad proteica para cortar antojos de tarde frente a la PC.",
  },
  {
    id: "snack-huevos-duros",
    nombre: "2 huevos duros con pizca de sal y pimienta",
    porcion: "2 unidades",
    calorias: 145,
    proteina_gramos: 13,
    indice_saciedad: 5,
    nota_pc: "Listos para comer sin distracciones, saciedad sostenida por 3 horas.",
  },
  {
    id: "snack-pepino-atun",
    nombre: "Bastones de pepino/zanahoria + atun al agua",
    porcion: "200 g vegetales + 80 g atun",
    calorias: 130,
    proteina_gramos: 19,
    indice_saciedad: 5,
    nota_pc: "Mucho volumen masticable y fibra con minimas calorias.",
  },
  {
    id: "snack-manzana-queso",
    nombre: "Manzana verde en gajos + queso fresco light",
    porcion: "1 mediana + 60 g",
    calorias: 155,
    proteina_gramos: 10,
    indice_saciedad: 4,
    nota_pc: "Combina textura crocante dulce con proteina lenta.",
  },
  {
    id: "snack-canchita-aire",
    nombre: "Palomitas de maiz caseras sin aceite/mantequilla",
    porcion: "30 g crudo (bol grande)",
    calorias: 115,
    proteina_gramos: 3,
    indice_saciedad: 4,
    nota_pc: "Maximo volumen visual para ansiedad por picar trabajando.",
  },
  {
    id: "snack-gelatina-proteica",
    nombre: "Gelatina sin azucar + requeson o ricotta descremada",
    porcion: "250 g + 80 g",
    calorias: 110,
    proteina_gramos: 11,
    indice_saciedad: 4,
    nota_pc: "Ideal para antojo nocturno dulce sin comprometer el deficit.",
  },
];

export const PROTOCOLO_ANTI_ANSIEDAD = [
  {
    id: "agua_previa",
    titulo: "Vaso grande de agua (300 ml) antes de comer",
    descripcion:
      "Activa receptores de distension gastrica 10 minutos antes del plato principal.",
  },
  {
    id: "mitad_vegetales",
    titulo: "50% del plato con vegetales de alto volumen",
    descripcion:
      "Llena el estomago con fibra y micronutrientes antes de pasar a carbohidratos.",
  },
  {
    id: "pausa_sin_pantallas",
    titulo: "Comer sin laptop ni telefono durante 15 minutos",
    descripcion:
      "Mejora la senal de saciedad cerebral y reduce la ingesta impulsiva.",
  },
];

export const ALARMAS_PREDETERMINADAS = [
  {
    etiqueta: "Pausa activa 10:00 AM: pararse 5 min y tomar agua",
    hora_alarma: "10:00:00",
    dias_semana: [1, 2, 3, 4, 5],
    sonido_activo: true,
    activa: true,
  },
  {
    etiqueta: "Pausa activa 12:00 PM: mover cuello y hombros + 1 vaso de agua",
    hora_alarma: "12:00:00",
    dias_semana: [1, 2, 3, 4, 5],
    sonido_activo: true,
    activa: true,
  },
  {
    etiqueta: "Pausa activa 4:00 PM: estirar espalda baja e hidratarse",
    hora_alarma: "16:00:00",
    dias_semana: [1, 2, 3, 4, 5],
    sonido_activo: true,
    activa: true,
  },
];

export const AVISO_SEGURIDAD_FOTOS = {
  titulo: "Aviso Obligatorio de Privacidad y Seguridad",
  reglas: [
    "No subir fotos con desnudos (usar ropa deportiva o short ajustado).",
    "No incluir ninos ni terceras personas en el encuadre.",
    "Se recomienda recortar o cubrir el rostro (puedes usar el difuminador/circulo local en el navegador antes de subir la foto).",
  ],
  almacenamiento:
    "Las fotos se guardan en un bucket privado de Supabase Storage accesible unicamente con tu sesion mediante URLs firmadas temporales.",
};

export const GUIAS_POSTURA_OFICINA = [
  {
    zona: "Cuello y parte alta de hombros",
    duracion_min: 5,
    indicacion:
      "Inclinaciones suaves de cabeza + masaje suave con dedos o pelota contra la pared sobre los hombros y parte alta de la espalda.",
  },
  {
    zona: "Espalda alta y media",
    duracion_min: 5,
    indicacion:
      "Estira la espalda hacia atrás sobre el respaldo de la silla y haz giros suaves de tronco apoyado en manos y rodillas.",
  },
  {
    zona: "Espalda baja y frente de cadera",
    duracion_min: 8,
    indicacion:
      "Estiramiento suave de cadera dando un paso largo con rodilla apoyada + masaje suave en glúteo sentado con pelota.",
  },
];

export interface ConsejoMotivacionalItem {
  frase: string;
  detalle: string;
}

export const FRASES_MOTIVACIONALES_CONSEJO: ConsejoMotivacionalItem[] = [
  {
    frase: "El dolor es la debilidad saliendo del cuerpo.",
    detalle: "Cada repetición controlada te vuelve más fuerte que ayer.",
  },
  {
    frase: "La disciplina le gana a la motivación cuando no tienes ganas.",
    detalle: "Cumplir incluso en días pesados construye el resultado real.",
  },
  {
    frase: "No entrenes solo hasta cansarte; entrena hasta superarte.",
    detalle: "Anota tu peso y tus reps para vencer tu propia marca.",
  },
  {
    frase: "Tu cuerpo escucha todo lo que tu mente le repite.",
    detalle: "Enfócate en la técnica limpia de hoy, sin apuros.",
  },
  {
    frase: "Lo que haces hoy frente al cansancio define cómo te ves en 3 meses.",
    detalle: "La constancia semanal vence a cualquier rutina extrema.",
  },
  {
    frase: "Una mala sesión le gana por goleada a cero sesiones.",
    detalle: "Si tienes poco tiempo o energía, activa las superseries o baja 10% el peso.",
  },
  {
    frase: "El músculo crece cuando descansas, comes proteína y duermes bien.",
    detalle: "Apunta a tu meta de proteína diaria sin descuidar el sueño.",
  },
  {
    frase: "Cada serie difícil es un depósito en tu salud futura.",
    detalle: "Controla la bajada 2 segundos y siente trabajar el músculo.",
  },
  {
    frase: "Pasar 8 horas sentado no define tu físico si te mueves con intención.",
    detalle: "Levántate en cada pausa activa y suma tus pasos del día.",
  },
  {
    frase: "No compites contra nadie en redes; compites contra tu versión de ayer.",
    detalle: "1 repetición más o 1.25 kg más ya es progreso real.",
  },
  {
    frase: "La grasa se va con paciencia y déficit; la fuerza se queda con constancia.",
    detalle: "No busques prisa de una semana: confía en tu tendencia de 14 días.",
  },
  {
    frase: "Hidratarte antes de comer corta el hambre falsa de raíz.",
    detalle: "Un vaso grande de agua puede salvar tu déficit de la tarde.",
  },
  {
    frase: "Nadie se arrepiente jamás de haber terminado su entrenamiento.",
    detalle: "Empieza el calentamiento; el resto del cuerpo se suma en 5 minutos.",
  },
  {
    frase: "Hazlo por ti, por tu energía diaria y por cómo quieres llegar a los 50.",
    detalle: "La fuerza muscular es el mejor seguro de vida que puedes construir.",
  },
  {
    frase: "Cuidar tus articulaciones hoy te permite entrenar fuerte todo el año.",
    detalle: "Calienta siempre antes de tu primera serie pesada.",
  },
  {
    frase: "El progreso no siempre se nota en el espejo diario, pero las fotos no mienten.",
    detalle: "Registra tu peso y compara tus avances en Progreso cada 2 a 4 semanas.",
  },
  {
    frase: "Menos excusas, más series bien hechas.",
    detalle: "Aunque entrenes en casa con poco equipo, la intensidad manda.",
  },
  {
    frase: "No negocies contigo cuando suena la alarma de pausa activa.",
    detalle: "5 minutos de estiramiento recuperan tu espalda y mejoran tu enfoque.",
  },
];
