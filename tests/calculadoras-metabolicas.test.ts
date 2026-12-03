import { describe, expect, it } from "vitest";
import { calcularPlanMetabolico } from "@/lib/domain/calculadoras-metabolicas";

describe("calcularPlanMetabolico (RF-01)", () => {
  it("aplica factor sedentario remoto 1.35, deficit -550 y proteina 2.1g sobre peso objetivo", () => {
    const plan = calcularPlanMetabolico({
      edad: 27,
      sexo: "masculino",
      estatura_cm: 173,
      peso_actual_kg: 98,
      peso_objetivo_kg: 80,
      nivel_experiencia: "principiante",
      dias_entrenamiento_semana: 4,
    });

    // TMB = 10*98 + 6.25*173 - 5*27 + 5 = 1931; TDEE = 1931*1.35 = 2607; Meta = 2057 kcal
    expect(plan.tmb_kcal).toBe(1931);
    expect(plan.factor_actividad).toBe(1.35);
    expect(plan.tdee_estimado_kcal).toBe(2607);
    expect(plan.deficit_aplicado_kcal).toBe(550);
    expect(plan.meta_calorias_diarias).toBe(2057);
    expect(plan.meta_proteina_gramos).toBe(168); // 80 * 2.1
    expect(plan.meta_agua_ml).toBeGreaterThanOrEqual(2500);
    expect(plan.meta_agua_ml).toBeLessThanOrEqual(3500);
    expect(plan.advertencia_principiante).toBeNull();
  });

  it("respeta el piso minimo seguro de 1,600 kcal cuando el TDEE menos 550 cae por debajo", () => {
    const planPiso = calcularPlanMetabolico({
      edad: 35,
      sexo: "femenino",
      estatura_cm: 158,
      peso_actual_kg: 62,
      peso_objetivo_kg: 54,
      nivel_experiencia: "principiante",
      dias_entrenamiento_semana: 3,
    });

    expect(planPiso.meta_calorias_diarias).toBe(1600);
  });

  it("emite advertencia preventiva cuando principiante elige 6 o 7 dias", () => {
    const plan6 = calcularPlanMetabolico({
      edad: 29,
      sexo: "femenino",
      estatura_cm: 165,
      peso_actual_kg: 76,
      peso_objetivo_kg: 65,
      nivel_experiencia: "principiante",
      dias_entrenamiento_semana: 6,
    });

    expect(plan6.advertencia_principiante).toContain("3 o 4 dias");
  });

  it("calcula macros completos y responde a actividad diaria y ritmo de objetivo", () => {
    const recomposicionBaja = calcularPlanMetabolico({
      edad: 27,
      sexo: "masculino",
      estatura_cm: 173,
      peso_actual_kg: 98,
      peso_objetivo_kg: 80,
      nivel_experiencia: "principiante",
      dias_entrenamiento_semana: 4,
      actividad_diaria: "baja",
      ritmo_objetivo: "recomposicion",
    });

    const volumenAlta = calcularPlanMetabolico({
      edad: 27,
      sexo: "masculino",
      estatura_cm: 173,
      peso_actual_kg: 98,
      peso_objetivo_kg: 80,
      nivel_experiencia: "principiante",
      dias_entrenamiento_semana: 4,
      actividad_diaria: "alta",
      ritmo_objetivo: "ganar_musculo",
    });

    expect(recomposicionBaja.meta_calorias_diarias).toBe(2057);
    expect(recomposicionBaja.meta_carbohidratos_gramos).toBeGreaterThanOrEqual(50);
    expect(recomposicionBaja.meta_grasas_gramos).toBeGreaterThanOrEqual(40);
    expect(recomposicionBaja.meta_pasos_diarios).toBe(7500);
    expect(volumenAlta.meta_calorias_diarias).toBeGreaterThan(
      recomposicionBaja.meta_calorias_diarias,
    );
    expect(volumenAlta.meta_pasos_diarios).toBe(11000);
  });
});
