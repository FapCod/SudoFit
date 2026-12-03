"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  CheckCircle2,
  Dumbbell,
  Flame,
  HeartPulse,
  Play,
  RefreshCw,
  ShieldAlert,
  Timer,
  TrendingUp,
} from "lucide-react";
import { CalculadoraDiscosWidget } from "@/components/CalculadoraDiscosWidget";
import {
  EntrenamientoGuiadoPlayer,
  type EjercicioGuiadoItem,
} from "@/components/EntrenamientoGuiadoPlayer";
import { usePwaRuntime } from "@/components/PwaRuntimeProvider";
import { generarCalentamientoParaRutina } from "@/lib/domain/calentamiento";
import {
  obtenerPreferenciasSonido,
  reproducirSonidoAlarma,
} from "@/lib/alarmas/motor-alarmas-pwa";
import type { InventarioDiscos } from "@/types/database";

interface RutinaDia {
  id: string;
  numero_dia: number;
  titulo: string;
  es_descanso_activo: boolean;
  recomendacion_recuperacion: string | null;
  ejercicios: EjercicioGuiadoItem[];
}

export default function EntrenarPage() {
  const { ejecutarConResiliencia } = usePwaRuntime();
  const [cargando, setCargando] = useState(true);
  const [rutinas, setRutinas] = useState<RutinaDia[]>([]);
  const [diaActivoIdx, setDiaActivoIdx] = useState(0);
  const [inventarioDiscos, setInventarioDiscos] = useState<InventarioDiscos>({
    discos: [],
  });

  const [sesionId, setSesionId] = useState<string | null>(null);
  const [modoGuiado, setModoGuiado] = useState(false);
  const [seriesPorEjercicio, setSeriesPorEjercicio] = useState<
    Record<string, Array<{ serie: number; peso: number; reps: number }>>
  >({});
  const [inputsEjercicio, setInputsEjercicio] = useState<
    Record<string, { peso: number; reps: number; rpe: number }>
  >({});
  const [sobrecargaMsg, setSobrecargaMsg] = useState<Record<string, string>>(
    {},
  );

  // Temporizador de descanso configurable (45s, 60s, 90s)
  const [descansoPreset, setDescansoPreset] = useState<45 | 60 | 90>(60);
  const [descansoRestante, setDescansoRestante] = useState<number>(0);
  const [regenerando, setRegenerando] = useState(false);
  const [estadoSesionMsg, setEstadoSesionMsg] = useState<string | null>(null);

  const cargarDatos = useCallback(async () => {
    try {
      const [rutinasRes, perfilRes] = await Promise.all([
        fetch("/api/private/entrenamiento/rutinas", { credentials: "include" }),
        fetch("/api/private/perfil", { credentials: "include" }),
      ]);

      const rutinasJson = rutinasRes.ok ? await rutinasRes.json() : null;
      const perfilJson = perfilRes.ok ? await perfilRes.json() : null;

      if (perfilJson?.perfil?.inventario_discos) {
        setInventarioDiscos(perfilJson.perfil.inventario_discos);
      }

      const lista: RutinaDia[] = rutinasJson?.rutinas ?? [];
      setRutinas(lista);

      const defaults: Record<
        string,
        { peso: number; reps: number; rpe: number }
      > = {};
      for (const r of lista) {
        for (const ej of r.ejercicios) {
          defaults[ej.ejercicio_id] = {
            peso: ej.marca_anterior?.peso_usado_kg ?? 0,
            reps:
              ej.marca_anterior?.repeticiones_completadas ?? ej.repeticiones_min,
            rpe: 8,
          };
        }
      }
      setInputsEjercicio(defaults);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargarDatos();
  }, [cargarDatos]);

  // Cronometro de descanso en vista lista
  useEffect(() => {
    if (modoGuiado || descansoRestante <= 0) return;

    const timer = setInterval(() => {
      setDescansoRestante((prev) => {
        if (prev <= 1) {
          const prefs = obtenerPreferenciasSonido();
          reproducirSonidoAlarma(prefs.descanso_entrenamiento);
          if (typeof navigator !== "undefined" && "vibrate" in navigator) {
            navigator.vibrate([200, 100, 200]);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [descansoRestante, modoGuiado]);

  const rutinaActual = rutinas[diaActivoIdx] ?? null;
  const calentamientoDia = useMemo(() => {
    if (!rutinaActual || rutinaActual.es_descanso_activo) return [];
    const grupos = rutinaActual.ejercicios
      .map((e) => e.catalogo?.grupo_muscular || "")
      .filter(Boolean);
    return generarCalentamientoParaRutina(grupos);
  }, [rutinaActual]);

  const iniciarSesion = async () => {
    if (!rutinaActual) return;
    setEstadoSesionMsg(null);
    const res = await fetch("/api/private/entrenamiento/sesiones", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ rutina_id: rutinaActual.id }),
    });
    const json = await res.json();
    if (res.ok && json.sesion?.id) {
      setSesionId(json.sesion.id);
      setSeriesPorEjercicio({});
      setSobrecargaMsg({});
      setModoGuiado(true);
      setEstadoSesionMsg("Sesion iniciada en modo guiado.");
    }
  };

  const finalizarSesion = async () => {
    if (!sesionId) return;
    await fetch("/api/private/entrenamiento/sesiones", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ sesion_id: sesionId }),
    });
    setSesionId(null);
    setModoGuiado(false);
    setEstadoSesionMsg("Sesion finalizada y guardada en tu historial.");
    void cargarDatos();
  };

  const registrarSerie = async (ej: EjercicioGuiadoItem) => {
    if (!sesionId) {
      setEstadoSesionMsg("Presiona 'Iniciar sesion' antes de registrar series.");
      return;
    }

    const input = inputsEjercicio[ej.ejercicio_id] ?? {
      peso: 0,
      reps: ej.repeticiones_min,
      rpe: 8,
    };
    const existentes = seriesPorEjercicio[ej.ejercicio_id] ?? [];
    const numeroSerie = existentes.length + 1;

    const { encoladoOffline, data } = await ejecutarConResiliencia({
      endpoint: "/api/private/entrenamiento/series",
      metodo: "POST",
      payload: {
        sesion_id: sesionId,
        ejercicio_id: ej.ejercicio_id,
        numero_serie: numeroSerie,
        peso_usado_kg: input.peso,
        repeticiones_completadas: input.reps,
        esfuerzo_percibido: input.rpe,
      },
    });

    setSeriesPorEjercicio((prev) => ({
      ...prev,
      [ej.ejercicio_id]: [
        ...(prev[ej.ejercicio_id] ?? []),
        { serie: numeroSerie, peso: input.peso, reps: input.reps },
      ],
    }));

    if (!modoGuiado) {
      setDescansoRestante(descansoPreset);
    }

    if (encoladoOffline) {
      setSobrecargaMsg((prev) => ({
        ...prev,
        [ej.ejercicio_id]:
          "Serie guardada offline en IndexedDB (se sincronizara automaticamente).",
      }));
      return;
    }

    const evalSobrecarga = data?.evaluacion_sobrecarga as
      | { listo_para_progresar?: boolean; mensaje?: string }
      | undefined;

    if (evalSobrecarga?.mensaje) {
      setSobrecargaMsg((prev) => ({
        ...prev,
        [ej.ejercicio_id]: evalSobrecarga.mensaje!,
      }));
    }
  };

  const regenerarRutinas = async () => {
    setRegenerando(true);
    try {
      const res = await fetch("/api/private/entrenamiento/rutinas", {
        method: "POST",
        credentials: "include",
      });
      if (res.ok) {
        await cargarDatos();
        setEstadoSesionMsg("Rutina semanal regenerada con tu equipo actual.");
      }
    } finally {
      setRegenerando(false);
    }
  };

  if (cargando) {
    return (
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-8 text-center text-sm text-zinc-400">
        Cargando tu plan de entrenamiento...
      </div>
    );
  }

  // Modo Guiado Ejercicio por Ejercicio (se activa al darle Iniciar sesion)
  if (
    modoGuiado &&
    sesionId &&
    rutinaActual &&
    !rutinaActual.es_descanso_activo &&
    rutinaActual.ejercicios.length > 0
  ) {
    return (
      <EntrenamientoGuiadoPlayer
        tituloRutina={rutinaActual.titulo}
        calentamiento={calentamientoDia}
        ejercicios={rutinaActual.ejercicios}
        descansoPreset={descansoPreset}
        inputsEjercicio={inputsEjercicio}
        seriesPorEjercicio={seriesPorEjercicio}
        sobrecargaMsg={sobrecargaMsg}
        inventarioDiscos={inventarioDiscos}
        onActualizarInput={(ejercicioId, val) =>
          setInputsEjercicio((prev) => ({ ...prev, [ejercicioId]: val }))
        }
        onRegistrarSerie={registrarSerie}
        onFinalizarSesion={finalizarSesion}
        onSalirALista={() => setModoGuiado(false)}
        onInventarioGuardado={(inv) => setInventarioDiscos(inv)}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-zinc-50">
            Entrenamiento en Casa
          </h1>
          <p className="text-sm text-zinc-400">
            Vista general de tu rutina. Al presionar &ldquo;Iniciar sesion&rdquo;
            pasaras al modo guiado ejercicio por ejercicio.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void regenerarRutinas()}
          disabled={regenerando || Boolean(sesionId)}
          className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-xs font-semibold text-zinc-200 hover:bg-zinc-800 disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${regenerando ? "animate-spin" : ""}`} />
          Regenerar rutina segun mi equipo
        </button>
      </div>

      {/* Selector de dias + Temporizador de descanso */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
        <div className="flex flex-wrap gap-2">
          {rutinas.map((r, idx) => (
            <button
              key={r.id}
              type="button"
              disabled={Boolean(sesionId)}
              onClick={() => setDiaActivoIdx(idx)}
              className={`min-h-[44px] rounded-xl px-4 text-xs font-bold transition disabled:opacity-60 ${
                idx === diaActivoIdx
                  ? "bg-emerald-500 text-zinc-950"
                  : "border border-zinc-700 bg-zinc-950 text-zinc-300 hover:bg-zinc-800"
              }`}
            >
              Dia {r.numero_dia}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <Timer className="h-4 w-4 text-sky-400" />
          <span className="text-xs text-zinc-400">Descanso:</span>
          {([45, 60, 90] as const).map((seg) => (
            <button
              key={seg}
              type="button"
              onClick={() => setDescansoPreset(seg)}
              className={`min-h-[38px] rounded-lg px-2.5 text-xs font-semibold ${
                descansoPreset === seg
                  ? "bg-sky-500 text-zinc-950"
                  : "bg-zinc-950 text-zinc-400"
              }`}
            >
              {seg}s
            </button>
          ))}
          {descansoRestante > 0 && (
            <button
              type="button"
              onClick={() => setDescansoRestante(0)}
              className="min-h-[38px] rounded-lg bg-amber-500/20 px-3 font-mono text-sm font-bold text-amber-300"
            >
              {descansoRestante}s (Saltar)
            </button>
          )}
        </div>
      </div>

      {estadoSesionMsg && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-300">
          {estadoSesionMsg}
        </div>
      )}

      {/* Rutina seleccionada */}
      {rutinaActual && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
            <div>
              <h2 className="text-lg font-bold text-zinc-50">
                {rutinaActual.titulo}
              </h2>
              {rutinaActual.es_descanso_activo && (
                <p className="mt-1 flex items-center gap-2 text-sm text-sky-300">
                  <HeartPulse className="h-4 w-4" />
                  {rutinaActual.recomendacion_recuperacion}
                </p>
              )}
            </div>

            {!rutinaActual.es_descanso_activo && (
              <div className="flex flex-wrap gap-2">
                {!sesionId ? (
                  <button
                    type="button"
                    onClick={() => void iniciarSesion()}
                    className="flex min-h-[46px] items-center gap-2 rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 hover:bg-emerald-400"
                  >
                    <Play className="h-4 w-4" />
                    Iniciar sesion guiada
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setModoGuiado(true)}
                      className="flex min-h-[46px] items-center gap-2 rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 hover:bg-emerald-400"
                    >
                      <Play className="h-4 w-4" />
                      Reanudar modo guiado
                    </button>
                    <button
                      type="button"
                      onClick={() => void finalizarSesion()}
                      className="flex min-h-[46px] items-center gap-2 rounded-xl bg-sky-500 px-5 text-sm font-semibold text-zinc-950 hover:bg-sky-400"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Finalizar sesion
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          {!rutinaActual.es_descanso_activo && calentamientoDia.length > 0 && (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
              <div className="flex items-center gap-2 text-amber-300">
                <Flame className="h-4 w-4" />
                <h3 className="text-sm font-bold">
                  Calentamiento preventivo incluido al iniciar (
                  {calentamientoDia.length} pasos · ~3 min)
                </h3>
              </div>
              <div className="mt-2.5 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {calentamientoDia.map((paso) => (
                  <div
                    key={paso.id}
                    className="rounded-xl border border-amber-500/20 bg-zinc-950/70 p-2.5 text-xs"
                  >
                    <p className="font-semibold text-zinc-100">
                      {paso.orden}. {paso.titulo}
                    </p>
                    <p className="mt-0.5 text-[11px] text-amber-200/80">
                      {paso.duracion_segundos}s · {paso.zona}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid gap-4 lg:grid-cols-2">
            {rutinaActual.ejercicios.map((ej) => {
              const cat = ej.catalogo;
              const vals = inputsEjercicio[ej.ejercicio_id] ?? {
                peso: 0,
                reps: ej.repeticiones_min,
                rpe: 8,
              };
              const registradas = seriesPorEjercicio[ej.ejercicio_id] ?? [];
              const completado = registradas.length >= ej.series_objetivo;

              return (
                <article
                  key={ej.id}
                  className={`flex flex-col justify-between rounded-2xl border p-5 ${
                    completado
                      ? "border-emerald-500/40 bg-zinc-900/80"
                      : "border-zinc-800 bg-zinc-900/70"
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-start gap-4">
                      {cat?.ruta_animacion && (
                        <div className="h-28 w-28 shrink-0 overflow-hidden rounded-xl border border-zinc-700 bg-white">
                          <Image
                            src={cat.ruta_animacion}
                            alt={cat.nombre}
                            width={180}
                            height={180}
                            unoptimized
                            className="h-full w-full object-contain"
                          />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-block rounded-md bg-zinc-800 px-2 py-0.5 text-[11px] font-semibold uppercase text-emerald-400">
                            {cat?.grupo_muscular} · {cat?.musculo_objetivo}
                          </span>
                          {completado && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/20 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                              <CheckCircle2 className="h-3 w-3" />
                              Completado ({registradas.length}/
                              {ej.series_objetivo})
                            </span>
                          )}
                        </div>
                        <h3 className="mt-1 text-base font-bold text-zinc-50">
                          {ej.orden}. {cat?.nombre ?? "Ejercicio"}
                        </h3>
                        <p className="mt-1 text-xs text-zinc-400">
                          Objetivo: {ej.series_objetivo} series ×{" "}
                          {ej.repeticiones_min}-{ej.repeticiones_max} reps ·
                          Equipo: {cat?.equipamiento_requerido}
                        </p>
                        {ej.marca_anterior && (
                          <p className="mt-1 inline-flex items-center gap-1 rounded-md bg-sky-500/10 px-2 py-0.5 text-xs font-medium text-sky-300">
                            <Dumbbell className="h-3.5 w-3.5" />
                            Marca anterior: {ej.marca_anterior.peso_usado_kg} kg
                            × {ej.marca_anterior.repeticiones_completadas} reps
                          </p>
                        )}
                      </div>
                    </div>

                    {cat?.claves_tecnica_segura &&
                      cat.claves_tecnica_segura.length > 0 && (
                        <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3">
                          <p className="flex items-center gap-1.5 text-xs font-semibold text-zinc-300">
                            <ShieldAlert className="h-3.5 w-3.5 text-amber-400" />
                            3 claves de tecnica segura
                          </p>
                          <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-zinc-400">
                            {cat.claves_tecnica_segura.slice(0, 3).map((cue) => (
                              <li key={cue}>{cue}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                  </div>

                  {/* Controles tactiles >= 44px para registrar serie */}
                  <div className="mt-4 space-y-3 border-t border-zinc-800 pt-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <p className="mb-1 text-xs text-zinc-400">Peso (kg)</p>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setInputsEjercicio((p) => ({
                                ...p,
                                [ej.ejercicio_id]: {
                                  ...vals,
                                  peso: Math.max(0, vals.peso - 1.25),
                                },
                              }))
                            }
                            className="min-h-[44px] min-w-[44px] rounded-xl border border-zinc-700 bg-zinc-950 text-lg font-bold"
                          >
                            -
                          </button>
                          <span className="flex-1 text-center font-mono text-sm font-bold">
                            {vals.peso}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setInputsEjercicio((p) => ({
                                ...p,
                                [ej.ejercicio_id]: {
                                  ...vals,
                                  peso: vals.peso + 1.25,
                                },
                              }))
                            }
                            className="min-h-[44px] min-w-[44px] rounded-xl border border-zinc-700 bg-zinc-950 text-lg font-bold"
                          >
                            +
                          </button>
                        </div>
                      </div>

                      <div>
                        <p className="mb-1 text-xs text-zinc-400">Reps</p>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setInputsEjercicio((p) => ({
                                ...p,
                                [ej.ejercicio_id]: {
                                  ...vals,
                                  reps: Math.max(1, vals.reps - 1),
                                },
                              }))
                            }
                            className="min-h-[44px] min-w-[44px] rounded-xl border border-zinc-700 bg-zinc-950 text-lg font-bold"
                          >
                            -
                          </button>
                          <span className="flex-1 text-center font-mono text-sm font-bold">
                            {vals.reps}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setInputsEjercicio((p) => ({
                                ...p,
                                [ej.ejercicio_id]: {
                                  ...vals,
                                  reps: vals.reps + 1,
                                },
                              }))
                            }
                            className="min-h-[44px] min-w-[44px] rounded-xl border border-zinc-700 bg-zinc-950 text-lg font-bold"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={vals.reps < 1}
                      onClick={() => void registrarSerie(ej)}
                      className={`flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-45 ${
                        completado
                          ? "border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                          : "bg-emerald-500 text-zinc-950 hover:bg-emerald-400"
                      }`}
                    >
                      {completado
                        ? `+ Serie extra (${registradas.length} / ${ej.series_objetivo} completadas)`
                        : `Registrar Serie ${registradas.length + 1} / ${ej.series_objetivo}`}
                    </button>

                    {registradas.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {registradas.map((s) => (
                          <span
                            key={s.serie}
                            className="rounded-lg bg-zinc-800 px-2.5 py-1 font-mono text-xs text-zinc-200"
                          >
                            S{s.serie}: {s.peso}kg × {s.reps}
                          </span>
                        ))}
                      </div>
                    )}

                    {sobrecargaMsg[ej.ejercicio_id] && (
                      <p className="flex items-start gap-1.5 rounded-lg bg-emerald-500/10 p-2.5 text-xs text-emerald-300">
                        <TrendingUp className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>{sobrecargaMsg[ej.ejercicio_id]}</span>
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Calculadora dinamica de discos integrada en /entrenar */}
      <CalculadoraDiscosWidget
        inventarioInicial={inventarioDiscos}
        onInventarioGuardado={(inv) => setInventarioDiscos(inv)}
      />
    </div>
  );
}
