"use client";

import { useRef, useState } from "react";
import { ChevronDown, ChevronUp, Pencil } from "lucide-react";

interface SelectorRuletaEdadProps {
  edad: number;
  onChange: (edad: number) => void;
}

const OPCIONES_EDAD = Array.from({ length: 110 - 14 + 1 }, (_, i) => 14 + i);

export function SelectorRuletaEdad({
  edad,
  onChange,
}: SelectorRuletaEdadProps) {
  const [editandoManual, setEditandoManual] = useState(false);
  const [textoManual, setTextoManual] = useState(String(edad));
  const dragStartYRef = useRef<number | null>(null);

  const ajustar = (delta: number) => {
    const siguiente = Math.min(110, Math.max(14, edad + delta));
    onChange(siguiente);
  };

  const abrirEdicion = () => {
    setTextoManual(String(edad));
    setEditandoManual(true);
  };

  const confirmarEdicion = () => {
    const n = Number.parseInt(textoManual, 10);
    if (!Number.isNaN(n)) {
      onChange(Math.min(110, Math.max(14, n)));
    }
    setEditandoManual(false);
  };

  const offsets = [-2, -1, 0, 1, 2];

  return (
    <div className="flex flex-col items-center space-y-4 py-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => ajustar(-1)}
          aria-label="Restar un año"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-zinc-800 bg-zinc-900 text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-800"
        >
          <ChevronUp className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => ajustar(1)}
          aria-label="Sumar un año"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-zinc-800 bg-zinc-900 text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-800"
        >
          <ChevronDown className="h-5 w-5" />
        </button>
      </div>

      {/* Rueda deslizable con dedo, mouse wheel o clic */}
      <div
        onWheel={(e) => {
          e.preventDefault();
          ajustar(e.deltaY > 0 ? 1 : -1);
        }}
        onPointerDown={(e) => {
          if (editandoManual) return;
          dragStartYRef.current = e.clientY;
        }}
        onPointerMove={(e) => {
          if (dragStartYRef.current === null || editandoManual) return;
          const diff = dragStartYRef.current - e.clientY;
          if (Math.abs(diff) >= 24) {
            ajustar(diff > 0 ? 1 : -1);
            dragStartYRef.current = e.clientY;
          }
        }}
        onPointerUp={() => {
          dragStartYRef.current = null;
        }}
        onPointerCancel={() => {
          dragStartYRef.current = null;
        }}
        className="relative w-full max-w-xs cursor-grab touch-none select-none space-y-1.5 py-2 active:cursor-grabbing"
      >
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
                    type="text"
                    inputMode="numeric"
                    autoFocus
                    value={textoManual}
                    onBlur={confirmarEdicion}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        confirmarEdicion();
                      }
                    }}
                    onChange={(e) => {
                      const soloDigitos = e.target.value.replace(/[^\d]/g, "");
                      setTextoManual(soloDigitos);
                      if (soloDigitos !== "") {
                        const n = Number.parseInt(soloDigitos, 10);
                        if (!Number.isNaN(n) && n >= 14 && n <= 110) {
                          onChange(n);
                        }
                      }
                    }}
                    aria-label="Edad en años"
                    className="w-24 rounded-xl border border-emerald-500 bg-zinc-950 px-2 py-1 text-center text-3xl font-black text-zinc-50 outline-none"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={abrirEdicion}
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

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => (editandoManual ? confirmarEdicion() : abrirEdicion())}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900/70 px-3.5 text-[11px] font-semibold tracking-wider text-zinc-300 uppercase hover:border-emerald-500/50 hover:text-emerald-400"
        >
          <Pencil className="h-3 w-3" />
          {editandoManual ? "Listo" : "Escribir"}
        </button>

        <div className="relative inline-flex items-center">
          <select
            aria-label="Desplegar rueda de edad"
            value={edad}
            onChange={(e) => onChange(Number(e.target.value))}
            className="min-h-[36px] appearance-none rounded-full border border-zinc-800 bg-zinc-900/70 pr-8 pl-3.5 text-[11px] font-semibold tracking-wider text-zinc-300 uppercase outline-none hover:border-emerald-500/50 focus:border-emerald-500"
          >
            {OPCIONES_EDAD.map((op) => (
              <option key={op} value={op} className="bg-zinc-950 text-zinc-100">
                {op} años
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-zinc-400" />
        </div>
      </div>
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
  const [textoManual, setTextoManual] = useState(String(valor));
  const dragStartXRef = useRef<number | null>(null);

  const abrirEdicion = () => {
    setTextoManual(String(valor));
    setEditando(true);
  };

  const confirmarEdicion = () => {
    const normalizado = textoManual.replace(",", ".").trim();
    if (normalizado !== "") {
      const n = Number(normalizado);
      if (Number.isFinite(n)) {
        const ajustado = Math.round(n / step) * step;
        const finalVal = Math.min(max, Math.max(min, Math.round(ajustado * 10) / 10));
        onChange(finalVal);
      }
    }
    setEditando(false);
  };

  const opcionesRueda: number[] = [];
  const pasoLista = step >= 1 ? step : 1;
  for (let v = min; v <= max; v += pasoLista) {
    opcionesRueda.push(Math.round(v * 10) / 10);
  }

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
      <div className="flex flex-col items-center gap-2">
        {editando ? (
          <div className="flex items-baseline gap-2">
            <input
              type="text"
              inputMode="decimal"
              autoFocus
              value={textoManual}
              onBlur={confirmarEdicion}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  confirmarEdicion();
                }
              }}
              onChange={(e) => {
                const limpio = e.target.value
                  .replace(",", ".")
                  .replace(/[^\d.]/g, "");
                setTextoManual(limpio);
                if (limpio !== "" && !limpio.endsWith(".")) {
                  const n = Number(limpio);
                  if (Number.isFinite(n) && n >= min && n <= max) {
                    onChange(Math.round(n * 10) / 10);
                  }
                }
              }}
              aria-label={`Valor en ${unidad}`}
              className="w-32 rounded-2xl border border-emerald-500 bg-zinc-950 px-3 py-2 text-center text-4xl font-black text-zinc-50 outline-none"
            />
            <span className="text-sm font-bold text-zinc-400 uppercase">
              {unidad}
            </span>
          </div>
        ) : (
          <button
            type="button"
            onClick={abrirEdicion}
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
          </button>
        )}

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => (editando ? confirmarEdicion() : abrirEdicion())}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-zinc-800 bg-zinc-900/70 px-3 text-[11px] font-semibold tracking-wider text-zinc-300 uppercase hover:border-emerald-500/50 hover:text-emerald-400"
          >
            <Pencil className="h-3 w-3" />
            {editando ? "Confirmar" : "Escribir"}
          </button>

          <div className="relative inline-flex items-center">
            <select
              aria-label={`Desplegar rueda en ${unidad}`}
              value={Math.min(max, Math.max(min, Math.round(valor / pasoLista) * pasoLista))}
              onChange={(e) => onChange(Number(e.target.value))}
              className="min-h-[34px] appearance-none rounded-full border border-zinc-800 bg-zinc-900/70 pr-7 pl-3 text-[11px] font-semibold tracking-wider text-zinc-300 uppercase outline-none hover:border-emerald-500/50 focus:border-emerald-500"
            >
              {opcionesRueda.map((op) => (
                <option key={op} value={op} className="bg-zinc-950 text-zinc-100">
                  {op} {unidad}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-zinc-400" />
          </div>
        </div>
      </div>

      {/* Regla visual deslizable centrada en el valor actual */}
      <div
        onWheel={(e) => {
          e.preventDefault();
          const delta = e.deltaY > 0 ? step : -step;
          onChange(Math.min(max, Math.max(min, Math.round((valor + delta) * 10) / 10)));
        }}
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).tagName === "INPUT") return;
          dragStartXRef.current = e.clientX;
        }}
        onPointerMove={(e) => {
          if (dragStartXRef.current === null) return;
          const diff = dragStartXRef.current - e.clientX;
          if (Math.abs(diff) >= 12) {
            const delta = diff > 0 ? step : -step;
            onChange(
              Math.min(max, Math.max(min, Math.round((valor + delta) * 10) / 10)),
            );
            dragStartXRef.current = e.clientX;
          }
        }}
        onPointerUp={() => {
          dragStartXRef.current = null;
        }}
        onPointerCancel={() => {
          dragStartXRef.current = null;
        }}
        className="touch-none select-none rounded-2xl border border-zinc-800/90 bg-zinc-900/60 px-3 py-4"
      >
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
