"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import {
  Activity,
  Camera,
  ChevronDown,
  ChevronUp,
  Flame,
  Plus,
  Scale,
  Trash2,
} from "lucide-react";
import {
  SiluetaAnatomicaSvg,
  type NivelEstadoMusculo,
} from "@/components/onboarding/SiluetaAnatomicaSvg";
import {
  SubidaFotoPrivada,
  type SubidaFotoPrivadaHandle,
  type VistaFoto,
} from "@/components/SubidaFotoPrivada";
import type { PuntoTendenciaBiometrica } from "@/lib/domain/evaluador-tdee";
import type { NivelExperiencia } from "@/types/database";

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

interface SesionHistorial {
  id: string;
  rutina_titulo: string;
  rutina_numero_dia: number;
  iniciada_en: string;
  finalizada_en: string | null;
  series_completadas: number;
  volumen_total_kg: number;
  duracion_min: number;
  dureza_percibida?: number | null;
}

type ConfirmacionBorrado =
  | {
      tipo: "foto";
      metricaId: string;
      fecha: string;
      vista: VistaFoto;
    }
  | {
      tipo: "registro";
      metricaId: string;
      fecha: string;
    };

const ETIQUETA_VISTA: Record<VistaFoto, string> = {
  frente: "Frente",
  perfil: "Perfil",
  espalda: "Espalda",
};

const META_MIN_POR_NIVEL: Record<NivelExperiencia, number> = {
  principiante: 6,
  intermedio: 10,
  avanzado: 14,
};

function traducirGrupoASilueta(grupo: string): string[] {
  switch (grupo.toLowerCase()) {
    case "pecho":
      return ["pecho"];
    case "espalda":
      return ["espalda"];
    case "hombros":
      return ["hombros"];
    case "brazos":
      return ["biceps", "triceps"];
    case "piernas":
      return ["cuadriceps", "isquios", "gluteos"];
    case "pantorrillas":
      return ["gemelos"];
    case "abdomen":
    case "core":
      return ["abdomen"];
    default:
      return [];
  }
}

export default function ProgresoPage() {
  const [cargando, setCargando] = useState(true);
  const [tab, setTab] = useState<"entreno" | "cuerpo">("entreno");
  const [verDetalleVolumen, setVerDetalleVolumen] = useState(false);

  // Entreno stats
  const [nivelExp, setNivelExp] = useState<NivelExperiencia>("principiante");
  const [sesiones, setSesiones] = useState<SesionHistorial[]>([]);
  const [seriesSemanaPorGrupo, setSeriesSemanaPorGrupo] = useState<
    Record<string, number>
  >({});
  const [durezaPromedio, setDurezaPromedio] = useState<number | null>(null);

  // Cuerpo stats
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
  const [confirmacionBorrado, setConfirmacionBorrado] =
    useState<ConfirmacionBorrado | null>(null);
  const [eliminandoFoto, setEliminandoFoto] = useState(false);

  const subidaFotoRef = useRef<SubidaFotoPrivadaHandle | null>(null);

  const cargarProgreso = useCallback(async () => {
    try {
      const [metricasRes, sesionesRes, perfilRes] = await Promise.all([
        fetch("/api/private/progreso/metricas", { credentials: "include" }),
        fetch("/api/private/entrenamiento/sesiones", {
          credentials: "include",
        }),
        fetch("/api/private/perfil", { credentials: "include" }),
      ]);

      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        if (params.get("tab") === "cuerpo") {
          setTab("cuerpo");
        }
      }

      if (metricasRes.ok) {
        const json = await metricasRes.json();
        setMetricas(json.metricas ?? []);
        setTendencia(json.tendencia_7_dias ?? []);
        setComparativa(
          json.comparativa_fotos ?? { dia_1: null, actual: null },
        );
      }

      if (sesionesRes.ok) {
        const sJson = await sesionesRes.json();
        setSesiones(sJson.sesiones ?? []);
        setSeriesSemanaPorGrupo(sJson.series_semana_por_grupo ?? {});
        setDurezaPromedio(sJson.dureza_promedio_reciente ?? null);
      }

      if (perfilRes.ok) {
        const pJson = await perfilRes.json();
        if (pJson?.perfil?.nivel_experiencia) {
          setNivelExp(pJson.perfil.nivel_experiencia);
        }
      }
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargarProgreso();
  }, [cargarProgreso]);

  const mapaVolumen = useMemo(() => {
    const metaMin = META_MIN_POR_NIVEL[nivelExp];
    const resultado: Record<string, NivelEstadoMusculo> = {};
    const claves = [
      "pecho",
      "espalda",
      "hombros",
      "biceps",
      "triceps",
      "abdomen",
      "cuadriceps",
      "isquios",
      "gluteos",
      "gemelos",
    ];
    for (const c of claves) {
      resultado[c] = "falto";
    }
    for (const [grupo, cantidad] of Object.entries(seriesSemanaPorGrupo)) {
      const estado: NivelEstadoMusculo =
        cantidad >= metaMin + 10
          ? "de_mas"
          : cantidad >= metaMin
            ? "en_rango"
            : cantidad >= Math.ceil(metaMin * 0.5)
              ? "cerca"
              : "falto";
      for (const z of traducirGrupoASilueta(grupo)) {
        resultado[z] = estado;
      }
    }
    return resultado;
  }, [nivelExp, seriesSemanaPorGrupo]);

  const totalSeriesSemana = useMemo(
    () =>
      Object.values(seriesSemanaPorGrupo).reduce((acc, n) => acc + n, 0),
    [seriesSemanaPorGrupo],
  );

  const musculosTrabajadosCount = useMemo(
    () =>
      Object.values(seriesSemanaPorGrupo).filter((v) => v > 0).length,
    [seriesSemanaPorGrupo],
  );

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
        validacionMetrica.error ||
          "Ingresa un peso corporal valido (30 - 350 kg).",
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

  const confirmarEliminar = async () => {
    if (!confirmacionBorrado) return;
    setEliminandoFoto(true);
    setErrorMsg(null);
    setMensaje(null);

    try {
      const payload =
        confirmacionBorrado.tipo === "registro"
          ? {
              metrica_id: confirmacionBorrado.metricaId,
              eliminar_registro: true,
            }
          : {
              metrica_id: confirmacionBorrado.metricaId,
              vista: confirmacionBorrado.vista,
            };

      const res = await fetch("/api/private/progreso/fotos", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(json.error || "No se pudo completar la eliminacion.");
        return;
      }

      setMensaje(
        confirmacionBorrado.tipo === "registro"
          ? `Registro del ${confirmacionBorrado.fecha} y sus fotos privadas eliminados.`
          : `Foto (${ETIQUETA_VISTA[confirmacionBorrado.vista]}) del ${confirmacionBorrado.fecha} eliminada.`,
      );
      setConfirmacionBorrado(null);
      await cargarProgreso();
    } catch {
      setErrorMsg("Error de red al intentar eliminar la foto o el registro.");
    } finally {
      setEliminandoFoto(false);
    }
  };

  if (cargando) {
    return (
      <div className="space-y-4">
        <div className="h-16 animate-pulse rounded-2xl bg-zinc-900" />
        <div className="h-64 animate-pulse rounded-3xl bg-zinc-900" />
      </div>
    );
  }

  const ultimaMetrica = metricas[metricas.length - 1] ?? null;
  const metricasRecientes = [...metricas].reverse();
  const dia1Registro = comparativa.dia_1 ?? metricas[0] ?? null;
  const despuesRegistro =
    comparativa.actual && comparativa.actual.id !== dia1Registro?.id
      ? comparativa.actual
      : ultimaMetrica && dia1Registro && ultimaMetrica.id !== dia1Registro.id
        ? ultimaMetrica
        : null;

  return (
    <div className="space-y-6">
      <header className="space-y-4">
        <div>
          <p className="text-[11px] font-extrabold tracking-widest text-emerald-400 uppercase">
            Progreso
          </p>
          <h1 className="text-3xl font-black tracking-tight text-zinc-50 uppercase">
            Cómo vas, tus números
          </h1>
        </div>

        {/* Switch Entreno | Cuerpo */}
        <div className="grid max-w-sm grid-cols-2 rounded-full border border-zinc-800 bg-zinc-900 p-1">
          <button
            type="button"
            onClick={() => setTab("entreno")}
            className={`min-h-[40px] rounded-full text-xs font-bold transition ${
              tab === "entreno"
                ? "bg-emerald-500 text-zinc-950"
                : "text-zinc-300 hover:text-zinc-100"
            }`}
          >
            Entreno
          </button>
          <button
            type="button"
            onClick={() => setTab("cuerpo")}
            className={`min-h-[40px] rounded-full text-xs font-bold transition ${
              tab === "cuerpo"
                ? "bg-emerald-500 text-zinc-950"
                : "text-zinc-300 hover:text-zinc-100"
            }`}
          >
            Cuerpo
          </button>
        </div>
      </header>

      {tab === "entreno" ? (
        <div className="space-y-5">
          {/* Mapa anatomico de series efectivas esta semana */}
          <section className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-5 space-y-4">
            <div className="text-center">
              <p className="text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
                Series efectivas
              </p>
              <h2 className="text-xl font-black text-zinc-50 uppercase">
                Esta semana
              </h2>
            </div>

            <SiluetaAnatomicaSvg mapaVolumen={mapaVolumen} />

            <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] font-semibold text-zinc-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500" /> Faltó
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Cerca
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> En
                rango
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-zinc-100" /> De
                más
              </span>
            </div>

            <p className="text-center text-xs text-zinc-400">
              Lo que llevas desde el lunes: la semana sigue en curso.
            </p>

            <div className="border-t border-zinc-800 pt-3">
              <button
                type="button"
                onClick={() => setVerDetalleVolumen((v) => !v)}
                className="flex w-full items-center justify-between text-xs font-bold text-zinc-100"
              >
                <span>
                  {totalSeriesSemana} series efectivas en{" "}
                  {musculosTrabajadosCount} grupos
                </span>
                <span className="inline-flex items-center gap-1 text-emerald-400">
                  Ver detalle{" "}
                  {verDetalleVolumen ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </span>
              </button>

              {verDetalleVolumen && (
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {Object.entries(seriesSemanaPorGrupo).length === 0 ? (
                    <p className="col-span-full text-xs text-zinc-500">
                      Aun no registraste series esta semana.
                    </p>
                  ) : (
                    Object.entries(seriesSemanaPorGrupo).map(([g, n]) => (
                      <div
                        key={g}
                        className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950/70 px-3 py-2 text-xs"
                      >
                        <span className="capitalize text-zinc-300">{g}</span>
                        <span className="font-black text-emerald-400">
                          {n} series
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </section>

          {/* Ultimos entrenamientos */}
          <section className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-5 space-y-3">
            <h2 className="text-xs font-black tracking-wider text-zinc-100 uppercase">
              Últimos entrenamientos
            </h2>

            {sesiones.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-800 p-5 text-center text-xs text-zinc-400">
                Aun no completaste entrenamientos.{" "}
                <Link href="/entrenar" className="text-emerald-400 underline">
                  Empezar hoy
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-zinc-800/80">
                {sesiones.slice(0, 8).map((s) => {
                  const f = new Date(s.iniciada_en);
                  const diaNum = f.getDate();
                  const mesCorto = f
                    .toLocaleDateString("es-PE", { month: "short" })
                    .toUpperCase();
                  return (
                    <div
                      key={s.id}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-xl bg-zinc-950 text-[10px] font-black text-zinc-200">
                          <span>{diaNum}</span>
                          <span className="text-[9px] text-emerald-400">
                            {mesCorto}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-zinc-100">
                            Día {s.rutina_numero_dia} · {s.rutina_titulo}
                          </p>
                          <p className="text-xs text-zinc-400">
                            {s.duracion_min} min · {s.series_completadas} series
                            · {s.volumen_total_kg.toLocaleString("es-PE")} kg
                            {typeof s.dureza_percibida === "number"
                              ? ` · dureza ${s.dureza_percibida}/10`
                              : ""}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Cansancio por semana */}
          <section className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-5 space-y-2">
            <div className="flex items-center justify-between">
              <p className="inline-flex items-center gap-1.5 text-xs font-black tracking-wider text-zinc-100 uppercase">
                <Flame className="h-4 w-4 text-emerald-400" />
                Cansancio promedio
              </p>
              <span className="text-lg font-black text-emerald-400">
                {durezaPromedio !== null ? `${durezaPromedio} / 10` : "Sin datos"}
              </span>
            </div>
            <p className="text-xs text-zinc-400">
              {durezaPromedio !== null && durezaPromedio >= 8
                ? "Tu esfuerzo acumulado es alto: considera hacer una semana liviana (mitad de series y menor carga) para supercompensar."
                : "Cuando terminas un entreno anotas qué tan duro fue (1–10). Con eso SudoFit detecta cuándo te conviene descargar."}
            </p>
          </section>
        </div>
      ) : (
        <div className="space-y-6">
          {mensaje && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300">
              {mensaje}
            </div>
          )}
          {errorMsg && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">
              {errorMsg}
            </div>
          )}

          {/* Formulario de peso y cintura */}
          <form
            id="form-medicion-cuerpo"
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
                  id="peso-input-cuerpo"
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

          {/* Grafico con tendencia movil de 7 dias */}
          <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
            <div className="mb-4 flex items-center gap-2 text-emerald-400">
              <Activity className="h-5 w-5" />
              <h2 className="text-base font-bold text-zinc-50">
                Grafico de Peso, Cintura y Media Movil 7 Dias
              </h2>
            </div>
            <GraficoProgreso datos={tendencia} />
          </section>

          <SubidaFotoPrivada
            ref={subidaFotoRef}
            metricaId={ultimaMetrica?.id ?? null}
            onSubidaExitosa={() => void cargarProgreso()}
          />

          <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sky-400">
                <Camera className="h-5 w-5" />
                <h2 className="text-base font-bold text-zinc-50">
                  Comparador Privado (Día 1 vs. Después)
                </h2>
              </div>
              <span className="text-[11px] text-zinc-400">
                Sube hoy tu Día 1 y compara luego con un nuevo registro.
              </span>
            </div>

            {!dia1Registro ? (
              <p className="text-sm text-zinc-400">
                Registra primero tu peso corporal arriba para habilitar tus 3
                ranuras iniciales de fotos (Frente, Perfil y Espalda).
              </p>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {/* Tarjeta Dia 1 (Inicio) */}
                <div className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/70 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="text-sm font-bold text-zinc-100">
                        Día 1 (Inicio)
                      </span>
                      <p className="text-xs text-zinc-400">
                        {dia1Registro.fecha_registro} · {dia1Registro.peso_kg} kg
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmacionBorrado({
                          tipo: "registro",
                          metricaId: dia1Registro.id,
                          fecha: dia1Registro.fecha_registro,
                        })
                      }
                      aria-label={`Eliminar registro de fecha ${dia1Registro.fecha_registro}`}
                      title="Eliminar registro completo"
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/20"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Eliminar fecha
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(["frente", "perfil", "espalda"] as const).map(
                      (angulo) => {
                        const url = dia1Registro.fotos_firmadas?.[angulo];
                        return url ? (
                          <div
                            key={angulo}
                            className="relative aspect-[3/4] overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900"
                          >
                            <Image
                              src={url}
                              alt={`Día 1 ${angulo}`}
                              width={240}
                              height={320}
                              unoptimized
                              className="h-full w-full object-cover"
                            />
                            <span className="absolute bottom-1.5 left-1.5 rounded bg-zinc-950/80 px-1.5 py-0.5 text-[10px] font-bold text-zinc-200">
                              {ETIQUETA_VISTA[angulo]}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmacionBorrado({
                                  tipo: "foto",
                                  metricaId: dia1Registro.id,
                                  fecha: dia1Registro.fecha_registro,
                                  vista: angulo,
                                })
                              }
                              aria-label={`Eliminar foto ${ETIQUETA_VISTA[angulo]} del ${dia1Registro.fecha_registro}`}
                              title={`Eliminar ${ETIQUETA_VISTA[angulo]}`}
                              className="absolute top-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-full border border-rose-500/40 bg-zinc-950/85 text-rose-300 hover:bg-rose-500 hover:text-zinc-950"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            key={angulo}
                            type="button"
                            onClick={() =>
                              subidaFotoRef.current?.seleccionarVista(
                                angulo,
                                dia1Registro.id,
                              )
                            }
                            className="group flex aspect-[3/4] flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-zinc-700 bg-zinc-900/50 p-2 text-center transition hover:border-emerald-400/80 hover:bg-emerald-500/5"
                          >
                            <Camera className="h-5 w-5 text-zinc-400 group-hover:text-emerald-400" />
                            <span className="text-[11px] font-semibold text-zinc-300 group-hover:text-emerald-300">
                              + Subir {ETIQUETA_VISTA[angulo]}
                            </span>
                          </button>
                        );
                      },
                    )}
                  </div>
                </div>

                {/* Tarjeta Despues (solo cuando exista un registro posterior distinto a Dia 1) */}
                <div className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/70 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="text-sm font-bold text-zinc-100">
                        Después (Proceso actual)
                      </span>
                      <p className="text-xs text-zinc-400">
                        {despuesRegistro
                          ? `${despuesRegistro.fecha_registro} · ${despuesRegistro.peso_kg} kg`
                          : "Pendiente para tu próximo control"}
                      </p>
                    </div>
                    {despuesRegistro && (
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmacionBorrado({
                            tipo: "registro",
                            metricaId: despuesRegistro.id,
                            fecha: despuesRegistro.fecha_registro,
                          })
                        }
                        aria-label={`Eliminar registro de fecha ${despuesRegistro.fecha_registro}`}
                        title="Eliminar registro completo"
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/20"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Eliminar fecha
                      </button>
                    )}
                  </div>

                  {despuesRegistro ? (
                    <div className="grid grid-cols-3 gap-2">
                      {(["frente", "perfil", "espalda"] as const).map(
                        (angulo) => {
                          const url = despuesRegistro.fotos_firmadas?.[angulo];
                          return url ? (
                            <div
                              key={angulo}
                              className="relative aspect-[3/4] overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900"
                            >
                              <Image
                                src={url}
                                alt={`Después ${angulo}`}
                                width={240}
                                height={320}
                                unoptimized
                                className="h-full w-full object-cover"
                              />
                              <span className="absolute bottom-1.5 left-1.5 rounded bg-zinc-950/80 px-1.5 py-0.5 text-[10px] font-bold text-zinc-200">
                                {ETIQUETA_VISTA[angulo]}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmacionBorrado({
                                    tipo: "foto",
                                    metricaId: despuesRegistro.id,
                                    fecha: despuesRegistro.fecha_registro,
                                    vista: angulo,
                                  })
                                }
                                aria-label={`Eliminar foto ${ETIQUETA_VISTA[angulo]} del ${despuesRegistro.fecha_registro}`}
                                title={`Eliminar ${ETIQUETA_VISTA[angulo]}`}
                                className="absolute top-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-full border border-rose-500/40 bg-zinc-950/85 text-rose-300 hover:bg-rose-500 hover:text-zinc-950"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              key={angulo}
                              type="button"
                              onClick={() =>
                                subidaFotoRef.current?.seleccionarVista(
                                  angulo,
                                  despuesRegistro.id,
                                )
                              }
                              className="group flex aspect-[3/4] flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-zinc-700 bg-zinc-900/50 p-2 text-center transition hover:border-emerald-400/80 hover:bg-emerald-500/5"
                            >
                              <Camera className="h-5 w-5 text-zinc-400 group-hover:text-emerald-400" />
                              <span className="text-[11px] font-semibold text-zinc-300 group-hover:text-emerald-300">
                                + Subir {ETIQUETA_VISTA[angulo]}
                              </span>
                            </button>
                          );
                        },
                      )}
                    </div>
                  ) : (
                    <div className="flex min-h-[150px] flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-zinc-800 bg-zinc-900/35 p-4 text-center">
                      <p className="text-xs leading-relaxed text-zinc-400">
                        Tus fotos iniciales quedan guardadas en{" "}
                        <strong className="text-zinc-200">Día 1</strong>. Cuando
                        registres un nuevo peso arriba más adelante, aquí se
                        habilitarán tus 3 ranuras para comparar tu avance.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          const input = document.getElementById(
                            "peso-input-cuerpo",
                          ) as HTMLInputElement | null;
                          input?.scrollIntoView({
                            behavior: "smooth",
                            block: "center",
                          });
                          input?.focus();
                        }}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/20"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Registrar nueva medición
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* Historial de registros por fecha */}
          {metricasRecientes.length > 0 && (
            <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-3">
              <h2 className="text-base font-bold text-zinc-50">
                Historial de registros por fecha
              </h2>
              <div className="space-y-2.5">
                {metricasRecientes.map((m) => (
                  <div
                    key={m.id}
                    className="space-y-2.5 rounded-xl border border-zinc-800 bg-zinc-950/60 p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-zinc-100">
                          {m.fecha_registro}
                        </p>
                        <p className="text-xs text-zinc-400">
                          {m.peso_kg} kg
                          {m.cintura_cm !== null
                            ? ` · ${m.cintura_cm} cm cintura`
                            : ""}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmacionBorrado({
                            tipo: "registro",
                            metricaId: m.id,
                            fecha: m.fecha_registro,
                          })
                        }
                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Eliminar registro
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {(["frente", "perfil", "espalda"] as const).map(
                        (angulo) => {
                          const url = m.fotos_firmadas?.[angulo];
                          return url ? (
                            <div
                              key={angulo}
                              className="flex items-center justify-between gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-2 text-xs"
                            >
                              <span className="font-semibold text-emerald-300">
                                {ETIQUETA_VISTA[angulo]}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmacionBorrado({
                                    tipo: "foto",
                                    metricaId: m.id,
                                    fecha: m.fecha_registro,
                                    vista: angulo,
                                  })
                                }
                                aria-label={`Eliminar foto ${ETIQUETA_VISTA[angulo]} del ${m.fecha_registro}`}
                                className="flex h-6 w-6 items-center justify-center rounded-md text-rose-300 hover:bg-rose-500/20"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              key={angulo}
                              type="button"
                              onClick={() =>
                                subidaFotoRef.current?.seleccionarVista(
                                  angulo,
                                  m.id,
                                )
                              }
                              className="flex items-center justify-center gap-1 rounded-lg border border-dashed border-zinc-700 bg-zinc-900/40 px-2 py-2 text-[11px] font-semibold text-zinc-300 hover:border-emerald-400/70 hover:text-emerald-300"
                            >
                              <Camera className="h-3 w-3" />+{" "}
                              {ETIQUETA_VISTA[angulo]}
                            </button>
                          );
                        },
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Modal de confirmacion de borrado */}
      {confirmacionBorrado && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-sm space-y-4 rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl">
            <div className="flex items-center gap-2 text-rose-400">
              <Trash2 className="h-5 w-5" />
              <h3 className="text-base font-black text-zinc-50">
                {confirmacionBorrado.tipo === "registro"
                  ? "¿Eliminar registro de fecha?"
                  : `¿Eliminar foto (${ETIQUETA_VISTA[confirmacionBorrado.vista]})?`}
              </h3>
            </div>
            <p className="text-xs leading-relaxed text-zinc-300">
              {confirmacionBorrado.tipo === "registro"
                ? `Se eliminará permanentemente el registro del ${confirmacionBorrado.fecha} en metricas_corporales junto con todas sus fotos almacenadas en el bucket privado.`
                : `Se eliminará permanentemente la foto (${ETIQUETA_VISTA[confirmacionBorrado.vista]}) del ${confirmacionBorrado.fecha} del almacenamiento privado y se limpiará su referencia.`}
            </p>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={eliminandoFoto}
                onClick={() => setConfirmacionBorrado(null)}
                className="min-h-[40px] rounded-xl border border-zinc-700 px-4 text-xs font-semibold text-zinc-300 hover:bg-zinc-900 disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={eliminandoFoto}
                onClick={() => void confirmarEliminar()}
                className="min-h-[40px] rounded-xl bg-rose-500 px-4 text-xs font-bold text-zinc-950 hover:bg-rose-400 disabled:opacity-50"
              >
                {eliminandoFoto ? "Eliminando..." : "Sí, eliminar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
