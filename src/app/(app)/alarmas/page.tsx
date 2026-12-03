"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  Bell,
  BellOff,
  BellRing,
  Footprints,
  Music,
  Play,
  Plus,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { usePwaRuntime } from "@/components/PwaRuntimeProvider";
import {
  CATALOGO_SONIDOS_ALARMA,
  guardarPreferenciasSonido,
  obtenerPreferenciasSonido,
  reproducirSonidoAlarma,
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
  const [prefsSonido, setPrefsSonido] = useState<PreferenciasSonido>(() =>
    obtenerPreferenciasSonido(),
  );
  const [guardando, setGuardando] = useState(false);

  const [pasosInput, setPasosInput] = useState("");
  const [pasosInicial, setPasosInicial] = useState<string | null>(null);

  const [permisoNotif, setPermisoNotif] = useState<string>(() =>
    typeof Notification !== "undefined" ? Notification.permission : "unsupported",
  );
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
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
    setPrefsSonido(next);
    guardarPreferenciasSonido(next);
    reproducirSonidoAlarma(valor);
    setMensaje("Preferencia de sonido actualizada y guardada localmente.");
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
    setPrefsSonido(next);
    guardarPreferenciasSonido(next);
    reproducirSonidoAlarma(valor);
  };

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

  const eliminarAlarma = async (id: string) => {
    await fetch(`/api/private/alarmas/${id}`, {
      method: "DELETE",
      credentials: "include",
    });
    await recargarAlarmas();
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
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-zinc-50">
            Alarmas Internas y Pausas Activas
          </h1>
          <p className="text-sm text-zinc-400">
            Ejecucion 100% local mediante Service Worker, Web Notifications y
            multiples tonos en navegador (sin APIs externas).
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            dispararAlarmaPrueba(undefined, prefsSonido.predeterminado)
          }
          className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 hover:bg-emerald-400"
        >
          <BellRing className="h-4 w-4" />
          Probar alarma y sonido
        </button>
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

      {/* Selector de Tonos y Sonidos de Alarma */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
        <div className="flex items-center gap-2 text-emerald-400">
          <Music className="h-5 w-5" />
          <h2 className="text-base font-bold text-zinc-50">
            Biblioteca de Sonidos de Alarma y Entrenamiento
          </h2>
        </div>
        <p className="mt-1 text-xs text-zinc-400">
          Escucha cada tono y elige cual usar por defecto para tus pausas
          activas y para el fin de descanso entre series.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-zinc-400">
              Sonido predeterminado para pausas activas / PC
            </label>
            <div className="flex gap-2">
              <select
                value={prefsSonido.predeterminado}
                onChange={(e) =>
                  actualizarSonidoGlobal(
                    "predeterminado",
                    e.target.value as TipoSonidoAlarma,
                  )
                }
                className="min-h-[44px] flex-1 rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-sm text-zinc-100"
              >
                {CATALOGO_SONIDOS_ALARMA.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nombre}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() =>
                  reproducirSonidoAlarma(prefsSonido.predeterminado)
                }
                className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-xs font-semibold text-emerald-300 hover:bg-zinc-800"
              >
                <Play className="h-3.5 w-3.5" />
                Escuchar
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-zinc-400">
              Sonido de fin de descanso en /entrenar
            </label>
            <div className="flex gap-2">
              <select
                value={prefsSonido.descanso_entrenamiento}
                onChange={(e) =>
                  actualizarSonidoGlobal(
                    "descanso_entrenamiento",
                    e.target.value as TipoSonidoAlarma,
                  )
                }
                className="min-h-[44px] flex-1 rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-sm text-zinc-100"
              >
                {CATALOGO_SONIDOS_ALARMA.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nombre}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() =>
                  reproducirSonidoAlarma(prefsSonido.descanso_entrenamiento)
                }
                className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-xs font-semibold text-sky-300 hover:bg-zinc-800"
              >
                <Play className="h-3.5 w-3.5" />
                Escuchar
              </button>
            </div>
          </div>
        </div>

        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          {CATALOGO_SONIDOS_ALARMA.map((tono) => (
            <button
              key={tono.id}
              type="button"
              onClick={() => reproducirSonidoAlarma(tono.id)}
              className="flex min-h-[52px] items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-950/70 px-3 py-2 text-left transition hover:border-emerald-500/40"
            >
              <div>
                <p className="text-xs font-semibold text-zinc-100">
                  {tono.nombre}
                </p>
                <p className="text-[11px] text-zinc-400">{tono.descripcion}</p>
              </div>
              <Play className="h-4 w-4 shrink-0 text-emerald-400" />
            </button>
          ))}
        </div>
      </section>

      {/* Permisos PWA + Temporizador ciclico de escritorio */}
      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
          <h2 className="text-base font-semibold text-zinc-100">
            Temporizador Ciclico de Escritorio (PC)
          </h2>
          <p className="mt-1 text-xs text-zinc-400">
            Recuerda pararte cada 45 o 60 minutos mientras trabajas sentado.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <div className="flex gap-2">
              {([45, 60] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => cambiarIntervaloEscritorio(m)}
                  className={`min-h-[44px] rounded-xl border px-4 text-sm font-semibold ${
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
              className={`min-h-[44px] flex-1 rounded-xl px-4 text-sm font-semibold ${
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

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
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

          <form onSubmit={guardarPasos} className="mt-4 flex gap-2">
            <div className="relative flex-1">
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
              className="min-h-[44px] rounded-xl border border-zinc-700 bg-zinc-800 px-4 text-xs font-semibold text-zinc-100 hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-45"
            >
              Guardar pasos
            </button>
          </form>
        </div>
      </section>

      {/* Crear nueva alarma */}
      <form
        onSubmit={crearAlarma}
        className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5"
      >
        <h2 className="text-base font-semibold text-zinc-100">
          Programar nueva alarma interna
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-4">
          <div className="sm:col-span-2">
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
          <div>
            <label className="mb-1 block text-xs text-zinc-400">Hora</label>
            <input
              type="time"
              required
              value={horaAlarma}
              onChange={(e) => setHoraAlarma(e.target.value)}
              className="min-h-[46px] w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 text-sm text-zinc-100"
            />
          </div>
          <div>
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
              className="min-h-[46px] w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-sm text-zinc-100"
            >
              {CATALOGO_SONIDOS_ALARMA.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nombre}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-1.5">
            {DIAS_ETIQUETAS.map((d) => {
              const on = diasSemana.includes(d.id);
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => toggleDia(d.id)}
                  className={`flex h-11 w-11 items-center justify-center rounded-xl border text-xs font-bold ${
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

          <div className="flex items-center gap-3">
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

      {/* Listado de alarmas con selector de tono por alarma */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-zinc-100">
          Tus alarmas configuradas ({alarmas.length})
        </h2>
        {alarmas.length === 0 ? (
          <p className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5 text-sm text-zinc-400">
            No tienes alarmas creadas aun.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {alarmas.map((a) => {
              const tonoAlarma =
                prefsSonido.por_alarma[a.id] ?? prefsSonido.predeterminado;
              return (
                <div
                  key={a.id}
                  className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 ${
                    a.activa
                      ? "border-zinc-700 bg-zinc-900/70"
                      : "border-zinc-800/60 bg-zinc-950/50 opacity-65"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-xl font-bold text-zinc-50">
                        {a.hora_alarma.slice(0, 5)}
                      </p>
                      <p className="truncate text-sm text-zinc-300">
                        {a.etiqueta}
                      </p>
                      <div className="mt-1.5 flex gap-1">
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
                        className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-zinc-700 text-zinc-300 hover:bg-zinc-800"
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
                        className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-zinc-700 text-zinc-300 hover:bg-zinc-800"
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
                        onClick={() => void eliminarAlarma(a.id)}
                        className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-zinc-700 text-rose-400 hover:bg-rose-500/15"
                        aria-label="Eliminar alarma"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 border-t border-zinc-800 pt-2.5">
                    <Music className="h-3.5 w-3.5 text-zinc-500" />
                    <select
                      value={tonoAlarma}
                      onChange={(e) =>
                        actualizarSonidoAlarmaIndividual(
                          a.id,
                          e.target.value as TipoSonidoAlarma,
                        )
                      }
                      aria-label={`Tono para ${a.etiqueta}`}
                      className="min-h-[36px] flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 text-xs text-zinc-200"
                    >
                      {CATALOGO_SONIDOS_ALARMA.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.nombre}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => reproducirSonidoAlarma(tonoAlarma)}
                      className="min-h-[36px] rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 text-xs text-emerald-400 hover:bg-zinc-800"
                    >
                      Probar
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
