"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { Activity, Camera, Plus, Scale } from "lucide-react";
import { SubidaFotoPrivada } from "@/components/SubidaFotoPrivada";
import type { PuntoTendenciaBiometrica } from "@/lib/domain/evaluador-tdee";

const GraficoProgreso = dynamic(
  () => import("@/components/GraficoProgreso"),
  { ssr: false },
);

interface MetricaItem {
  id: string;
  fecha_registro: string;
  peso_kg: number;
  cintura_cm: number | null;
  fotos_firmadas: {
    frente: string | null;
    perfil: string | null;
    espalda: string | null;
  };
}

export default function ProgresoPage() {
  const [cargando, setCargando] = useState(true);
  const [metricas, setMetricas] = useState<MetricaItem[]>([]);
  const [tendencia, setTendencia] = useState<PuntoTendenciaBiometrica[]>([]);
  const [comparativa, setComparativa] = useState<{
    dia_1: MetricaItem | null;
    actual: MetricaItem | null;
  }>({ dia_1: null, actual: null });

  const [pesoInput, setPesoInput] = useState("");
  const [cinturaInput, setCinturaInput] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const cargarProgreso = useCallback(async () => {
    try {
      const res = await fetch("/api/private/progreso/metricas", {
        credentials: "include",
      });
      if (res.ok) {
        const json = await res.json();
        setMetricas(json.metricas ?? []);
        setTendencia(json.tendencia_7_dias ?? []);
        setComparativa(json.comparativa_fotos ?? { dia_1: null, actual: null });
      }
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargarProgreso();
  }, [cargarProgreso]);

  const validacionMetrica = useMemo(() => {
    const peso = Number(pesoInput);
    if (
      pesoInput.trim() === "" ||
      !Number.isFinite(peso) ||
      peso < 30 ||
      peso > 350
    ) {
      return {
        valido: false,
        error:
          pesoInput.trim() === ""
            ? null
            : "El peso debe estar entre 30 y 350 kg.",
      };
    }

    if (cinturaInput.trim() !== "") {
      const cint = Number(cinturaInput);
      if (!Number.isFinite(cint) || cint < 40 || cint > 220) {
        return {
          valido: false,
          error: "La cintura debe estar entre 40 y 220 cm.",
        };
      }
    }

    return { valido: true, error: null };
  }, [cinturaInput, pesoInput]);

  const registrarMetrica = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setMensaje(null);

    if (!validacionMetrica.valido) {
      setErrorMsg(
        validacionMetrica.error || "Ingresa un peso corporal valido (30 - 350 kg).",
      );
      return;
    }

    setGuardando(true);
    try {
      const res = await fetch("/api/private/progreso/metricas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          peso_kg: Number(pesoInput),
          cintura_cm: cinturaInput.trim() ? Number(cinturaInput) : null,
        }),
      });
      if (res.ok) {
        setMensaje("Medicion biometrica guardada.");
        setPesoInput("");
        setCinturaInput("");
        await cargarProgreso();
      } else {
        setErrorMsg("No se pudo guardar la medicion.");
      }
    } finally {
      setGuardando(false);
    }
  };

  if (cargando) {
    return (
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-8 text-center text-sm text-zinc-400">
        Cargando metricas y fotos privadas...
      </div>
    );
  }

  const ultimaMetrica = metricas[metricas.length - 1] ?? null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-50">
          Progreso Biometrico y Evidencia Privada
        </h1>
        <p className="text-sm text-zinc-400">
          Tendencia movil de 7 dias para evitar ruido por retencion de liquidos
          y comparador privado Dia 1 vs Actual.
        </p>
      </div>

      {mensaje && (
        <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-300">
          {mensaje}
        </p>
      )}
      {errorMsg && (
        <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-300">
          {errorMsg}
        </p>
      )}

      {/* Formulario de peso y cintura */}
      <form
        onSubmit={registrarMetrica}
        className="grid gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 sm:grid-cols-3"
      >
        <div>
          <label className="mb-1 block text-xs text-zinc-400">
            Peso corporal hoy (kg){" "}
            {ultimaMetrica ? `· ultimo: ${ultimaMetrica.peso_kg} kg` : ""}
          </label>
          <div className="relative">
            <Scale className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="number"
              required
              step="0.1"
              min={30}
              max={350}
              value={pesoInput}
              onChange={(e) => setPesoInput(e.target.value)}
              placeholder="Ej. 96.4"
              className="min-h-[46px] w-full rounded-xl border border-zinc-700 bg-zinc-950 pr-3 pl-9 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs text-zinc-400">
            Cintura (cm, opcional)
          </label>
          <input
            type="number"
            step="0.5"
            min={40}
            max={220}
            value={cinturaInput}
            onChange={(e) => setCinturaInput(e.target.value)}
            placeholder="Ej. 96.5"
            className="min-h-[46px] w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 text-sm"
          />
        </div>

        <div className="flex items-end">
          <button
            type="submit"
            disabled={guardando || !validacionMetrica.valido}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Plus className="h-4 w-4" />
            {guardando ? "Guardando..." : "Registrar medicion"}
          </button>
        </div>

        {validacionMetrica.error && (
          <p className="text-xs text-amber-300 sm:col-span-3">
            {validacionMetrica.error}
          </p>
        )}
      </form>

      {/* Grafico con tendencia movil de 7 dias (Recharts) */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
        <div className="mb-4 flex items-center gap-2 text-emerald-400">
          <Activity className="h-5 w-5" />
          <h2 className="text-base font-bold text-zinc-50">
            Grafico de Peso, Cintura y Media Movil 7 Dias
          </h2>
        </div>
        <GraficoProgreso datos={tendencia} />
      </section>

      {/* Subida privada con aviso de seguridad y herramienta de difuminado */}
      <SubidaFotoPrivada
        metricaId={ultimaMetrica?.id ?? null}
        onSubidaExitosa={() => void cargarProgreso()}
      />

      {/* Comparador Lado a Lado (Dia 1 vs Actual) */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
        <div className="mb-4 flex items-center gap-2 text-sky-400">
          <Camera className="h-5 w-5" />
          <h2 className="text-base font-bold text-zinc-50">
            Comparador Privado (Dia 1 vs. Actual)
          </h2>
        </div>

        {!comparativa.dia_1 && !comparativa.actual ? (
          <p className="text-sm text-zinc-400">
            Sube al menos una foto privada para activar la comparativa lado a
            lado.
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {[
              { titulo: "Dia 1", item: comparativa.dia_1 },
              { titulo: "Actual", item: comparativa.actual },
            ].map(({ titulo, item }) => (
              <div
                key={titulo}
                className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/70 p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-zinc-100">
                    {titulo}
                  </span>
                  {item && (
                    <span className="text-xs text-zinc-400">
                      {item.fecha_registro} · {item.peso_kg} kg
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(["frente", "perfil", "espalda"] as const).map((angulo) => {
                    const url = item?.fotos_firmadas?.[angulo];
                    return (
                      <div
                        key={angulo}
                        className="flex aspect-[3/4] flex-col items-center justify-center overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900"
                      >
                        {url ? (
                          <Image
                            src={url}
                            alt={`${titulo} ${angulo}`}
                            width={240}
                            height={320}
                            unoptimized
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="text-[11px] capitalize text-zinc-600">
                            Sin {angulo}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
