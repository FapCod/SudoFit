import { describe, expect, it } from "vitest";
import {
  evaluarSobrecargaProgresiva,
  generarPlanSemanalAdaptativo,
  generarResumenPlanAdaptativo,
  type EjercicioCatalogoMin,
} from "@/lib/domain/motor-rutinas";
import { generarCalentamientoParaRutina } from "@/lib/domain/calentamiento";

const MOCK_CATALOGO: EjercicioCatalogoMin[] = [
  {
    id: "ej-sq-bw",
    codigo_dataset: "1001",
    nombre: "Sentadilla con Peso Corporal",
    grupo_muscular: "piernas",
    musculo_objetivo: "cuadriceps",
    equipamiento_requerido: "ninguno",
    nivel_dificultad: "principiante",
    ruta_animacion: "https://cdn.jsdelivr.net/gh/fapcod/sudofit-assets@main/webp/1001.webp",
  },
  {
    id: "ej-sq-silla",
    codigo_dataset: "1002",
    nombre: "Sentadilla Bulgara en Silla",
    grupo_muscular: "piernas",
    musculo_objetivo: "cuadriceps",
    equipamiento_requerido: "silla",
    nivel_dificultad: "intermedio",
    ruta_animacion: "https://cdn.jsdelivr.net/gh/fapcod/sudofit-assets@main/webp/1002.webp",
  },
  {
    id: "ej-press-barra",
    codigo_dataset: "1003",
    nombre: "Press de Banca con Barra",
    grupo_muscular: "pecho",
    musculo_objetivo: "pectorales",
    equipamiento_requerido: "barra_recta",
    nivel_dificultad: "intermedio",
    ruta_animacion: "https://cdn.jsdelivr.net/gh/fapcod/sudofit-assets@main/webp/1003.webp",
  },
  {
    id: "ej-flexion",
    codigo_dataset: "1004",
    nombre: "Flexiones Inclinadas en Silla",
    grupo_muscular: "pecho",
    musculo_objetivo: "pectorales",
    equipamiento_requerido: "silla",
    nivel_dificultad: "principiante",
    ruta_animacion: "https://cdn.jsdelivr.net/gh/fapcod/sudofit-assets@main/webp/1004.webp",
  },
  {
    id: "ej-dominada",
    codigo_dataset: "1005",
    nombre: "Dominadas Pronas",
    grupo_muscular: "espalda",
    musculo_objetivo: "dorsales",
    equipamiento_requerido: "barra_dominadas",
    nivel_dificultad: "intermedio",
    ruta_animacion: "https://cdn.jsdelivr.net/gh/fapcod/sudofit-assets@main/webp/1005.webp",
  },
  {
    id: "ej-remo-silla",
    codigo_dataset: "1006",
    nombre: "Remo Invertido Bajo Mesa o Silla",
    grupo_muscular: "espalda",
    musculo_objetivo: "espalda alta",
    equipamiento_requerido: "silla",
    nivel_dificultad: "principiante",
    ruta_animacion: "https://cdn.jsdelivr.net/gh/fapcod/sudofit-assets@main/webp/1006.webp",
  },
  {
    id: "ej-hombro-bw",
    codigo_dataset: "1007",
    nombre: "Flexion en Pica para Hombros",
    grupo_muscular: "hombros",
    musculo_objetivo: "deltoides",
    equipamiento_requerido: "ninguno",
    nivel_dificultad: "principiante",
    ruta_animacion: "https://cdn.jsdelivr.net/gh/fapcod/sudofit-assets@main/webp/1007.webp",
  },
  {
    id: "ej-abdomen",
    codigo_dataset: "1008",
    nombre: "Plancha Abdominal",
    grupo_muscular: "abdomen",
    musculo_objetivo: "abdominales",
    equipamiento_requerido: "colchoneta",
    nivel_dificultad: "principiante",
    ruta_animacion: "https://cdn.jsdelivr.net/gh/fapcod/sudofit-assets@main/webp/1008.webp",
  },
];

describe("motor-rutinas (RF-02)", () => {
  it("sustituye pesas y barras cuando el usuario solo tiene silla en casa", () => {
    const plan = generarPlanSemanalAdaptativo({
      catalogo: MOCK_CATALOGO,
      equipamiento_usuario: ["silla"],
      dias_entrenamiento_semana: 3,
      nivel_experiencia: "principiante",
    });

    expect(plan).toHaveLength(3);
    const idsElegidos = plan.flatMap((d) => d.ejercicios.map((e) => e.ejercicio_id));
    expect(idsElegidos).not.toContain("ej-press-barra");
    expect(idsElegidos).not.toContain("ej-dominada");
    expect(idsElegidos).toContain("ej-flexion");
    expect(idsElegidos).toContain("ej-remo-silla");
  });

  it("incluye dias de descanso activo para principiante con 6 dias", () => {
    const plan = generarPlanSemanalAdaptativo({
      catalogo: MOCK_CATALOGO,
      equipamiento_usuario: ["silla", "barra_dominadas"],
      dias_entrenamiento_semana: 6,
      nivel_experiencia: "principiante",
    });

    expect(plan).toHaveLength(6);
    const descansos = plan.filter((d) => d.es_descanso_activo);
    expect(descansos.length).toBeGreaterThanOrEqual(1);
    expect(descansos[0].recomendacion_recuperacion).toContain("masaje");
  });

  it("sugiere sobrecarga progresiva al completar todas las series en repeticiones maximas", () => {
    const evalOk = evaluarSobrecargaProgresiva({
      series_objetivo: 3,
      repeticiones_max: 12,
      series_registradas: [
        { numero_serie: 1, peso_usado_kg: 14, repeticiones_completadas: 12 },
        { numero_serie: 2, peso_usado_kg: 14, repeticiones_completadas: 12 },
        { numero_serie: 3, peso_usado_kg: 14, repeticiones_completadas: 13 },
      ],
    });

    expect(evalOk.listo_para_progresar).toBe(true);
    expect(evalOk.peso_proximo_sugerido_kg).toBe(15.25);
  });

  it("genera calentamiento articular adaptado a tren superior e inferior", () => {
    const pasos = generarCalentamientoParaRutina([
      "pecho",
      "espalda",
      "piernas",
    ]);
    expect(pasos.length).toBe(4);
    expect(pasos[0].titulo.toLowerCase()).toContain("cuello");
    expect(pasos.some((p) => p.titulo.toLowerCase().includes("hombro"))).toBe(true);
    expect(pasos.some((p) => p.titulo.toLowerCase().includes("cadera"))).toBe(true);
  });

  it("adapta division, molestias articulares, limite de minutos y menores de 18", () => {
    const catalogoExtendido: EjercicioCatalogoMin[] = [
      ...MOCK_CATALOGO,
      {
        id: "ej-peso-muerto",
        codigo_dataset: "1009",
        nombre: "Peso Muerto Rumano con Barra",
        grupo_muscular: "piernas",
        musculo_objetivo: "isquios",
        equipamiento_requerido: "barra_recta",
        nivel_dificultad: "intermedio",
        ruta_animacion: "https://cdn.jsdelivr.net/gh/fapcod/sudofit-assets@main/webp/1009.webp",
      },
      {
        id: "ej-puente-gluteo",
        codigo_dataset: "1010",
        nombre: "Puente de Gluteo en Suelo",
        grupo_muscular: "piernas",
        musculo_objetivo: "gluteos",
        equipamiento_requerido: "colchoneta",
        nivel_dificultad: "principiante",
        ruta_animacion: "https://cdn.jsdelivr.net/gh/fapcod/sudofit-assets@main/webp/1010.webp",
      },
    ];

    const resumen = generarResumenPlanAdaptativo({
      catalogo: catalogoExtendido,
      equipamiento_usuario: ["barra_recta", "silla", "mancuernas_regulables"],
      dias_entrenamiento_semana: 4,
      nivel_experiencia: "principiante",
      edad: 17,
      objetivo_entrenamiento: "ganar_fuerza",
      minutos_por_sesion: 30,
      molestias_zonas: ["zona_lumbar"],
      division_preferida: "torso_pierna",
      musculos_prioritarios: ["espalda"],
      lugar_entrenamiento: "casa",
    });

    expect(resumen.division_aplicada).toBe("torso_pierna");
    expect(resumen.dias).toHaveLength(4);
    expect(resumen.explicaciones_adaptacion.some((e) => e.includes("zona lumbar"))).toBe(true);
    expect(resumen.explicaciones_adaptacion.some((e) => e.includes("18 anos"))).toBe(true);
    // Menor de 18 nunca recibe series de < 6 reps
    const todosEj = resumen.dias.flatMap((d) => d.ejercicios);
    expect(todosEj.every((e) => e.repeticiones_min >= 6)).toBe(true);
    // Con molestia lumbar se prioriza variante segura sobre peso muerto
    expect(todosEj.some((e) => e.ejercicio_id === "ej-peso-muerto")).toBe(false);
  });

  it("excluye estrictamente ejercicios que requieren banco cuando solo hay mancuernas, colchoneta y soportes", () => {
    const catalogoBancoVsSuelo: EjercicioCatalogoMin[] = [
      ...MOCK_CATALOGO,
      {
        id: "ej-press-banca-manc",
        codigo_dataset: "0289",
        nombre: "Press de Banca con Mancuernas",
        grupo_muscular: "pecho",
        musculo_objetivo: "pectorales",
        equipamiento_requerido: "mancuernas_regulables",
        nivel_dificultad: "principiante",
        ruta_animacion: "https://cdn.jsdelivr.net/gh/fapcod/sudofit-assets@main/webp/0289.webp",
        instrucciones_tecnica: [
          "Tumbate boca arriba en un banco con una mancuerna en cada mano.",
        ],
      },
      {
        id: "ej-press-suelo-manc",
        codigo_dataset: "9901",
        nombre: "Press de Pecho en el Suelo con Mancuernas (Floor Press)",
        grupo_muscular: "pecho",
        musculo_objetivo: "pectorales",
        equipamiento_requerido: "mancuernas_regulables",
        nivel_dificultad: "principiante",
        ruta_animacion: "https://cdn.jsdelivr.net/gh/fapcod/sudofit-assets@main/webp/0340.webp",
        instrucciones_tecnica: [
          "Tumbate boca arriba sobre una colchoneta en el suelo con las rodillas flexionadas.",
        ],
      },
      {
        id: "ej-flexiones-suelo",
        codigo_dataset: "0258",
        nombre: "Flexiones en Reloj",
        grupo_muscular: "pecho",
        musculo_objetivo: "pectorales",
        equipamiento_requerido: "colchoneta",
        nivel_dificultad: "principiante",
        ruta_animacion: "https://cdn.jsdelivr.net/gh/fapcod/sudofit-assets@main/webp/0258.webp",
      },
      {
        id: "ej-remo-casa",
        codigo_dataset: "0293",
        nombre: "Remo Inclinado con Mancuernas",
        grupo_muscular: "espalda",
        musculo_objetivo: "espalda alta",
        equipamiento_requerido: "mancuernas_regulables",
        nivel_dificultad: "principiante",
        ruta_animacion: "https://cdn.jsdelivr.net/gh/fapcod/sudofit-assets@main/webp/0293.webp",
      },
    ];

    const plan = generarPlanSemanalAdaptativo({
      catalogo: catalogoBancoVsSuelo,
      equipamiento_usuario: [
        "mancuernas_regulables",
        "colchoneta",
        "soportes_flexiones",
        "barra_conectora",
      ],
      dias_entrenamiento_semana: 4,
      nivel_experiencia: "principiante",
      lugar_entrenamiento: "casa",
    });

    const idsElegidos = plan.flatMap((d) =>
      d.ejercicios.map((e) => e.ejercicio_id),
    );
    expect(idsElegidos).not.toContain("ej-press-banca-manc");
    expect(idsElegidos).toContain("ej-press-suelo-manc");
    expect(idsElegidos).toContain("ej-remo-casa");
  });
});
