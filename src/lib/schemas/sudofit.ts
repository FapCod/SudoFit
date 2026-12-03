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
  zona_horaria: z.string().trim().min(3).max(60).default("America/Lima"),
});

export const actualizarPerfilSchema = onboardingSchema.partial();

export const calcularDiscosSchema = z.object({
  tipo_equipo: z.enum(["mancuerna", "barra_recta", "barra_conectora"]),
  peso_objetivo_kg: z.number().min(1).max(350),
  peso_barra_kg: z.number().min(0).max(35).optional(),
  discos: z.array(discoInventarioSchema).min(1).max(30).optional(),
});

export const iniciarSesionEntrenamientoSchema = z.object({
  rutina_id: z.uuid(),
  notas: z.string().trim().max(500).optional(),
});

export const registrarSerieSchema = z.object({
  sesion_id: z.uuid(),
  ejercicio_id: z.uuid(),
  numero_serie: z.number().int().min(1).max(30),
  peso_usado_kg: z.number().min(0).max(500),
  repeticiones_completadas: z.number().int().min(0).max(200),
  esfuerzo_percibido: z.number().int().min(1).max(10).nullable().optional(),
});

export const finalizarSesionEntrenamientoSchema = z.object({
  sesion_id: z.uuid(),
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

export type OnboardingInput = z.infer<typeof onboardingSchema>;
export type CalcularDiscosInput = z.infer<typeof calcularDiscosSchema>;
export type RegistrarComidaInput = z.infer<typeof registrarComidaSchema>;
export type RegistrarHidratacionInput = z.infer<
  typeof registrarHidratacionSchema
>;
