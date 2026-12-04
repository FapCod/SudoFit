import { describe, expect, it } from "vitest";
import { simplificarTerminoTecnico } from "../src/lib/domain/lenguaje-claro";
import {
  normalizarDiasPreferidos,
  ordenarRutinasDesdeDia,
  resolverAsignacionSemanalRutinas,
} from "../src/lib/domain/rutina-hoy";

describe("rutina-hoy", () => {
  const rutinasBase = [
    { numero_dia: 1, titulo: "TORSO A" },
    { numero_dia: 2, titulo: "PIERNA A" },
    { numero_dia: 3, titulo: "TORSO B" },
    { numero_dia: 4, titulo: "PIERNA B" },
  ];

  it("empareja exactamente el día que toca hoy según días preferidos", () => {
    const diasPreferidos = normalizarDiasPreferidos([1, 2, 4, 5], 4);
    // Jueves = ISO 4 -> índice 2 en [1, 2, 4, 5] -> Día 3 (TORSO B)
    const asignacion = resolverAsignacionSemanalRutinas(
      rutinasBase,
      diasPreferidos,
      4,
    );

    expect(asignacion.rutinaHoy?.numero_dia).toBe(3);
    expect(asignacion.rutinaProxima?.numero_dia).toBe(3);
    expect(asignacion.etiquetasSemanaPorNumeroDia[3]).toEqual(["Jueves (Hoy)"]);
    expect(asignacion.etiquetasSemanaPorNumeroDia[1]).toEqual(["Lunes"]);
  });

  it("reordena la lista en círculo comenzando por el día que toca hoy", () => {
    const ordenadas = ordenarRutinasDesdeDia(rutinasBase, 3);
    expect(ordenadas.map((r) => r.numero_dia)).toEqual([3, 4, 1, 2]);
  });
});

describe("lenguaje-claro", () => {
  it("traduce términos anatómicos o técnicos a español cotidiano", () => {
    expect(
      simplificarTerminoTecnico(
        "Mantener escápulas apoyadas y lumbares estables.",
      ),
    ).toBe(
      "Mantener omóplatos (parte alta de la espalda) apoyados y espalda baja estables.",
    );

    expect(
      simplificarTerminoTecnico("Controla la fase excéntrica y deja 2 en recámara."),
    ).toBe("Controla la bajada controlada y deja 2 de reserva.");

    expect(
      simplificarTerminoTecnico("Movilidad cervical y columna torácica."),
    ).toBe("Movilidad cuello y espalda media y alta.");
  });
});
