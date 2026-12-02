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
    etiqueta: "Pausa activa 12:00 PM: movilidad cervical y 1 vaso de agua",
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
    zona: "Cuello y trapecio superior",
    duracion_min: 5,
    indicacion:
      "Inclinaciones suaves de cabeza + automasaje con dedos o pelota contra la pared sobre fibras superiores del trapecio.",
  },
  {
    zona: "Espalda alta y toracica",
    duracion_min: 5,
    indicacion:
      "Extensiones toracicas sobre el respaldo de la silla y rotaciones en cuadrupedia (thread the needle).",
  },
  {
    zona: "Zona lumbar y flexores de cadera",
    duracion_min: 8,
    indicacion:
      "Estiramiento de psoas en zancada arrodillada + liberacion suave de gluteo medio sentado con pelota.",
  },
];
