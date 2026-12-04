"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BatteryCharging,
  Calculator,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Dumbbell,
  Flame,
  HeartPulse,
  Loader2,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Repeat,
  Search,
  Sparkles,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import { CalculadoraDiscosWidget } from "@/components/CalculadoraDiscosWidget";
import {
  EntrenamientoGuiadoPlayer,
  type EjercicioGuiadoItem,
} from "@/components/EntrenamientoGuiadoPlayer";
import { usePwaRuntime } from "@/components/PwaRuntimeProvider";
import {
  obtenerPreferenciasSonido,
  reproducirSonidoAlarma,
} from "@/lib/alarmas/motor-alarmas-pwa";
import { generarCalentamientoParaRutina } from "@/lib/domain/calentamiento";
import { simplificarTerminoTecnico } from "@/lib/domain/lenguaje-claro";
import {
  normalizarDiasPreferidos,
  ordenarRutinasDesdeDia,
  resolverAsignacionSemanalRutinas,
} from "@/lib/domain/rutina-hoy";
import {
  cumpleEquipamientoCompleto,
  resolverEquipamientoCompatible,
  type EjercicioCatalogoMin,
} from "@/lib/domain/motor-rutinas";
import type { ConexionMuscular, InventarioDiscos } from "@/types/database";

interface RutinaDia {
  id: string;
  numero_dia: number;
  titulo: string;
  es_descanso_activo: boolean;
  recomendacion_recuperacion: string | null;
  duracion_estimada_min?: number;
  ejercicios: EjercicioGuiadoItem[];
}

interface CatalogoEjercicioItem {
  id: string;
  codigo_dataset: string;
  nombre: string;
  grupo_muscular: string;
  musculo_objetivo: string;
  equipamiento_requerido: string;
  equipamiento_dataset?: string | null;
  instrucciones_tecnica?: string[] | null;
  nivel_dificultad: string;
  ruta_animacion: string;
  ruta_miniatura: string;
}

const GRUPOS_FILTRO = [
  "todos",
  "pecho",
  "espalda",
  "hombros",
  "brazos",
  "piernas",
  "pantorrillas",
  "abdomen",
];

const EJERCICIOS_COMPUESTOS = [
  "sentadilla",
  "squat",
  "press",
  "flexion",
  "dominada",
  "remo",
  "peso muerto",
  "puente",
  "hip thrust",
  "bulgara",
  "fondo",
];

function esEjercicioCompuesto(nombre: string): boolean {
  const lower = nombre.toLowerCase();
  return EJERCICIOS_COMPUESTOS.some((kw) => lower.includes(kw));
}

export default function EntrenarPage() {
  const { ejecutarConResiliencia } = usePwaRuntime();
  const [cargando, setCargando] = useState(true);
  const [tabPrincipal, setTabPrincipal] = useState<"rutina" | "ejercicios">(
    "rutina",
  );
  const [vistaPreEntreno, setVistaPreEntreno] = useState(false);

  const [rutinas, setRutinas] = useState<RutinaDia[]>([]);
  const [catalogoCompleto, setCatalogoCompleto] = useState<
    CatalogoEjercicioItem[]
  >([]);
  const [diaExpandido, setDiaExpandido] = useState<number>(1);
  const [diaActivoIdx, setDiaActivoIdx] = useState(0);
  const [diaProximo, setDiaProximo] = useState(1);
  const [rutinaHoyNum, setRutinaHoyNum] = useState<number | null>(null);
  const [etiquetasSemanaPorDia, setEtiquetasSemanaPorDia] = useState<
    Record<number, string[]>
  >({});

  const [equipamientoUsuario, setEquipamientoUsuario] = useState<string[]>([
    "ninguno",
  ]);
  const [unidadCargas, setUnidadCargas] = useState<"kg" | "lb">("kg");
  const [molestiasPerfil, setMolestiasPerfil] = useState<string[]>([]);
  const [inventarioDiscos, setInventarioDiscos] = useState<InventarioDiscos>({
    discos: [],
  });

  // Edicion de rutina y catalogo
  const [editandoDiaId, setEditandoDiaId] = useState<string | null>(null);
  const [modalCatalogoAccion, setModalCatalogoAccion] = useState<{
    tipo: "cambiar" | "agregar";
    rutinaId: string;
    rutinaEjercicioId?: string;
    grupoSugerido?: string;
  } | null>(null);
  const [busquedaCatalogo, setBusquedaCatalogo] = useState("");
  const [grupoFiltro, setGrupoFiltro] = useState("todos");
  const [soloCompatibles, setSoloCompatibles] = useState(true);
  const [verDetalleVolumen, setVerDetalleVolumen] = useState(false);

  // Pre-entreno: Readiness y Superseries
  const [readinessActivo, setReadinessActivo] = useState(false);
  const [readinessScore, setReadinessScore] = useState(8);
  const [superseriesActivadas, setSuperseriesActivadas] = useState(false);
  const [mostrarDiscos, setMostrarDiscos] = useState(false);

  // Sesion activa y series
  const [sesionId, setSesionId] = useState<string | null>(null);
  const [modoGuiado, setModoGuiado] = useState(false);
  const [seriesPorEjercicio, setSeriesPorEjercicio] = useState<
    Record<
      string,
      Array<{
        serie: number;
        peso: number;
        reps: number;
        rir?: number;
        conexion?: ConexionMuscular;
      }>
    >
  >({});
  const [inputsEjercicio, setInputsEjercicio] = useState<
    Record<string, { peso: number; reps: number; rpe: number }>
  >({});
  const [sobrecargaMsg, setSobrecargaMsg] = useState<Record<string, string>>(
    {},
  );
  const [descansoPreset] = useState<45 | 60 | 90>(60);
  const [regenerando, setRegenerando] = useState(false);
  const [iniciandoSesion, setIniciandoSesion] = useState(false);
  const [estadoSesionMsg, setEstadoSesionMsg] = useState<string | null>(null);

  const cargarDatos = useCallback(async () => {
    try {
      const [rutinasRes, perfilRes, catRes] = await Promise.all([
        fetch("/api/private/entrenamiento/rutinas", { credentials: "include" }),
        fetch("/api/private/perfil", { credentials: "include" }),
        fetch("/api/private/catalogo/ejercicios", { credentials: "include" }),
      ]);

      const rutinasJson = rutinasRes.ok ? await rutinasRes.json() : null;
      const perfilJson = perfilRes.ok ? await perfilRes.json() : null;
      const catJson = catRes.ok ? await catRes.json() : null;

      const lista: RutinaDia[] = rutinasJson?.rutinas ?? [];
      setRutinas(lista);
      setCatalogoCompleto(catJson?.ejercicios ?? []);

      const p = perfilJson?.perfil;
      if (p) {
        if (p.inventario_discos) setInventarioDiscos(p.inventario_discos);
        if (Array.isArray(p.equipamiento_disponible)) {
          setEquipamientoUsuario(p.equipamiento_disponible);
        }
        if (p.unidad_cargas_gym) setUnidadCargas(p.unidad_cargas_gym);
        if (Array.isArray(p.molestias_zonas)) {
          setMolestiasPerfil(p.molestias_zonas);
        }
        const diasPreferidos = normalizarDiasPreferidos(
          p.dias_semana_preferidos,
          Number(p.dias_entrenamiento_semana || 3),
        );
        const asignacionSemanal = resolverAsignacionSemanalRutinas(
          lista,
          diasPreferidos,
        );
        setEtiquetasSemanaPorDia(asignacionSemanal.etiquetasSemanaPorNumeroDia);

        const numHoy = asignacionSemanal.rutinaHoy?.numero_dia ?? null;
        setRutinaHoyNum(numHoy);

        const proximoNum =
          numHoy ??
          asignacionSemanal.rutinaProxima?.numero_dia ??
          Number(p.dia_inicio_rutina || 1);
        setDiaProximo(proximoNum);
        setDiaExpandido(proximoNum);

        if (typeof window !== "undefined") {
          try {
            if (
              window.sessionStorage.getItem("sudofit:force_rutina_tab") === "1"
            ) {
              window.sessionStorage.removeItem("sudofit:force_rutina_tab");
              setTabPrincipal("rutina");
              setVistaPreEntreno(false);
            }
          } catch {
            // Ignorar
          }
          const params = new URLSearchParams(window.location.search);
          if (params.get("tab") === "rutina") {
            setTabPrincipal("rutina");
          }
          const urlDia = Number(params.get("dia"));
          const objetivo = urlDia > 0 ? urlDia : proximoNum;
          const idxMatch = lista.findIndex((r) => r.numero_dia === objetivo);
          if (idxMatch !== -1) {
            setDiaActivoIdx(idxMatch);
            setDiaExpandido(lista[idxMatch].numero_dia);
          }
        }
      }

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

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onResetRutina = () => {
      try {
        window.sessionStorage.removeItem("sudofit:force_rutina_tab");
      } catch {
        // Ignorar
      }
      setTabPrincipal("rutina");
      setEditandoDiaId(null);
      setDiaExpandido(diaProximo);
      if (!modoGuiado) {
        setVistaPreEntreno(false);
      }
    };
    window.addEventListener("sudofit-reset-rutina-tab", onResetRutina);
    return () =>
      window.removeEventListener("sudofit-reset-rutina-tab", onResetRutina);
  }, [diaProximo, modoGuiado]);

  const rutinasMostradas = useMemo(
    () => ordenarRutinasDesdeDia(rutinas, diaProximo),
    [rutinas, diaProximo],
  );

  const compatiblesSet = useMemo(
    () => resolverEquipamientoCompatible(equipamientoUsuario),
    [equipamientoUsuario],
  );

  const volumenSemanalPorGrupo = useMemo(() => {
    const mapa: Record<string, number> = {};
    for (const r of rutinas) {
      for (const ej of r.ejercicios) {
        const g = ej.catalogo?.grupo_muscular ?? "general";
        mapa[g] = (mapa[g] ?? 0) + ej.series_objetivo;
      }
    }
    return mapa;
  }, [rutinas]);

  const rutinaActual = rutinas[diaActivoIdx] ?? null;

  const ejerciciosParaSesion = useMemo(() => {
    if (!rutinaActual) return [];
    if (!superseriesActivadas) return rutinaActual.ejercicios;
    return rutinaActual.ejercicios.map((ej, idx) => ({
      ...ej,
      esSuperserieConSiguiente: idx % 2 === 0 && idx < rutinaActual.ejercicios.length - 1,
    }));
  }, [rutinaActual, superseriesActivadas]);

  const calentamientoDia = useMemo(() => {
    if (!rutinaActual || rutinaActual.es_descanso_activo) return [];
    const grupos = rutinaActual.ejercicios
      .map((e) => e.catalogo?.grupo_muscular || "")
      .filter(Boolean);
    return generarCalentamientoParaRutina(grupos);
  }, [rutinaActual]);

  const editarRutina = async (body: Record<string, unknown>) => {
    const res = await fetch("/api/private/entrenamiento/rutinas/editar", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(body),
    });
    if (res.ok) {
      await cargarDatos();
    }
  };

  const moverEjercicio = async (
    rutina: RutinaDia,
    index: number,
    delta: -1 | 1,
  ) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= rutina.ejercicios.length) return;
    const copia = [...rutina.ejercicios];
    const [movido] = copia.splice(index, 1);
    copia.splice(targetIdx, 0, movido);
    await editarRutina({
      accion: "reordenar",
      rutina_id: rutina.id,
      ids_en_orden: copia.map((e) => e.id),
    });
  };

  const iniciarSesion = async () => {
    if (!rutinaActual || iniciandoSesion) return;
    setIniciandoSesion(true);
    setEstadoSesionMsg(null);
    try {
      const res = await fetch("/api/private/entrenamiento/sesiones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          rutina_id: rutinaActual.id,
          readiness_puntaje: readinessActivo ? readinessScore : null,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.sesion?.id) {
        setSesionId(json.sesion.id);
        setSeriesPorEjercicio({});
        setSobrecargaMsg({});
        setModoGuiado(true);
      } else {
        setEstadoSesionMsg(
          json.error || "No se pudo iniciar la sesión de entrenamiento.",
        );
      }
    } catch {
      setEstadoSesionMsg("Error de conexión al iniciar el entrenamiento.");
    } finally {
      setIniciandoSesion(false);
    }
  };

  const finalizarSesion = async (params: {
    dureza_percibida: number;
    notas?: string;
  }) => {
    if (!sesionId) return;
    await fetch("/api/private/entrenamiento/sesiones", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        sesion_id: sesionId,
        dureza_percibida: params.dureza_percibida,
        notas: params.notas,
      }),
    });

    // Rotar dia proximo en perfil automaticamente
    if (rutinas.length > 0 && rutinaActual) {
      const idxCurr = rutinas.findIndex((r) => r.id === rutinaActual.id);
      const nextRutina = rutinas[(idxCurr + 1) % rutinas.length];
      if (nextRutina) {
        await fetch("/api/private/perfil", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ dia_inicio_rutina: nextRutina.numero_dia }),
        }).catch(() => null);
      }
    }

    setSesionId(null);
    setEstadoSesionMsg("Sesion guardada en tu historial.");
    void cargarDatos();
  };

  const registrarSerie = async (
    ej: EjercicioGuiadoItem,
    extra?: { rir_restante?: number; conexion_muscular?: ConexionMuscular },
  ) => {
    if (!sesionId) return;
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
        rir_restante: extra?.rir_restante,
        conexion_muscular: extra?.conexion_muscular,
      },
    });

    setSeriesPorEjercicio((prev) => ({
      ...prev,
      [ej.ejercicio_id]: [
        ...(prev[ej.ejercicio_id] ?? []),
        {
          serie: numeroSerie,
          peso: input.peso,
          reps: input.reps,
          rir: extra?.rir_restante,
          conexion: extra?.conexion_muscular,
        },
      ],
    }));

    if (encoladoOffline) {
      setSobrecargaMsg((prev) => ({
        ...prev,
        [ej.ejercicio_id]:
          "Serie guardada offline en IndexedDB (sincronizara al volver la red).",
      }));
      return;
    }

    const evalSobrecarga = data?.evaluacion_sobrecarga as
      | { mensaje?: string }
      | undefined;

    if (evalSobrecarga?.mensaje) {
      setSobrecargaMsg((prev) => ({
        ...prev,
        [ej.ejercicio_id]: evalSobrecarga.mensaje!,
      }));
    }

    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(60);
    }
    const prefs = obtenerPreferenciasSonido();
    if (prefs.descanso_entrenamiento) {
      reproducirSonidoAlarma(prefs.descanso_entrenamiento);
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
        setEstadoSesionMsg("Rutina semanal regenerada segun tu configuracion.");
      }
    } finally {
      setRegenerando(false);
    }
  };

  const totalCompatiblesCatalogo = useMemo(
    () =>
      catalogoCompleto.filter((ej) =>
        cumpleEquipamientoCompleto(
          ej as unknown as EjercicioCatalogoMin,
          compatiblesSet,
        ),
      ).length,
    [catalogoCompleto, compatiblesSet],
  );

  const catalogoFiltrado = useMemo(() => {
    const query = busquedaCatalogo.trim().toLowerCase();
    return catalogoCompleto.filter((ej) => {
      if (
        soloCompatibles &&
        !cumpleEquipamientoCompleto(
          ej as unknown as EjercicioCatalogoMin,
          compatiblesSet,
        )
      ) {
        return false;
      }
      if (grupoFiltro !== "todos" && ej.grupo_muscular !== grupoFiltro) {
        return false;
      }
      if (
        query &&
        !ej.nombre.toLowerCase().includes(query) &&
        !ej.musculo_objetivo.toLowerCase().includes(query)
      ) {
        return false;
      }
      return true;
    });
  }, [
    busquedaCatalogo,
    catalogoCompleto,
    compatiblesSet,
    grupoFiltro,
    soloCompatibles,
  ]);

  if (cargando) {
    return (
      <div className="space-y-4">
        <div className="h-14 animate-pulse rounded-full bg-zinc-900" />
        <div className="h-64 animate-pulse rounded-3xl bg-zinc-900" />
      </div>
    );
  }

  // MODO GUIADO ACTIVO
  if (
    modoGuiado &&
    sesionId &&
    rutinaActual &&
    !rutinaActual.es_descanso_activo &&
    ejerciciosParaSesion.length > 0
  ) {
    const idxCurr = rutinas.findIndex((r) => r.id === rutinaActual.id);
    const nextDia = rutinas[(idxCurr + 1) % Math.max(1, rutinas.length)];
    return (
      <EntrenamientoGuiadoPlayer
        tituloRutina={rutinaActual.titulo}
        siguienteDiaLabel={
          nextDia
            ? `Día ${nextDia.numero_dia} · ${nextDia.titulo}`
            : undefined
        }
        calentamiento={calentamientoDia}
        ejercicios={ejerciciosParaSesion}
        descansoPreset={descansoPreset}
        unidadCargas={unidadCargas}
        inputsEjercicio={inputsEjercicio}
        seriesPorEjercicio={seriesPorEjercicio}
        sobrecargaMsg={sobrecargaMsg}
        inventarioDiscos={inventarioDiscos}
        onActualizarInput={(ejercicioId, val) =>
          setInputsEjercicio((prev) => ({ ...prev, [ejercicioId]: val }))
        }
        onRegistrarSerie={registrarSerie}
        onFinalizarSesion={finalizarSesion}
        onSalirALista={() => {
          setModoGuiado(false);
          setVistaPreEntreno(false);
        }}
        onInventarioGuardado={(inv) => setInventarioDiscos(inv)}
      />
    );
  }

  // PANTALLA PREVIA DEL ENTRENO (Readiness + Superseries + Calentamiento)
  if (vistaPreEntreno && rutinaActual) {
    const totalSeriesDia = rutinaActual.ejercicios.reduce(
      (acc, e) => acc + e.series_objetivo,
      0,
    );
    const baseMin =
      rutinaActual.duracion_estimada_min ??
      Math.max(20, Math.round(totalSeriesDia * 2));
    const minSuperserie = Math.max(15, Math.round(baseMin * 0.78));

    return (
      <div className="mx-auto max-w-xl space-y-5">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setVistaPreEntreno(false)}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-zinc-800 bg-zinc-900 text-zinc-200 hover:bg-zinc-800"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setMostrarDiscos((v) => !v)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900 px-3.5 text-xs font-bold text-zinc-200 hover:border-emerald-500/50"
          >
            <Calculator className="h-3.5 w-3.5 text-emerald-400" />
            Discos
          </button>
        </div>

        <div>
          <p className="text-[11px] font-extrabold tracking-wider text-emerald-400 uppercase">
            Día {rutinaActual.numero_dia} de {rutinas.length} · Tu entreno
          </p>
          <h1 className="mt-1 text-3xl font-black text-zinc-50 uppercase">
            {rutinaActual.titulo}
          </h1>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3.5">
            <Clock className="mb-1 h-4 w-4 text-emerald-400" />
            <p className="text-2xl font-black text-zinc-50">
              {superseriesActivadas ? minSuperserie : baseMin}
            </p>
            <p className="text-[11px] text-zinc-400">minutos</p>
          </div>
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3.5">
            <Dumbbell className="mb-1 h-4 w-4 text-emerald-400" />
            <p className="text-2xl font-black text-zinc-50">
              {rutinaActual.ejercicios.length}
            </p>
            <p className="text-[11px] text-zinc-400">ejercicios</p>
          </div>
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3.5">
            <Flame className="mb-1 h-4 w-4 text-emerald-400" />
            <p className="text-2xl font-black text-zinc-50">
              {totalSeriesDia}
            </p>
            <p className="text-[11px] text-zinc-400">series</p>
          </div>
        </div>

        {mostrarDiscos && (
          <CalculadoraDiscosWidget
            inventarioInicial={inventarioDiscos}
            onInventarioGuardado={(inv) => setInventarioDiscos(inv)}
          />
        )}

        {/* Calentamiento preventivo SudoFit */}
        {calentamientoDia.length > 0 && (
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 space-y-1.5">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300">
              <HeartPulse className="h-4 w-4" />
              Incluye {calentamientoDia.length} pasos de calentamiento articular
            </p>
            <p className="text-xs text-amber-100/80">
              {calentamientoDia.map((c) => c.titulo).join(" · ")}
            </p>
          </div>
        )}

        {/* Readiness opcional */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 space-y-3">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <BatteryCharging className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-bold text-zinc-100">
                ¿Ajustamos el entreno según cómo llegas?
              </p>
              <p className="text-xs text-zinc-400">
                Si dormiste poco o vienes cansado, hoy priorizamos técnica sin
                subir peso.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setReadinessActivo(false)}
              className={`min-h-[42px] rounded-full text-xs font-bold transition ${
                !readinessActivo
                  ? "bg-zinc-800 text-zinc-100"
                  : "border border-zinc-800 text-zinc-400"
              }`}
            >
              No, normal
            </button>
            <button
              type="button"
              onClick={() => setReadinessActivo(true)}
              className={`min-h-[42px] rounded-full text-xs font-bold transition ${
                readinessActivo
                  ? "bg-emerald-500 text-zinc-950"
                  : "border border-zinc-700 bg-zinc-950 text-emerald-400"
              }`}
            >
              Sí, activarlo
            </button>
          </div>

          {readinessActivo && (
            <div className="space-y-2 border-t border-zinc-800 pt-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-300">
                  Nivel de energía hoy (1 agotado · 10 óptimo)
                </span>
                <span className="font-black text-emerald-400">
                  {readinessScore}/10
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                value={readinessScore}
                onChange={(e) => setReadinessScore(Number(e.target.value))}
                className="w-full accent-emerald-500"
              />
            </div>
          )}
        </div>

        {/* Superseries rapidas */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 space-y-3">
          <div className="flex items-start gap-2.5">
            <Zap className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <div>
              <p className="text-sm font-bold text-zinc-100">
                ¿Hoy tienes poco tiempo?
              </p>
              <p className="text-xs text-zinc-400">
                Agrupamos pares en superserie: terminas en ~{minSuperserie} min
                en vez de {baseMin}.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSuperseriesActivadas((s) => !s)}
            className={`flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full text-xs font-black transition ${
              superseriesActivadas
                ? "border border-emerald-400 bg-emerald-500/20 text-emerald-300"
                : "bg-emerald-500 text-zinc-950 hover:bg-emerald-400"
            }`}
          >
            <Zap className="h-3.5 w-3.5" />
            {superseriesActivadas
              ? `Superseries activadas (~${minSuperserie} min)`
              : `Armar superseries (ahorras ~${Math.max(3, baseMin - minSuperserie)} min)`}
          </button>
        </div>

        {/* Tu orden de hoy */}
        <div className="space-y-2">
          <p className="text-xs font-black tracking-wider text-zinc-300 uppercase">
            Tu orden de hoy
          </p>
          <div className="divide-y divide-zinc-800/80 rounded-2xl border border-zinc-800 bg-zinc-900/60">
            {ejerciciosParaSesion.map((ej, idx) => (
              <div
                key={ej.id}
                className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-black text-emerald-400">{idx + 1}</span>
                  <div className="min-w-0">
                    <p className="truncate font-bold text-zinc-100">
                      {ej.catalogo?.nombre ?? "Ejercicio"}
                    </p>
                    <p className="text-[11px] text-zinc-400">
                      {ej.series_objetivo} × {ej.repeticiones_min}-
                      {ej.repeticiones_max} reps · descanso{" "}
                      {ej.descanso_segundos}s
                      {ej.esSuperserieConSiguiente ? " · en superserie" : ""}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {estadoSesionMsg && (
          <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
            {estadoSesionMsg}
          </p>
        )}

        <button
          type="button"
          disabled={iniciandoSesion}
          onClick={() => void iniciarSesion()}
          className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-emerald-500 px-6 text-sm font-black text-zinc-950 uppercase shadow-lg shadow-emerald-500/20 hover:bg-emerald-400 disabled:opacity-75"
        >
          {iniciandoSesion ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Iniciando entrenamiento...
            </>
          ) : (
            <>
              <Play className="h-4 w-4 fill-current" />
              Empezar
            </>
          )}
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Switch superior: Mi rutina | Ejercicios */}
      <div className="grid grid-cols-2 rounded-full border border-zinc-800 bg-zinc-900 p-1">
        <button
          type="button"
          onClick={() => setTabPrincipal("rutina")}
          className={`min-h-[42px] rounded-full text-xs font-bold transition ${
            tabPrincipal === "rutina"
              ? "bg-emerald-500 text-zinc-950"
              : "text-zinc-300 hover:text-zinc-100"
          }`}
        >
          Mi rutina
        </button>
        <button
          type="button"
          onClick={() => setTabPrincipal("ejercicios")}
          className={`min-h-[42px] rounded-full text-xs font-bold transition ${
            tabPrincipal === "ejercicios"
              ? "bg-emerald-500 text-zinc-950"
              : "text-zinc-300 hover:text-zinc-100"
          }`}
        >
          Ejercicios
        </button>
      </div>

      {estadoSesionMsg && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs font-semibold text-emerald-300">
          {estadoSesionMsg}
        </div>
      )}

      {tabPrincipal === "rutina" ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-extrabold tracking-widest text-emerald-400 uppercase">
                Tu rutina
              </p>
              <h1 className="text-2xl font-black tracking-tight text-zinc-50 uppercase sm:text-3xl">
                {rutinas.length} días semanales
              </h1>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void regenerarRutinas()}
                disabled={regenerando}
                className="flex min-h-[40px] items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-900 px-3.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-800 disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${regenerando ? "animate-spin" : ""}`}
                />
                Rehacer
              </button>
              <Link
                href="/onboarding"
                className="flex min-h-[40px] items-center rounded-full border border-zinc-800 bg-zinc-900 px-3.5 text-xs font-semibold text-zinc-300 hover:bg-zinc-800"
              >
                Ajustar datos
              </Link>
            </div>
          </div>

          {/* Acordeones por dia */}
          <div className="space-y-3">
            {rutinasMostradas.map((rutina) => {
              const idxRut = rutinas.findIndex((r) => r.id === rutina.id);
              const abierto = diaExpandido === rutina.numero_dia;
              const esHoy = rutinaHoyNum === rutina.numero_dia;
              const esProximo = !esHoy && rutina.numero_dia === diaProximo;
              const diasSemanaTxt = (
                etiquetasSemanaPorDia[rutina.numero_dia] ?? []
              ).join(" · ");
              const enEdicion = editandoDiaId === rutina.id;
              const totalSeries = rutina.ejercicios.reduce(
                (a, e) => a + e.series_objetivo,
                0,
              );
              const duracion =
                rutina.duracion_estimada_min ??
                Math.max(20, Math.round(totalSeries * 2));

              // Agrupacion muscular del dia
              const gruposDia: Record<string, number> = {};
              for (const ej of rutina.ejercicios) {
                const g = ej.catalogo?.grupo_muscular ?? "general";
                gruposDia[g] = (gruposDia[g] ?? 0) + ej.series_objetivo;
              }

              // Alerta de orden compuesto al final
              const compuestoTardio = rutina.ejercicios.some(
                (ej, idxEj) =>
                  idxEj >= rutina.ejercicios.length - 2 &&
                  rutina.ejercicios.length >= 4 &&
                  ej.catalogo?.nombre &&
                  esEjercicioCompuesto(ej.catalogo.nombre) &&
                  rutina.ejercicios.some(
                    (prev, prevIdx) =>
                      prevIdx < idxEj &&
                      prev.catalogo?.nombre &&
                      !esEjercicioCompuesto(prev.catalogo.nombre),
                  ),
              );

              return (
                <div
                  key={rutina.id}
                  className="rounded-3xl border border-zinc-800 bg-zinc-900/75"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setDiaExpandido((prev) =>
                        prev === rutina.numero_dia ? -1 : rutina.numero_dia,
                      )
                    }
                    className="flex w-full items-center justify-between gap-3 p-4 text-left"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-full text-[10px] font-black ${
                          esHoy || esProximo
                            ? "bg-emerald-500 text-zinc-950"
                            : "bg-zinc-950 text-emerald-400 border border-zinc-800"
                        }`}
                      >
                        <span>DÍA</span>
                        <span className="text-sm leading-none">
                          {rutina.numero_dia}
                        </span>
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-black text-zinc-50 uppercase">
                            {rutina.titulo}
                          </p>
                          {esHoy ? (
                            <span className="shrink-0 rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-black text-zinc-950 uppercase">
                              Te toca hoy
                            </span>
                          ) : (
                            esProximo && (
                              <span className="shrink-0 rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-black text-zinc-950 uppercase">
                                Próximo
                              </span>
                            )
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-zinc-400">
                          {diasSemanaTxt ? `${diasSemanaTxt} · ` : ""}
                          {duracion} min ·{" "}
                          {rutina.es_descanso_activo
                            ? "Descanso activo"
                            : `${rutina.ejercicios.length} ejerc. · ${totalSeries} series`}
                        </p>
                      </div>
                    </div>
                    {abierto ? (
                      <ChevronUp className="h-4 w-4 shrink-0 text-zinc-400" />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0 text-zinc-400" />
                    )}
                  </button>

                  {abierto && (
                    <div className="border-t border-zinc-800/80 p-4 space-y-4">
                      {rutina.es_descanso_activo ? (
                        <p className="text-xs text-zinc-300">
                          {rutina.recomendacion_recuperacion}
                        </p>
                      ) : (
                        <>
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs text-zinc-400">
                              Toca Editar para ordenar o ajustar series.
                            </p>
                            <button
                              type="button"
                              onClick={() =>
                                setEditandoDiaId(enEdicion ? null : rutina.id)
                              }
                              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold ${
                                enEdicion
                                  ? "border-emerald-500 bg-emerald-500 text-zinc-950"
                                  : "border-zinc-700 bg-zinc-950 text-zinc-200"
                              }`}
                            >
                              <Pencil className="h-3 w-3" />
                              {enEdicion ? "Listo" : "Editar"}
                            </button>
                          </div>

                          <div className="flex flex-wrap gap-1.5">
                            {Object.entries(gruposDia).map(([g, s]) => (
                              <span
                                key={g}
                                className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold capitalize text-emerald-300"
                              >
                                {g} · {s}
                              </span>
                            ))}
                          </div>

                          {compuestoTardio && (
                            <div className="flex items-start gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                              <span>
                                Un ejercicio compuesto quedó después de uno de
                                aislamiento. Los básicos rinden mejor al
                                principio, con energía.
                              </span>
                            </div>
                          )}

                          <div className="space-y-2.5">
                            {rutina.ejercicios.map((ej, idxEj) => (
                              <div
                                key={ej.id}
                                className="rounded-2xl border border-zinc-800 bg-zinc-950/75 p-3.5 space-y-2.5"
                              >
                                <div className="flex items-center gap-3">
                                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-emerald-500/40 bg-emerald-500/15 text-[11px] font-black text-emerald-400">
                                    {idxEj + 1}
                                  </span>
                                  {ej.catalogo?.ruta_animacion && (
                                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-white">
                                      <Image
                                        src={ej.catalogo.ruta_animacion}
                                        alt={ej.catalogo.nombre}
                                        fill
                                        sizes="48px"
                                        unoptimized
                                        className="object-contain"
                                      />
                                    </div>
                                  )}
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-bold text-zinc-100">
                                      {ej.catalogo?.nombre ?? "Ejercicio"}
                                    </p>
                                    <p className="text-[11px] capitalize text-zinc-400">
                                      {ej.catalogo?.equipamiento_requerido.replaceAll(
                                        "_",
                                        " ",
                                      )}{" "}
                                      · descanso {ej.descanso_segundos}s
                                    </p>
                                  </div>

                                  {enEdicion && (
                                    <div className="flex items-center gap-1">
                                      <button
                                        type="button"
                                        disabled={idxEj === 0}
                                        onClick={() =>
                                          void moverEjercicio(rutina, idxEj, -1)
                                        }
                                        aria-label="Subir"
                                        className="rounded-lg border border-zinc-700 p-1.5 text-zinc-300 disabled:opacity-30"
                                      >
                                        <ArrowUp className="h-3.5 w-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        disabled={
                                          idxEj === rutina.ejercicios.length - 1
                                        }
                                        onClick={() =>
                                          void moverEjercicio(rutina, idxEj, 1)
                                        }
                                        aria-label="Bajar"
                                        className="rounded-lg border border-zinc-700 p-1.5 text-zinc-300 disabled:opacity-30"
                                      >
                                        <ArrowDown className="h-3.5 w-3.5" />
                                      </button>
                                    </div>
                                  )}
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                                  <div className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900 px-3 py-1">
                                    <button
                                      type="button"
                                      disabled={ej.series_objetivo <= 1}
                                      onClick={() =>
                                        void editarRutina({
                                          accion: "actualizar_series",
                                          rutina_ejercicio_id: ej.id,
                                          series_objetivo:
                                            ej.series_objetivo - 1,
                                        })
                                      }
                                      className="font-bold text-zinc-400 hover:text-zinc-100 disabled:opacity-30"
                                    >
                                      −
                                    </button>
                                    <span className="font-black text-emerald-400">
                                      {ej.series_objetivo} ×{" "}
                                      {ej.repeticiones_min}-{ej.repeticiones_max}
                                    </span>
                                    <button
                                      type="button"
                                      disabled={ej.series_objetivo >= 10}
                                      onClick={() =>
                                        void editarRutina({
                                          accion: "actualizar_series",
                                          rutina_ejercicio_id: ej.id,
                                          series_objetivo:
                                            ej.series_objetivo + 1,
                                        })
                                      }
                                      className="font-bold text-zinc-400 hover:text-zinc-100 disabled:opacity-30"
                                    >
                                      +
                                    </button>
                                  </div>

                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setModalCatalogoAccion({
                                          tipo: "cambiar",
                                          rutinaId: rutina.id,
                                          rutinaEjercicioId: ej.id,
                                          grupoSugerido:
                                            ej.catalogo?.grupo_muscular,
                                        })
                                      }
                                      className="inline-flex items-center gap-1 rounded-full border border-zinc-700 px-3 py-1 text-zinc-200 hover:border-emerald-500/60"
                                    >
                                      <Repeat className="h-3 w-3" /> Cambiar
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void editarRutina({
                                          accion: "eliminar_ejercicio",
                                          rutina_ejercicio_id: ej.id,
                                        })
                                      }
                                      aria-label="Quitar ejercicio"
                                      className="rounded-full border border-zinc-800 p-1.5 text-rose-400 hover:bg-rose-500/10"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>

                          <div className="grid gap-2 sm:grid-cols-2">
                            <button
                              type="button"
                              onClick={() =>
                                setModalCatalogoAccion({
                                  tipo: "agregar",
                                  rutinaId: rutina.id,
                                })
                              }
                              className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-950 text-xs font-bold text-zinc-200 hover:border-zinc-500"
                            >
                              <Plus className="h-4 w-4" />
                              Agregar ejercicio
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDiaActivoIdx(idxRut);
                                setVistaPreEntreno(true);
                              }}
                              className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-full bg-emerald-500 text-xs font-black text-zinc-950 uppercase hover:bg-emerald-400"
                            >
                              <Play className="h-3.5 w-3.5 fill-current" />
                              Entrenar este día
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Volumen semanal de esta rutina */}
          <div className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-5 space-y-3">
            <h2 className="text-sm font-black text-zinc-50 uppercase">
              Volumen semanal de esta rutina
            </h2>
            <p className="text-xs text-zinc-400">
              Si cumples todos los días, esto es lo que le llega a cada grupo
              muscular.
            </p>
            <button
              type="button"
              onClick={() => setVerDetalleVolumen((v) => !v)}
              className="flex w-full items-center justify-between text-xs font-bold text-zinc-100"
            >
              <span>
                {Object.keys(volumenSemanalPorGrupo).length} grupos musculares
                en plan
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
              <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-3">
                {Object.entries(volumenSemanalPorGrupo).map(([g, s]) => (
                  <div
                    key={g}
                    className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950/70 px-3 py-2 text-xs"
                  >
                    <span className="capitalize text-zinc-300">{g}</span>
                    <span className="font-black text-emerald-400">
                      {s} series
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Por que esta rutina */}
          <div className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-5 space-y-2">
            <p className="inline-flex items-center gap-1.5 text-xs font-black tracking-wider text-emerald-400 uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              Por qué esta rutina
            </p>
            <ul className="space-y-1.5 text-xs text-zinc-300">
              {molestiasPerfil.length > 0 && (
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  <span>
                    Molestias ({molestiasPerfil.join(", ").replaceAll("_", " ")}
                    ): se priorizaron movimientos seguros.
                  </span>
                </li>
              )}
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span>
                  Ejercicios adaptados estrictamente al equipo activado en tu
                  perfil.
                </span>
              </li>
            </ul>
          </div>
        </div>
      ) : (
        /* TAB EJERCICIOS: CATALOGO FILTRABLE */
        <div className="space-y-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={busquedaCatalogo}
              onChange={(e) => setBusquedaCatalogo(e.target.value)}
              placeholder="Buscar ejercicio o músculo..."
              className="min-h-[46px] w-full rounded-full border border-zinc-800 bg-zinc-900 pr-4 pl-10 text-sm text-zinc-100 outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSoloCompatibles(true)}
              className={`min-h-[38px] rounded-full border px-3.5 text-xs font-bold transition ${
                soloCompatibles
                  ? "border-emerald-400 bg-emerald-500 text-zinc-950"
                  : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700"
              }`}
            >
              Solo compatibles ({totalCompatiblesCatalogo})
            </button>
            <button
              type="button"
              onClick={() => setSoloCompatibles(false)}
              className={`min-h-[38px] rounded-full border px-3.5 text-xs font-bold transition ${
                !soloCompatibles
                  ? "border-emerald-400 bg-emerald-500 text-zinc-950"
                  : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700"
              }`}
            >
              Todos ({catalogoCompleto.length})
            </button>
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {GRUPOS_FILTRO.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGrupoFiltro(g)}
                className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-bold capitalize transition ${
                  grupoFiltro === g
                    ? "border-zinc-100 bg-zinc-100 text-zinc-950"
                    : "border-zinc-800 bg-zinc-900 text-zinc-300"
                }`}
              >
                {g}
              </button>
            ))}
          </div>

          <p className="text-xs text-zinc-400">
            {catalogoFiltrado.length}{" "}
            {soloCompatibles
              ? "ejercicios compatibles con tu equipo"
              : "ejercicios en catálogo"}
          </p>

          <div className="space-y-2.5">
            {catalogoFiltrado.slice(0, 60).map((ej) => {
              const disponible = cumpleEquipamientoCompleto(
                ej as unknown as EjercicioCatalogoMin,
                compatiblesSet,
              );
              const tienePrimario = compatiblesSet.has(ej.equipamiento_requerido);
              return (
                <div
                  key={ej.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/75 p-3.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {ej.ruta_animacion && (
                      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-white">
                        <Image
                          src={ej.ruta_animacion}
                          alt={ej.nombre}
                          fill
                          sizes="56px"
                          unoptimized
                          className="object-contain"
                        />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-zinc-100">
                        {ej.nombre}
                      </p>
                      <p className="text-xs capitalize text-zinc-400">
                        {simplificarTerminoTecnico(ej.grupo_muscular)} ·{" "}
                        {ej.equipamiento_requerido.replaceAll("_", " ")}
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${
                            disponible
                              ? "bg-emerald-500/20 text-emerald-300"
                              : "bg-amber-500/20 text-amber-300"
                          }`}
                        >
                          {disponible
                            ? "Compatible"
                            : tienePrimario
                              ? "Requiere banco / apoyo"
                              : `Falta: ${ej.equipamiento_requerido.replaceAll("_", " ")}`}
                        </span>
                      </div>
                    </div>
                  </div>

                  {rutinaActual && !rutinaActual.es_descanso_activo && (
                    <button
                      type="button"
                      onClick={() =>
                        void editarRutina({
                          accion: "agregar_ejercicio",
                          rutina_id: rutinaActual.id,
                          ejercicio_id: ej.id,
                        })
                      }
                      className="shrink-0 rounded-full border border-emerald-500/50 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25"
                    >
                      + Día {rutinaActual.numero_dia}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Modal Cambiar / Agregar Ejercicio */}
      {modalCatalogoAccion && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-4 backdrop-blur-sm sm:items-center"
        >
          <div className="flex max-h-[85vh] w-full max-w-md flex-col rounded-3xl border border-zinc-700 bg-zinc-900 p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-black text-zinc-50 uppercase">
                {modalCatalogoAccion.tipo === "cambiar"
                  ? "Elegir reemplazo"
                  : "Agregar ejercicio"}
              </h3>
              <button
                type="button"
                onClick={() => setModalCatalogoAccion(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-zinc-700 text-zinc-400"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <input
              type="text"
              value={busquedaCatalogo}
              onChange={(e) => setBusquedaCatalogo(e.target.value)}
              placeholder="Filtrar por nombre..."
              className="mb-3 min-h-[42px] w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-xs text-zinc-100 outline-none focus:border-emerald-500"
            />

            <div className="flex-1 space-y-2 overflow-y-auto pr-1">
              {catalogoCompleto
                .filter((ej) => {
                  if (
                    modalCatalogoAccion.grupoSugerido &&
                    !busquedaCatalogo &&
                    ej.grupo_muscular !== modalCatalogoAccion.grupoSugerido
                  ) {
                    return false;
                  }
                  if (
                    busquedaCatalogo &&
                    !ej.nombre
                      .toLowerCase()
                      .includes(busquedaCatalogo.toLowerCase())
                  ) {
                    return false;
                  }
                  return true;
                })
                .slice(0, 30)
                .map((ej) => (
                  <button
                    key={ej.id}
                    type="button"
                    onClick={async () => {
                      if (
                        modalCatalogoAccion.tipo === "cambiar" &&
                        modalCatalogoAccion.rutinaEjercicioId
                      ) {
                        await editarRutina({
                          accion: "cambiar_ejercicio",
                          rutina_ejercicio_id:
                            modalCatalogoAccion.rutinaEjercicioId,
                          nuevo_ejercicio_id: ej.id,
                        });
                      } else {
                        await editarRutina({
                          accion: "agregar_ejercicio",
                          rutina_id: modalCatalogoAccion.rutinaId,
                          ejercicio_id: ej.id,
                        });
                      }
                      setModalCatalogoAccion(null);
                      setBusquedaCatalogo("");
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-2xl border border-zinc-800 bg-zinc-950/75 p-3 text-left hover:border-emerald-500/60"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-zinc-100">
                        {ej.nombre}
                      </p>
                      <p className="text-[11px] capitalize text-zinc-400">
                        {ej.grupo_muscular} ·{" "}
                        {ej.equipamiento_requerido.replaceAll("_", " ")}
                      </p>
                    </div>
                    <Check className="h-4 w-4 shrink-0 text-emerald-400" />
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
