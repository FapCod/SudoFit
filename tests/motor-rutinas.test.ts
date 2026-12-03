import { describe, expect, it } from "vitest";
import {
  evaluarSobrecargaProgresiva,
  generarPlanSemanalAdaptativo,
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
    expect(pasos[0].titulo).toContain("Cervical");
    expect(pasos.some((p) => p.titulo.includes("Hombro"))).toBe(true);
    expect(pasos.some((p) => p.titulo.includes("Cadera"))).toBe(true);
  });
});
