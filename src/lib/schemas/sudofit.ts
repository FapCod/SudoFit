import { z } from "zod";

export const EQUIPAMIENTO_HOGAR_VALORES = [
  "ninguno",
  "silla",
  "colchoneta",
  "bandas",
  "soportes_flexiones",
  "barra_dominadas",
  "barra_recta",
  "mancuernas_regulables",
  "barra_conectora",
  "pesas_rusas",
  "banco",
  "rueda_abdominal",
  "soga_saltar",
  "barra_w",
  "poleas",
  "maquina_prensa",
  "maquina_pecho",
  "maquina_espalda",
  "maquina_piernas",
  "maquina_smith",
  "paralelas",
  "anillas",
] as const;

export const UNIDAD_PESO_VALORES = ["kg", "lb"] as const;

export const OBJETIVO_ENTRENAMIENTO_VALORES = [
  "ganar_musculo",
  "recomposicion",
  "ganar_fuerza",
] as const;

export const MOLESTIA_ZONA_VALORES = [
  "ninguna",
  "hombro",
  "zona_lumbar",
  "rodilla",
  "codo_muneca",
] as const;

export const DIVISION_PREFERIDA_VALORES = [
  "auto",
  "full_body",
  "torso_pierna",
  "ppl",
] as const;

export const MUSCULO_PRIORITARIO_VALORES = [
  "todo_cuerpo",
  "pecho",
  "espalda",
  "hombros",
  "biceps",
  "triceps",
  "abdomen",
  "cuadriceps",
  "isquios",
  "gluteos",
  "gemelos",
] as const;

export const LUGAR_ENTRENAMIENTO_VALORES = [
  "casa",
  "gimnasio",
  "calistenia",
] as const;

export const ACTIVIDAD_DIARIA_VALORES = ["baja", "media", "alta"] as const;

export const RITMO_OBJETIVO_VALORES = [
  "bajar_grasa",
  "recomposicion",
  "mantener",
  "ganar_musculo",
] as const;

export const CONEXION_MUSCULAR_VALORES = [
  "buena",
  "regular",
  "molestia",
] as const;

export const NIVEL_EXPERIENCIA_VALORES = [
  "principiante",
  "intermedio",
  "avanzado",
] as const;

export const SEXO_VALORES = ["masculino", "femenino"] as const;

export const TIPO_RECIPIENTE_VALORES = [
  "vaso",
  "botella_1l",
  "botella_2_5l",
  "botella_3l",
  "personalizado",
] as const;

export const VISTA_FOTO_VALORES = ["frente", "perfil", "espalda"] as const;

export const discoInventarioSchema = z.object({
  peso_kg: z.number().positive().max(100),
  cantidad: z.number().int().min(0).max(40),
});

export const inventarioDiscosSchema = z.object({
  barra_corta_kg: z.number().min(0).max(20).default(1.5),
  barra_recta_kg: z.number().min(0).max(35).default(8),
  barra_conectora_kg: z.number().min(0).max(20).default(2.5),
  discos: z.array(discoInventarioSchema).max(30).default([]),
});

export const onboardingSchema = z.object({
  nombre_completo: z.string().trim().min(2).max(100),
  edad: z.number().int().min(14).max(110),
  sexo: z.enum(SEXO_VALORES),
  estatura_cm: z.number().int().min(100).max(250),
  peso_actual_kg: z.number().min(30).max(350),
  peso_objetivo_kg: z.number().min(30).max(350),
  nivel_experiencia: z.enum(NIVEL_EXPERIENCIA_VALORES),
  dias_entrenamiento_semana: z.number().int().min(3).max(7),
  equipamiento_disponible: z
    .array(z.enum(EQUIPAMIENTO_HOGAR_VALORES))
    .min(1)
    .default(["ninguno"]),
  equipo_personalizado: z.string().trim().max(140).nullable().optional(),
  inventario_discos: inventarioDiscosSchema.optional(),
  unidad_peso: z.enum(UNIDAD_PESO_VALORES).default("kg"),
  unidad_cargas_gym: z.enum(UNIDAD_PESO_VALORES).default("kg"),
  objetivo_entrenamiento: z
    .enum(OBJETIVO_ENTRENAMIENTO_VALORES)
    .default("recomposicion"),
  dias_semana_preferidos: z
    .array(z.number().int().min(1).max(7))
    .min(1)
    .max(7)
    .optional(),
  minutos_por_sesion: z.number().int().min(20).max(150).default(45),
  molestias_zonas: z.array(z.enum(MOLESTIA_ZONA_VALORES)).max(5).default([]),
  division_preferida: z.enum(DIVISION_PREFERIDA_VALORES).default("auto"),
  musculos_prioritarios: z
    .array(z.enum(MUSCULO_PRIORITARIO_VALORES))
    .max(3)
    .default([]),
  lugar_entrenamiento: z.enum(LUGAR_ENTRENAMIENTO_VALORES).default("casa"),
  actividad_diaria: z.enum(ACTIVIDAD_DIARIA_VALORES).default("baja"),
  ritmo_objetivo: z.enum(RITMO_OBJETIVO_VALORES).default("recomposicion"),
  dia_inicio_rutina: z.number().int().min(1).max(7).default(1),
  zona_horaria: z.string().trim().min(3).max(60).default("America/Lima"),
});

export const actualizarPerfilSchema = onboardingSchema.partial().extend({
  preferencias_tablero: z.record(z.string(), z.unknown()).optional(),
  meta_calorias_diarias: z.number().int().min(1200).max(8000).optional(),
  meta_proteina_gramos: z.number().int().min(30).max(500).optional(),
  meta_carbohidratos_gramos: z.number().int().min(20).max(900).optional(),
  meta_grasas_gramos: z.number().int().min(20).max(300).optional(),
});

export const eliminarCuentaSchema = z.object({
  confirmacion: z.literal("ELIMINAR"),
});

export const calcularDiscosSchema = z.object({
  tipo_equipo: z.enum(["mancuerna", "barra_recta", "barra_conectora"]),
  peso_objetivo_kg: z.number().min(1).max(350),
  peso_barra_kg: z.number().min(0).max(35).optional(),
  discos: z.array(discoInventarioSchema).min(1).max(30).optional(),
});

export const iniciarSesionEntrenamientoSchema = z.object({
  rutina_id: z.uuid(),
  readiness_puntaje: z.number().int().min(1).max(10).nullable().optional(),
  notas: z.string().trim().max(500).optional(),
});

export const registrarSerieSchema = z.object({
  sesion_id: z.uuid(),
  ejercicio_id: z.uuid(),
  numero_serie: z.number().int().min(1).max(30),
  peso_usado_kg: z.number().min(0).max(500),
  repeticiones_completadas: z.number().int().min(0).max(200),
  esfuerzo_percibido: z.number().int().min(1).max(10).nullable().optional(),
  rir_restante: z.number().int().min(0).max(10).nullable().optional(),
  conexion_muscular: z.enum(CONEXION_MUSCULAR_VALORES).nullable().optional(),
});

export const finalizarSesionEntrenamientoSchema = z.object({
  sesion_id: z.uuid(),
  dureza_percibida: z.number().int().min(1).max(10).nullable().optional(),
  notas: z.string().trim().max(500).optional(),
});

export const crearAlarmaSchema = z.object({
  etiqueta: z.string().trim().min(2).max(120),
  hora_alarma: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, "Formato HH:MM invalido"),
  dias_semana: z
    .array(z.number().int().min(1).max(7))
    .min(1)
    .max(7)
    .default([1, 2, 3, 4, 5]),
  sonido_activo: z.boolean().default(true),
  activa: z.boolean().default(true),
});

export const actualizarAlarmaSchema = crearAlarmaSchema.partial();

export const plantillaComidaSchema = z.object({
  nombre_plato: z.string().trim().min(2).max(120),
  calorias: z.number().int().min(0).max(5000),
  proteina_gramos: z.number().int().min(0).max(300),
  indice_saciedad: z.number().int().min(1).max(5).default(4),
});

export const registrarComidaSchema = z.object({
  fecha: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  nombre_plato: z.string().trim().min(2).max(120),
  calorias: z.number().int().min(1, "Las calorias deben ser mayores a 0").max(5000),
  proteina_gramos: z.number().int().min(0).max(300),
  indice_saciedad: z.number().int().min(1).max(5).default(4),
  agua_previa_tomada: z.boolean().default(false),
  mitad_vegetales: z.boolean().default(false),
  es_comida_libre: z.boolean().default(false),
  plantilla_id: z.uuid().nullable().optional(),
});

export const registrarHidratacionSchema = z
  .object({
    fecha: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    tipo_recipiente: z.enum(TIPO_RECIPIENTE_VALORES),
    cantidad_ml: z.number().int().min(50).max(5000).optional(),
  })
  .refine(
    (data) =>
      data.tipo_recipiente !== "personalizado" ||
      typeof data.cantidad_ml === "number",
    {
      message: "Indica cantidad_ml cuando el recipiente es personalizado.",
      path: ["cantidad_ml"],
    },
  );

export const actualizarActividadDiariaSchema = z.object({
  fecha: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  incremento_pausas_activas: z.number().int().min(0).max(20).optional(),
  pasos_diarios: z.number().int().min(1, "Ingresa al menos 1 paso").max(100000).optional(),
  checklist_saciedad_completado: z.boolean().optional(),
});

export const responderAjusteTdeeSchema = z.object({
  ajuste_id: z.uuid(),
  decision: z.enum(["reducir_calorias", "aumentar_pasos", "mantener"]),
});

export const registrarMetricaSchema = z.object({
  fecha_registro: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  peso_kg: z.number().min(30).max(350),
  cintura_cm: z.number().min(40).max(220).nullable().optional(),
});

export const enviarFeedbackSchema = z.object({
  nivel: z.enum(["me_costo", "bien", "me_encanto"]),
  comentario: z.string().trim().max(1000).default(""),
});

export const solicitarSubidaFotoSchema = z.object({
  metrica_id: z.uuid(),
  vista: z.enum(VISTA_FOTO_VALORES),
  mime_type: z.enum(["image/jpeg", "image/png", "image/webp"]),
  tamano_bytes: z.number().int().positive().max(5 * 1024 * 1024),
  aviso_seguridad_aceptado: z.literal(true, {
    error:
      "Debes aceptar el aviso de seguridad (sin desnudos, sin ninos ni terceros, y recomendacion de cubrir el rostro).",
  }),
});

export const confirmarFotoSubidaSchema = z.object({
  metrica_id: z.uuid(),
  vista: z.enum(VISTA_FOTO_VALORES),
  ruta_storage: z.string().min(10).max(260),
  aviso_seguridad_aceptado: z.literal(true),
});

export const eliminarFotoORegistroSchema = z
  .object({
    metrica_id: z.uuid(),
    vista: z.enum(VISTA_FOTO_VALORES).optional(),
    eliminar_registro: z.boolean().optional(),
  })
  .refine(
    (data) => Boolean(data.vista) || data.eliminar_registro === true,
    {
      message: "Indica la vista de foto a eliminar o eliminar_registro=true.",
      path: ["vista"],
    },
  );

export type OnboardingInput = z.infer<typeof onboardingSchema>;
export type CalcularDiscosInput = z.infer<typeof calcularDiscosSchema>;
export type RegistrarComidaInput = z.infer<typeof registrarComidaSchema>;
export type RegistrarHidratacionInput = z.infer<
  typeof registrarHidratacionSchema
>;
