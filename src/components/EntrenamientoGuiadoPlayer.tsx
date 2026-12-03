"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  ArrowLeft,
  Calculator,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Flame,
  Play,
  ShieldAlert,
  SkipForward,
  TrendingUp,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { CalculadoraDiscosWidget } from "@/components/CalculadoraDiscosWidget";
import type { PasoCalentamiento } from "@/lib/domain/calentamiento";
import {
  obtenerPreferenciasSonido,
  reproducirSonidoAlarma,
} from "@/lib/alarmas/motor-alarmas-pwa";
import type { InventarioDiscos } from "@/types/database";

export interface EjercicioGuiadoItem {
  id: string;
  ejercicio_id: string;
  orden: number;
  series_objetivo: number;
  repeticiones_min: number;
  repeticiones_max: number;
  descanso_segundos: number;
  catalogo: {
    id: string;
    nombre: string;
    grupo_muscular: string;
    musculo_objetivo: string;
    musculos_secundarios: string[];
    equipamiento_requerido: string;
    ruta_animacion: string;
    claves_tecnica_segura: string[];
  } | null;
  marca_anterior: {
    peso_usado_kg: number;
    repeticiones_completadas: number;
  } | null;
}

type FaseGuiada =
  | "calentamiento"
  | "preparados"
  | "ejercicio"
  | "descanso"
  | "completado";

interface Props {
  tituloRutina: string;
  calentamiento: PasoCalentamiento[];
  ejercicios: EjercicioGuiadoItem[];
  descansoPreset: 45 | 60 | 90;
  inputsEjercicio: Record<string, { peso: number; reps: number; rpe: number }>;
  seriesPorEjercicio: Record<
    string,
    Array<{ serie: number; peso: number; reps: number }>
  >;
  sobrecargaMsg: Record<string, string>;
  inventarioDiscos: InventarioDiscos;
  onActualizarInput: (
    ejercicioId: string,
    val: { peso: number; reps: number; rpe: number },
  ) => void;
  onRegistrarSerie: (ej: EjercicioGuiadoItem) => Promise<void>;
  onFinalizarSesion: () => Promise<void>;
  onSalirALista: () => void;
  onInventarioGuardado: (inv: InventarioDiscos) => void;
}

const SEGUNDOS_PREPARADOS = 8;

function AnilloTemporizador({
  segundosRestantes,
  segundosTotales,
  colorStroke,
}: {
  segundosRestantes: number;
  segundosTotales: number;
  colorStroke: string;
}) {
  const radio = 54;
  const circunferencia = 2 * Math.PI * radio;
  const progreso =
    segundosTotales > 0
      ? Math.max(0, Math.min(1, segundosRestantes / segundosTotales))
      : 0;
  const dashOffset = circunferencia * (1 - progreso);

  return (
    <div className="relative flex h-36 w-36 items-center justify-center">
      <svg className="h-36 w-36 -rotate-90" viewBox="0 0 128 128">
        <circle
          cx="64"
          cy="64"
          r={radio}
          fill="none"
          stroke="#27272a"
          strokeWidth="8"
        />
        <circle
          cx="64"
          cy="64"
          r={radio}
          fill="none"
          stroke={colorStroke}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circunferencia}
          strokeDashoffset={dashOffset}
          className="transition-all duration-700 ease-linear"
        />
      </svg>
      <span className="absolute font-mono text-4xl font-bold text-zinc-50">
        {segundosRestantes}
      </span>
    </div>
  );
}

export function EntrenamientoGuiadoPlayer({
  tituloRutina,
  calentamiento,
  ejercicios,
  descansoPreset,
  inputsEjercicio,
  seriesPorEjercicio,
  sobrecargaMsg,
  inventarioDiscos,
  onActualizarInput,
  onRegistrarSerie,
  onFinalizarSesion,
  onSalirALista,
  onInventarioGuardado,
}: Props) {
  const tieneCalentamiento = calentamiento.length > 0;
  const [indiceCalentamiento, setIndiceCalentamiento] = useState(0);
  const [indiceEjercicio, setIndiceEjercicio] = useState(0);
  const [fase, setFase] = useState<FaseGuiada>(
    tieneCalentamiento ? "calentamiento" : "preparados",
  );
  const duracionInicial = tieneCalentamiento
    ? calentamiento[0].duracion_segundos
    : SEGUNDOS_PREPARADOS;
  const [segundosTimer, setSegundosTimer] = useState(duracionInicial);
  const [totalesTimer, setTotalesTimer] = useState(duracionInicial);
  const [sonidoActivo, setSonidoActivo] = useState(true);
  const [mostrarTecnica, setMostrarTecnica] = useState(true);
  const [mostrarDiscosModal, setMostrarDiscosModal] = useState(false);
  const [registrando, setRegistrando] = useState(false);

  const pasoCalentamientoActual = calentamiento[indiceCalentamiento] ?? null;
  const ejercicioActual = ejercicios[indiceEjercicio] ?? null;
  const siguienteEjercicio = ejercicios[indiceEjercicio + 1] ?? null;

  const seriesCompletadasActual = ejercicioActual
    ? (seriesPorEjercicio[ejercicioActual.ejercicio_id]?.length ?? 0)
    : 0;
  const serieActualNum = ejercicioActual
    ? Math.min(seriesCompletadasActual + 1, ejercicioActual.series_objetivo)
    : 1;

  // Cuenta regresiva automatica para fases "calentamiento", "preparados" y "descanso"
  useEffect(() => {
    if (
      fase !== "calentamiento" &&
      fase !== "preparados" &&
      fase !== "descanso"
    ) {
      return;
    }

    const timer = setInterval(() => {
      setSegundosTimer((prev) => {
        if (prev <= 1) {
          if (sonidoActivo) {
            const prefs = obtenerPreferenciasSonido();
            reproducirSonidoAlarma(prefs.descanso_entrenamiento);
          }
          if (typeof navigator !== "undefined" && "vibrate" in navigator) {
            navigator.vibrate([180, 90, 180]);
          }

          if (fase === "calentamiento") {
            const nextCal = indiceCalentamiento + 1;
            if (nextCal < calentamiento.length) {
              setIndiceCalentamiento(nextCal);
              const nextDur = calentamiento[nextCal].duracion_segundos;
              setTotalesTimer(nextDur);
              return nextDur;
            }
            setFase("preparados");
            setTotalesTimer(SEGUNDOS_PREPARADOS);
            return SEGUNDOS_PREPARADOS;
          }

          setFase("ejercicio");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [calentamiento, fase, indiceCalentamiento, sonidoActivo]);

  const resumenFinal = useMemo(() => {
    let totalSeries = 0;
    let volumenKg = 0;
    for (const lista of Object.values(seriesPorEjercicio)) {
      totalSeries += lista.length;
      for (const s of lista) {
        volumenKg += s.peso * s.reps;
      }
    }
    return {
      ejerciciosCompletados: ejercicios.filter(
        (e) =>
          (seriesPorEjercicio[e.ejercicio_id]?.length ?? 0) >=
          e.series_objetivo,
      ).length,
      totalSeries,
      volumenKg: Math.round(volumenKg),
    };
  }, [ejercicios, seriesPorEjercicio]);

  const pasarAlEjercicio = (nuevoIdx: number, conPreparados = true) => {
    if (nuevoIdx >= ejercicios.length) {
      setFase("completado");
      return;
    }
    setIndiceEjercicio(Math.max(0, nuevoIdx));
    if (conPreparados) {
      setTotalesTimer(SEGUNDOS_PREPARADOS);
      setSegundosTimer(SEGUNDOS_PREPARADOS);
      setFase("preparados");
    } else {
      setFase("ejercicio");
    }
  };

  const handleCompletarSerie = async () => {
    if (!ejercicioActual || registrando) return;
    setRegistrando(true);
    try {
      await onRegistrarSerie(ejercicioActual);
      const nuevasSeries = seriesCompletadasActual + 1;
      const esUltimaSerieDelEjercicio =
        nuevasSeries >= ejercicioActual.series_objetivo;
      const esUltimoEjercicio = indiceEjercicio >= ejercicios.length - 1;

      if (esUltimaSerieDelEjercicio && esUltimoEjercicio) {
        if (sonidoActivo) {
          const prefs = obtenerPreferenciasSonido();
          reproducirSonidoAlarma(prefs.descanso_entrenamiento);
        }
        setFase("completado");
        return;
      }

      if (esUltimaSerieDelEjercicio) {
        setIndiceEjercicio((i) => i + 1);
      }

      const segsDescanso = descansoPreset;
      setTotalesTimer(segsDescanso);
      setSegundosTimer(segsDescanso);
      setFase("descanso");
    } finally {
      setRegistrando(false);
    }
  };

  if (!ejercicioActual && fase !== "completado") {
    return null;
  }

  const cat = ejercicioActual?.catalogo;
  const vals = ejercicioActual
    ? (inputsEjercicio[ejercicioActual.ejercicio_id] ?? {
        peso: 0,
        reps: ejercicioActual.repeticiones_min,
        rpe: 8,
      })
    : { peso: 0, reps: 10, rpe: 8 };

  const porcentajeGlobal = Math.round(
    ((fase === "completado" ? ejercicios.length : indiceEjercicio + 1) /
      Math.max(1, ejercicios.length)) *
      100,
  );

  return (
    <section className="mx-auto max-w-2xl space-y-5 rounded-3xl border border-zinc-800 bg-zinc-900/90 p-5 shadow-2xl sm:p-7">
      {/* Barra superior estilo reproductor guiado */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onSalirALista}
          className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-xs font-semibold text-zinc-200 hover:bg-zinc-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Vista lista
        </button>

        <div className="text-center">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
            {tituloRutina}
          </p>
          {fase === "calentamiento" ? (
            <p className="text-xs text-amber-300">
              Calentamiento {indiceCalentamiento + 1} de {calentamiento.length}
            </p>
          ) : (
            fase !== "completado" && (
              <p className="text-xs text-zinc-400">
                Ejercicio {indiceEjercicio + 1} de {ejercicios.length}
              </p>
            )
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSonidoActivo((v) => !v)}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-zinc-700 bg-zinc-950 text-sky-400 hover:bg-zinc-800"
            aria-label="Silenciar o activar sonido de entrenamiento"
          >
            {sonidoActivo ? (
              <Volume2 className="h-5 w-5" />
            ) : (
              <VolumeX className="h-5 w-5 text-zinc-500" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setMostrarDiscosModal(true)}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-zinc-700 bg-zinc-950 text-emerald-400 hover:bg-zinc-800"
            aria-label="Abrir calculadora de discos"
          >
            <Calculator className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Barra de progreso de ejercicios */}
      <div className="h-2 overflow-hidden rounded-full bg-zinc-800">
        <div
          className="h-full bg-emerald-500 transition-all duration-300"
          style={{ width: `${porcentajeGlobal}%` }}
        />
      </div>

      {/* FASE 0: CALENTAMIENTO ARTICULAR Y ACTIVACION (PRE-ENTRENAMIENTO) */}
      {fase === "calentamiento" && pasoCalentamientoActual && (
        <div className="flex flex-col items-center space-y-5 py-4 text-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-300">
              <Flame className="h-3.5 w-3.5" />
              Calentamiento seguro · {pasoCalentamientoActual.zona}
            </span>
            <h2 className="mt-2 text-2xl font-bold text-zinc-50">
              {pasoCalentamientoActual.orden}. {pasoCalentamientoActual.titulo}
            </h2>
          </div>

          <p className="max-w-md rounded-2xl border border-zinc-800 bg-zinc-950/80 p-4 text-sm leading-relaxed text-zinc-300">
            {pasoCalentamientoActual.instruccion}
          </p>

          <AnilloTemporizador
            segundosRestantes={segundosTimer}
            segundosTotales={totalesTimer}
            colorStroke="#f59e0b"
          />

          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                const nextCal = indiceCalentamiento + 1;
                if (nextCal < calentamiento.length) {
                  setIndiceCalentamiento(nextCal);
                  const d = calentamiento[nextCal].duracion_segundos;
                  setTotalesTimer(d);
                  setSegundosTimer(d);
                } else {
                  setTotalesTimer(SEGUNDOS_PREPARADOS);
                  setSegundosTimer(SEGUNDOS_PREPARADOS);
                  setFase("preparados");
                }
              }}
              className="flex min-h-[46px] items-center gap-2 rounded-xl bg-amber-400 px-6 text-sm font-bold text-zinc-950 hover:bg-amber-300"
            >
              <SkipForward className="h-4 w-4" />
              {indiceCalentamiento + 1 < calentamiento.length
                ? "Siguiente calentamiento"
                : "Pasar al Ejercicio 1"}
            </button>
            <button
              type="button"
              onClick={() => {
                setTotalesTimer(SEGUNDOS_PREPARADOS);
                setSegundosTimer(SEGUNDOS_PREPARADOS);
                setFase("preparados");
              }}
              className="min-h-[46px] rounded-xl border border-zinc-700 bg-zinc-950 px-5 text-xs font-semibold text-zinc-300 hover:bg-zinc-800"
            >
              Saltar calentamiento
            </button>
          </div>
        </div>
      )}

      {/* FASE 1: PREPARADOS (cuenta regresiva circular antes de empezar) */}
      {fase === "preparados" && ejercicioActual && (
        <div className="flex flex-col items-center space-y-5 py-4 text-center">
          <div>
            <h2 className="text-3xl font-bold text-zinc-50">Preparados</h2>
            <p className="mt-1 text-base font-medium text-emerald-400">
              {ejercicioActual.orden}. {cat?.nombre ?? "Ejercicio"}
            </p>
            <p className="mt-0.5 text-xs text-zinc-400">
              {ejercicioActual.series_objetivo} series ×{" "}
              {ejercicioActual.repeticiones_min}-
              {ejercicioActual.repeticiones_max} reps ·{" "}
              {cat?.grupo_muscular}
            </p>
          </div>

          {cat?.ruta_animacion && (
            <div className="h-52 w-52 overflow-hidden rounded-2xl border border-zinc-700 bg-white p-2 shadow-lg">
              <Image
                src={cat.ruta_animacion}
                alt={cat.nombre}
                width={208}
                height={208}
                unoptimized
                className="h-full w-full object-contain"
              />
            </div>
          )}

          <AnilloTemporizador
            segundosRestantes={segundosTimer}
            segundosTotales={totalesTimer}
            colorStroke="#10b981"
          />

          <button
            type="button"
            onClick={() => setFase("ejercicio")}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-emerald-500 px-8 text-sm font-bold text-zinc-950 hover:bg-emerald-400"
          >
            <Play className="h-4 w-4" />
            Empezar ahora
          </button>
        </div>
      )}

      {/* FASE 2: EJERCICIO ACTIVO (uno por uno) */}
      {fase === "ejercicio" && ejercicioActual && (
        <div className="space-y-5">
          <div className="flex flex-col items-center text-center">
            <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
              Serie {serieActualNum} de {ejercicioActual.series_objetivo} ·{" "}
              {ejercicioActual.repeticiones_min}-
              {ejercicioActual.repeticiones_max} reps
            </span>
            <h2 className="mt-2 text-2xl font-bold text-zinc-50">
              {ejercicioActual.orden}. {cat?.nombre ?? "Ejercicio"}
            </h2>
            <p className="text-xs text-zinc-400">
              {cat?.grupo_muscular} · {cat?.musculo_objetivo} · Equipo:{" "}
              {cat?.equipamiento_requerido}
            </p>

            {ejercicioActual.marca_anterior && (
              <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-sky-500/15 px-3 py-1 text-xs font-medium text-sky-300">
                <Dumbbell className="h-3.5 w-3.5" />
                Marca anterior: {ejercicioActual.marca_anterior.peso_usado_kg}{" "}
                kg × {ejercicioActual.marca_anterior.repeticiones_completadas}{" "}
                reps
              </p>
            )}
          </div>

          {cat?.ruta_animacion && (
            <div className="mx-auto h-56 w-56 overflow-hidden rounded-2xl border border-zinc-700 bg-white p-2">
              <Image
                src={cat.ruta_animacion}
                alt={cat.nombre}
                width={224}
                height={224}
                unoptimized
                className="h-full w-full object-contain"
              />
            </div>
          )}

          {cat?.claves_tecnica_segura &&
            cat.claves_tecnica_segura.length > 0 && (
              <div className="rounded-2xl border border-zinc-800 bg-zinc-950/80 p-3.5">
                <button
                  type="button"
                  onClick={() => setMostrarTecnica((v) => !v)}
                  className="flex w-full items-center justify-between text-xs font-semibold text-zinc-200"
                >
                  <span className="flex items-center gap-1.5">
                    <ShieldAlert className="h-4 w-4 text-amber-400" />3 claves
                    de tecnica segura
                  </span>
                  <span className="text-zinc-400">
                    {mostrarTecnica ? "Ocultar" : "Ver"}
                  </span>
                </button>
                {mostrarTecnica && (
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-zinc-400">
                    {cat.claves_tecnica_segura.slice(0, 3).map((cue) => (
                      <li key={cue}>{cue}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

          {/* Controles tactiles de Peso y Repeticiones */}
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-2xl border border-zinc-800 bg-zinc-950/70 p-3">
              <p className="mb-2 text-center text-xs text-zinc-400">
                Peso usado (kg)
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onActualizarInput(ejercicioActual.ejercicio_id, {
                      ...vals,
                      peso: Math.max(0, vals.peso - 1.25),
                    })
                  }
                  className="min-h-[48px] min-w-[48px] rounded-xl border border-zinc-700 bg-zinc-900 text-xl font-bold"
                >
                  -
                </button>
                <span className="flex-1 text-center font-mono text-lg font-bold">
                  {vals.peso}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onActualizarInput(ejercicioActual.ejercicio_id, {
                      ...vals,
                      peso: vals.peso + 1.25,
                    })
                  }
                  className="min-h-[48px] min-w-[48px] rounded-xl border border-zinc-700 bg-zinc-900 text-xl font-bold"
                >
                  +
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-800 bg-zinc-950/70 p-3">
              <p className="mb-2 text-center text-xs text-zinc-400">
                Repeticiones
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onActualizarInput(ejercicioActual.ejercicio_id, {
                      ...vals,
                      reps: Math.max(1, vals.reps - 1),
                    })
                  }
                  className="min-h-[48px] min-w-[48px] rounded-xl border border-zinc-700 bg-zinc-900 text-xl font-bold"
                >
                  -
                </button>
                <span className="flex-1 text-center font-mono text-lg font-bold">
                  {vals.reps}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onActualizarInput(ejercicioActual.ejercicio_id, {
                      ...vals,
                      reps: vals.reps + 1,
                    })
                  }
                  className="min-h-[48px] min-w-[48px] rounded-xl border border-zinc-700 bg-zinc-900 text-xl font-bold"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={registrando || vals.reps < 1}
            onClick={() => void handleCompletarSerie()}
            className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 text-base font-bold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-50"
          >
            <CheckCircle2 className="h-5 w-5" />
            {registrando
              ? "Registrando serie..."
              : `Completar Serie ${serieActualNum} / ${ejercicioActual.series_objetivo}`}
          </button>

          {sobrecargaMsg[ejercicioActual.ejercicio_id] && (
            <p className="flex items-start gap-2 rounded-xl bg-emerald-500/10 p-3 text-xs text-emerald-300">
              <TrendingUp className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{sobrecargaMsg[ejercicioActual.ejercicio_id]}</span>
            </p>
          )}

          {/* Navegacion manual entre ejercicios */}
          <div className="flex items-center justify-between gap-3 pt-1">
            <button
              type="button"
              disabled={indiceEjercicio === 0}
              onClick={() => pasarAlEjercicio(indiceEjercicio - 1, false)}
              className="flex min-h-[44px] items-center gap-1 rounded-xl border border-zinc-800 px-3 text-xs font-medium text-zinc-300 hover:bg-zinc-800 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
              Anterior
            </button>

            <button
              type="button"
              onClick={() => pasarAlEjercicio(indiceEjercicio + 1, true)}
              className="flex min-h-[44px] items-center gap-1 rounded-xl border border-zinc-800 px-3 text-xs font-medium text-zinc-300 hover:bg-zinc-800"
            >
              {siguienteEjercicio ? "Saltar al siguiente" : "Ir al resumen"}
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* FASE 3: DESCANSO CIRCULAR ENTRE SERIES O EJERCICIOS */}
      {fase === "descanso" && ejercicioActual && (
        <div className="flex flex-col items-center space-y-5 py-4 text-center">
          <div>
            <span className="rounded-full bg-sky-500/15 px-3 py-1 text-xs font-semibold text-sky-300">
              Recuperacion muscular
            </span>
            <h2 className="mt-2 text-2xl font-bold text-zinc-50">Descanso</h2>
            <p className="mt-1 text-sm text-zinc-300">
              Siguiente:{" "}
              <strong className="text-emerald-400">
                {ejercicioActual.orden}. {cat?.nombre}
              </strong>{" "}
              (Serie {serieActualNum} de {ejercicioActual.series_objetivo})
            </p>
          </div>

          <AnilloTemporizador
            segundosRestantes={segundosTimer}
            segundosTotales={totalesTimer}
            colorStroke="#38bdf8"
          />

          {cat?.ruta_animacion && (
            <div className="flex items-center gap-3 rounded-2xl border border-zinc-800 bg-zinc-950/70 p-3 text-left">
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-white p-1">
                <Image
                  src={cat.ruta_animacion}
                  alt={cat.nombre}
                  width={64}
                  height={64}
                  unoptimized
                  className="h-full w-full object-contain"
                />
              </div>
              <div>
                <p className="text-xs font-semibold text-zinc-200">
                  Prepara tu postura / carga
                </p>
                <p className="text-[11px] text-zinc-400">
                  {ejercicioActual.repeticiones_min}-
                  {ejercicioActual.repeticiones_max} repeticiones ·{" "}
                  {vals.peso} kg
                </p>
              </div>
            </div>
          )}

          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setTotalesTimer((t) => t + 15);
                setSegundosTimer((s) => s + 15);
              }}
              className="min-h-[46px] rounded-xl border border-zinc-700 bg-zinc-950 px-5 text-xs font-semibold text-zinc-200 hover:bg-zinc-800"
            >
              +15 segundos
            </button>
            <button
              type="button"
              onClick={() => setFase("ejercicio")}
              className="flex min-h-[46px] items-center gap-2 rounded-xl bg-sky-500 px-6 text-sm font-bold text-zinc-950 hover:bg-sky-400"
            >
              <SkipForward className="h-4 w-4" />
              Continuar ahora
            </button>
          </div>
        </div>
      )}

      {/* FASE 4: RESUMEN FINAL DE SESION */}
      {fase === "completado" && (
        <div className="flex flex-col items-center space-y-5 py-6 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-400">
            <Trophy className="h-9 w-9" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-zinc-50">
              Rutina Completada
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              Excelente trabajo manteniendo la tecnica segura y la sobrecarga
              progresiva.
            </p>
          </div>

          <div className="grid w-full grid-cols-3 gap-3">
            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3.5">
              <p className="text-[11px] text-zinc-400">Ejercicios</p>
              <p className="mt-1 text-xl font-bold text-emerald-400">
                {resumenFinal.ejerciciosCompletados} / {ejercicios.length}
              </p>
            </div>
            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3.5">
              <p className="text-[11px] text-zinc-400">Series totales</p>
              <p className="mt-1 text-xl font-bold text-zinc-100">
                {resumenFinal.totalSeries}
              </p>
            </div>
            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3.5">
              <p className="text-[11px] text-zinc-400">Volumen total</p>
              <p className="mt-1 text-xl font-bold text-sky-400">
                {resumenFinal.volumenKg} kg
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void onFinalizarSesion()}
            className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 text-base font-bold text-zinc-950 hover:bg-emerald-400"
          >
            <CheckCircle2 className="h-5 w-5" />
            Finalizar y guardar sesion
          </button>
        </div>
      )}

      {/* Modal rapido Calculadora de Discos */}
      {mostrarDiscosModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-zinc-700 bg-zinc-950 p-4">
            <div className="mb-2 flex justify-end">
              <button
                type="button"
                onClick={() => setMostrarDiscosModal(false)}
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
                aria-label="Cerrar calculadora"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <CalculadoraDiscosWidget
              inventarioInicial={inventarioDiscos}
              pesoSugeridoInicial={vals.peso > 0 ? vals.peso : 14}
              onInventarioGuardado={onInventarioGuardado}
            />
          </div>
        </div>
      )}
    </section>
  );
}
