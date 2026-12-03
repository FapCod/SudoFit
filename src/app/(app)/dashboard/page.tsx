"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  BellRing,
  Droplets,
  Dumbbell,
  Flame,
  Footprints,
  HeartPulse,
  Sparkles,
} from "lucide-react";
import { usePwaRuntime } from "@/components/PwaRuntimeProvider";
import { GUIAS_POSTURA_OFICINA } from "@/lib/domain/catalogos-estaticos";

interface DashboardState {
  perfil: {
    nombre_completo: string;
    peso_actual_kg: number;
    peso_objetivo_kg: number;
    meta_calorias_diarias: number;
    meta_proteina_gramos: number;
    meta_agua_ml: number;
    meta_pasos_diarios: number;
    dias_entrenamiento_semana: number;
  } | null;
  resumen: {
    calorias_consumidas: number;
    proteina_consumida_gramos: number;
    agua_consumida_ml: number;
    pausas_activas_completadas: number;
    pasos_diarios: number;
  };
  rutinaHoy: {
    id: string;
    titulo: string;
    es_descanso_activo: boolean;
    recomendacion_recuperacion: string | null;
    ejerciciosCount: number;
  } | null;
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

export default function DashboardPage() {
  const router = useRouter();
  const {
    catalogoEstado,
    ejecutarConResiliencia,
    dispararAlarmaPrueba,
    escritorioActivo,
    toggleEscritorio,
  } = usePwaRuntime();
  const [cargando, setCargando] = useState(true);
  const [state, setState] = useState<DashboardState | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const cargarTodo = useCallback(async () => {
    try {
      const [perfilRes, nutriRes, rutinasRes, tdeeRes] = await Promise.all([
        fetch("/api/private/perfil", { credentials: "include" }),
        fetch("/api/private/nutricion/resumen", { credentials: "include" }),
        fetch("/api/private/entrenamiento/rutinas", { credentials: "include" }),
        fetch("/api/private/tdee/evaluar", { credentials: "include" }),
      ]);

      const perfilJson = await perfilRes.json();
      if (perfilJson.onboarding_requerido) {
        router.replace("/onboarding");
        return;
      }

      const nutriJson = nutriRes.ok ? await nutriRes.json() : null;
      const rutinasJson = rutinasRes.ok ? await rutinasRes.json() : null;
      const tdeeJson = tdeeRes.ok ? await tdeeRes.json() : null;

      const rutinas = rutinasJson?.rutinas ?? [];
      const diaSemana = new Date().getDay() === 0 ? 7 : new Date().getDay();
      const seleccionada =
        rutinas[(diaSemana - 1) % Math.max(1, rutinas.length)] ?? null;

      setState({
        perfil: perfilJson.perfil,
        resumen: nutriJson?.resumen_diario ?? {
          calorias_consumidas: 0,
          proteina_consumida_gramos: 0,
          agua_consumida_ml: 0,
          pausas_activas_completadas: 0,
          pasos_diarios: 0,
        },
        rutinaHoy: seleccionada
          ? {
              id: seleccionada.id,
              titulo: seleccionada.titulo,
              es_descanso_activo: seleccionada.es_descanso_activo,
              recomendacion_recuperacion:
                seleccionada.recomendacion_recuperacion,
              ejerciciosCount: seleccionada.ejercicios?.length ?? 0,
            }
          : null,
        ajustePendiente: tdeeJson?.ajuste_pendiente ?? null,
      });
    } finally {
      setCargando(false);
    }
  }, [router]);

  useEffect(() => {
    void cargarTodo();
  }, [cargarTodo]);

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
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-8 text-center text-sm text-zinc-400">
        Cargando tu panel diario...
      </div>
    );
  }

  const { perfil, resumen, rutinaHoy, ajustePendiente } = state;
  const pctKcal = Math.min(
    100,
    Math.round(
      (resumen.calorias_consumidas / perfil.meta_calorias_diarias) * 100,
    ),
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-zinc-50">
            Hola, {perfil.nombre_completo.split(" ")[0]}
          </h1>
          <p className="text-sm text-zinc-400">
            Peso actual: {perfil.peso_actual_kg} kg · Meta:{" "}
            {perfil.peso_objetivo_kg} kg · Catalogo cacheado:{" "}
            {catalogoEstado.listo
              ? `${catalogoEstado.total} ejercicios (${catalogoEstado.desdeCache ? "IndexedDB" : "Actualizado"})`
              : "Sincronizando..."}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={toggleEscritorio}
            className={`min-h-[44px] rounded-xl border px-4 text-xs font-semibold transition ${
              escritorioActivo
                ? "border-emerald-500 bg-emerald-500/15 text-emerald-300"
                : "border-zinc-700 bg-zinc-900 text-zinc-300 hover:bg-zinc-800"
            }`}
          >
            {escritorioActivo
              ? "Pausas PC Activas"
              : "Activar Temporizador PC"}
          </button>
          <button
            type="button"
            onClick={() => dispararAlarmaPrueba()}
            className="flex min-h-[44px] items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-xs font-semibold text-zinc-200 hover:bg-zinc-800"
          >
            <BellRing className="h-4 w-4 text-emerald-400" />
            Probar Alarma
          </button>
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm font-medium text-emerald-300">
          {feedback}
        </div>
      )}

      {/* Notificacion inteligente de TDEE cada 14 dias (RF-05) */}
      {ajustePendiente && (
        <section className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5">
          <div className="flex items-start gap-3">
            <Sparkles className="mt-0.5 h-6 w-6 shrink-0 text-amber-400" />
            <div className="flex-1 space-y-2">
              <h2 className="text-base font-bold text-amber-200">
                Evaluacion automatica TDEE (14 dias)
              </h2>
              <p className="text-sm text-amber-100/90">
                Tu adherencia fue de{" "}
                <strong>{ajustePendiente.adherencia_porcentaje}%</strong> (S1:{" "}
                {ajustePendiente.peso_promedio_semana_1} kg → S2:{" "}
                {ajustePendiente.peso_promedio_semana_2} kg). Para mantener el
                ritmo de perdida, elige un ajuste en 1 clic:
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => void responderTdee("reducir_calorias")}
                  className="min-h-[44px] rounded-xl bg-amber-400 px-4 text-xs font-bold text-zinc-950 hover:bg-amber-300"
                >
                  Reducir a {ajustePendiente.calorias_sugeridas} kcal (-100)
                </button>
                {ajustePendiente.pasos_sugeridos && (
                  <button
                    type="button"
                    onClick={() => void responderTdee("aumentar_pasos")}
                    className="min-h-[44px] rounded-xl border border-amber-400/50 bg-zinc-950/60 px-4 text-xs font-semibold text-amber-200 hover:bg-zinc-900"
                  >
                    Subir a{" "}
                    {ajustePendiente.pasos_sugeridos.toLocaleString("es-PE")}{" "}
                    pasos (+1,500)
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void responderTdee("mantener")}
                  className="min-h-[44px] rounded-xl border border-zinc-700 px-4 text-xs font-medium text-zinc-300 hover:bg-zinc-900"
                >
                  Mantener actual
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Tarjetas de metas diarias */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Calorias hoy</span>
            <Flame className="h-4 w-4 text-orange-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-zinc-50">
            {resumen.calorias_consumidas}{" "}
            <span className="text-sm font-normal text-zinc-400">
              / {perfil.meta_calorias_diarias} kcal
            </span>
          </p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-zinc-800">
            <div
              className="h-full bg-orange-400 transition-all"
              style={{ width: `${pctKcal}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Proteina (saciedad)</span>
            <Activity className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-zinc-50">
            {resumen.proteina_consumida_gramos}{" "}
            <span className="text-sm font-normal text-zinc-400">
              / {perfil.meta_proteina_gramos} g
            </span>
          </p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-zinc-800">
            <div
              className="h-full bg-emerald-500 transition-all"
              style={{ width: `${pctProt}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Hidratacion</span>
            <Droplets className="h-4 w-4 text-sky-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-zinc-50">
            {resumen.agua_consumida_ml}{" "}
            <span className="text-sm font-normal text-zinc-400">
              / {perfil.meta_agua_ml} ml
            </span>
          </p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-zinc-800">
            <div
              className="h-full bg-sky-400 transition-all"
              style={{ width: `${pctAgua}%` }}
            />
          </div>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => void sumarAguaRapida("vaso", 250)}
              className="min-h-[36px] flex-1 rounded-lg bg-sky-500/15 text-xs font-semibold text-sky-300 hover:bg-sky-500/25"
            >
              +250 ml
            </button>
            <button
              type="button"
              onClick={() => void sumarAguaRapida("botella_1l", 1000)}
              className="min-h-[36px] flex-1 rounded-lg bg-sky-500/15 text-xs font-semibold text-sky-300 hover:bg-sky-500/25"
            >
              +1 L
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Anti-Sedentarismo</span>
            <Footprints className="h-4 w-4 text-violet-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-zinc-50">
            {resumen.pausas_activas_completadas}{" "}
            <span className="text-sm font-normal text-zinc-400">pausas</span>
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            Pasos hoy: {resumen.pasos_diarios.toLocaleString("es-PE")} /{" "}
            {perfil.meta_pasos_diarios.toLocaleString("es-PE")}
          </p>
          <Link
            href="/alarmas"
            className="mt-3 inline-flex min-h-[36px] items-center text-xs font-semibold text-violet-300 hover:underline"
          >
            Configurar alarmas y pasos →
          </Link>
        </div>
      </section>

      {/* Rutina de hoy y guias posturales */}
      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
          <div className="flex items-center gap-2 text-emerald-400">
            <Dumbbell className="h-5 w-5" />
            <h2 className="text-base font-bold text-zinc-50">
              Rutina Sugerida de Hoy
            </h2>
          </div>
          {rutinaHoy ? (
            <div className="mt-3 space-y-3">
              <p className="text-lg font-semibold text-zinc-100">
                {rutinaHoy.titulo}
              </p>
              <p className="text-sm text-zinc-400">
                {rutinaHoy.es_descanso_activo
                  ? rutinaHoy.recomendacion_recuperacion
                  : `${rutinaHoy.ejerciciosCount} ejercicios adaptados a tu equipo en casa.`}
              </p>
              <Link
                href="/entrenar"
                className="inline-flex min-h-[46px] items-center justify-center rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
              >
                {rutinaHoy.es_descanso_activo
                  ? "Ver guia de recuperacion"
                  : "Iniciar entrenamiento"}
              </Link>
            </div>
          ) : (
            <p className="mt-3 text-sm text-zinc-400">
              Aun no tienes rutinas activas. Configura tu equipamiento en Perfil
              y Equipo.
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
          <div className="flex items-center gap-2 text-sky-400">
            <HeartPulse className="h-5 w-5" />
            <h2 className="text-base font-bold text-zinc-50">
              Recuperacion Postural y Masaje Miofascial (Oficina)
            </h2>
          </div>
          <div className="mt-3 space-y-2.5">
            {GUIAS_POSTURA_OFICINA.map((guia) => (
              <div
                key={guia.zona}
                className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3"
              >
                <p className="text-xs font-semibold text-zinc-200">
                  {guia.zona} ({guia.duracion_min} min)
                </p>
                <p className="mt-0.5 text-xs text-zinc-400">
                  {guia.indicacion}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
