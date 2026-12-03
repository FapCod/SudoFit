import { describe, expect, it } from "vitest";
import {
  alarmaCorrespondeAHora,
  CATALOGO_SONIDOS_ALARMA,
  obtenerSonidoParaAlarma,
} from "@/lib/alarmas/motor-alarmas-pwa";

describe("motor-alarmas-pwa (RF-06)", () => {
  const alarmaBase = {
    id: "al-1",
    etiqueta: "Pararse 5 min y tomar agua",
    hora_alarma: "10:00:00",
    dias_semana: [1, 2, 3, 4, 5],
    sonido_activo: true,
    activa: true,
  };

  it("dispara cuando coincide dia laboral y hora exacta", () => {
    // 2026-12-02 es miercoles (dia 3)
    const miercoles10am = new Date(2026, 11, 2, 10, 0, 12);
    expect(alarmaCorrespondeAHora(alarmaBase, miercoles10am)).toBe(true);
  });

  it("no dispara en fin de semana ni fuera de hora ni silenciada", () => {
    const domingo10am = new Date(2026, 11, 6, 10, 0, 0);
    const miercoles11am = new Date(2026, 11, 2, 11, 0, 0);
    expect(alarmaCorrespondeAHora(alarmaBase, domingo10am)).toBe(false);
    expect(alarmaCorrespondeAHora(alarmaBase, miercoles11am)).toBe(false);
    expect(
      alarmaCorrespondeAHora(
        { ...alarmaBase, activa: false },
        new Date(2026, 11, 2, 10, 0, 0),
      ),
    ).toBe(false);
  });

  it("expone multiples sonidos seleccionables y valor por defecto seguro", () => {
    expect(CATALOGO_SONIDOS_ALARMA.length).toBeGreaterThanOrEqual(6);
    const ids = new Set(CATALOGO_SONIDOS_ALARMA.map((s) => s.id));
    expect(ids.size).toBe(CATALOGO_SONIDOS_ALARMA.length);
    expect(obtenerSonidoParaAlarma("al-1")).toBe("campana_suave");
  });
});
