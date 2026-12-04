import { DIAS_SEMANA_OPCIONES } from "@/lib/domain/catalogos-onboarding";

export function obtenerIsoHoy(fecha = new Date()): number {
  const day = fecha.getDay();
  return day === 0 ? 7 : day;
}

export function normalizarDiasPreferidos(
  diasSemanaPreferidos?: number[] | null,
  diasPorSemana = 3,
): number[] {
  if (Array.isArray(diasSemanaPreferidos) && diasSemanaPreferidos.length > 0) {
    return [...diasSemanaPreferidos].sort((a, b) => a - b);
  }
  const cantidad = Math.max(1, Math.min(7, diasPorSemana || 3));
  return Array.from({ length: cantidad }, (_, idx) => idx + 1);
}

export interface AsignacionSemanal<T extends { numero_dia: number }> {
  rutinaHoy: T | null;
  rutinaProxima: T | null;
  etiquetasSemanaPorNumeroDia: Record<number, string[]>;
}

/**
 * Empareja los días elegidos de la semana (1=Lunes..7=Domingo) con las rutinas
 * generadas, de modo idéntico entre el tablero "Hoy" y la pestaña "Mi rutina".
 */
export function resolverAsignacionSemanalRutinas<
  T extends { numero_dia: number; es_descanso_activo?: boolean },
>(
  rutinas: T[],
  diasPreferidos: number[],
  isoHoy = obtenerIsoHoy(),
): AsignacionSemanal<T> {
  if (rutinas.length === 0) {
    return {
      rutinaHoy: null,
      rutinaProxima: null,
      etiquetasSemanaPorNumeroDia: {},
    };
  }

  const ordenadas = [...rutinas].sort((a, b) => a.numero_dia - b.numero_dia);
  const etiquetasSemanaPorNumeroDia: Record<number, string[]> = {};

  diasPreferidos.forEach((isoDia, idx) => {
    const rutina = ordenadas[idx % ordenadas.length];
    const meta = DIAS_SEMANA_OPCIONES.find((d) => d.numero === isoDia);
    if (!rutina || !meta) return;
    const etiqueta = isoDia === isoHoy ? `${meta.nombre} (Hoy)` : meta.nombre;
    etiquetasSemanaPorNumeroDia[rutina.numero_dia] = [
      ...(etiquetasSemanaPorNumeroDia[rutina.numero_dia] ?? []),
      etiqueta,
    ];
  });

  const idxHoy = diasPreferidos.indexOf(isoHoy);
  const rutinaHoy =
    idxHoy !== -1 ? (ordenadas[idxHoy % ordenadas.length] ?? null) : null;

  let rutinaProxima = rutinaHoy;
  if (!rutinaProxima && diasPreferidos.length > 0) {
    const idxSiguiente = diasPreferidos.findIndex((d) => d > isoHoy);
    const idxElegido = idxSiguiente !== -1 ? idxSiguiente : 0;
    rutinaProxima = ordenadas[idxElegido % ordenadas.length] ?? ordenadas[0];
  }

  return {
    rutinaHoy,
    rutinaProxima: rutinaProxima ?? ordenadas[0] ?? null,
    etiquetasSemanaPorNumeroDia,
  };
}

/**
 * Reordena las rutinas en círculo empezando por el día prioritario (hoy o próximo),
 * manteniendo la secuencia natural de la semana (p. ej. Día 3, Día 4, Día 1, Día 2).
 */
export function ordenarRutinasDesdeDia<T extends { numero_dia: number }>(
  rutinas: T[],
  numeroDiaPrioritario?: number | null,
): T[] {
  const ordenadas = [...rutinas].sort((a, b) => a.numero_dia - b.numero_dia);
  if (!numeroDiaPrioritario || ordenadas.length <= 1) return ordenadas;
  const idxInicio = ordenadas.findIndex(
    (r) => r.numero_dia === numeroDiaPrioritario,
  );
  if (idxInicio <= 0) return ordenadas;
  return [...ordenadas.slice(idxInicio), ...ordenadas.slice(0, idxInicio)];
}
