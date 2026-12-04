"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  Calculator,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Dumbbell,
  Flame,
  Heart,
  Info,
  Play,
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
  simplificarListaTecnica,
  simplificarTerminoTecnico,
} from "@/lib/domain/lenguaje-claro";
import {
  obtenerPreferenciasSonido,
  reproducirSonidoAlarma,
  reproducirTicReloj,
} from "@/lib/alarmas/motor-alarmas-pwa";
import type { ConexionMuscular, InventarioDiscos } from "@/types/database";

export interface EjercicioGuiadoItem {
  id: string;
  ejercicio_id: string;
  orden: number;
  series_objetivo: number;
  repeticiones_min: number;
  repeticiones_max: number;
  descanso_segundos: number;
  esSuperserieConSiguiente?: boolean;
  catalogo: {
    id: string;
    nombre: string;
    grupo_muscular: string;
    musculo_objetivo: string;
    musculos_secundarios: string[];
    equipamiento_requerido: string;
    ruta_animacion: string;
    instrucciones_tecnica?: string[] | null;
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
  siguienteDiaLabel?: string;
  calentamiento: PasoCalentamiento[];
  ejercicios: EjercicioGuiadoItem[];
  descansoPreset: 45 | 60 | 90;
  unidadCargas?: "kg" | "lb";
  inputsEjercicio: Record<string, { peso: number; reps: number; rpe: number }>;
  seriesPorEjercicio: Record<
    string,
    Array<{
      serie: number;
      peso: number;
      reps: number;
      rir?: number;
      conexion?: ConexionMuscular;
    }>
  >;
  sobrecargaMsg: Record<string, string>;
  inventarioDiscos: InventarioDiscos;
  onActualizarInput: (
    ejercicioId: string,
    val: { peso: number; reps: number; rpe: number },
  ) => void;
  onRegistrarSerie: (
    ej: EjercicioGuiadoItem,
    extra?: { rir_restante?: number; conexion_muscular?: ConexionMuscular },
  ) => Promise<void>;
  onFinalizarSesion: (params: {
    dureza_percibida: number;
    notas?: string;
  }) => Promise<void>;
  onSalirALista: () => void;
  onInventarioGuardado: (inv: InventarioDiscos) => void;
}

const SEGUNDOS_PREPARADOS = 15;

function InputsCargaSerie({
  pesoInicial,
  repsInicial,
  unidadCargas,
  onAbrirDiscos,
  onChangeValores,
}: {
  pesoInicial: number;
  repsInicial: number;
  unidadCargas: "kg" | "lb";
  onAbrirDiscos: () => void;
  onChangeValores: (peso: number, reps: number) => void;
}) {
  const [pesoTexto, setPesoTexto] = useState<string>(() =>
    pesoInicial > 0 ? String(pesoInicial) : "",
  );
  const [repsTexto, setRepsTexto] = useState<string>(() =>
    repsInicial > 0 ? String(repsInicial) : "",
  );

  const handlePesoChange = (raw: string) => {
    let limpio = raw.replace(",", ".").replace(/[^0-9.]/g, "");
    const primerPunto = limpio.indexOf(".");
    if (primerPunto !== -1) {
      limpio =
        limpio.slice(0, primerPunto + 1) +
        limpio.slice(primerPunto + 1).replace(/\./g, "");
    }
    limpio = limpio.replace(/^0+(?=\d)/, "");
    setPesoTexto(limpio);
    const pesoNum = limpio === "" || limpio === "." ? 0 : Number(limpio);
    const repsNum = repsTexto === "" ? 0 : Number(repsTexto);
    onChangeValores(
      Number.isFinite(pesoNum) ? pesoNum : 0,
      Number.isFinite(repsNum) ? repsNum : 0,
    );
  };

  const handleRepsChange = (raw: string) => {
    const limpio = raw.replace(/[^0-9]/g, "").replace(/^0+(?=\d)/, "");
    setRepsTexto(limpio);
    const repsNum = limpio === "" ? 0 : Number(limpio);
    const pesoNum =
      pesoTexto === "" || pesoTexto === "." ? 0 : Number(pesoTexto);
    onChangeValores(
      Number.isFinite(pesoNum) ? pesoNum : 0,
      Number.isFinite(repsNum) ? repsNum : 0,
    );
  };

  return (
    <div className="grid grid-cols-2 gap-3 rounded-2xl border border-zinc-800 bg-zinc-950/70 p-4">
      <div>
        <label className="mb-1 flex items-center justify-between text-[11px] text-zinc-400">
          <span>Peso ({unidadCargas})</span>
          <button
            type="button"
            onClick={onAbrirDiscos}
            className="inline-flex items-center gap-1 text-emerald-400 hover:underline"
          >
            <Calculator className="h-3 w-3" /> Discos
          </button>
        </label>
        <input
          type="text"
          inputMode="decimal"
          value={pesoTexto}
          placeholder="0"
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => handlePesoChange(e.target.value)}
          className="min-h-[48px] w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-center text-base font-black text-zinc-50 outline-none focus:border-emerald-500"
        />
      </div>

      <div>
        <label className="mb-1 block text-[11px] text-zinc-400">
          Repeticiones
        </label>
        <input
          type="text"
          inputMode="numeric"
          value={repsTexto}
          placeholder="0"
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => handleRepsChange(e.target.value)}
          className="min-h-[48px] w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-center text-base font-black text-zinc-50 outline-none focus:border-emerald-500"
        />
      </div>
    </div>
  );
}

function estimar1RM(peso: number, reps: number): number {
  if (peso <= 0) return reps;
  return peso * (1 + reps / 30);
}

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
  const mins = Math.floor(segundosRestantes / 60);
  const segs = segundosRestantes % 60;
  const texto =
    mins > 0
      ? `${mins}:${String(segs).padStart(2, "0")}`
      : `${segundosRestantes}`;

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
      <span className="absolute font-mono text-3xl font-black text-zinc-50">
        {texto}
      </span>
    </div>
  );
}

export function EntrenamientoGuiadoPlayer({
  tituloRutina,
  siguienteDiaLabel,
  calentamiento,
  ejercicios,
  descansoPreset,
  unidadCargas = "kg",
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
  const [preparandoCalentamiento, setPreparandoCalentamiento] =
    useState(tieneCalentamiento);
  const [fase, setFase] = useState<FaseGuiada>("preparados");
  const [segundosTimer, setSegundosTimer] = useState(SEGUNDOS_PREPARADOS);
  const [totalesTimer, setTotalesTimer] = useState(SEGUNDOS_PREPARADOS);
  const [sonidoActivo, setSonidoActivo] = useState(true);
  const [ticRelojActivo, setTicRelojActivo] = useState(true);
  const [mostrarComoHacerlo, setMostrarComoHacerlo] = useState(false);
  const [mostrarDiscosModal, setMostrarDiscosModal] = useState(false);
  const [registrando, setRegistrando] = useState(false);

  // Cronometro global de sesion
  const [segundosSesion, setSegundosSesion] = useState(0);

  // RIR + Conexion en descanso
  const [rirSeleccionado, setRirSeleccionado] = useState<number>(2);
  const [conexionSeleccionada, setConexionSeleccionada] =
    useState<ConexionMuscular>("buena");

  // Cierre 1-10 + notas + modal guardado
  const [durezaPercibida, setDurezaPercibida] = useState<number | null>(null);
  const [notasSesion, setNotasSesion] = useState("");
  const [guardandoFinal, setGuardandoFinal] = useState(false);
  const [modalGuardado, setModalGuardado] = useState(false);
  const [pantallaActivaLock, setPantallaActivaLock] = useState(false);

  const pasoCalentamientoActual = calentamiento[indiceCalentamiento] ?? null;
  const ejercicioActual = ejercicios[indiceEjercicio] ?? null;
  const mantenerPantallaEncendida = fase !== "completado";

  // Evitar que la pantalla del celular se apague mientras entrenas (Wake Lock API)
  useEffect(() => {
    if (typeof window === "undefined" || !mantenerPantallaEncendida) return;
    const nav = navigator as Navigator & {
      wakeLock?: {
        request: (type: "screen") => Promise<{
          release: () => Promise<void>;
        }>;
      };
    };
    if (!nav.wakeLock?.request) return;

    let activo = true;
    let sentinel: { release: () => Promise<void> } | null = null;

    const solicitarWakeLock = async () => {
      try {
        if (document.visibilityState !== "visible") return;
        const lock = await nav.wakeLock!.request("screen");
        if (!activo) {
          await lock.release().catch(() => undefined);
          return;
        }
        sentinel = lock;
        setPantallaActivaLock(true);
      } catch {
        setPantallaActivaLock(false);
      }
    };

    void solicitarWakeLock();
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void solicitarWakeLock();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      activo = false;
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (sentinel) {
        void sentinel.release().catch(() => undefined);
        sentinel = null;
      }
    };
  }, [mantenerPantallaEncendida]);

  const seriesCompletadasActual = ejercicioActual
    ? (seriesPorEjercicio[ejercicioActual.ejercicio_id]?.length ?? 0)
    : 0;
  const serieActualNum = ejercicioActual
    ? Math.min(seriesCompletadasActual + 1, ejercicioActual.series_objetivo)
    : 1;

  // Cronometro general de sesion
  useEffect(() => {
    if (fase === "completado") return;
    const t = setInterval(() => {
      setSegundosSesion((s) => s + 1);
    }, 1000);
    return () => clearInterval(t);
  }, [fase]);

  // Cuenta regresiva fases timer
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

          if (fase === "preparados") {
            if (preparandoCalentamiento && pasoCalentamientoActual) {
              setPreparandoCalentamiento(false);
              setFase("calentamiento");
              setTotalesTimer(pasoCalentamientoActual.duracion_segundos);
              return pasoCalentamientoActual.duracion_segundos;
            }
            setFase("ejercicio");
            return 0;
          }

          if (fase === "calentamiento") {
            const nextCal = indiceCalentamiento + 1;
            if (nextCal < calentamiento.length) {
              setIndiceCalentamiento(nextCal);
              setPreparandoCalentamiento(true);
              setFase("preparados");
              setTotalesTimer(SEGUNDOS_PREPARADOS);
              return SEGUNDOS_PREPARADOS;
            }
            setPreparandoCalentamiento(false);
            setFase("preparados");
            setTotalesTimer(SEGUNDOS_PREPARADOS);
            return SEGUNDOS_PREPARADOS;
          }

          if (fase === "descanso" && seriesCompletadasActual === 0) {
            setPreparandoCalentamiento(false);
            setFase("preparados");
            setTotalesTimer(SEGUNDOS_PREPARADOS);
            return SEGUNDOS_PREPARADOS;
          }

          setFase("ejercicio");
          return 0;
        }
        if (sonidoActivo && ticRelojActivo) {
          reproducirTicReloj(prev - 1 <= 3);
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [
    calentamiento,
    fase,
    indiceCalentamiento,
    pasoCalentamientoActual,
    preparandoCalentamiento,
    seriesCompletadasActual,
    sonidoActivo,
    ticRelojActivo,
  ]);

  const resumenFinal = useMemo(() => {
    let totalSeries = 0;
    let volumenKg = 0;
    let subieron = 0;
    let iguales = 0;
    let bajaron = 0;
    let nuevos = 0;
    const detalleEjercicios: Array<{
      ejercicio_id: string;
      nombre: string;
      mejorPeso: number;
      mejorReps: number;
      estadoComparativa: "subio" | "igual" | "bajo" | "nuevo" | "sin_series";
    }> = [];

    for (const ej of ejercicios) {
      const lista = seriesPorEjercicio[ej.ejercicio_id] ?? [];
      totalSeries += lista.length;
      let mejorActual = 0;
      for (const s of lista) {
        volumenKg += s.peso * s.reps;
        mejorActual = Math.max(mejorActual, estimar1RM(s.peso, s.reps));
      }

      let estadoComparativa: "subio" | "igual" | "bajo" | "nuevo" | "sin_series" =
        lista.length === 0 ? "sin_series" : "nuevo";

      if (lista.length > 0 && ej.marca_anterior) {
        const previo = estimar1RM(
          ej.marca_anterior.peso_usado_kg,
          ej.marca_anterior.repeticiones_completadas,
        );
        if (previo > 0) {
          const diffPct = (mejorActual - previo) / previo;
          if (diffPct >= 0.02) {
            estadoComparativa = "subio";
            subieron++;
          } else if (diffPct <= -0.02) {
            estadoComparativa = "bajo";
            bajaron++;
          } else {
            estadoComparativa = "igual";
            iguales++;
          }
        } else {
          nuevos++;
        }
      } else if (lista.length > 0) {
        nuevos++;
      }

      detalleEjercicios.push({
        ejercicio_id: ej.ejercicio_id,
        nombre: ej.catalogo?.nombre ?? "Ejercicio",
        mejorPeso:
          lista.length > 0 ? Math.max(...lista.map((x) => x.peso)) : 0,
        mejorReps:
          lista.length > 0 ? Math.max(...lista.map((x) => x.reps)) : 0,
        estadoComparativa,
      });
    }

    return {
      totalSeries,
      volumenKg: Math.round(volumenKg),
      minutos: Math.max(1, Math.round(segundosSesion / 60)),
      subieron,
      iguales,
      bajaron,
      nuevos,
      detalleEjercicios,
    };
  }, [ejercicios, segundosSesion, seriesPorEjercicio]);

  const pasarAlEjercicio = (nuevoIdx: number, conPreparados = false) => {
    setPreparandoCalentamiento(false);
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
      const rpeDesdeRir = Math.min(10, Math.max(6, 10 - rirSeleccionado));
      onActualizarInput(ejercicioActual.ejercicio_id, {
        ...(inputsEjercicio[ejercicioActual.ejercicio_id] ?? {
          peso: 0,
          reps: ejercicioActual.repeticiones_min,
          rpe: rpeDesdeRir,
        }),
        rpe: rpeDesdeRir,
      });

      await onRegistrarSerie(ejercicioActual, {
        rir_restante: rirSeleccionado,
        conexion_muscular: conexionSeleccionada,
      });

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

      const segsDescanso =
        ejercicioActual.esSuperserieConSiguiente && !esUltimaSerieDelEjercicio
          ? Math.min(30, descansoPreset)
          : (ejercicioActual.descanso_segundos ?? descansoPreset);
      setTotalesTimer(segsDescanso);
      setSegundosTimer(segsDescanso);
      setFase("descanso");
    } finally {
      setRegistrando(false);
    }
  };

  const handleGuardarCierre = async () => {
    if (durezaPercibida === null || guardandoFinal) return;
    setGuardandoFinal(true);
    try {
      await onFinalizarSesion({
        dureza_percibida: durezaPercibida,
        notas: notasSesion.trim() || undefined,
      });
      setModalGuardado(true);
    } finally {
      setGuardandoFinal(false);
    }
  };

  const vals = ejercicioActual
    ? (inputsEjercicio[ejercicioActual.ejercicio_id] ?? {
        peso: ejercicioActual.marca_anterior?.peso_usado_kg ?? 0,
        reps: ejercicioActual.repeticiones_min,
        rpe: 8,
      })
    : { peso: 0, reps: 10, rpe: 8 };

  const cat = ejercicioActual?.catalogo;
  const clavesClaras = useMemo(
    () => simplificarListaTecnica(cat?.claves_tecnica_segura),
    [cat?.claves_tecnica_segura],
  );
  const instruccionesClaras = useMemo(
    () => simplificarListaTecnica(cat?.instrucciones_tecnica),
    [cat?.instrucciones_tecnica],
  );
  const musculoObjetivoClaro = cat?.musculo_objetivo
    ? simplificarTerminoTecnico(cat.musculo_objetivo)
    : "";
  const musculosSecundariosClaros = useMemo(
    () => simplificarListaTecnica(cat?.musculos_secundarios),
    [cat?.musculos_secundarios],
  );
  const minsCrono = Math.floor(segundosSesion / 60);
  const segsCrono = segundosSesion % 60;
  const cronoTxt = `${minsCrono}:${String(segsCrono).padStart(2, "0")}`;

  const seriesRestantesTotales = ejercicios.reduce((acc, ej) => {
    const hechas = seriesPorEjercicio[ej.ejercicio_id]?.length ?? 0;
    return acc + Math.max(0, ej.series_objetivo - hechas);
  }, 0);
  const minsFaltan = Math.max(1, Math.round(seriesRestantesTotales * 1.4));

  return (
    <section className="mx-auto max-w-xl rounded-3xl border border-zinc-800 bg-zinc-900/80 p-4 sm:p-6">
      {/* Cabecera superior */}
      <div className="mb-4 flex items-center justify-between gap-2 border-b border-zinc-800 pb-3">
        <button
          type="button"
          onClick={onSalirALista}
          className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-xs font-semibold text-zinc-200 hover:bg-zinc-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Lista
        </button>

        <div className="min-w-0 flex-1 text-center">
          <p className="truncate text-xs font-black tracking-wider text-emerald-400 uppercase">
            {tituloRutina}
          </p>
          <p className="text-[11px] text-zinc-400">
            {fase === "calentamiento" ||
            (fase === "preparados" && preparandoCalentamiento)
              ? `Calentamiento ${indiceCalentamiento + 1} de ${calentamiento.length}`
              : fase === "completado"
                ? "Entrenamiento finalizado"
                : `${cronoTxt} · Faltan ~${minsFaltan} min`}
            {mantenerPantallaEncendida && pantallaActivaLock
              ? " · Pantalla encendida"
              : ""}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setSonidoActivo((s) => !s)}
          aria-label="Activar o silenciar sonido"
          className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-zinc-700 bg-zinc-950 text-zinc-300 hover:bg-zinc-800"
        >
          {sonidoActivo ? (
            <Volume2 className="h-4 w-4 text-emerald-400" />
          ) : (
            <VolumeX className="h-4 w-4 text-zinc-500" />
          )}
        </button>
      </div>

      {/* Selector rapido 1..N ejercicios */}
      {fase !== "calentamiento" &&
        !(fase === "preparados" && preparandoCalentamiento) &&
        fase !== "completado" && (
        <div className="mb-4 flex items-center gap-1.5 overflow-x-auto pb-1">
          {ejercicios.map((ej, idx) => {
            const hechas = seriesPorEjercicio[ej.ejercicio_id]?.length ?? 0;
            const completo = hechas >= ej.series_objetivo;
            const activo = idx === indiceEjercicio;
            return (
              <button
                key={ej.id}
                type="button"
                onClick={() => pasarAlEjercicio(idx, false)}
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-black transition ${
                  activo
                    ? "bg-zinc-100 text-zinc-950"
                    : completo
                      ? "border border-emerald-500/60 bg-emerald-500/20 text-emerald-300"
                      : "border border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700"
                }`}
              >
                {completo && !activo ? <Check className="h-3.5 w-3.5" /> : idx + 1}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setFase("completado")}
            className="ml-auto shrink-0 rounded-full border border-zinc-700 px-3 py-1.5 text-[11px] font-bold text-zinc-300 hover:border-emerald-500/60"
          >
            Terminar
          </button>
        </div>
      )}

      {/* FASE 0: CALENTAMIENTO PREVENTIVO */}
      {fase === "calentamiento" && pasoCalentamientoActual && (
        <div className="flex flex-col items-center space-y-5 py-3 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-300">
            <Flame className="h-3.5 w-3.5" />
            Calentamiento preventivo · Paso {indiceCalentamiento + 1} de{" "}
            {calentamiento.length}
          </span>

          <div>
            <h2 className="text-2xl font-bold text-zinc-50">
              {pasoCalentamientoActual.titulo}
            </h2>
            <p className="mt-1 text-xs font-medium text-amber-300">
              {pasoCalentamientoActual.zona}
            </p>
          </div>

          <AnilloTemporizador
            segundosRestantes={segundosTimer}
            segundosTotales={totalesTimer}
            colorStroke="#f59e0b"
          />

          <button
            type="button"
            onClick={() => setTicRelojActivo((v) => !v)}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-950 px-3 text-[11px] font-semibold text-zinc-300 transition hover:border-amber-400/50"
          >
            {sonidoActivo && ticRelojActivo ? (
              <>
                <Clock className="h-3.5 w-3.5 text-amber-400" />
                Sonido de reloj: Activado
              </>
            ) : (
              <>
                <VolumeX className="h-3.5 w-3.5 text-zinc-500" />
                Sonido de reloj: Apagado
              </>
            )}
          </button>

          <p className="max-w-md rounded-2xl border border-zinc-800 bg-zinc-950/70 p-4 text-sm text-zinc-200">
            {pasoCalentamientoActual.instruccion}
          </p>

          <div className="flex w-full flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                const next = indiceCalentamiento + 1;
                if (next < calentamiento.length) {
                  setIndiceCalentamiento(next);
                  setPreparandoCalentamiento(true);
                  setTotalesTimer(SEGUNDOS_PREPARADOS);
                  setSegundosTimer(SEGUNDOS_PREPARADOS);
                  setFase("preparados");
                } else {
                  setPreparandoCalentamiento(false);
                  setTotalesTimer(SEGUNDOS_PREPARADOS);
                  setSegundosTimer(SEGUNDOS_PREPARADOS);
                  setFase("preparados");
                }
              }}
              className="flex min-h-[46px] items-center gap-2 rounded-xl bg-amber-400 px-5 text-xs font-bold text-zinc-950 hover:bg-amber-300"
            >
              <SkipForward className="h-4 w-4" />
              Siguiente paso
            </button>
            <button
              type="button"
              onClick={() => {
                setPreparandoCalentamiento(false);
                setTotalesTimer(SEGUNDOS_PREPARADOS);
                setSegundosTimer(SEGUNDOS_PREPARADOS);
                setFase("preparados");
              }}
              className="min-h-[46px] rounded-xl border border-zinc-700 bg-zinc-950 px-4 text-xs font-semibold text-zinc-300 hover:bg-zinc-800"
            >
              Ya calenté, ir a entrenar
            </button>
          </div>

          {ejercicios[0]?.catalogo?.nombre && (
            <p className="text-xs text-zinc-400">
              Luego empezarás con:{" "}
              <strong className="text-zinc-200">
                1. {ejercicios[0].catalogo.nombre}
              </strong>
            </p>
          )}
        </div>
      )}

      {/* FASE 1A: PREPARADOS PARA CALENTAMIENTO */}
      {fase === "preparados" &&
        preparandoCalentamiento &&
        pasoCalentamientoActual && (
          <div className="flex flex-col items-center space-y-4 py-3 text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-300">
              <Flame className="h-3.5 w-3.5" />
              Prepárate · Lee el calentamiento antes de empezar
            </span>

            <div>
              <p className="text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
                Paso {indiceCalentamiento + 1} de {calentamiento.length} ·{" "}
                {pasoCalentamientoActual.duracion_segundos}s
              </p>
              <h2 className="mt-0.5 text-2xl font-bold text-zinc-50">
                {pasoCalentamientoActual.titulo}
              </h2>
              <p className="mt-1 text-xs font-medium text-amber-300">
                {pasoCalentamientoActual.zona}
              </p>
            </div>

            <AnilloTemporizador
              segundosRestantes={segundosTimer}
              segundosTotales={totalesTimer}
              colorStroke="#f59e0b"
            />

            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setTicRelojActivo((v) => !v)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-950 px-3 text-[11px] font-semibold text-zinc-300 transition hover:border-amber-400/50"
              >
                {sonidoActivo && ticRelojActivo ? (
                  <>
                    <Clock className="h-3.5 w-3.5 text-amber-400" />
                    Sonido de reloj: Activado
                  </>
                ) : (
                  <>
                    <VolumeX className="h-3.5 w-3.5 text-zinc-500" />
                    Sonido de reloj: Apagado
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTotalesTimer((t) => t + 10);
                  setSegundosTimer((s) => s + 10);
                }}
                className="inline-flex min-h-[36px] items-center rounded-full border border-zinc-700 bg-zinc-950 px-3 text-[11px] font-bold text-zinc-200 hover:border-amber-400/50"
              >
                + 10s para leer
              </button>
            </div>

            <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-950/75 p-4 text-left space-y-1.5">
              <p className="text-[11px] font-extrabold tracking-wider text-amber-300 uppercase">
                Qué harás en este paso
              </p>
              <p className="text-xs leading-relaxed text-zinc-200">
                {pasoCalentamientoActual.instruccion}
              </p>
            </div>

            {ejercicios[0]?.catalogo?.nombre && (
              <p className="text-xs text-zinc-400">
                Después iniciarás con:{" "}
                <strong className="text-zinc-200">
                  1. {ejercicios[0].catalogo.nombre}
                </strong>
              </p>
            )}

            <div className="flex w-full max-w-xs flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  setPreparandoCalentamiento(false);
                  setTotalesTimer(pasoCalentamientoActual.duracion_segundos);
                  setSegundosTimer(pasoCalentamientoActual.duracion_segundos);
                  setFase("calentamiento");
                }}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-amber-400 px-5 text-sm font-black text-zinc-950 uppercase hover:bg-amber-300"
              >
                <Play className="h-4 w-4 fill-current" />
                {indiceCalentamiento === 0
                  ? "Empezar calentamiento"
                  : `Empezar paso ${indiceCalentamiento + 1}`}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreparandoCalentamiento(false);
                  setTotalesTimer(SEGUNDOS_PREPARADOS);
                  setSegundosTimer(SEGUNDOS_PREPARADOS);
                }}
                className="min-h-[42px] w-full rounded-full border border-zinc-700 bg-zinc-950 px-4 text-xs font-semibold text-zinc-300 hover:bg-zinc-800"
              >
                Saltar calentamiento (ir a ejercicios)
              </button>
            </div>
          </div>
        )}

      {/* FASE 1B: PREPARADOS PARA EJERCICIO */}
      {fase === "preparados" && !preparandoCalentamiento && ejercicioActual && (
        <div className="flex flex-col items-center space-y-4 py-3 text-center">
          <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
            Prepárate · Lee el ejercicio antes de empezar
          </span>

          <div>
            <p className="text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
              Ejercicio {indiceEjercicio + 1} de {ejercicios.length} ·{" "}
              {cat?.grupo_muscular ?? "General"}
            </p>
            <h2 className="mt-0.5 text-2xl font-bold text-zinc-50">
              {ejercicioActual.orden}. {cat?.nombre ?? "Ejercicio"}
            </h2>
            <p className="mt-1 text-xs text-zinc-300">
              {ejercicioActual.series_objetivo} series ×{" "}
              {ejercicioActual.repeticiones_min}-
              {ejercicioActual.repeticiones_max} reps · Descanso{" "}
              {ejercicioActual.descanso_segundos ?? descansoPreset}s
            </p>
            {musculoObjetivoClaro && (
              <p className="mt-1 text-xs text-emerald-400">
                Trabaja: <strong>{musculoObjetivoClaro}</strong>
              </p>
            )}
          </div>

          <AnilloTemporizador
            segundosRestantes={segundosTimer}
            segundosTotales={totalesTimer}
            colorStroke="#10b981"
          />

          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setTicRelojActivo((v) => !v)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-950 px-3 text-[11px] font-semibold text-zinc-300 transition hover:border-emerald-400/50"
            >
              {sonidoActivo && ticRelojActivo ? (
                <>
                  <Clock className="h-3.5 w-3.5 text-emerald-400" />
                  Sonido de reloj: Activado
                </>
              ) : (
                <>
                  <VolumeX className="h-3.5 w-3.5 text-zinc-500" />
                  Sonido de reloj: Apagado
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setTotalesTimer((t) => t + 10);
                setSegundosTimer((s) => s + 10);
              }}
              className="inline-flex min-h-[36px] items-center rounded-full border border-zinc-700 bg-zinc-950 px-3 text-[11px] font-bold text-zinc-200 hover:border-emerald-500/50"
            >
              + 10s para leer
            </button>
          </div>

          {cat?.ruta_animacion && (
            <div className="relative h-44 w-full max-w-xs overflow-hidden rounded-2xl border border-zinc-800 bg-white p-2">
              <Image
                src={cat.ruta_animacion}
                alt={cat.nombre}
                fill
                sizes="320px"
                unoptimized
                className="object-contain"
              />
            </div>
          )}

          {(instruccionesClaras.length > 0 || clavesClaras.length > 0) && (
            <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-950/75 p-4 text-left space-y-2">
              <p className="text-[11px] font-extrabold tracking-wider text-emerald-400 uppercase">
                Cómo hacerlo rápido
              </p>
              <ul className="space-y-1.5 text-xs text-zinc-200">
                {(instruccionesClaras.length > 0
                  ? instruccionesClaras.slice(0, 3)
                  : clavesClaras.slice(0, 3)
                ).map((paso, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    <span>{paso}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <button
            type="button"
            onClick={() => setFase("ejercicio")}
            className="flex min-h-[48px] w-full max-w-xs items-center justify-center gap-2 rounded-full bg-emerald-500 px-5 text-sm font-black text-zinc-950 uppercase hover:bg-emerald-400"
          >
            <Play className="h-4 w-4 fill-current" />
            Empezar ahora
          </button>
        </div>
      )}

      {/* FASE 2: EJERCICIO ACTIVO */}
      {fase === "ejercicio" && ejercicioActual && (
        <div className="space-y-4">
          <div className="relative flex flex-col items-center rounded-2xl border border-zinc-800 bg-zinc-950 p-3">
            {cat?.ruta_animacion ? (
              <div className="relative h-48 w-full max-w-sm overflow-hidden rounded-xl bg-white">
                <Image
                  src={cat.ruta_animacion}
                  alt={cat.nombre}
                  fill
                  sizes="400px"
                  unoptimized
                  className="object-contain"
                />
              </div>
            ) : (
              <div className="flex h-36 w-full items-center justify-center text-xs text-zinc-500">
                Sin animacion disponible
              </div>
            )}

            <button
              type="button"
              onClick={() => setMostrarComoHacerlo(true)}
              className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-900 px-3.5 py-1.5 text-xs font-bold text-zinc-200 hover:border-emerald-500/60"
            >
              <Info className="h-3.5 w-3.5 text-emerald-400" />
              Cómo hacerlo
            </button>
          </div>

          <div className="space-y-1">
            <p className="text-[11px] font-extrabold tracking-wider text-emerald-400 uppercase">
              Ejercicio {indiceEjercicio + 1} de {ejercicios.length} ·{" "}
              {cat?.grupo_muscular ?? "General"}
            </p>
            <h2 className="text-2xl font-black text-zinc-50 uppercase">
              {cat?.nombre ?? "Ejercicio"}
            </h2>
            <p className="text-xs text-zinc-400">
              Serie <strong className="text-zinc-100">{serieActualNum}</strong>{" "}
              de {ejercicioActual.series_objetivo} ·{" "}
              {ejercicioActual.repeticiones_min}-
              {ejercicioActual.repeticiones_max} reps · Que te queden 1–2 reps
              de reserva
            </p>
          </div>

          {/* Series previas de hoy */}
          {(seriesPorEjercicio[ejercicioActual.ejercicio_id]?.length ?? 0) >
            0 && (
            <div className="space-y-1.5">
              {(seriesPorEjercicio[ejercicioActual.ejercicio_id] ?? []).map(
                (s) => (
                  <div
                    key={s.serie}
                    className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs"
                  >
                    <span className="flex items-center gap-2 font-bold text-emerald-200">
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      {s.peso} {unidadCargas} × {s.reps}
                    </span>
                    <span className="text-[11px] text-zinc-300">
                      {typeof s.rir === "number"
                        ? `sobraban ${s.rir}`
                        : `Serie ${s.serie}`}
                      {s.conexion ? ` · conexión ${s.conexion}` : ""}
                    </span>
                  </div>
                ),
              )}
            </div>
          )}

          {/* Registro de peso y repeticiones */}
          <InputsCargaSerie
            key={ejercicioActual.ejercicio_id}
            pesoInicial={vals.peso}
            repsInicial={vals.reps}
            unidadCargas={unidadCargas}
            onAbrirDiscos={() => setMostrarDiscosModal(true)}
            onChangeValores={(nuevoPeso, nuevasReps) =>
              onActualizarInput(ejercicioActual.ejercicio_id, {
                ...vals,
                peso: nuevoPeso,
                reps: nuevasReps,
              })
            }
          />

          {sobrecargaMsg[ejercicioActual.ejercicio_id] && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300">
              <TrendingUp className="h-4 w-4 shrink-0" />
              <span>{sobrecargaMsg[ejercicioActual.ejercicio_id]}</span>
            </div>
          )}

          <button
            type="button"
            disabled={registrando}
            onClick={() => void handleCompletarSerie()}
            className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-emerald-500 px-4 text-sm font-black text-zinc-950 uppercase transition hover:bg-emerald-400 disabled:opacity-60"
          >
            <CheckCircle2 className="h-5 w-5" />
            {registrando
              ? "Guardando serie..."
              : `Completar serie ${serieActualNum} de ${ejercicioActual.series_objetivo}`}
          </button>

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              disabled={indiceEjercicio === 0}
              onClick={() => pasarAlEjercicio(indiceEjercicio - 1, false)}
              className="flex min-h-[40px] items-center gap-1 rounded-xl border border-zinc-800 px-3 text-xs text-zinc-300 hover:bg-zinc-800 disabled:opacity-35"
            >
              <ChevronLeft className="h-4 w-4" />
              Anterior
            </button>
            <button
              type="button"
              onClick={() => pasarAlEjercicio(indiceEjercicio + 1, true)}
              className="flex min-h-[40px] items-center gap-1 rounded-xl border border-zinc-800 px-3 text-xs text-zinc-300 hover:bg-zinc-800"
            >
              {indiceEjercicio + 1 >= ejercicios.length
                ? "Ir a resumen"
                : "Siguiente"}
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* FASE 3: DESCANSO + CAPTURA RIR & CONEXION */}
      {fase === "descanso" && ejercicioActual && (
        <div className="flex flex-col items-center space-y-5 py-3">
          <div className="text-center">
            <p className="text-[11px] font-bold tracking-widest text-zinc-400 uppercase">
              Descanso
            </p>
            <h2 className="mt-1 text-lg font-black text-zinc-50 uppercase">
              {seriesCompletadasActual === 0
                ? "Siguiente ejercicio · Serie 1"
                : `Lo que viene · Serie ${serieActualNum} de ${ejercicioActual.series_objetivo}`}
            </h2>
            <p className="text-xs text-emerald-400">{cat?.nombre}</p>
            {seriesCompletadasActual === 0 && (clavesClaras[0] || instruccionesClaras[0]) && (
              <p className="mt-1.5 max-w-sm text-[11px] text-zinc-300">
                Tip: {instruccionesClaras[0] ?? clavesClaras[0]}
              </p>
            )}
          </div>

          <AnilloTemporizador
            segundosRestantes={segundosTimer}
            segundosTotales={totalesTimer}
            colorStroke="#10b981"
          />

          <button
            type="button"
            onClick={() => setTicRelojActivo((v) => !v)}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-950 px-3 text-[11px] font-semibold text-zinc-300 transition hover:border-emerald-400/50"
          >
            {sonidoActivo && ticRelojActivo ? (
              <>
                <Clock className="h-3.5 w-3.5 text-emerald-400" />
                Sonido de reloj: Activado
              </>
            ) : (
              <>
                <VolumeX className="h-3.5 w-3.5 text-zinc-500" />
                Sonido de reloj: Apagado
              </>
            )}
          </button>

          <div className="flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => setSegundosTimer((s) => Math.max(5, s - 15))}
              className="min-h-[42px] rounded-full border border-zinc-700 bg-zinc-950 px-4 text-xs font-bold text-zinc-200 hover:bg-zinc-800"
            >
              − 15s
            </button>
            <button
              type="button"
              onClick={() => {
                setTotalesTimer((t) => t + 15);
                setSegundosTimer((s) => s + 15);
              }}
              className="min-h-[42px] rounded-full border border-zinc-700 bg-zinc-950 px-4 text-xs font-bold text-zinc-200 hover:bg-zinc-800"
            >
              + 15s
            </button>
            <button
              type="button"
              onClick={() => setFase("ejercicio")}
              className="flex min-h-[42px] items-center gap-1.5 rounded-full bg-emerald-500 px-5 text-xs font-black text-zinc-950 hover:bg-emerald-400"
            >
              <SkipForward className="h-4 w-4" />
              Saltar
            </button>
          </div>

          {/* Captura RIR y Conexion en caliente */}
          <div className="w-full space-y-3 rounded-2xl border border-zinc-800 bg-zinc-950/80 p-4">
            <p className="text-xs font-bold text-zinc-200">
              ¿Cuántas reps más podías hacer?
            </p>
            <div className="grid grid-cols-4 gap-2">
              {[
                { val: 0, titulo: "0", sub: "Fallo" },
                { val: 1, titulo: "1", sub: "Casi" },
                { val: 2, titulo: "2", sub: "Ideal" },
                { val: 3, titulo: "3+", sub: "Fácil" },
              ].map((op) => {
                const activo = rirSeleccionado === op.val;
                return (
                  <button
                    key={op.val}
                    type="button"
                    onClick={() => setRirSeleccionado(op.val)}
                    className={`rounded-xl border py-2 text-center transition ${
                      activo
                        ? "border-emerald-400 bg-emerald-500 text-zinc-950"
                        : "border-zinc-800 bg-zinc-900 text-zinc-200 hover:border-zinc-700"
                    }`}
                  >
                    <p className="text-sm font-black leading-none">
                      {op.titulo}
                    </p>
                    <p className="mt-1 text-[10px] font-bold uppercase">
                      {op.sub}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-3 gap-1.5 pt-1">
              {(
                [
                  { id: "buena", label: "Conexión Buena" },
                  { id: "regular", label: "Regular" },
                  { id: "molestia", label: "Molestia" },
                ] as Array<{ id: ConexionMuscular; label: string }>
              ).map((c) => {
                const activo = conexionSeleccionada === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setConexionSeleccionada(c.id)}
                    className={`min-h-[36px] rounded-xl border px-2 text-[11px] font-bold transition ${
                      activo
                        ? c.id === "molestia"
                          ? "border-amber-400 bg-amber-500/20 text-amber-200"
                          : "border-emerald-500 bg-emerald-500/15 text-emerald-300"
                        : "border-zinc-800 bg-zinc-900 text-zinc-400"
                    }`}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>

            {conexionSeleccionada === "molestia" && (
              <p className="text-[11px] text-amber-300">
                Si sientes molestia articular, baja 10–15% la carga o cambia
                este ejercicio en Mi rutina.
              </p>
            )}
          </div>
        </div>
      )}

      {/* FASE 4: ENTRENO TERMINADO + 1RM + DUREZA 1-10 */}
      {fase === "completado" && (
        <div className="space-y-5 py-2">
          <div className="text-center">
            <p className="text-[11px] font-bold tracking-widest text-emerald-400 uppercase">
              Terminar entrenamiento
            </p>
            <h2 className="mt-1 text-3xl font-black text-zinc-50 uppercase">
              Entreno terminado
            </h2>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-3 text-center">
              <Clock className="mx-auto mb-1 h-4 w-4 text-emerald-400" />
              <p className="text-2xl font-black text-zinc-50">
                {resumenFinal.minutos}
              </p>
              <p className="text-[10px] font-bold text-zinc-400 uppercase">
                Minutos
              </p>
            </div>
            <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-3 text-center">
              <Dumbbell className="mx-auto mb-1 h-4 w-4 text-emerald-400" />
              <p className="text-2xl font-black text-zinc-50">
                {resumenFinal.totalSeries}
              </p>
              <p className="text-[10px] font-bold text-zinc-400 uppercase">
                Series
              </p>
            </div>
            <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-3 text-center">
              <Trophy className="mx-auto mb-1 h-4 w-4 text-emerald-400" />
              <p className="text-2xl font-black text-zinc-50">
                {resumenFinal.volumenKg.toLocaleString("es-PE")}
              </p>
              <p className="text-[10px] font-bold text-zinc-400 uppercase">
                {unidadCargas} movidos
              </p>
            </div>
          </div>

          {/* Como te fue (comparativa 1RM) */}
          <div className="space-y-2 rounded-2xl border border-zinc-800 bg-zinc-950/70 p-4">
            <p className="text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
              Cómo te fue (1RM estimado)
            </p>
            <div className="grid grid-cols-4 gap-2 text-center">
              <div>
                <p className="text-xl font-black text-emerald-400">
                  {resumenFinal.subieron}
                </p>
                <p className="text-[10px] text-zinc-400 uppercase">Subieron</p>
              </div>
              <div>
                <p className="text-xl font-black text-zinc-200">
                  {resumenFinal.iguales}
                </p>
                <p className="text-[10px] text-zinc-400 uppercase">Iguales</p>
              </div>
              <div>
                <p className="text-xl font-black text-amber-400">
                  {resumenFinal.bajaron}
                </p>
                <p className="text-[10px] text-zinc-400 uppercase">Bajaron</p>
              </div>
              <div>
                <p className="text-xl font-black text-sky-400">
                  {resumenFinal.nuevos}
                </p>
                <p className="text-[10px] text-zinc-400 uppercase">Nuevos</p>
              </div>
            </div>

            <div className="divide-y divide-zinc-800/80 pt-2">
              {resumenFinal.detalleEjercicios.map((d) => (
                <div
                  key={d.ejercicio_id}
                  className="flex items-center justify-between gap-2 py-2 text-xs"
                >
                  <span className="truncate font-semibold text-zinc-200">
                    {d.nombre}
                  </span>
                  <span className="shrink-0 text-zinc-400">
                    {d.estadoComparativa === "sin_series"
                      ? "Sin registrar"
                      : `${d.mejorPeso} ${unidadCargas} × ${d.mejorReps} · ${
                          d.estadoComparativa === "subio"
                            ? "Subió"
                            : d.estadoComparativa === "bajo"
                              ? "Bajó"
                              : d.estadoComparativa === "igual"
                                ? "Igual"
                                : "Primera vez"
                        }`}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Dureza 1-10 */}
          <div className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-950/70 p-4">
            <p className="text-xs font-black text-zinc-100 uppercase">
              ¿Qué tan duro fue el entreno?
            </p>
            <div className="grid grid-cols-5 gap-2">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setDurezaPercibida(num)}
                  className={`min-h-[42px] rounded-full border text-sm font-black transition ${
                    durezaPercibida === num
                      ? "border-emerald-400 bg-emerald-500 text-zinc-950"
                      : "border-zinc-800 bg-zinc-900 text-zinc-200 hover:border-zinc-700"
                  }`}
                >
                  {num}
                </button>
              ))}
            </div>
            <div className="flex justify-between text-[10px] font-bold text-zinc-500 uppercase">
              <span>1 · Muy fácil</span>
              <span>5 · Duro</span>
              <span>10 · Al máximo</span>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-bold text-zinc-400 uppercase">
              Notas (opcional)
            </label>
            <textarea
              rows={2}
              value={notasSesion}
              onChange={(e) => setNotasSesion(e.target.value)}
              placeholder="Sueño, ánimo, molestias, ajustes de equipo..."
              className="w-full rounded-2xl border border-zinc-800 bg-zinc-950 p-3 text-xs text-zinc-100 outline-none focus:border-emerald-500"
            />
          </div>

          <button
            type="button"
            disabled={durezaPercibida === null || guardandoFinal}
            onClick={() => void handleGuardarCierre()}
            className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-emerald-500 px-5 text-sm font-black text-zinc-950 uppercase transition hover:bg-emerald-400 disabled:opacity-45"
          >
            <CheckCircle2 className="h-5 w-5" />
            {guardandoFinal
              ? "Guardando sesion..."
              : durezaPercibida === null
                ? "Marca qué tan duro fue"
                : "Guardar entrenamiento"}
          </button>
        </div>
      )}

      {/* Modal Como hacerlo */}
      {mostrarComoHacerlo && cat && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-4 backdrop-blur-sm sm:items-center"
        >
          <div className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-3xl border border-zinc-700 bg-zinc-900 p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-lg font-black text-zinc-50 uppercase">
                  Cómo hacerlo
                </h3>
                <p className="text-xs text-zinc-400">{cat.nombre}</p>
              </div>
              <button
                type="button"
                onClick={() => setMostrarComoHacerlo(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-zinc-700 text-zinc-400 hover:text-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {cat.ruta_animacion && (
              <div className="relative h-52 w-full overflow-hidden rounded-2xl bg-white">
                <Image
                  src={cat.ruta_animacion}
                  alt={cat.nombre}
                  fill
                  sizes="380px"
                  unoptimized
                  className="object-contain"
                />
              </div>
            )}

            <p className="text-xs text-zinc-300">
              Trabaja:{" "}
              <strong className="text-emerald-400">{musculoObjetivoClaro}</strong>{" "}
              {musculosSecundariosClaros.length > 0
                ? `· también ${musculosSecundariosClaros.join(", ")}`
                : ""}
            </p>

            {instruccionesClaras.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
                  Paso a paso
                </p>
                <ol className="list-decimal space-y-1 pl-4 text-xs text-zinc-200">
                  {instruccionesClaras.map((paso, i) => (
                    <li key={i}>{paso}</li>
                  ))}
                </ol>
              </div>
            )}

            {clavesClaras.length > 0 && (
              <ul className="space-y-1.5 text-xs text-zinc-200">
                {clavesClaras.map((clave, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    <span>{clave}</span>
                  </li>
                ))}
              </ul>
            )}

            <button
              type="button"
              onClick={() => setMostrarComoHacerlo(false)}
              className="min-h-[46px] w-full rounded-full bg-emerald-500 text-sm font-black text-zinc-950 uppercase"
            >
              Entendido
            </button>
          </div>
        </div>
      )}

      {/* Modal Calculadora Discos */}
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

      {/* Modal Entrenamiento Guardado + Bien ahi + Yape */}
      {modalGuardado && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/85 p-4 backdrop-blur-sm sm:items-center"
        >
          <div className="w-full max-w-md rounded-3xl border border-emerald-500/30 bg-zinc-900 p-6 text-center space-y-4">
            <p className="text-xs font-extrabold tracking-widest text-zinc-400 uppercase">
              Entrenamiento guardado
            </p>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 text-zinc-950">
              <Check className="h-8 w-8 stroke-[3]" />
            </div>
            <h3 className="text-3xl font-black text-zinc-50 uppercase">
              ¡Excelente!
            </h3>
            <p className="text-sm text-zinc-300">
              Tus {resumenFinal.totalSeries} series quedaron guardadas.{" "}
              {siguienteDiaLabel && (
                <>
                  Próximo día:{" "}
                  <strong className="text-zinc-50">{siguienteDiaLabel}</strong>.
                </>
              )}
            </p>

            <div className="rounded-2xl border border-zinc-800 bg-zinc-950/80 p-3 text-left text-xs text-zinc-400">
              <span className="inline-flex items-center gap-1.5 font-bold text-emerald-400">
                <Heart className="h-3.5 w-3.5 fill-emerald-400" />
                Apoya SudoFit (opcional):
              </span>{" "}
              Yape al <strong className="text-zinc-100">964972584</strong> para
              seguir mejorándola gratis.
            </div>

            <Link
              href="/dashboard"
              className="flex min-h-[50px] w-full items-center justify-center rounded-full bg-emerald-500 text-sm font-black text-zinc-950 uppercase hover:bg-emerald-400"
            >
              Volver al inicio
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
