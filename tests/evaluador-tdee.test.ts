import { describe, expect, it } from "vitest";
import {
  calcularTendenciaMovil7Dias,
  evaluarTdeeQuincenal,
} from "@/lib/domain/evaluador-tdee";

describe("evaluador-tdee y tendencia 7 dias (RF-05, RF-07)", () => {
  it("propone -100 kcal o +1500 pasos tras 14 dias con >=80% adherencia y <0.5kg perdidos", () => {
    const metricas = [
      { fecha_registro: "2026-11-01", peso_kg: 97.9 },
      { fecha_registro: "2026-11-04", peso_kg: 97.7 },
      { fecha_registro: "2026-11-08", peso_kg: 97.6 },
      { fecha_registro: "2026-11-12", peso_kg: 97.5 },
    ];

    const diarios = Array.from({ length: 13 }, (_, idx) => {
      const day = String(idx + 1).padStart(2, "0");
      return {
        fecha: `2026-11-${day}`,
        calorias_consumidas: 2150,
      };
    });

    const evalRes = evaluarTdeeQuincenal({
      fecha_referencia: "2026-11-14",
      fecha_creacion_perfil: "2026-10-31T10:00:00Z",
      ultima_evaluacion_fecha: null,
      calorias_actuales: 2200,
      pasos_actuales: 8000,
      piso_calorico_kcal: 1450,
      metricas,
      registros_diarios: diarios,
    });

    expect(evalRes.requiere_evaluacion).toBe(true);
    expect(evalRes.debe_proponer_ajuste).toBe(true);
    expect(evalRes.adherencia_porcentaje).toBeGreaterThanOrEqual(80);
    expect(evalRes.calorias_sugeridas).toBe(2100);
    expect(evalRes.pasos_sugeridos).toBe(9500);
  });

  it("omite evaluacion antes de cumplir 14 dias", () => {
    const res = evaluarTdeeQuincenal({
      fecha_referencia: "2026-11-10",
      fecha_creacion_perfil: "2026-11-01T10:00:00Z",
      ultima_evaluacion_fecha: null,
      calorias_actuales: 2200,
      pasos_actuales: 8000,
      piso_calorico_kcal: 1450,
      metricas: [],
      registros_diarios: [],
    });

    expect(res.requiere_evaluacion).toBe(false);
    expect(res.motivo_omision).toContain("14 dias");
  });

  it("calcula media movil de 7 dias para peso y cintura", () => {
    const puntos = calcularTendenciaMovil7Dias([
      { fecha_registro: "2026-11-01", peso_kg: 98.0, cintura_cm: 102 },
      { fecha_registro: "2026-11-03", peso_kg: 97.4, cintura_cm: 101 },
      { fecha_registro: "2026-11-10", peso_kg: 96.6, cintura_cm: 100 },
    ]);

    expect(puntos).toHaveLength(3);
    expect(puntos[1].media_movil_7d_peso_kg).toBe(97.7);
    expect(puntos[2].media_movil_7d_peso_kg).toBe(96.6);
  });
});
