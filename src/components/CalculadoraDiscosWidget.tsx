"use client";

import { useMemo, useState } from "react";
import { Calculator, Plus, Save, Trash2 } from "lucide-react";
import {
  calcularCargaDiscos,
  type TipoEquipoDiscos,
} from "@/lib/domain/calculadora-discos";
import type { InventarioDiscos } from "@/types/database";

interface Props {
  inventarioInicial: InventarioDiscos;
  pesoSugeridoInicial?: number;
  onInventarioGuardado?: (inv: InventarioDiscos) => void;
}

const COLOR_DISCO = (peso: number) => {
  if (peso >= 10) return "bg-rose-500 text-zinc-950";
  if (peso >= 5) return "bg-sky-400 text-zinc-950";
  if (peso >= 2.5) return "bg-emerald-400 text-zinc-950";
  if (peso >= 1.5) return "bg-amber-400 text-zinc-950";
  return "bg-zinc-300 text-zinc-950";
};

function normalizarInv(inv: InventarioDiscos): string {
  return JSON.stringify({
    barra_corta_kg: inv.barra_corta_kg ?? 1.5,
    barra_recta_kg: inv.barra_recta_kg ?? 8,
    barra_conectora_kg: inv.barra_conectora_kg ?? 2.5,
    discos: [...inv.discos].sort((a, b) => b.peso_kg - a.peso_kg),
  });
}

export function CalculadoraDiscosWidget({
  inventarioInicial,
  pesoSugeridoInicial = 14,
  onInventarioGuardado,
}: Props) {
  const inicialNormalizado: InventarioDiscos = {
    barra_corta_kg: inventarioInicial.barra_corta_kg ?? 1.5,
    barra_recta_kg: inventarioInicial.barra_recta_kg ?? 8,
    barra_conectora_kg: inventarioInicial.barra_conectora_kg ?? 2.5,
    discos:
      inventarioInicial.discos && inventarioInicial.discos.length > 0
        ? inventarioInicial.discos
        : [
            { peso_kg: 2.5, cantidad: 4 },
            { peso_kg: 2, cantidad: 4 },
            { peso_kg: 1.5, cantidad: 4 },
            { peso_kg: 1.25, cantidad: 4 },
          ],
  };

  const [inventario, setInventario] =
    useState<InventarioDiscos>(inicialNormalizado);
  const [snapshotGuardado, setSnapshotGuardado] = useState(() =>
    normalizarInv(inicialNormalizado),
  );

  const [tipoEquipo, setTipoEquipo] = useState<TipoEquipoDiscos>("mancuerna");
  const [pesoObjetivoStr, setPesoObjetivoStr] = useState(
    String(pesoSugeridoInicial),
  );
  const [editandoInventario, setEditandoInventario] = useState(false);
  const [nuevoPesoDisco, setNuevoPesoDisco] = useState("5");
  const [nuevaCantidadDisco, setNuevaCantidadDisco] = useState("2");
  const [guardando, setGuardando] = useState(false);
  const [estadoMsg, setEstadoMsg] = useState<string | null>(null);

  const pesoObjetivoValido =
    pesoObjetivoStr.trim() !== "" &&
    Number.isFinite(Number(pesoObjetivoStr)) &&
    Number(pesoObjetivoStr) >= 1 &&
    Number(pesoObjetivoStr) <= 300;

  const resultado = useMemo(() => {
    if (!pesoObjetivoValido) return null;
    return calcularCargaDiscos({
      tipo_equipo: tipoEquipo,
      peso_objetivo_kg: Number(pesoObjetivoStr),
      inventario,
    });
  }, [inventario, pesoObjetivoStr, pesoObjetivoValido, tipoEquipo]);

  const nuevoDiscoValido =
    nuevoPesoDisco.trim() !== "" &&
    nuevaCantidadDisco.trim() !== "" &&
    Number(nuevoPesoDisco) > 0 &&
    Number.isInteger(Number(nuevaCantidadDisco)) &&
    Number(nuevaCantidadDisco) >= 2;

  const hayCambiosInventario =
    normalizarInv(inventario) !== snapshotGuardado;

  const agregarDisco = () => {
    if (!nuevoDiscoValido) return;
    const pesoNum = Number(nuevoPesoDisco);
    const cantNum = Number(nuevaCantidadDisco);
    setInventario((prev) => {
      const idx = prev.discos.findIndex((d) => d.peso_kg === pesoNum);
      const next = [...prev.discos];
      if (idx >= 0) {
        next[idx] = {
          peso_kg: pesoNum,
          cantidad: next[idx].cantidad + cantNum,
        };
      } else {
        next.push({
          peso_kg: pesoNum,
          cantidad: cantNum,
        });
      }
      return { ...prev, discos: next.sort((a, b) => b.peso_kg - a.peso_kg) };
    });
  };

  const guardarInventario = async () => {
    if (!hayCambiosInventario) return;
    setGuardando(true);
    setEstadoMsg(null);
    try {
      const res = await fetch("/api/private/discos/calcular", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(inventario),
      });
      if (res.ok) {
        setSnapshotGuardado(normalizarInv(inventario));
        setEstadoMsg("Inventario de discos guardado en tu perfil.");
        setEditandoInventario(false);
        onInventarioGuardado?.(inventario);
      } else {
        setEstadoMsg("No se pudo guardar el inventario.");
      }
    } finally {
      setGuardando(false);
    }
  };

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-emerald-400">
          <Calculator className="h-5 w-5" />
          <h2 className="text-base font-bold text-zinc-50">
            Calculadora Dinamica de Discos
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setEditandoInventario((v) => !v)}
          className="min-h-[40px] rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-xs font-medium text-zinc-300 hover:bg-zinc-800"
        >
          {editandoInventario
            ? "Ocultar mi inventario"
            : "Configurar mis discos y barras"}
        </button>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs text-zinc-400">Equipo</label>
          <select
            value={tipoEquipo}
            onChange={(e) => setTipoEquipo(e.target.value as TipoEquipoDiscos)}
            className="min-h-[46px] w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-sm text-zinc-100"
          >
            <option value="mancuerna">
              Mancuerna ({inventario.barra_corta_kg ?? 1.5} kg)
            </option>
            <option value="barra_conectora">
              Barra conectora ({inventario.barra_conectora_kg ?? 2.5} kg)
            </option>
            <option value="barra_recta">
              Barra recta ({inventario.barra_recta_kg ?? 8} kg)
            </option>
          </select>
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs text-zinc-400">
            Peso total objetivo (kg)
          </label>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() =>
                setPesoObjetivoStr((v) =>
                  String(Math.max(2, (Number(v) || 2) - 1)),
                )
              }
              className="min-h-[46px] min-w-[46px] rounded-xl border border-zinc-700 bg-zinc-950 text-lg font-bold text-zinc-200 hover:bg-zinc-800"
            >
              -
            </button>
            <input
              type="number"
              step="0.5"
              min={1}
              max={300}
              value={pesoObjetivoStr}
              onChange={(e) => setPesoObjetivoStr(e.target.value)}
              placeholder="Ej. 14"
              className="min-h-[46px] flex-1 rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-center font-mono text-base font-bold text-zinc-100"
            />
            <button
              type="button"
              onClick={() =>
                setPesoObjetivoStr((v) =>
                  String(Math.min(300, (Number(v) || 0) + 1)),
                )
              }
              className="min-h-[46px] min-w-[46px] rounded-xl border border-zinc-700 bg-zinc-950 text-lg font-bold text-zinc-200 hover:bg-zinc-800"
            >
              +
            </button>
          </div>
        </div>
      </div>

      {/* Resultado visual por lado */}
      <div className="mt-4 rounded-xl border border-zinc-800 bg-zinc-950 p-4">
        {!resultado ? (
          <p className="text-sm text-amber-300">
            Ingresa un peso objetivo valido (entre 1 y 300 kg) para calcular los
            discos.
          </p>
        ) : (
          <>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-sm text-zinc-300">
                Carga lograda:{" "}
                <strong className="text-xl text-emerald-400">
                  {resultado.peso_logrado_kg} kg
                </strong>{" "}
                <span className="text-xs text-zinc-500">
                  (Barra {resultado.peso_barra_usado_kg} kg +{" "}
                  {resultado.peso_por_lado_logrado_kg} kg por lado)
                </span>
              </p>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  resultado.es_exacto
                    ? "bg-emerald-500/15 text-emerald-300"
                    : "bg-amber-500/15 text-amber-300"
                }`}
              >
                {resultado.es_exacto
                  ? "Coincidencia exacta"
                  : `Diferencia ${resultado.diferencia_kg} kg`}
              </span>
            </div>

            <div className="mt-3">
              <p className="text-xs font-medium text-zinc-400">
                Colocar en CADA lado:
              </p>
              {resultado.discos_por_lado.length === 0 ? (
                <p className="mt-1 text-sm text-zinc-400">
                  Solo la barra/mango sin discos adicionales.
                </p>
              ) : (
                <div className="mt-2 flex flex-wrap gap-2">
                  {resultado.discos_por_lado.map((d) => (
                    <div
                      key={d.peso_kg}
                      className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold ${COLOR_DISCO(d.peso_kg)}`}
                    >
                      <span>{d.cantidad}x</span>
                      <span>{d.peso_kg} kg</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {resultado.advertencia && (
              <p className="mt-2 text-xs text-amber-300">
                {resultado.advertencia}
              </p>
            )}
          </>
        )}
      </div>

      {/* Editor de inventario en casa */}
      {editandoInventario && (
        <div className="mt-4 space-y-4 rounded-xl border border-zinc-800 bg-zinc-950/90 p-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs text-zinc-400">
                Barra mancuerna (kg)
              </label>
              <input
                type="number"
                step="0.25"
                min={0}
                value={inventario.barra_corta_kg ?? 1.5}
                onChange={(e) =>
                  setInventario((p) => ({
                    ...p,
                    barra_corta_kg: Math.max(0, Number(e.target.value) || 0),
                  }))
                }
                className="min-h-[42px] w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">
                Barra conectora (kg)
              </label>
              <input
                type="number"
                step="0.25"
                min={0}
                value={inventario.barra_conectora_kg ?? 2.5}
                onChange={(e) =>
                  setInventario((p) => ({
                    ...p,
                    barra_conectora_kg: Math.max(
                      0,
                      Number(e.target.value) || 0,
                    ),
                  }))
                }
                className="min-h-[42px] w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">
                Barra recta (kg)
              </label>
              <input
                type="number"
                step="0.5"
                min={0}
                value={inventario.barra_recta_kg ?? 8}
                onChange={(e) =>
                  setInventario((p) => ({
                    ...p,
                    barra_recta_kg: Math.max(0, Number(e.target.value) || 0),
                  }))
                }
                className="min-h-[42px] w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 text-sm"
              />
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-zinc-400">
              Discos totales disponibles en casa:
            </p>
            <div className="flex flex-wrap gap-2">
              {inventario.discos.map((d) => (
                <div
                  key={d.peso_kg}
                  className="flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs"
                >
                  <span className="font-semibold text-zinc-100">
                    {d.peso_kg} kg
                  </span>
                  <span className="text-zinc-400">x{d.cantidad}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setInventario((p) => ({
                        ...p,
                        discos: p.discos.filter((x) => x.peso_kg !== d.peso_kg),
                      }))
                    }
                    className="text-rose-400 hover:text-rose-300"
                    aria-label={`Quitar discos de ${d.peso_kg} kg`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-end gap-2 pt-2">
              <div>
                <label className="mb-1 block text-[11px] text-zinc-400">
                  Peso disco (kg)
                </label>
                <input
                  type="number"
                  step="0.25"
                  min={0.25}
                  value={nuevoPesoDisco}
                  onChange={(e) => setNuevoPesoDisco(e.target.value)}
                  className="min-h-[42px] w-24 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-zinc-400">
                  Cantidad total
                </label>
                <input
                  type="number"
                  min={2}
                  step={2}
                  value={nuevaCantidadDisco}
                  onChange={(e) => setNuevaCantidadDisco(e.target.value)}
                  className="min-h-[42px] w-24 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 text-sm"
                />
              </div>
              <button
                type="button"
                disabled={!nuevoDiscoValido}
                onClick={agregarDisco}
                className="flex min-h-[42px] items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 px-3 text-xs font-semibold text-zinc-100 hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Plus className="h-4 w-4" />
                Agregar discos
              </button>
              <button
                type="button"
                onClick={() => void guardarInventario()}
                disabled={guardando || !hayCambiosInventario}
                className="ml-auto flex min-h-[42px] items-center gap-1.5 rounded-lg bg-emerald-500 px-4 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Save className="h-4 w-4" />
                {guardando
                  ? "Guardando..."
                  : hayCambiosInventario
                    ? "Guardar inventario"
                    : "Sin cambios"}
              </button>
            </div>
          </div>

          {estadoMsg && <p className="text-xs text-emerald-400">{estadoMsg}</p>}
        </div>
      )}
    </section>
  );
}
