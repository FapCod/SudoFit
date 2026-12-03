"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Pencil } from "lucide-react";

interface SelectorRuletaEdadProps {
  edad: number;
  onChange: (edad: number) => void;
}

export function SelectorRuletaEdad({
  edad,
  onChange,
}: SelectorRuletaEdadProps) {
  const [editandoManual, setEditandoManual] = useState(false);

  const ajustar = (delta: number) => {
    const siguiente = Math.min(110, Math.max(14, edad + delta));
    onChange(siguiente);
  };

  const offsets = [-2, -1, 0, 1, 2];

  return (
    <div className="flex flex-col items-center space-y-4 py-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => ajustar(-1)}
          aria-label="Restar un ano"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-zinc-800 bg-zinc-900 text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-800"
        >
          <ChevronUp className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => ajustar(1)}
          aria-label="Sumar un ano"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-zinc-800 bg-zinc-900 text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-800"
        >
          <ChevronDown className="h-5 w-5" />
        </button>
      </div>

      <div className="relative w-full max-w-xs space-y-1.5 py-2">
        {offsets.map((offset) => {
          const val = edad + offset;
          if (val < 14 || val > 110) {
            return <div key={offset} className="h-11" />;
          }
          const esCentro = offset === 0;
          const esCercano = Math.abs(offset) === 1;

          if (esCentro) {
            return (
              <div
                key={offset}
                className="flex h-16 items-center justify-center gap-3 rounded-2xl border border-emerald-500/40 bg-zinc-900/90 px-4 shadow-sm"
              >
                {editandoManual ? (
                  <input
                    type="number"
                    min={14}
                    max={110}
                    autoFocus
                    value={edad}
                    onBlur={() => setEditandoManual(false)}
                    onChange={(e) => {
                      const n = Number.parseInt(e.target.value, 10);
                      if (!Number.isNaN(n)) {
                        onChange(Math.min(110, Math.max(14, n)));
                      }
                    }}
                    className="w-24 rounded-xl border border-emerald-500 bg-zinc-950 px-2 py-1 text-center text-3xl font-black text-zinc-50 outline-none"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setEditandoManual(true)}
                    className="flex items-center gap-2 text-4xl font-black tracking-tight text-zinc-50"
                  >
                    <span>{val}</span>
                    <span className="text-xs font-semibold tracking-wider text-zinc-400 uppercase">
                      Años
                    </span>
                  </button>
                )}
              </div>
            );
          }

          return (
            <button
              key={offset}
              type="button"
              onClick={() => onChange(val)}
              className={`flex h-11 w-full items-center justify-center font-extrabold transition ${
                esCercano
                  ? "text-2xl text-zinc-400 hover:text-zinc-200"
                  : "text-xl text-zinc-700 hover:text-zinc-500"
              }`}
            >
              {val}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => setEditandoManual((v) => !v)}
        className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase hover:text-emerald-400"
      >
        <Pencil className="h-3 w-3" />
        Tocar para escribir
      </button>
    </div>
  );
}

interface ReglaDeslizableProps {
  valor: number;
  min: number;
  max: number;
  step?: number;
  unidad: string;
  etiquetaMostrar?: string;
  marcasGuia?: number[];
  onChange: (valor: number) => void;
}

export function ReglaDeslizable({
  valor,
  min,
  max,
  step = 1,
  unidad,
  etiquetaMostrar,
  marcasGuia,
  onChange,
}: ReglaDeslizableProps) {
  const [editando, setEditando] = useState(false);

  const ticks = Array.from({ length: 21 }, (_, idx) => {
    const offset = idx - 10;
    return Math.round((valor + offset * step) * 10) / 10;
  });

  const marcas =
    marcasGuia ??
    [
      min,
      Math.round((min + max) / 4),
      Math.round((min + max) / 2),
      Math.round(((min + max) * 3) / 4),
      max,
    ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col items-center">
        {editando ? (
          <div className="flex items-baseline gap-2">
            <input
              type="number"
              min={min}
              max={max}
              step={step}
              autoFocus
              value={valor}
              onBlur={() => setEditando(false)}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (Number.isFinite(n)) {
                  onChange(Math.min(max, Math.max(min, n)));
                }
              }}
              className="w-32 rounded-2xl border border-emerald-500 bg-zinc-950 px-3 py-2 text-center text-4xl font-black text-zinc-50 outline-none"
            />
            <span className="text-sm font-bold text-zinc-400 uppercase">
              {unidad}
            </span>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setEditando(true)}
            className="group flex flex-col items-center"
          >
            <div className="flex items-baseline gap-2">
              <span className="text-5xl font-black tracking-tight text-zinc-50 sm:text-6xl">
                {etiquetaMostrar ?? valor}
              </span>
              <span className="text-sm font-bold text-zinc-400 uppercase">
                {unidad}
              </span>
            </div>
            <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold tracking-wider text-zinc-500 uppercase group-hover:text-emerald-400">
              <Pencil className="h-3 w-3" />
              Tocar para escribir
            </span>
          </button>
        )}
      </div>

      {/* Regla visual de ticks centrada en el valor actual */}
      <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/60 px-3 py-4">
        <div className="mb-2 flex h-12 items-end justify-between gap-1 overflow-hidden px-1">
          {ticks.map((tick, idx) => {
            const distancia = Math.abs(idx - 10);
            const esCentro = idx === 10;
            const fueraRango = tick < min || tick > max;
            const esMayor = Number.isInteger(tick / 5);
            const altura = esCentro
              ? "h-11 bg-emerald-400 w-[3px]"
              : distancia <= 3
                ? esMayor
                  ? "h-9 bg-zinc-300 w-[2px]"
                  : "h-7 bg-emerald-500/60 w-[2px]"
                : esMayor
                  ? "h-7 bg-zinc-600 w-[1.5px]"
                  : "h-4 bg-zinc-800 w-[1.5px]";

            return (
              <button
                key={`${idx}-${tick}`}
                type="button"
                disabled={fueraRango}
                onClick={() => {
                  if (!fueraRango) onChange(tick);
                }}
                aria-label={`Seleccionar ${tick} ${unidad}`}
                className="flex flex-1 flex-col items-center justify-end disabled:opacity-20"
              >
                <span className={`rounded-full transition-all ${altura}`} />
              </button>
            );
          })}
        </div>

        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={valor}
          onChange={(e) => onChange(Number(e.target.value))}
          aria-label={`Ajustar en ${unidad}`}
          className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-zinc-800 accent-emerald-500"
        />

        <div className="mt-2 flex items-center justify-between text-[11px] font-semibold text-zinc-500">
          {marcas.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => onChange(m)}
              className="hover:text-emerald-400"
            >
              {m}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
