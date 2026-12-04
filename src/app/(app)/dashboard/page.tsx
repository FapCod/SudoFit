"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BellRing,
  Check,
  CheckCircle2,
  ChevronRight,
  Compass,
  Droplets,
  Flame,
  Footprints,
  HeartPulse,
  Lightbulb,
  Loader2,
  Moon,
  Pencil,
  Play,
  RefreshCw,
  Repeat,
  Sparkles,
  Utensils,
} from "lucide-react";
import { usePwaRuntime } from "@/components/PwaRuntimeProvider";
import { DesgloseMetasFormula } from "@/components/DesgloseMetasModal";
import { DIAS_SEMANA_OPCIONES } from "@/lib/domain/catalogos-onboarding";
import {
  normalizarDiasPreferidos,
  resolverAsignacionSemanalRutinas,
} from "@/lib/domain/rutina-hoy";
import {
  FRASES_MOTIVACIONALES_CONSEJO,
  GUIAS_POSTURA_OFICINA,
} from "@/lib/domain/catalogos-estaticos";
import { reproducirClickSuave } from "@/lib/alarmas/motor-alarmas-pwa";

interface RutinaItemMin {
  id: string;
  numero_dia: number;
  titulo: string;
  es_descanso_activo: boolean;
  recomendacion_recuperacion: string | null;
  duracion_estimada_min?: number;
  ejercicios?: Array<{ id: string }>;
}

interface SesionResumen {
  id: string;
  rutina_id: string;
  rutina_titulo: string;
  rutina_numero_dia: number;
  series_completadas: number;
  duracion_min: number;
  finalizada_en: string | null;
}

interface DashboardState {
  perfil: {
    nombre_completo: string;
    edad?: number;
    sexo?: "masculino" | "femenino";
    estatura_cm?: number;
    peso_actual_kg: number;
    peso_objetivo_kg: number;
    nivel_experiencia?: "principiante" | "intermedio" | "avanzado";
    actividad_diaria?: "baja" | "media" | "alta";
    ritmo_objetivo?: "bajar_grasa" | "recomposicion" | "mantener" | "ganar_musculo";
    meta_calorias_diarias: number;
    meta_proteina_gramos: number;
    meta_agua_ml: number;
    meta_pasos_diarios: number;
    dias_entrenamiento_semana: number;
    dias_semana_preferidos?: number[];
    minutos_por_sesion?: number;
    dia_inicio_rutina?: number;
  } | null;
  resumen: {
    calorias_consumidas: number;
    proteina_consumida_gramos: number;
    agua_consumida_ml: number;
    pausas_activas_completadas: number;
    pasos_diarios: number;
  };
  rutinas: RutinaItemMin[];
  entrenosCompletadosSemana: number;
  sesionHoy: SesionResumen | null;
  diasSinPesarse: number;
  ajustePendiente: {
    id: string;
    peso_promedio_semana_1: number;
    peso_promedio_semana_2: number;
    adherencia_porcentaje: number;
    calorias_anteriores: number;
    calorias_sugeridas: number;
    pasos_sugeridos: number | null;
  } | null;
}

const TOUR_KEY = "sudofit:tour_v1_done";
const TABLERO_KEY = "sudofit:tablero_cards_v1";
const PREF_EVT = "sudofit-dashboard-pref";

function subscribePref(cb: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(PREF_EVT, cb);
  return () => window.removeEventListener(PREF_EVT, cb);
}

function leerTourHecho(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem(TOUR_KEY) === "1";
  } catch {
    return true;
  }
}

function construirSemanaActual(): Array<{
  isoDia: number;
  letra: string;
  numeroDiaMes: number;
  esHoy: boolean;
}> {
  const hoy = new Date();
  const isoHoy = hoy.getDay() === 0 ? 7 : hoy.getDay();
  const lunes = new Date(hoy);
  lunes.setDate(hoy.getDate() - (isoHoy - 1));

  return DIAS_SEMANA_OPCIONES.map((d, idx) => {
    const fecha = new Date(lunes);
    fecha.setDate(lunes.getDate() + idx);
    return {
      isoDia: d.numero,
      letra: d.letra,
      numeroDiaMes: fecha.getDate(),
      esHoy: d.numero === isoHoy,
    };
  });
}

const PASOS_TOUR = [
  {
    titulo: "Tu semana",
    texto:
      "Cada día se puede seleccionar. Prueba tocar otro día en la barra superior y mira cómo cambia la tarjeta de entrenamiento.",
  },
  {
    titulo: "El día que elegiste",
    texto:
      "Aquí ves el entreno que te toca hoy, lo que completaste o un consejo de descanso. Toca Empezar para entrenar guiado.",
  },
  {
    titulo: "Cargar rápido (+)",
    texto:
      "Usa el botón central + en móvil (o el menú lateral) para anotar comidas, hidratación, peso o alarmas en segundos.",
  },
  {
    titulo: "Todo lo demás",
    texto:
      "En Rutina editas ejercicios y series; en Progreso ves tu mapa muscular semanal; y en Perfil ajustas tu meta y equipo.",
  },
];

export default function DashboardPage() {
  const router = useRouter();
  const {
    catalogoEstado,
    ejecutarConResiliencia,
    dispararAlarmaPrueba,
    escritorioActivo,
    toggleEscritorio,
  } = usePwaRuntime();

  const tourHecho = useSyncExternalStore(
    subscribePref,
    leerTourHecho,
    () => true,
  );
  const [pasoTour, setPasoTour] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [state, setState] = useState<DashboardState | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [editandoTablero, setEditandoTablero] = useState(false);
  const [ocultosTablero, setOcultosTablero] = useState<string[]>([]);
  const [navegandoEntreno, setNavegandoEntreno] = useState(false);
  const [indiceConsejo, setIndiceConsejo] = useState(0);

  const semanaActual = useMemo(() => construirSemanaActual(), []);
  const isoHoy = semanaActual.find((d) => d.esHoy)?.isoDia ?? 1;
  const [diaSeleccionado, setDiaSeleccionado] = useState<number>(isoHoy);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (tourHecho || cargando || !state?.perfil) {
      window.dispatchEvent(
        new CustomEvent("sudofit-tour-highlight", { detail: null }),
      );
      return;
    }
    const objetivos = ["semana", "entreno", "quick_add", "nav_tabs"] as const;
    window.dispatchEvent(
      new CustomEvent("sudofit-tour-highlight", {
        detail: objetivos[pasoTour] ?? null,
      }),
    );
    return () => {
      window.dispatchEvent(
        new CustomEvent("sudofit-tour-highlight", { detail: null }),
      );
    };
  }, [cargando, pasoTour, state?.perfil, tourHecho]);

  const cargarTodo = useCallback(async () => {
    try {
      const [perfilRes, nutriRes, rutinasRes, sesionesRes, metricasRes, tdeeRes] =
        await Promise.all([
          fetch("/api/private/perfil", { credentials: "include" }),
          fetch("/api/private/nutricion/resumen", { credentials: "include" }),
          fetch("/api/private/entrenamiento/rutinas", {
            credentials: "include",
          }),
          fetch("/api/private/entrenamiento/sesiones", {
            credentials: "include",
          }),
          fetch("/api/private/progreso/metricas", { credentials: "include" }),
          fetch("/api/private/tdee/evaluar", { credentials: "include" }),
        ]);

      const perfilJson = await perfilRes.json();
      if (perfilJson.onboarding_requerido) {
        router.replace("/onboarding");
        return;
      }

      const nutriJson = nutriRes.ok ? await nutriRes.json() : null;
      const rutinasJson = rutinasRes.ok ? await rutinasRes.json() : null;
      const sesionesJson = sesionesRes.ok ? await sesionesRes.json() : null;
      const metricasJson = metricasRes.ok ? await metricasRes.json() : null;
      const tdeeJson = tdeeRes.ok ? await tdeeRes.json() : null;

      try {
        const rawOcultos = window.localStorage.getItem(TABLERO_KEY);
        if (rawOcultos) setOcultosTablero(JSON.parse(rawOcultos));
      } catch {
        // Ignorar
      }

      const listaMetricas = metricasJson?.metricas ?? [];
      const ultimaMetricaFecha =
        listaMetricas.length > 0
          ? listaMetricas[listaMetricas.length - 1].fecha_registro
          : null;
      const diasSinPesarseCalc = ultimaMetricaFecha
        ? Math.floor(
            (Date.now() - new Date(ultimaMetricaFecha).getTime()) / 86400000,
          )
        : 7;

      setIndiceConsejo(
        Math.floor(Math.random() * FRASES_MOTIVACIONALES_CONSEJO.length),
      );

      setState({
        perfil: perfilJson.perfil,
        resumen: nutriJson?.resumen_diario ?? {
          calorias_consumidas: 0,
          proteina_consumida_gramos: 0,
          agua_consumida_ml: 0,
          pausas_activas_completadas: 0,
          pasos_diarios: 0,
        },
        rutinas: rutinasJson?.rutinas ?? [],
        entrenosCompletadosSemana:
          sesionesJson?.entrenos_completados_semana ?? 0,
        sesionHoy: sesionesJson?.sesion_hoy_completada ?? null,
        diasSinPesarse: diasSinPesarseCalc,
        ajustePendiente: tdeeJson?.ajuste_pendiente ?? null,
      });
    } finally {
      setCargando(false);
      setNavegandoEntreno(false);
    }
  }, [router]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const limpiarCarga = () => setNavegandoEntreno(false);
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        setNavegandoEntreno(false);
      }
    };
    window.addEventListener("pageshow", limpiarCarga);
    window.addEventListener("popstate", limpiarCarga);
    window.addEventListener("focus", limpiarCarga);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pageshow", limpiarCarga);
      window.removeEventListener("popstate", limpiarCarga);
      window.removeEventListener("focus", limpiarCarga);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  useEffect(() => {
    void cargarTodo();
  }, [cargarTodo]);

  const cerrarTour = () => {
    try {
      window.localStorage.setItem(TOUR_KEY, "1");
      window.dispatchEvent(new Event(PREF_EVT));
    } catch {
      // Ignorar
    }
  };

  const toggleTarjetaTablero = (id: string) => {
    setOcultosTablero((prev) => {
      const next = prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id];
      try {
        window.localStorage.setItem(TABLERO_KEY, JSON.stringify(next));
      } catch {
        // Ignorar
      }
      return next;
    });
  };

  const sumarAguaRapida = async (
    tipo: "vaso" | "botella_1l" | "botella_2_5l",
    ml: number,
  ) => {
    await ejecutarConResiliencia({
      endpoint: "/api/private/nutricion/hidratacion",
      metodo: "POST",
      payload: { tipo_recipiente: tipo },
    });
    setState((prev) =>
      prev
        ? {
            ...prev,
            resumen: {
              ...prev.resumen,
              agua_consumida_ml: prev.resumen.agua_consumida_ml + ml,
            },
          }
        : prev,
    );
    setFeedback(`+${ml} ml registrados`);
    setTimeout(() => setFeedback(null), 2000);
  };

  const responderTdee = async (
    decision: "reducir_calorias" | "aumentar_pasos" | "mantener",
  ) => {
    if (!state?.ajustePendiente) return;
    const res = await fetch("/api/private/tdee/responder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        ajuste_id: state.ajustePendiente.id,
        decision,
      }),
    });
    if (res.ok) {
      setFeedback("Ajuste de TDEE aplicado correctamente");
      void cargarTodo();
    }
  };

  if (cargando || !state?.perfil) {
    return (
      <div className="space-y-4">
        <div className="h-20 animate-pulse rounded-3xl bg-zinc-900" />
        <div className="h-44 animate-pulse rounded-3xl bg-zinc-900" />
        <div className="h-32 animate-pulse rounded-3xl bg-zinc-900" />
      </div>
    );
  }

  const { perfil, resumen, rutinas, entrenosCompletadosSemana, sesionHoy, diasSinPesarse, ajustePendiente } =
    state;

  const diasPreferidos = normalizarDiasPreferidos(
    perfil.dias_semana_preferidos,
    perfil.dias_entrenamiento_semana,
  );

  // Asignar cada dia elegido de la semana a la rutina correspondiente
  const esDiaEntrenoSeleccionado = diasPreferidos.includes(diaSeleccionado);
  const { rutinaHoy: rutinaDelDiaSeleccionado } = resolverAsignacionSemanalRutinas(
    rutinas,
    diasPreferidos,
    diaSeleccionado,
  );
  const rutinaSeleccionada =
    esDiaEntrenoSeleccionado && rutinas.length > 0
      ? rutinaDelDiaSeleccionado
      : null;
  const esHoySeleccionado = diaSeleccionado === isoHoy;

  const fechaTexto = new Date().toLocaleDateString("es-PE", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  const metaEntrenos = perfil.dias_entrenamiento_semana || diasPreferidos.length;
  const faltanEntrenos = Math.max(0, metaEntrenos - entrenosCompletadosSemana);
  const pctRacha = Math.min(
    100,
    Math.round((entrenosCompletadosSemana / Math.max(1, metaEntrenos)) * 100),
  );
  const pctKcal = Math.min(
    100,
    Math.round((resumen.calorias_consumidas / perfil.meta_calorias_diarias) * 100),
  );
  const pctProt = Math.min(
    100,
    Math.round(
      (resumen.proteina_consumida_gramos / perfil.meta_proteina_gramos) * 100,
    ),
  );
  const pctAgua = Math.min(
    100,
    Math.round((resumen.agua_consumida_ml / perfil.meta_agua_ml) * 100),
  );

  const opcionDiaMeta = DIAS_SEMANA_OPCIONES.find(
    (d) => d.numero === diaSeleccionado,
  );
  const diaMesSel = semanaActual.find(
    (d) => d.isoDia === diaSeleccionado,
  )?.numeroDiaMes;

  return (
    <div className="space-y-6">
      {/* Saludo superior */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-extrabold tracking-widest text-emerald-400 uppercase">
            {fechaTexto}
          </p>
          <h1 className="mt-0.5 text-3xl font-black tracking-tight text-zinc-50 uppercase">
            Buen día, {perfil.nombre_completo.split(" ")[0]}
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={toggleEscritorio}
            className={`min-h-[40px] rounded-full border px-3.5 text-xs font-semibold transition ${
              escritorioActivo
                ? "border-emerald-500 bg-emerald-500/15 text-emerald-300"
                : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800"
            }`}
          >
            {escritorioActivo ? "Pausas PC Activas" : "Temporizador PC"}
          </button>
          <button
            type="button"
            onClick={() => dispararAlarmaPrueba()}
            className="flex min-h-[40px] items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900 px-3.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-800"
          >
            <BellRing className="h-3.5 w-3.5 text-emerald-400" />
            Probar Alarma
          </button>
        </div>
      </div>

      {/* Tira semanal interactiva L..D */}
      <section
        aria-label="Calendario de esta semana"
        className={`grid grid-cols-7 gap-1.5 rounded-3xl border bg-zinc-900/60 p-2.5 transition ${
          !tourHecho && pasoTour === 0
            ? "border-emerald-400 bg-emerald-500/10 ring-2 ring-emerald-400 shadow-lg shadow-emerald-500/20"
            : "border-zinc-800"
        }`}
      >
        {semanaActual.map((d) => {
          const esEntreno = diasPreferidos.includes(d.isoDia);
          const seleccionado = d.isoDia === diaSeleccionado;
          return (
            <button
              key={d.isoDia}
              type="button"
              onClick={() => {
                if (!tourHecho) reproducirClickSuave();
                setDiaSeleccionado(d.isoDia);
              }}
              className="flex flex-col items-center gap-1 py-1"
            >
              <span
                className={`text-[10px] font-bold ${
                  seleccionado || d.esHoy
                    ? "text-emerald-400"
                    : "text-zinc-500"
                }`}
              >
                {d.letra}
              </span>
              <span
                className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-black transition ${
                  d.esHoy && seleccionado
                    ? "bg-emerald-500 text-zinc-950 ring-2 ring-emerald-400/50"
                    : seleccionado
                      ? "border-2 border-emerald-400 bg-zinc-800 text-zinc-50"
                      : d.esHoy
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-zinc-950/60 text-zinc-300 hover:bg-zinc-800"
                }`}
              >
                {d.numeroDiaMes}
              </span>
              <span
                className={`h-1 w-1 rounded-full ${
                  esEntreno ? "bg-emerald-400" : "bg-transparent"
                }`}
              />
            </button>
          );
        })}
      </section>

      {/* Tour Guiado de 4 Pasos (solo primera vez) */}
      {!tourHecho && (
        <div className="rounded-3xl border border-emerald-500/50 bg-zinc-900/95 p-5 shadow-xl shadow-emerald-500/15 space-y-3">
          <div className="flex items-center justify-between text-[11px] font-extrabold text-emerald-400 uppercase">
            <span className="inline-flex items-center gap-1.5">
              <Compass className="h-3.5 w-3.5" />
              Paso {pasoTour + 1} de {PASOS_TOUR.length}
            </span>
            <button
              type="button"
              onClick={() => {
                reproducirClickSuave();
                cerrarTour();
              }}
              className="text-zinc-400 hover:text-zinc-100"
            >
              Saltar
            </button>
          </div>
          <h2 className="text-lg font-black text-zinc-50 uppercase">
            {PASOS_TOUR[pasoTour].titulo}
          </h2>
          <p className="text-xs leading-relaxed text-zinc-300">
            {PASOS_TOUR[pasoTour].texto}
          </p>
          <div className="flex items-center justify-between gap-2 pt-1">
            {pasoTour > 0 ? (
              <button
                type="button"
                onClick={() => {
                  reproducirClickSuave();
                  setPasoTour((p) => Math.max(0, p - 1));
                }}
                className="min-h-[38px] rounded-full border border-zinc-700 px-4 text-xs font-bold text-zinc-200 transition hover:bg-zinc-800"
              >
                Anterior
              </button>
            ) : (
              <span className="text-[11px] font-semibold text-emerald-300">
                Mira la sección resaltada
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                reproducirClickSuave();
                if (pasoTour + 1 < PASOS_TOUR.length) {
                  setPasoTour((p) => p + 1);
                } else {
                  cerrarTour();
                }
              }}
              className="min-h-[38px] rounded-full bg-emerald-500 px-5 text-xs font-black text-zinc-950 transition hover:bg-emerald-400"
            >
              {pasoTour + 1 < PASOS_TOUR.length ? "Siguiente" : "Listo"}
            </button>
          </div>
        </div>
      )}

      {feedback && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm font-medium text-emerald-300">
          {feedback}
        </div>
      )}

      {/* Tarjeta Hero Dinamica (4 estados segun dia seleccionado) */}
      {esHoySeleccionado && sesionHoy ? (
        <section
          className={`rounded-3xl border bg-zinc-900/80 p-6 space-y-4 transition ${
            !tourHecho && pasoTour === 1
              ? "border-emerald-400 ring-2 ring-emerald-400 shadow-xl shadow-emerald-500/25"
              : "border-emerald-500/40"
          }`}
        >
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-wider text-emerald-400 uppercase">
            <Check className="h-4 w-4" />
            Hoy · Entrenaste
          </div>
          <h2 className="text-2xl font-black text-zinc-50 uppercase">
            {sesionHoy.rutina_titulo}
          </h2>
          <div className="flex items-center gap-6">
            <div>
              <p className="text-2xl font-black text-zinc-50">
                {sesionHoy.series_completadas}
              </p>
              <p className="text-xs text-zinc-400">series anotadas</p>
            </div>
            <div>
              <p className="text-2xl font-black text-zinc-50">
                {sesionHoy.duracion_min}
              </p>
              <p className="text-xs text-zinc-400">minutos</p>
            </div>
          </div>
          <Link
            href="/progreso"
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-zinc-700 bg-zinc-950/70 px-4 text-xs font-bold text-zinc-100 hover:border-emerald-500/60"
          >
            Ver el detalle <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </section>
      ) : !rutinaSeleccionada || rutinaSeleccionada.es_descanso_activo ? (
        <section
          className={`rounded-3xl border bg-zinc-900/75 p-6 space-y-3 transition ${
            !tourHecho && pasoTour === 1
              ? "border-emerald-400 ring-2 ring-emerald-400 shadow-xl shadow-emerald-500/25"
              : "border-zinc-800"
          }`}
        >
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
            <Moon className="h-3.5 w-3.5 text-emerald-400" />
            {opcionDiaMeta?.nombre} {diaMesSel} · Descanso
          </p>
          <h2 className="text-2xl font-black text-zinc-50 uppercase">
            Día de descanso
          </h2>
          <p className="text-sm text-zinc-300">
            {rutinaSeleccionada?.recomendacion_recuperacion ??
              "Camina un rato o haz movilidad suave: ayuda a recuperarte sin fatigarte."}
          </p>
          <div className="pt-1">
            <Link
              href="/entrenar"
              onClick={() => {
                if (!tourHecho) reproducirClickSuave();
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-zinc-700 px-4 text-xs font-semibold text-zinc-200 hover:bg-zinc-800"
            >
              <Repeat className="h-3.5 w-3.5" />
              Entrenar otro día igual
            </Link>
          </div>
        </section>
      ) : (
        <section
          className={`rounded-3xl bg-emerald-500 p-6 text-zinc-950 shadow-lg shadow-emerald-500/15 space-y-4 transition ${
            !tourHecho && pasoTour === 1
              ? "ring-4 ring-zinc-100 shadow-2xl shadow-emerald-400/40"
              : ""
          }`}
        >
          <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-950/15 px-3 py-1 text-[11px] font-extrabold uppercase">
            •{" "}
            {esHoySeleccionado
              ? "Te toca hoy"
              : `${opcionDiaMeta?.nombre} ${diaMesSel}`}
          </span>
          <div>
            <h2 className="text-2xl leading-tight font-black uppercase">
              {rutinaSeleccionada.titulo}
            </h2>
            <p className="mt-1 text-xs font-bold text-zinc-900">
              {rutinaSeleccionada.duracion_estimada_min ??
                perfil.minutos_por_sesion ??
                45}{" "}
              min · {rutinaSeleccionada.ejercicios?.length ?? 0} ejerc.
            </p>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <Link
              href={`/entrenar?dia=${rutinaSeleccionada.numero_dia}`}
              onClick={() => {
                if (!tourHecho) reproducirClickSuave();
                setNavegandoEntreno(true);
                window.setTimeout(() => setNavegandoEntreno(false), 3500);
              }}
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-zinc-950 px-5 text-sm font-black text-emerald-400 uppercase transition hover:bg-zinc-900"
            >
              {navegandoEntreno ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Cargando...
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 fill-current" />
                  {esHoySeleccionado ? "Empezar" : "Ver día"}
                </>
              )}
            </Link>
            <Link
              href="/entrenar"
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-zinc-950/30 bg-zinc-950/10 px-5 text-xs font-bold text-zinc-950 transition hover:bg-zinc-950/20"
            >
              <Repeat className="h-3.5 w-3.5" />
              {esHoySeleccionado ? "Otro entreno" : "Cambiar entreno"}
            </Link>
          </div>
        </section>
      )}

      {/* Notificacion inteligente de TDEE cada 14 dias */}
      {ajustePendiente && (
        <section className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5">
          <div className="flex items-start gap-3">
            <Sparkles className="mt-0.5 h-6 w-6 shrink-0 text-amber-400" />
            <div className="flex-1 space-y-2">
              <h2 className="text-base font-bold text-amber-200">
                Evaluacion automatica TDEE (14 dias)
              </h2>
              <p className="text-sm text-amber-100/90">
                Adherencia{" "}
                <strong>{ajustePendiente.adherencia_porcentaje}%</strong> (S1:{" "}
                {ajustePendiente.peso_promedio_semana_1} kg → S2:{" "}
                {ajustePendiente.peso_promedio_semana_2} kg). Elige ajuste:
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => void responderTdee("reducir_calorias")}
                  className="min-h-[42px] rounded-xl bg-amber-400 px-4 text-xs font-bold text-zinc-950 hover:bg-amber-300"
                >
                  Reducir a {ajustePendiente.calorias_sugeridas} kcal (-100)
                </button>
                {ajustePendiente.pasos_sugeridos && (
                  <button
                    type="button"
                    onClick={() => void responderTdee("aumentar_pasos")}
                    className="min-h-[42px] rounded-xl border border-amber-400/50 bg-zinc-950/60 px-4 text-xs font-semibold text-amber-200"
                  >
                    Subir a{" "}
                    {ajustePendiente.pasos_sugeridos.toLocaleString("es-PE")}{" "}
                    pasos (+1,500)
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void responderTdee("mantener")}
                  className="min-h-[42px] rounded-xl border border-zinc-700 px-4 text-xs font-medium text-zinc-300"
                >
                  Mantener actual
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* TU TABLERO personalizable */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-extrabold tracking-wider text-zinc-400 uppercase">
            Tu tablero
          </h2>
          <button
            type="button"
            onClick={() => setEditandoTablero((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-400 hover:text-emerald-400"
          >
            <Pencil className="h-3.5 w-3.5" />
            {editandoTablero ? "Listo" : "Editar"}
          </button>
        </div>

        {editandoTablero && (
          <div className="flex flex-wrap gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3">
            {[
              { id: "consejo", label: "Consejo del día" },
              { id: "racha", label: "Semana y racha" },
              { id: "comida", label: "Comida e hidratación" },
              { id: "postura", label: "Pausas PC y pasos" },
            ].map((card) => {
              const visible = !ocultosTablero.includes(card.id);
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => toggleTarjetaTablero(card.id)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-bold ${
                    visible
                      ? "border-emerald-500 bg-emerald-500/15 text-emerald-300"
                      : "border-zinc-700 text-zinc-500"
                  }`}
                >
                  {visible ? "✓ " : "+ "}
                  {card.label}
                </button>
              );
            })}
          </div>
        )}

        <div className="grid gap-3.5 md:grid-cols-2">
          {/* Consejo del dia */}
          {!ocultosTablero.includes("consejo") && (
            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/65 p-4 transition hover:border-zinc-700">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-emerald-400 uppercase">
                    <Lightbulb className="h-3.5 w-3.5" />
                    Consejo del día
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      reproducirClickSuave();
                      setIndiceConsejo((prev) => {
                        if (FRASES_MOTIVACIONALES_CONSEJO.length <= 1) return 0;
                        let next = Math.floor(
                          Math.random() * FRASES_MOTIVACIONALES_CONSEJO.length,
                        );
                        if (next === prev) {
                          next =
                            (prev + 1) % FRASES_MOTIVACIONALES_CONSEJO.length;
                        }
                        return next;
                      });
                    }}
                    aria-label="Cambiar consejo motivacional"
                    className="inline-flex items-center gap-1 rounded-full border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-[10px] font-bold text-zinc-400 transition hover:border-emerald-500/40 hover:text-emerald-300"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Otro
                  </button>
                </div>

                <p className="text-sm leading-snug font-bold text-zinc-100">
                  “
                  {
                    (
                      FRASES_MOTIVACIONALES_CONSEJO[indiceConsejo] ??
                      FRASES_MOTIVACIONALES_CONSEJO[0]
                    ).frase
                  }
                  ”
                </p>
                <p className="text-xs leading-relaxed text-zinc-400">
                  {diasSinPesarse >= 7
                    ? "Hace días que no te pesas. Mañana en ayunas y después del baño: así ves tu tendencia real."
                    : `${
                        (
                          FRASES_MOTIVACIONALES_CONSEJO[indiceConsejo] ??
                          FRASES_MOTIVACIONALES_CONSEJO[0]
                        ).detalle
                      } (${catalogoEstado.total} ejercicios listos offline).`}
                </p>
              </div>

              {diasSinPesarse >= 7 && (
                <Link
                  href="/progreso?tab=cuerpo"
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400 hover:underline"
                >
                  Registrar peso de hoy
                  <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          )}

          {/* Semana y racha */}
          {!ocultosTablero.includes("racha") && (
            <Link
              href="/progreso"
              className="flex items-center justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/65 p-4 transition hover:border-zinc-700"
            >
              <div className="flex items-center gap-3.5">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-4 border-emerald-500/25 bg-zinc-950 text-sm font-black text-emerald-400">
                  {entrenosCompletadosSemana}/{metaEntrenos}
                </div>
                <div>
                  <p className="inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-400 uppercase">
                    <Flame className="h-3.5 w-3.5" />
                    Semana y racha ({pctRacha}%)
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-zinc-100">
                    {faltanEntrenos === 0
                      ? "¡Semana cumplida!"
                      : `Te faltan ${faltanEntrenos} entrenos para cumplir.`}
                  </p>
                  <p className="text-xs text-zinc-400">
                    Cumple la semana para sostener tu racha.
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-zinc-500" />
            </Link>
          )}

          {/* Comida de hoy + hidratacion */}
          {!ocultosTablero.includes("comida") && (
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/65 p-4 space-y-3 md:col-span-2">
              <div className="flex items-center justify-between">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-amber-400 uppercase">
                  <Utensils className="h-3.5 w-3.5" />
                  Comida e hidratación de hoy
                </p>
                <Link
                  href="/nutricion"
                  className="text-xs font-semibold text-emerald-400 hover:underline"
                >
                  Abrir Nutrición →
                </Link>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-zinc-950/70 p-3">
                  <p className="text-xs text-zinc-400">Calorías</p>
                  <p className="text-lg font-black text-zinc-50">
                    {resumen.calorias_consumidas}{" "}
                    <span className="text-xs font-normal text-zinc-500">
                      / {perfil.meta_calorias_diarias}
                    </span>
                  </p>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-zinc-800">
                    <div
                      className="h-full bg-orange-400"
                      style={{ width: `${pctKcal}%` }}
                    />
                  </div>
                </div>

                <div className="rounded-xl bg-zinc-950/70 p-3">
                  <p className="text-xs text-zinc-400">Proteína</p>
                  <p className="text-lg font-black text-zinc-50">
                    {resumen.proteina_consumida_gramos} g{" "}
                    <span className="text-xs font-normal text-zinc-500">
                      / {perfil.meta_proteina_gramos} g
                    </span>
                  </p>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-zinc-800">
                    <div
                      className="h-full bg-emerald-500"
                      style={{ width: `${pctProt}%` }}
                    />
                  </div>
                </div>

                <div className="rounded-xl bg-zinc-950/70 p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs text-zinc-400">
                    <span>Agua</span>
                    <Droplets className="h-3.5 w-3.5 text-sky-400" />
                  </div>
                  <p className="text-lg font-black text-zinc-50">
                    {resumen.agua_consumida_ml} ml{" "}
                    <span className="text-xs font-normal text-zinc-500">
                      / {perfil.meta_agua_ml}
                    </span>
                  </p>
                  <div className="h-1.5 overflow-hidden rounded-full bg-zinc-800">
                    <div
                      className="h-full bg-sky-400"
                      style={{ width: `${pctAgua}%` }}
                    />
                  </div>
                  <div className="flex gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => void sumarAguaRapida("vaso", 250)}
                      className="rounded-lg border border-zinc-700 px-2 py-1 text-[11px] font-semibold text-zinc-200 hover:bg-zinc-800"
                    >
                      +250 ml
                    </button>
                    <button
                      type="button"
                      onClick={() => void sumarAguaRapida("botella_1l", 1000)}
                      className="rounded-lg border border-zinc-700 px-2 py-1 text-[11px] font-semibold text-zinc-200 hover:bg-zinc-800"
                    >
                      +1 L
                    </button>
                  </div>
                </div>
              </div>

              {perfil.edad && perfil.estatura_cm && perfil.sexo && (
                <DesgloseMetasFormula
                  edad={perfil.edad}
                  sexo={perfil.sexo}
                  estaturaCm={perfil.estatura_cm}
                  pesoActualKg={perfil.peso_actual_kg}
                  pesoObjetivoKg={perfil.peso_objetivo_kg}
                  nivelExperiencia={perfil.nivel_experiencia ?? "principiante"}
                  diasSemana={perfil.dias_entrenamiento_semana}
                  actividadDiaria={perfil.actividad_diaria ?? "baja"}
                  ritmoObjetivo={perfil.ritmo_objetivo}
                />
              )}
            </div>
          )}

          {/* Postura, pasos y pausas PC */}
          {!ocultosTablero.includes("postura") && (
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/65 p-4 space-y-3 md:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-emerald-400 uppercase">
                  <HeartPulse className="h-3.5 w-3.5" />
                  Sedentarismo y postura ({resumen.pausas_activas_completadas}{" "}
                  pausas)
                </p>
                <span className="inline-flex items-center gap-1 text-xs text-zinc-400">
                  <Footprints className="h-3.5 w-3.5 text-emerald-400" />
                  {resumen.pasos_diarios} / {perfil.meta_pasos_diarios} pasos
                </span>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {GUIAS_POSTURA_OFICINA.slice(0, 2).map((guia) => (
                  <div
                    key={guia.zona}
                    className="flex items-start gap-2 rounded-xl bg-zinc-950/60 p-3 text-xs"
                  >
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    <div>
                      <p className="font-bold text-zinc-200">
                        {guia.zona} ({guia.duracion_min} min)
                      </p>
                      <p className="text-zinc-400">{guia.indicacion}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
