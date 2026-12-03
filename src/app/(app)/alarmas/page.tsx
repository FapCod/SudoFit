"use client";

import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import {
  Bell,
  BellOff,
  BellRing,
  Footprints,
  Loader2,
  Music,
  Play,
  Plus,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { usePwaRuntime } from "@/components/PwaRuntimeProvider";
import {
  CATALOGO_SONIDOS_ALARMA,
  guardarPreferenciasSonido,
  obtenerPreferenciasSonido,
  PREFS_SONIDO_DEFAULT,
  reproducirClickSuave,
  reproducirSonidoAlarma,
  suscribirPreferenciasSonido,
  vibrarDispositivoAlarma,
  type PreferenciasSonido,
  type TipoSonidoAlarma,
} from "@/lib/alarmas/motor-alarmas-pwa";

const DIAS_ETIQUETAS = [
  { id: 1, label: "L" },
  { id: 2, label: "M" },
  { id: 3, label: "X" },
  { id: 4, label: "J" },
  { id: 5, label: "V" },
  { id: 6, label: "S" },
  { id: 7, label: "D" },
];

type ObjetivoModalSonido =
  | { tipo: "global" }
  | { tipo: "alarma"; id: string; etiqueta: string }
  | null;

export default function AlarmasPage() {
  const {
    alarmas,
    recargarAlarmas,
    escritorioActivo,
    escritorioIntervaloMin,
    escritorioSegundosRestantes,
    toggleEscritorio,
    cambiarIntervaloEscritorio,
    dispararAlarmaPrueba,
    ejecutarConResiliencia,
  } = usePwaRuntime();

  const [etiqueta, setEtiqueta] = useState("");
  const [horaAlarma, setHoraAlarma] = useState("15:00");
  const [diasSemana, setDiasSemana] = useState<number[]>([1, 2, 3, 4, 5]);
  const [sonidoActivo, setSonidoActivo] = useState(true);
  const [sonidoNuevaAlarma, setSonidoNuevaAlarma] =
    useState<TipoSonidoAlarma>("campana_suave");
  const prefsSonido = useSyncExternalStore(
    suscribirPreferenciasSonido,
    obtenerPreferenciasSonido,
    () => PREFS_SONIDO_DEFAULT,
  );
  const [modalSonido, setModalSonido] = useState<ObjetivoModalSonido>(null);
  const [guardando, setGuardando] = useState(false);

  const [pasosInput, setPasosInput] = useState("");
  const [pasosInicial, setPasosInicial] = useState<string | null>(null);

  const [permisoNotif, setPermisoNotif] = useState<string>("default");
  const [eliminandoIds, setEliminandoIds] = useState<string[]>([]);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    void Promise.resolve().then(() => {
      if (typeof Notification === "undefined") {
        setPermisoNotif("unsupported");
      } else {
        setPermisoNotif(Notification.permission);
      }
    });

    fetch("/api/private/nutricion/resumen", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const pasos = json?.resumen_diario?.pasos_diarios;
        if (typeof pasos === "number" && pasos > 0) {
          setPasosInput(String(pasos));
          setPasosInicial(String(pasos));
        }
      })
      .catch(() => null);
  }, []);

  const solicitarPermisoNotificaciones = async () => {
    if (typeof Notification === "undefined") {
      setPermisoNotif("unsupported");
      return;
    }
    const permiso = await Notification.requestPermission();
    setPermisoNotif(permiso);
  };

  const toggleDia = (dia: number) => {
    setDiasSemana((prev) => {
      const existe = prev.includes(dia);
      const next = existe ? prev.filter((d) => d !== dia) : [...prev, dia];
      return next.length > 0 ? next.sort((a, b) => a - b) : [dia];
    });
  };

  const actualizarSonidoGlobal = (
    campo: "predeterminado" | "descanso_entrenamiento",
    valor: TipoSonidoAlarma,
  ) => {
    const next: PreferenciasSonido = {
      ...prefsSonido,
      [campo]: valor,
    };
    guardarPreferenciasSonido(next);
    reproducirSonidoAlarma(valor);
    setMensaje("Preferencia de sonido actualizada.");
  };

  const actualizarSonidoAlarmaIndividual = (
    alarmaId: string,
    valor: TipoSonidoAlarma,
  ) => {
    const next: PreferenciasSonido = {
      ...prefsSonido,
      por_alarma: {
        ...prefsSonido.por_alarma,
        [alarmaId]: valor,
      },
    };
    guardarPreferenciasSonido(next);
    reproducirSonidoAlarma(valor);
    setMensaje("Tono de alarma actualizado.");
  };

  const nombreTono = (id: TipoSonidoAlarma) =>
    CATALOGO_SONIDOS_ALARMA.find((s) => s.id === id)?.nombre ?? "Campana Suave";

  const alarmaValida =
    etiqueta.trim().length >= 2 &&
    /^([01]\d|2[0-3]):[0-5]\d$/.test(horaAlarma) &&
    diasSemana.length > 0;

  const crearAlarma = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setMensaje(null);

    if (!alarmaValida) {
      setErrorMsg("Ingresa una etiqueta (minimo 2 caracteres) y hora valida.");
      return;
    }

    setGuardando(true);
    try {
      const res = await fetch("/api/private/alarmas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          etiqueta: etiqueta.trim(),
          hora_alarma: horaAlarma,
          dias_semana: diasSemana,
          sonido_activo: sonidoActivo,
          activa: true,
        }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok) {
        if (json?.alarma?.id) {
          actualizarSonidoAlarmaIndividual(json.alarma.id, sonidoNuevaAlarma);
        }
        setEtiqueta("");
        await recargarAlarmas();
        setMensaje("Alarma programada con tu tono seleccionado.");
      } else {
        setErrorMsg("No se pudo guardar la alarma.");
      }
    } finally {
      setGuardando(false);
    }
  };

  const toggleAlarma = async (
    id: string,
    campo: "activa" | "sonido_activo",
    valor: boolean,
  ) => {
    await fetch(`/api/private/alarmas/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ [campo]: valor }),
    });
    await recargarAlarmas();
  };

  const eliminarAlarma = async (id: string, etiquetaAlarma: string) => {
    if (eliminandoIds.includes(id)) return;
    setErrorMsg(null);
    reproducirClickSuave();
    vibrarDispositivoAlarma([40]);
    setEliminandoIds((prev) => [...prev, id]);

    try {
      const [res] = await Promise.all([
        fetch(`/api/private/alarmas/${id}`, {
          method: "DELETE",
          credentials: "include",
        }),
        new Promise((resolve) => setTimeout(resolve, 320)),
      ]);
      if (res.ok) {
        await recargarAlarmas();
        setMensaje(`Alarma "${etiquetaAlarma}" eliminada.`);
      } else {
        setErrorMsg("No se pudo eliminar la alarma.");
      }
    } catch {
      setErrorMsg("Error de red al eliminar la alarma.");
    } finally {
      setEliminandoIds((prev) => prev.filter((item) => item !== id));
    }
  };

  const pasosNum = Number(pasosInput);
  const pasosValidos =
    pasosInput.trim() !== "" &&
    Number.isInteger(pasosNum) &&
    pasosNum >= 1 &&
    pasosNum <= 100000 &&
    pasosInput.trim() !== pasosInicial;

  const guardarPasos = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setMensaje(null);

    if (!pasosValidos) {
      setErrorMsg(
        "Ingresa un numero positivo distinto al actual para actualizar tus pasos.",
      );
      return;
    }

    await ejecutarConResiliencia({
      endpoint: "/api/private/nutricion/actividad",
      metodo: "PATCH",
      payload: { pasos_diarios: pasosNum },
    });
    setPasosInicial(String(pasosNum));
    setMensaje("Pasos diarios actualizados.");
  };

  const mins = Math.floor(escritorioSegundosRestantes / 60);
  const secs = escritorioSegundosRestantes % 60;

  return (
    <div className="min-w-0 max-w-full space-y-6 overflow-x-hidden">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-zinc-50">
            Alarmas Internas y Pausas Activas
          </h1>
          <p className="text-sm text-zinc-400">
            Ejecucion 100% local mediante Service Worker, Web Notifications y
            sonido en navegador (sin APIs externas).
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:shrink-0">
          <button
            type="button"
            onClick={() => setModalSonido({ tipo: "global" })}
            className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-xs font-semibold text-zinc-200 hover:bg-zinc-800"
          >
            <Music className="h-4 w-4 shrink-0 text-emerald-400" />
            <span className="truncate">
              Cambiar tonos ({nombreTono(prefsSonido.predeterminado)})
            </span>
          </button>
          <button
            type="button"
            onClick={() =>
              dispararAlarmaPrueba(undefined, prefsSonido.predeterminado)
            }
            className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 hover:bg-emerald-400"
          >
            <BellRing className="h-4 w-4 shrink-0" />
            Probar alarma
          </button>
        </div>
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

      {/* Permisos PWA + Temporizador ciclico de escritorio */}
      <section className="grid min-w-0 gap-4 lg:grid-cols-2">
        <div className="min-w-0 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 sm:p-5">
          <h2 className="text-base font-semibold text-zinc-100">
            Temporizador Ciclico de Escritorio (PC)
          </h2>
          <p className="mt-1 text-xs text-zinc-400">
            Recuerda pararte cada 45 o 60 minutos mientras trabajas sentado.
          </p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="grid grid-cols-2 gap-2 sm:flex">
              {([45, 60] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => cambiarIntervaloEscritorio(m)}
                  className={`min-h-[44px] rounded-xl border px-3 text-sm font-semibold ${
                    escritorioIntervaloMin === m
                      ? "border-emerald-500 bg-emerald-500/15 text-emerald-300"
                      : "border-zinc-700 bg-zinc-950 text-zinc-400"
                  }`}
                >
                  Cada {m} min
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={toggleEscritorio}
              className={`min-h-[44px] w-full flex-1 rounded-xl px-4 text-sm font-semibold sm:w-auto ${
                escritorioActivo
                  ? "bg-rose-500/20 text-rose-300 hover:bg-rose-500/30"
                  : "bg-emerald-500 text-zinc-950 hover:bg-emerald-400"
              }`}
            >
              {escritorioActivo
                ? `Detener (${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")})`
                : "Iniciar temporizador PC"}
            </button>
          </div>
        </div>

        <div className="min-w-0 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 sm:p-5">
          <h2 className="text-base font-semibold text-zinc-100">
            Notificaciones del Navegador y Pasos Diarios
          </h2>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <span className="rounded-lg bg-zinc-950 px-3 py-1.5 text-xs text-zinc-300">
              Permiso actual: <strong>{permisoNotif}</strong>
            </span>
            {permisoNotif !== "granted" && (
              <button
                type="button"
                onClick={() => void solicitarPermisoNotificaciones()}
                className="min-h-[44px] rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 text-xs font-semibold text-emerald-300"
              >
                Permitir notificaciones PWA
              </button>
            )}
          </div>

          <form onSubmit={guardarPasos} className="mt-4 flex flex-col gap-2 sm:flex-row">
            <div className="relative min-w-0 flex-1">
              <Footprints className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                type="number"
                min={1}
                max={100000}
                value={pasosInput}
                onChange={(e) => setPasosInput(e.target.value)}
                placeholder="Pasos de hoy (ej. 8500)"
                className="min-h-[44px] w-full rounded-xl border border-zinc-700 bg-zinc-950 pr-3 pl-9 text-sm text-zinc-100"
              />
            </div>
            <button
              type="submit"
              disabled={!pasosValidos}
              className="min-h-[44px] shrink-0 rounded-xl border border-zinc-700 bg-zinc-800 px-4 text-xs font-semibold text-zinc-100 hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-45"
            >
              Guardar pasos
            </button>
          </form>
        </div>
      </section>

      {/* Crear nueva alarma */}
      <form
        onSubmit={crearAlarma}
        className="min-w-0 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 sm:p-5"
      >
        <h2 className="text-base font-semibold text-zinc-100">
          Programar nueva alarma interna
        </h2>
        <div className="mt-4 grid min-w-0 gap-4 sm:grid-cols-4">
          <div className="min-w-0 sm:col-span-2">
            <label className="mb-1 block text-xs text-zinc-400">Etiqueta</label>
            <input
              type="text"
              required
              minLength={2}
              value={etiqueta}
              onChange={(e) => setEtiqueta(e.target.value)}
              placeholder="Ej. Pararse 5 min y tomar 250 ml de agua"
              className="min-h-[46px] w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 text-sm text-zinc-100"
            />
          </div>
          <div className="min-w-0">
            <label className="mb-1 block text-xs text-zinc-400">Hora</label>
            <input
              type="time"
              required
              value={horaAlarma}
              onChange={(e) => setHoraAlarma(e.target.value)}
              className="min-h-[46px] w-full min-w-0 rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 text-sm text-zinc-100"
            />
          </div>
          <div className="min-w-0">
            <label className="mb-1 block text-xs text-zinc-400">
              Tono de alarma
            </label>
            <select
              value={sonidoNuevaAlarma}
              onChange={(e) => {
                const tono = e.target.value as TipoSonidoAlarma;
                setSonidoNuevaAlarma(tono);
                reproducirSonidoAlarma(tono);
              }}
              className="min-h-[46px] w-full min-w-0 rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-sm text-zinc-100"
            >
              {CATALOGO_SONIDOS_ALARMA.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nombre}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="grid grid-cols-7 gap-1.5 sm:flex sm:flex-wrap">
            {DIAS_ETIQUETAS.map((d) => {
              const on = diasSemana.includes(d.id);
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => toggleDia(d.id)}
                  className={`flex h-11 w-full items-center justify-center rounded-xl border text-xs font-bold sm:w-11 ${
                    on
                      ? "border-emerald-500 bg-emerald-500 text-zinc-950"
                      : "border-zinc-700 bg-zinc-950 text-zinc-400"
                  }`}
                >
                  {d.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setSonidoActivo((v) => !v)}
              className="flex min-h-[44px] items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 text-xs font-medium text-zinc-200"
            >
              {sonidoActivo ? (
                <Volume2 className="h-4 w-4 text-emerald-400" />
              ) : (
                <VolumeX className="h-4 w-4 text-zinc-500" />
              )}
              {sonidoActivo ? "Con sonido" : "Silencio"}
            </button>

            <button
              type="submit"
              disabled={guardando || !alarmaValida}
              className="flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Plus className="h-4 w-4" />
              Agregar alarma
            </button>
          </div>
        </div>
      </form>

      {/* Listado de alarmas con boton modal para cambiar tono */}
      <section className="min-w-0 space-y-3">
        <h2 className="text-base font-semibold text-zinc-100">
          Tus alarmas configuradas ({alarmas.length})
        </h2>
        {alarmas.length === 0 ? (
          <p className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5 text-sm text-zinc-400">
            No tienes alarmas creadas aun.
          </p>
        ) : (
          <div className="grid min-w-0 gap-3 md:grid-cols-2">
            {alarmas.map((a) => {
              const tonoAlarma =
                prefsSonido.por_alarma[a.id] ?? prefsSonido.predeterminado;
              const eliminando = eliminandoIds.includes(a.id);
              return (
                <div
                  key={a.id}
                  className={`flex min-w-0 flex-col justify-between gap-3 overflow-hidden rounded-2xl border p-4 transition-all duration-300 ease-out ${
                    eliminando
                      ? "pointer-events-none -translate-x-4 scale-95 border-rose-500/60 bg-rose-500/15 opacity-0"
                      : a.activa
                        ? "border-zinc-700 bg-zinc-900/70"
                        : "border-zinc-800/60 bg-zinc-950/50 opacity-65"
                  }`}
                >
                  <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-xl font-bold text-zinc-50">
                        {a.hora_alarma.slice(0, 5)}
                      </p>
                      <p className="break-words text-sm text-zinc-300">
                        {a.etiqueta}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-1">
                        {DIAS_ETIQUETAS.map((d) => (
                          <span
                            key={d.id}
                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                              a.dias_semana.includes(d.id)
                                ? "bg-emerald-500/20 text-emerald-300"
                                : "bg-zinc-800 text-zinc-600"
                            }`}
                          >
                            {d.label}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          void toggleAlarma(
                            a.id,
                            "sonido_activo",
                            !a.sonido_activo,
                          )
                        }
                        className="flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border border-zinc-700 text-zinc-300 hover:bg-zinc-800"
                        aria-label="Alternar sonido"
                      >
                        {a.sonido_activo ? (
                          <Volume2 className="h-4 w-4 text-emerald-400" />
                        ) : (
                          <VolumeX className="h-4 w-4 text-zinc-500" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void toggleAlarma(a.id, "activa", !a.activa)
                        }
                        className="flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border border-zinc-700 text-zinc-300 hover:bg-zinc-800"
                        aria-label="Activar o pausar alarma"
                      >
                        {a.activa ? (
                          <Bell className="h-4 w-4 text-emerald-400" />
                        ) : (
                          <BellOff className="h-4 w-4 text-zinc-500" />
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={eliminando}
                        onClick={() => void eliminarAlarma(a.id, a.etiqueta)}
                        className="flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border border-zinc-700 text-rose-400 hover:bg-rose-500/15 disabled:opacity-60"
                        aria-label="Eliminar alarma"
                      >
                        {eliminando ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800 pt-2.5 text-xs">
                    <span className="flex items-center gap-1.5 text-zinc-400">
                      <Music className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      Tono:{" "}
                      <strong className="text-zinc-200">
                        {nombreTono(tonoAlarma)}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setModalSonido({
                          tipo: "alarma",
                          id: a.id,
                          etiqueta: a.etiqueta,
                        })
                      }
                      className="min-h-[36px] shrink-0 rounded-lg border border-zinc-700 bg-zinc-950 px-3 font-medium text-emerald-300 hover:bg-zinc-800"
                    >
                      Cambiar tono
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Modal bajo demanda: Biblioteca de Sonidos de Alarma y Entrenamiento */}
      {modalSonido && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Biblioteca de sonidos de alarma"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-zinc-700 bg-zinc-900 p-5 shadow-2xl">
            <div className="flex items-center justify-between gap-2 border-b border-zinc-800 pb-3">
              <div className="flex items-center gap-2 text-emerald-400">
                <Music className="h-5 w-5" />
                <div>
                  <h2 className="text-base font-bold text-zinc-50">
                    Biblioteca de Sonidos
                  </h2>
                  <p className="text-xs text-zinc-400">
                    {modalSonido.tipo === "alarma"
                      ? `Elige el tono para: ${modalSonido.etiqueta}`
                      : "Configura tus tonos predeterminados para pausas y descanso"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalSonido(null)}
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
                aria-label="Cerrar selector de sonidos"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {modalSonido.tipo === "global" && (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">
                    Pausas activas / Temporizador PC
                  </label>
                  <select
                    value={prefsSonido.predeterminado}
                    onChange={(e) =>
                      actualizarSonidoGlobal(
                        "predeterminado",
                        e.target.value as TipoSonidoAlarma,
                      )
                    }
                    className="min-h-[44px] w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-sm text-zinc-100"
                  >
                    {CATALOGO_SONIDOS_ALARMA.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nombre}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">
                    Fin de descanso en /entrenar
                  </label>
                  <select
                    value={prefsSonido.descanso_entrenamiento}
                    onChange={(e) =>
                      actualizarSonidoGlobal(
                        "descanso_entrenamiento",
                        e.target.value as TipoSonidoAlarma,
                      )
                    }
                    className="min-h-[44px] w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-sm text-zinc-100"
                  >
                    {CATALOGO_SONIDOS_ALARMA.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nombre}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {CATALOGO_SONIDOS_ALARMA.map((tono) => {
                const seleccionado =
                  modalSonido.tipo === "alarma"
                    ? (prefsSonido.por_alarma[modalSonido.id] ??
                        prefsSonido.predeterminado) === tono.id
                    : prefsSonido.predeterminado === tono.id;

                return (
                  <div
                    key={tono.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border p-3 ${
                      seleccionado
                        ? "border-emerald-500 bg-emerald-500/15"
                        : "border-zinc-800 bg-zinc-950/70"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (modalSonido.tipo === "alarma") {
                          actualizarSonidoAlarmaIndividual(
                            modalSonido.id,
                            tono.id,
                          );
                        } else {
                          actualizarSonidoGlobal("predeterminado", tono.id);
                        }
                      }}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="text-xs font-bold text-zinc-100">
                        {tono.nombre}
                      </p>
                      <p className="text-[11px] text-zinc-400">
                        {tono.descripcion}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => reproducirSonidoAlarma(tono.id)}
                      className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 text-emerald-400 hover:bg-zinc-800"
                      aria-label={`Escuchar ${tono.nombre}`}
                    >
                      <Play className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setModalSonido(null)}
                className="min-h-[44px] rounded-xl bg-emerald-500 px-6 text-sm font-semibold text-zinc-950 hover:bg-emerald-400"
              >
                Listo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
