import type { DiscoInventario, InventarioDiscos } from "@/types/database";

export type TipoEquipoDiscos =
  | "mancuerna"
  | "barra_recta"
  | "barra_conectora";

export interface DiscoPorLado {
  peso_kg: number;
  cantidad: number;
}

export interface ResultadoCalculoDiscos {
  tipo_equipo: TipoEquipoDiscos;
  peso_objetivo_kg: number;
  peso_logrado_kg: number;
  diferencia_kg: number;
  es_exacto: boolean;
  peso_barra_usado_kg: number;
  peso_por_lado_objetivo_kg: number;
  peso_por_lado_logrado_kg: number;
  discos_por_lado: DiscoPorLado[];
  total_discos_usados: number;
  advertencia: string | null;
}

const PESO_BARRA_DEFECTO: Record<TipoEquipoDiscos, number> = {
  mancuerna: 1.5,
  barra_recta: 8,
  barra_conectora: 2.5,
};

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Resuelve de forma exacta (busqueda acotada por pares simetricos) la combinacion
 * optima de discos por lado para alcanzar o aproximar el peso objetivo.
 */
export function calcularCargaDiscos(params: {
  tipo_equipo: TipoEquipoDiscos;
  peso_objetivo_kg: number;
  inventario: InventarioDiscos;
  peso_barra_override_kg?: number;
}): ResultadoCalculoDiscos {
  const { tipo_equipo, peso_objetivo_kg, inventario, peso_barra_override_kg } =
    params;

  const pesoBarraDefault =
    tipo_equipo === "mancuerna"
      ? (inventario.barra_corta_kg ?? PESO_BARRA_DEFECTO.mancuerna)
      : tipo_equipo === "barra_recta"
        ? (inventario.barra_recta_kg ?? PESO_BARRA_DEFECTO.barra_recta)
        : (inventario.barra_conectora_kg ?? PESO_BARRA_DEFECTO.barra_conectora);

  const pesoBarra = round2(peso_barra_override_kg ?? pesoBarraDefault);

  if (peso_objetivo_kg <= pesoBarra) {
    const diff = round2(pesoBarra - peso_objetivo_kg);
    return {
      tipo_equipo,
      peso_objetivo_kg: round2(peso_objetivo_kg),
      peso_logrado_kg: pesoBarra,
      diferencia_kg: diff,
      es_exacto: Math.abs(diff) < 0.01,
      peso_barra_usado_kg: pesoBarra,
      peso_por_lado_objetivo_kg: 0,
      peso_por_lado_logrado_kg: 0,
      discos_por_lado: [],
      total_discos_usados: 0,
      advertencia:
        diff > 0.01
          ? `La barra sola ya pesa ${pesoBarra} kg, por encima del objetivo (${peso_objetivo_kg} kg).`
          : null,
    };
  }

  // Cada disco se monta en pares simetricos (1 por lado => 2 del inventario)
  const paresDisponibles = normalizePairs(inventario.discos);
  const objetivoPorLado = round2((peso_objetivo_kg - pesoBarra) / 2);

  // Convertimos a unidades enteras de 0.05 kg (50 gramos) para evitar errores de punto flotante
  const SCALE = 20;
  const targetUnits = Math.round(objetivoPorLado * SCALE);

  let bestDiff = Infinity;
  let bestCount = Infinity;
  let bestCounts: number[] = new Array(paresDisponibles.length).fill(0);
  let bestUnits = 0;

  const currentCounts = new Array(paresDisponibles.length).fill(0);
  const maxRemainingUnits = new Array(paresDisponibles.length + 1).fill(0);
  for (let i = paresDisponibles.length - 1; i >= 0; i--) {
    maxRemainingUnits[i] =
      maxRemainingUnits[i + 1] +
      Math.round(paresDisponibles[i].peso_kg * SCALE) *
        paresDisponibles[i].pares;
  }

  function search(idx: number, accUnits: number, plateCount: number) {
    const diff = Math.abs(targetUnits - accUnits);
    if (
      diff < bestDiff ||
      (diff === bestDiff && accUnits <= targetUnits && bestUnits > targetUnits) ||
      (diff === bestDiff &&
        (accUnits <= targetUnits) === (bestUnits <= targetUnits) &&
        plateCount < bestCount)
    ) {
      bestDiff = diff;
      bestCount = plateCount;
      bestUnits = accUnits;
      bestCounts = [...currentCounts];
    }

    if (bestDiff === 0 && plateCount >= bestCount) {
      return;
    }

    if (idx >= paresDisponibles.length) {
      return;
    }

    // Poda: si aun sumando todos los discos restantes quedamos peor que bestDiff y abajo del objetivo
    if (accUnits + maxRemainingUnits[idx] < targetUnits - bestDiff) {
      return;
    }

    const plate = paresDisponibles[idx];
    const unitWeight = Math.round(plate.peso_kg * SCALE);
    const maxUsable = Math.min(
      plate.pares,
      Math.floor((targetUnits + bestDiff - accUnits) / Math.max(1, unitWeight)) +
        1,
    );

    // Probar de mayor cantidad a menor para hallar rapido coincidencias con menos discos
    for (let qty = Math.max(0, Math.min(plate.pares, maxUsable)); qty >= 0; qty--) {
      const nextUnits = accUnits + qty * unitWeight;
      if (nextUnits - targetUnits > bestDiff) {
        continue;
      }
      currentCounts[idx] = qty;
      search(idx + 1, nextUnits, plateCount + qty);
    }
    currentCounts[idx] = 0;
  }

  search(0, 0, 0);

  const discosPorLado: DiscoPorLado[] = [];
  let pesoPorLadoLogrado = 0;
  let totalDiscosUsados = 0;

  for (let i = 0; i < paresDisponibles.length; i++) {
    const qty = bestCounts[i];
    if (qty > 0) {
      const pesoKg = paresDisponibles[i].peso_kg;
      discosPorLado.push({ peso_kg: pesoKg, cantidad: qty });
      pesoPorLadoLogrado = round2(pesoPorLadoLogrado + pesoKg * qty);
      totalDiscosUsados += qty * 2;
    }
  }

  const pesoLogrado = round2(pesoBarra + pesoPorLadoLogrado * 2);
  const diferencia = round2(Math.abs(peso_objetivo_kg - pesoLogrado));
  const esExacto = diferencia < 0.05;

  let advertencia: string | null = null;
  if (!esExacto) {
    advertencia = `Con tu inventario actual, la carga simetrica mas cercana es ${pesoLogrado} kg (diferencia de ${diferencia} kg).`;
  }

  return {
    tipo_equipo,
    peso_objetivo_kg: round2(peso_objetivo_kg),
    peso_logrado_kg: pesoLogrado,
    diferencia_kg: diferencia,
    es_exacto: esExacto,
    peso_barra_usado_kg: pesoBarra,
    peso_por_lado_objetivo_kg: objetivoPorLado,
    peso_por_lado_logrado_kg: pesoPorLadoLogrado,
    discos_por_lado: discosPorLado,
    total_discos_usados: totalDiscosUsados,
    advertencia,
  };
}

function normalizePairs(
  discos: DiscoInventario[],
): Array<{ peso_kg: number; pares: number }> {
  const aggregated = new Map<number, number>();
  for (const item of discos) {
    if (item.peso_kg <= 0 || item.cantidad < 2) continue;
    const key = round2(item.peso_kg);
    aggregated.set(key, (aggregated.get(key) ?? 0) + item.cantidad);
  }

  return Array.from(aggregated.entries())
    .map(([peso_kg, cantidadTotal]) => ({
      peso_kg,
      pares: Math.floor(cantidadTotal / 2),
    }))
    .filter((entry) => entry.pares > 0)
    .sort((a, b) => b.peso_kg - a.peso_kg);
}
