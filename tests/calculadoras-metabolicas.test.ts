import { describe, expect, it } from "vitest";
import { calcularPlanMetabolico } from "@/lib/domain/calculadoras-metabolicas";

describe("calcularPlanMetabolico (RF-01)", () => {
  it("calcula deficit moderado, proteina ajustada e hidratacion para perfil con sobrepeso", () => {
    const plan = calcularPlanMetabolico({
      edad: 32,
      sexo: "masculino",
      estatura_cm: 173,
      peso_actual_kg: 98,
      peso_objetivo_kg: 80,
      nivel_experiencia: "principiante",
      dias_entrenamiento_semana: 4,
    });

    expect(plan.deficit_aplicado_kcal).toBe(450);
    expect(plan.meta_calorias_diarias).toBe(plan.tdee_estimado_kcal - 450);
    expect(plan.meta_proteina_gramos).toBeGreaterThanOrEqual(140);
    expect(plan.meta_proteina_gramos).toBeLessThanOrEqual(180);
    expect(plan.meta_agua_ml).toBeGreaterThanOrEqual(2500);
    expect(plan.meta_agua_ml).toBeLessThanOrEqual(3500);
    expect(plan.advertencia_principiante).toBeNull();
    expect(plan.recomendaciones_recuperacion.length).toBeGreaterThanOrEqual(3);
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
});
