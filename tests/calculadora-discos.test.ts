import { describe, expect, it } from "vitest";
import { calcularCargaDiscos } from "@/lib/domain/calculadora-discos";

describe("calcularCargaDiscos (RF-03)", () => {
  const inventarioBase = {
    barra_corta_kg: 1.5,
    barra_recta_kg: 8,
    barra_conectora_kg: 2.5,
    discos: [
      { peso_kg: 2.5, cantidad: 4 },
      { peso_kg: 2, cantidad: 4 },
      { peso_kg: 1.5, cantidad: 4 },
      { peso_kg: 1.25, cantidad: 4 },
    ],
  };

  it("encuentra combinacion exacta simetrica en mancuerna", () => {
    // 1.5 kg barra + 2 * (2.5 + 2 + 1.5) = 13.5 kg exacto
    const res = calcularCargaDiscos({
      tipo_equipo: "mancuerna",
      peso_objetivo_kg: 13.5,
      inventario: inventarioBase,
    });

    expect(res.es_exacto).toBe(true);
    expect(res.peso_logrado_kg).toBe(13.5);
    expect(res.peso_por_lado_logrado_kg).toBe(6);
    expect(res.total_discos_usados).toBe(6);
  });

  it("supera algoritmo voraz usando busqueda exacta por pares", () => {
    // Inventario con 2.5, 2 y 1.25 (1 par cada uno): objetivo 8 kg con barra 1.5 => 3.25 kg/lado = 2 + 1.25
    const res = calcularCargaDiscos({
      tipo_equipo: "mancuerna",
      peso_objetivo_kg: 8,
      inventario: {
        barra_corta_kg: 1.5,
        discos: [
          { peso_kg: 2.5, cantidad: 2 },
          { peso_kg: 2, cantidad: 2 },
          { peso_kg: 1.25, cantidad: 2 },
        ],
      },
    });

    expect(res.es_exacto).toBe(true);
    expect(res.peso_logrado_kg).toBe(8);
    expect(res.discos_por_lado).toEqual([
      { peso_kg: 2, cantidad: 1 },
      { peso_kg: 1.25, cantidad: 1 },
    ]);
  });

  it("calcula aproximacion segura cuando objetivo no es exacto o es menor que la barra", () => {
    const res = calcularCargaDiscos({
      tipo_equipo: "barra_recta",
      peso_objetivo_kg: 6,
      inventario: inventarioBase,
    });

    expect(res.peso_logrado_kg).toBe(8);
    expect(res.discos_por_lado).toEqual([]);
    expect(res.advertencia).toContain("barra sola");
  });
});
