"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { BellRing, CheckCircle2, Clock, Droplets, X } from "lucide-react";
import {
  encolarOperacionOffline,
  obtenerColaOffline,
  sincronizarCatalogoLocal,
  sincronizarColaOffline,
} from "@/lib/cache/indexeddb";
import {
  alarmaCorrespondeAHora,
  desbloquearAudioAlarma,
  dispararNotificacionAlarma,
  obtenerPreferenciasSonido,
  registrarServiceWorkerSudoFit,
  reproducirSonidoAlarma,
  vibrarDispositivoAlarma,
  type AlarmaProgramada,
  type TipoSonidoAlarma,
} from "@/lib/alarmas/motor-alarmas-pwa";

interface PwaRuntimeContextValue {
  isOnline: boolean;
  colaPendiente: number;
  catalogoEstado: { listo: boolean; total: number; desdeCache: boolean };
  alarmas: AlarmaProgramada[];
  recargarAlarmas: () => Promise<void>;
  sincronizarAhora: () => Promise<void>;
  ejecutarConResiliencia: (params: {
    endpoint: string;
    metodo: "POST" | "PATCH" | "PUT" | "DELETE";
    payload: Record<string, unknown>;
  }) => Promise<{ encoladoOffline: boolean; data: Record<string, unknown> | null }>;
  escritorioActivo: boolean;
  escritorioIntervaloMin: 45 | 60;
  escritorioSegundosRestantes: number;
  puedeInstalarPwa: boolean;
  esAppInstalada: boolean;
  instalarAppPwa: () => Promise<"accepted" | "dismissed" | "no_disponible">;
  toggleEscritorio: () => void;
  cambiarIntervaloEscritorio: (minutos: 45 | 60) => void;
  dispararAlarmaPrueba: (
    etiqueta?: string,
    tipoSonido?: TipoSonidoAlarma,
  ) => void;
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const PwaRuntimeContext = createContext<PwaRuntimeContextValue | null>(null);

export function usePwaRuntime() {
  const ctx = useContext(PwaRuntimeContext);
  if (!ctx) {
    throw new Error("usePwaRuntime debe usarse dentro de PwaRuntimeProvider");
  }
  return ctx;
}

interface AlarmaBannerActiva {
  id: string;
  etiqueta: string;
  sonido_activo: boolean;
}

const DESK_STORAGE_KEY = "sudofit_desk_timer_config";

function subscribeOnline(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

function subscribeStandalone(cb: () => void) {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia("(display-mode: standalone)");
  mq.addEventListener("change", cb);
  window.addEventListener("appinstalled", cb);
  return () => {
    mq.removeEventListener("change", cb);
    window.removeEventListener("appinstalled", cb);
  };
}

function getIsStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function PwaRuntimeProvider({ children }: { children: ReactNode }) {
  const isOnline = useSyncExternalStore(
    subscribeOnline,
    () => (typeof navigator === "undefined" ? true : navigator.onLine),
    () => true,
  );
  const esAppInstalada = useSyncExternalStore(
    subscribeStandalone,
    getIsStandalone,
    () => false,
  );
  const [puedeInstalarPwa, setPuedeInstalarPwa] = useState(false);
  const deferredInstallPromptRef = useRef<BeforeInstallPromptEvent | null>(
    null,
  );
  const [colaPendiente, setColaPendiente] = useState(0);
  const [catalogoEstado, setCatalogoEstado] = useState({
    listo: false,
    total: 0,
    desdeCache: false,
  });
  const [alarmas, setAlarmas] = useState<AlarmaProgramada[]>([]);
  const [alarmaBanner, setAlarmaBanner] = useState<AlarmaBannerActiva | null>(
    null,
  );
  const [accionFeedback, setAccionFeedback] = useState<string | null>(null);

  const [escritorioActivo, setEscritorioActivo] = useState(false);
  const [escritorioIntervaloMin, setEscritorioIntervaloMin] = useState<45 | 60>(
    45,
  );
  const [escritorioSegundosRestantes, setEscritorioSegundosRestantes] =
    useState(45 * 60);

  const ultimosDisparosRef = useRef<Set<string>>(new Set());

  const refrescarCola = useCallback(async () => {
    try {
      const cola = await obtenerColaOffline();
      setColaPendiente(cola.length);
    } catch {
      setColaPendiente(0);
    }
  }, []);

  const sincronizarAhora = useCallback(async () => {
    try {
      const res = await sincronizarColaOffline();
      setColaPendiente(res.pendientes);
    } catch {
      // Sin conexion aun
    }
  }, []);

  const recargarAlarmas = useCallback(async () => {
    try {
      const res = await fetch("/api/private/alarmas", {
        credentials: "include",
      });
      if (!res.ok) return;
      const json = (await res.json()) as {
        ok: boolean;
        alarmas?: AlarmaProgramada[];
      };
      if (json.ok && json.alarmas) {
        setAlarmas(json.alarmas);
      }
    } catch {
      // Offline
    }
  }, []);

  const ejecutarConResiliencia = useCallback(
    async ({
      endpoint,
      metodo,
      payload,
    }: {
      endpoint: string;
      metodo: "POST" | "PATCH" | "PUT" | "DELETE";
      payload: Record<string, unknown>;
    }) => {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        await encolarOperacionOffline({ endpoint, metodo, payload });
        await refrescarCola();
        return { encoladoOffline: true, data: null };
      }

      try {
        const res = await fetch(endpoint, {
          method: metodo,
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(payload),
        });
        const json = (await res.json().catch(() => null)) as Record<
          string,
          unknown
        > | null;
        if (!res.ok) {
          throw new Error(
            (json?.error as string) || "Error procesando la solicitud.",
          );
        }
        return { encoladoOffline: false, data: json };
      } catch (err) {
        if (typeof navigator !== "undefined" && !navigator.onLine) {
          await encolarOperacionOffline({ endpoint, metodo, payload });
          await refrescarCola();
          return { encoladoOffline: true, data: null };
        }
        throw err;
      }
    },
    [refrescarCola],
  );

  // Registro SW + IndexedDB catalogo + sincronizacion automatica al recuperar red
  useEffect(() => {
    void registrarServiceWorkerSudoFit();
    void obtenerColaOffline()
      .then((cola) => setColaPendiente(cola.length))
      .catch(() => setColaPendiente(0));
    void Promise.resolve().then(() => recargarAlarmas());

    sincronizarCatalogoLocal()
      .then((res) => {
        setCatalogoEstado({
          listo: true,
          total: res.total,
          desdeCache: res.desde_cache,
        });
      })
      .catch(() => {
        setCatalogoEstado((prev) => ({ ...prev, listo: false }));
      });

    void Promise.resolve().then(() => {
      try {
        const saved = localStorage.getItem(DESK_STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as {
            activo?: boolean;
            intervalo?: 45 | 60;
          };
          if (parsed.intervalo === 45 || parsed.intervalo === 60) {
            setEscritorioIntervaloMin(parsed.intervalo);
            setEscritorioSegundosRestantes(parsed.intervalo * 60);
          }
          if (typeof parsed.activo === "boolean") {
            setEscritorioActivo(parsed.activo);
          }
        }
      } catch {
        // localStorage no disponible
      }
    });

    const onOnline = () => {
      void sincronizarAhora();
    };

    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      deferredInstallPromptRef.current = e as BeforeInstallPromptEvent;
      setPuedeInstalarPwa(true);
    };

    const onAppInstalled = () => {
      deferredInstallPromptRef.current = null;
      setPuedeInstalarPwa(false);
    };

    window.addEventListener("online", onOnline);
    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onAppInstalled);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, [recargarAlarmas, refrescarCola, sincronizarAhora]);

  const instalarAppPwa = useCallback(async () => {
    const promptEvt = deferredInstallPromptRef.current;
    if (!promptEvt) return "no_disponible" as const;
    try {
      await promptEvt.prompt();
      const choice = await promptEvt.userChoice;
      if (choice.outcome === "accepted") {
        deferredInstallPromptRef.current = null;
        setPuedeInstalarPwa(false);
      }
      return choice.outcome;
    } catch {
      return "no_disponible" as const;
    }
  }, []);

  // Verificador cada 15 segundos de alarmas programadas
  useEffect(() => {
    const evaluar = () => {
      const ahora = new Date();
      const claveMinuto = `${ahora.toISOString().slice(0, 10)}_${ahora.getHours()}:${ahora.getMinutes()}`;

      for (const alarma of alarmas) {
        const key = `${alarma.id}_${claveMinuto}`;
        if (
          !ultimosDisparosRef.current.has(key) &&
          alarmaCorrespondeAHora(alarma, ahora)
        ) {
          ultimosDisparosRef.current.add(key);
          setAlarmaBanner({
            id: alarma.id,
            etiqueta: alarma.etiqueta,
            sonido_activo: alarma.sonido_activo,
          });
          void dispararNotificacionAlarma(alarma);
        }
      }
    };

    evaluar();
    const timer = setInterval(evaluar, 15_000);
    return () => clearInterval(timer);
  }, [alarmas]);

  // Temporizador ciclico de escritorio (45 o 60 min)
  useEffect(() => {
    if (!escritorioActivo) return;

    const tick = setInterval(() => {
      setEscritorioSegundosRestantes((prev) => {
        if (prev <= 1) {
          const alarmaCiclica: AlarmaBannerActiva = {
            id: `escritorio-${Date.now()}`,
            etiqueta: `Ciclo de ${escritorioIntervaloMin} min frente a la PC: levántate 5 min y toma agua`,
            sonido_activo: true,
          };
          setAlarmaBanner(alarmaCiclica);
          void dispararNotificacionAlarma(alarmaCiclica);
          return escritorioIntervaloMin * 60;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(tick);
  }, [escritorioActivo, escritorioIntervaloMin]);

  // Refuerzo acustico y de vibracion mientras el banner de alarma siga abierto (hasta 3 repeticiones)
  useEffect(() => {
    if (!alarmaBanner || !alarmaBanner.sonido_activo || accionFeedback) return;
    let repeticiones = 0;
    const repetidor = setInterval(() => {
      repeticiones += 1;
      if (repeticiones > 3) {
        clearInterval(repetidor);
        return;
      }
      const prefs = obtenerPreferenciasSonido();
      reproducirSonidoAlarma(prefs.predeterminado);
      vibrarDispositivoAlarma();
    }, 3800);

    return () => clearInterval(repetidor);
  }, [accionFeedback, alarmaBanner]);

  const toggleEscritorio = useCallback(() => {
    desbloquearAudioAlarma();
    setEscritorioActivo((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(
          DESK_STORAGE_KEY,
          JSON.stringify({ activo: next, intervalo: escritorioIntervaloMin }),
        );
      } catch {
        // ignorar
      }
      if (next) {
        setEscritorioSegundosRestantes(escritorioIntervaloMin * 60);
      }
      return next;
    });
  }, [escritorioIntervaloMin]);

  const cambiarIntervaloEscritorio = useCallback(
    (minutos: 45 | 60) => {
      desbloquearAudioAlarma();
      setEscritorioIntervaloMin(minutos);
      setEscritorioSegundosRestantes(minutos * 60);
      try {
        localStorage.setItem(
          DESK_STORAGE_KEY,
          JSON.stringify({ activo: escritorioActivo, intervalo: minutos }),
        );
      } catch {
        // ignorar
      }
    },
    [escritorioActivo],
  );

  const dispararAlarmaPrueba = useCallback(
    (etiqueta?: string, tipoSonido?: TipoSonidoAlarma) => {
      const alarmaDemo: AlarmaBannerActiva = {
        id: `prueba-${Date.now()}`,
        etiqueta: etiqueta || "Hora de levantarte 5 min y tomar agua",
        sonido_activo: true,
      };
      setAlarmaBanner(alarmaDemo);
      if (tipoSonido) {
        reproducirSonidoAlarma(tipoSonido);
      }
      void dispararNotificacionAlarma({
        ...alarmaDemo,
        sonido_activo: !tipoSonido,
        tipo_sonido: tipoSonido,
      });
    },
    [],
  );

  const handleSumarAgua = async () => {
    await ejecutarConResiliencia({
      endpoint: "/api/private/nutricion/hidratacion",
      metodo: "POST",
      payload: { tipo_recipiente: "vaso" },
    }).catch(() => null);
    setAccionFeedback("+250 ml de agua registrados");
    setTimeout(() => {
      setAccionFeedback(null);
      setAlarmaBanner(null);
    }, 1100);
  };

  const handlePausaCompletada = async () => {
    await ejecutarConResiliencia({
      endpoint: "/api/private/nutricion/actividad",
      metodo: "PATCH",
      payload: { incremento_pausas_activas: 1 },
    }).catch(() => null);
    setAccionFeedback("Pausa activa sumada a tu meta diaria");
    setTimeout(() => {
      setAccionFeedback(null);
      setAlarmaBanner(null);
    }, 1100);
  };

  const handlePosponer = () => {
    const actual = alarmaBanner;
    setAlarmaBanner(null);
    if (!actual) return;
    setTimeout(() => {
      setAlarmaBanner({
        ...actual,
        id: `pospuesta-${Date.now()}`,
        etiqueta: `Recordatorio pospuesto: ${actual.etiqueta}`,
      });
      void dispararNotificacionAlarma(actual);
    }, 10 * 60 * 1000);
  };

  return (
    <PwaRuntimeContext.Provider
      value={{
        isOnline,
        colaPendiente,
        catalogoEstado,
        alarmas,
        recargarAlarmas,
        sincronizarAhora,
        ejecutarConResiliencia,
        escritorioActivo,
        escritorioIntervaloMin,
        escritorioSegundosRestantes,
        puedeInstalarPwa,
        esAppInstalada,
        instalarAppPwa,
        toggleEscritorio,
        cambiarIntervaloEscritorio,
        dispararAlarmaPrueba,
      }}
    >
      {children}

      {alarmaBanner && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Alarma de pausa activa SudoFit"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-4 backdrop-blur-sm sm:items-center"
        >
          <div className="w-full max-w-md rounded-2xl border border-emerald-500/40 bg-zinc-900 p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400">
                  <BellRing className="h-6 w-6 animate-pulse" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                    Pausa Activa SudoFit
                  </p>
                  <h2 className="text-lg font-bold text-zinc-50">
                    Hora de levantarte 5 min y tomar agua
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAlarmaBanner(null)}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
                aria-label="Cerrar alarma"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-3 rounded-xl border border-zinc-800 bg-zinc-950/70 p-3 text-sm text-zinc-300">
              {alarmaBanner.etiqueta}
            </p>

            {accionFeedback && (
              <p className="mt-3 rounded-xl bg-emerald-500/15 px-3 py-2 text-sm font-medium text-emerald-300">
                {accionFeedback}
              </p>
            )}

            <div className="mt-5 grid grid-cols-1 gap-2.5">
              <button
                type="button"
                onClick={handleSumarAgua}
                className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-sky-400"
              >
                <Droplets className="h-5 w-5" />
                +250 ml agua
              </button>
              <button
                type="button"
                onClick={handlePausaCompletada}
                className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
              >
                <CheckCircle2 className="h-5 w-5" />
                Pausa completada
              </button>
              <button
                type="button"
                onClick={handlePosponer}
                className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800 px-4 text-sm font-medium text-zinc-200 transition hover:bg-zinc-700"
              >
                <Clock className="h-5 w-5" />
                Posponer 10 min
              </button>
            </div>
          </div>
        </div>
      )}
    </PwaRuntimeContext.Provider>
  );
}
