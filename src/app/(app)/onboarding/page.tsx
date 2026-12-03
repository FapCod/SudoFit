"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Dumbbell,
  Flame,
  Maximize2,
  ShieldCheck,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import {
  ReglaDeslizable,
  SelectorRuletaEdad,
} from "@/components/onboarding/ControlesTactiles";
import {
  ArmandoTuPlanView,
  DiaPorDiaView,
  EsteEsTuPlanView,
  PasoDiasEntreno,
  PasoDivisionSemana,
  PasoEquipamientoAMano,
  PasoLugarEntrenamiento,
  PasoMinutosSesion,
  PasoMolestias,
  PasoMusculosDestacar,
  ResumenVolumenNivelBanner,
  TuComidaTuMetaView,
  TuPlanActivoView,
  type PreviewCatalogoItem,
  type ResumenPlanCompleto,
} from "@/components/onboarding/PasosRutinaYPlan";
import {
  ATAJOS_EQUIPAMIENTO,
  EXPERIENCIAS_OPCIONES,
  OBJETIVOS_OPCIONES,
  previsualizarSplit,
} from "@/lib/domain/catalogos-onboarding";
import { calcularPlanMetabolico } from "@/lib/domain/calculadoras-metabolicas";
import type {
  ActividadDiaria,
  DivisionPreferida,
  EquipamientoHogar,
  LugarEntrenamiento,
  MolestiaZona,
  MusculoPrioritario,
  NivelExperiencia,
  ObjetivoEntrenamiento,
  RitmoObjetivo,
  SexoBiologico,
  UnidadPeso,
} from "@/types/database";

type PasoId =
  | "pwa"
  | "privacidad"
  | "vos_nombre"
  | "vos_edad"
  | "vos_estatura"
  | "vos_peso"
  | "meta"
  | "rutina_intro"
  | "rutina_dias"
  | "rutina_tiempo"
  | "rutina_molestias"
  | "rutina_division"
  | "rutina_destacar"
  | "rutina_lugar"
  | "rutina_equipo"
  | "armando"
  | "tu_plan"
  | "dia_por_dia"
  | "tu_comida"
  | "plan_activo";

const ORDEN_PASOS_BASE: PasoId[] = [
  "pwa",
  "privacidad",
  "vos_nombre",
  "vos_edad",
  "vos_estatura",
  "vos_peso",
  "meta",
  "rutina_intro",
  "rutina_dias",
  "rutina_tiempo",
  "rutina_molestias",
  "rutina_division",
  "rutina_destacar",
  "rutina_lugar",
  "rutina_equipo",
];

const DRAFT_KEY = "sudofit:onboarding_draft_v2";
const KG_POR_LB = 0.45359237;

function kgALb(kg: number): number {
  return Math.round(kg / KG_POR_LB);
}

function lbAKg(lb: number): number {
  return Math.round(lb * KG_POR_LB * 10) / 10;
}

function obtenerBloqueProgreso(paso: PasoId): {
  activo: number;
  subProgreso: number;
} {
  switch (paso) {
    case "pwa":
    case "privacidad":
      return { activo: -1, subProgreso: 0 };
    case "vos_nombre":
      return { activo: 0, subProgreso: 25 };
    case "vos_edad":
      return { activo: 0, subProgreso: 50 };
    case "vos_estatura":
      return { activo: 0, subProgreso: 75 };
    case "vos_peso":
      return { activo: 0, subProgreso: 100 };
    case "meta":
      return { activo: 1, subProgreso: 100 };
    case "rutina_intro":
      return { activo: 2, subProgreso: 12 };
    case "rutina_dias":
      return { activo: 2, subProgreso: 25 };
    case "rutina_tiempo":
      return { activo: 2, subProgreso: 38 };
    case "rutina_molestias":
      return { activo: 2, subProgreso: 52 };
    case "rutina_division":
      return { activo: 2, subProgreso: 66 };
    case "rutina_destacar":
      return { activo: 2, subProgreso: 80 };
    case "rutina_lugar":
      return { activo: 2, subProgreso: 90 };
    case "rutina_equipo":
      return { activo: 2, subProgreso: 100 };
    case "armando":
      return { activo: 3, subProgreso: 65 };
    default:
      return { activo: 3, subProgreso: 100 };
  }
}

export default function OnboardingPage() {
  const router = useRouter();
  const [cargandoInicial, setCargandoInicial] = useState(true);
  const [yaCompletóAntes, setYaCompletoAntes] = useState(false);
  const [paso, setPaso] = useState<PasoId>("pwa");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Estado del formulario completo
  const [nombreCompleto, setNombreCompleto] = useState("");
  const [sexo, setSexo] = useState<SexoBiologico>("masculino");
  const [edad, setEdad] = useState(27);
  const [estaturaCm, setEstaturaCm] = useState(173);
  const [unidadPeso, setUnidadPeso] = useState<UnidadPeso>("kg");
  const [unidadCargasGym, setUnidadCargasGym] = useState<UnidadPeso>("kg");
  const [pesoActualKg, setPesoActualKg] = useState(80);
  const [pesoObjetivoKg, setPesoObjetivoKg] = useState(74);
  const [pesoObjTexto, setPesoObjTexto] = useState<string | null>(null);
  const [entrandoApp, setEntrandoApp] = useState(false);
  const [objetivoEntrenamiento, setObjetivoEntrenamiento] =
    useState<ObjetivoEntrenamiento>("recomposicion");
  const [nivelExperiencia, setNivelExperiencia] =
    useState<NivelExperiencia>("principiante");
  const [diasPreferidos, setDiasPreferidos] = useState<number[]>([1, 2, 4, 5]);
  const [minutosPorSesion, setMinutosPorSesion] = useState(45);
  const [molestiasZonas, setMolestiasZonas] = useState<MolestiaZona[]>([
    "ninguna",
  ]);
  const [divisionPreferida, setDivisionPreferida] =
    useState<DivisionPreferida>("auto");
  const [musculosPrioritarios, setMusculosPrioritarios] = useState<
    MusculoPrioritario[]
  >(["todo_cuerpo"]);
  const [lugarEntrenamiento, setLugarEntrenamiento] =
    useState<LugarEntrenamiento>("casa");
  const [equipamiento, setEquipamiento] = useState<EquipamientoHogar[]>([
    "mancuernas_regulables",
    "silla",
    "colchoneta",
  ]);
  const [equipoPersonalizado, setEquipoPersonalizado] = useState("");
  const [actividadDiaria, setActividadDiaria] =
    useState<ActividadDiaria>("baja");
  const [ritmoObjetivo, setRitmoObjetivo] =
    useState<RitmoObjetivo>("recomposicion");
  const [diaInicioRutina, setDiaInicioRutina] = useState(1);

  // Previews y generacion
  const [ejemplosCatalogo, setEjemplosCatalogo] = useState<
    PreviewCatalogoItem[]
  >([]);
  const [porcentajeArmando, setPorcentajeArmando] = useState(18);
  const [resumenPlan, setResumenPlan] = useState<ResumenPlanCompleto | null>(
    null,
  );
  const [metaCalorias, setMetaCalorias] = useState(2200);
  const [metaProteina, setMetaProteina] = useState(150);
  const [guardandoAjuste, setGuardandoAjuste] = useState(false);
  const [accionFinal, setAccionFinal] = useState<"/dashboard" | "/entrenar">(
    "/dashboard",
  );

  // Cargar perfil existente o borrador local al iniciar
  useEffect(() => {
    let activo = true;

    const inicializar = async () => {
      try {
        const [perfilRes, catalogoRes] = await Promise.all([
          fetch("/api/private/perfil", { credentials: "include" }),
          fetch("/api/private/catalogo/ejercicios", { credentials: "include" }),
        ]);

        if (!activo) return;

        if (catalogoRes.ok) {
          const catJson = await catalogoRes.json();
          if (Array.isArray(catJson?.ejercicios)) {
            setEjemplosCatalogo(catJson.ejercicios.slice(0, 12));
          }
        }

        const perfilJson = perfilRes.ok ? await perfilRes.json() : null;
        const p = perfilJson?.perfil;

        if (p) {
          setYaCompletoAntes(Boolean(p.onboarding_completado));
          setNombreCompleto(String(p.nombre_completo || ""));
          setSexo(p.sexo === "femenino" ? "femenino" : "masculino");
          setEdad(Number(p.edad || 27));
          setEstaturaCm(Number(p.estatura_cm || 173));
          setPesoActualKg(Number(p.peso_actual_kg || 80));
          setPesoObjetivoKg(Number(p.peso_objetivo_kg || 74));
          setNivelExperiencia(p.nivel_experiencia || "principiante");
          if (p.unidad_peso) setUnidadPeso(p.unidad_peso);
          if (p.unidad_cargas_gym) setUnidadCargasGym(p.unidad_cargas_gym);
          if (p.objetivo_entrenamiento) {
            setObjetivoEntrenamiento(p.objetivo_entrenamiento);
          }
          if (Array.isArray(p.dias_semana_preferidos) && p.dias_semana_preferidos.length > 0) {
            setDiasPreferidos(p.dias_semana_preferidos);
          } else if (p.dias_entrenamiento_semana) {
            setDiasPreferidos(
              Array.from(
                { length: Number(p.dias_entrenamiento_semana) },
                (_, i) => i + 1,
              ),
            );
          }
          if (p.minutos_por_sesion) {
            setMinutosPorSesion(Number(p.minutos_por_sesion));
          }
          if (Array.isArray(p.molestias_zonas) && p.molestias_zonas.length > 0) {
            setMolestiasZonas(p.molestias_zonas);
          }
          if (p.division_preferida) {
            setDivisionPreferida(p.division_preferida);
          }
          if (
            Array.isArray(p.musculos_prioritarios) &&
            p.musculos_prioritarios.length > 0
          ) {
            setMusculosPrioritarios(p.musculos_prioritarios);
          }
          if (p.lugar_entrenamiento) {
            setLugarEntrenamiento(p.lugar_entrenamiento);
          }
          if (Array.isArray(p.equipamiento_disponible) && p.equipamiento_disponible.length > 0) {
            setEquipamiento(p.equipamiento_disponible);
          }
          setEquipoPersonalizado(String(p.equipo_personalizado || ""));
          if (p.actividad_diaria) setActividadDiaria(p.actividad_diaria);
          if (p.ritmo_objetivo) setRitmoObjetivo(p.ritmo_objetivo);
          if (p.dia_inicio_rutina) {
            setDiaInicioRutina(Number(p.dia_inicio_rutina));
          }
          if (p.onboarding_completado) {
            setPaso("vos_nombre");
          }
        } else if (typeof window !== "undefined") {
          try {
            const rawDraft = window.localStorage.getItem(DRAFT_KEY);
            if (rawDraft) {
              const d = JSON.parse(rawDraft);
              if (typeof d.nombreCompleto === "string") {
                setNombreCompleto(d.nombreCompleto);
              }
              if (typeof d.edad === "number") setEdad(d.edad);
              if (typeof d.estaturaCm === "number") {
                setEstaturaCm(d.estaturaCm);
              }
              if (typeof d.pesoActualKg === "number") {
                setPesoActualKg(d.pesoActualKg);
              }
              if (typeof d.pesoObjetivoKg === "number") {
                setPesoObjetivoKg(d.pesoObjetivoKg);
              }
              if (d.paso && ORDEN_PASOS_BASE.includes(d.paso)) {
                setPaso(d.paso);
              }
            }
          } catch {
            // Ignorar borrador invalido
          }
        }
      } finally {
        if (activo) setCargandoInicial(false);
      }
    };

    void inicializar();
    return () => {
      activo = false;
    };
  }, []);

  // Persistir borrador mientras recorre el wizard
  useEffect(() => {
    if (cargandoInicial) return;
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({
          nombreCompleto,
          edad,
          estaturaCm,
          pesoActualKg,
          pesoObjetivoKg,
          paso: ORDEN_PASOS_BASE.includes(paso) ? paso : "vos_nombre",
        }),
      );
    } catch {
      // Ignorar si almacenamiento restringido
    }
  }, [
    cargandoInicial,
    edad,
    estaturaCm,
    nombreCompleto,
    paso,
    pesoActualKg,
    pesoObjetivoKg,
  ]);

  const ejemplosFiltrados = useMemo(() => {
    if (ejemplosCatalogo.length === 0) return [];
    if (lugarEntrenamiento === "calistenia") {
      const cal = ejemplosCatalogo.filter((e) =>
        ["ninguno", "colchoneta", "barra_dominadas", "bandas", "silla"].includes(
          e.equipamiento_requerido,
        ),
      );
      return cal.length > 0 ? cal : ejemplosCatalogo;
    }
    return ejemplosCatalogo;
  }, [ejemplosCatalogo, lugarEntrenamiento]);

  const planPreview = useMemo(
    () =>
      calcularPlanMetabolico({
        edad,
        sexo,
        estatura_cm: estaturaCm,
        peso_actual_kg: pesoActualKg,
        peso_objetivo_kg: pesoObjetivoKg,
        nivel_experiencia: nivelExperiencia,
        dias_entrenamiento_semana: Math.min(7, Math.max(3, diasPreferidos.length)),
        actividad_diaria: actividadDiaria,
        ritmo_objetivo: ritmoObjetivo,
      }),
    [
      actividadDiaria,
      diasPreferidos.length,
      edad,
      estaturaCm,
      nivelExperiencia,
      pesoActualKg,
      pesoObjetivoKg,
      ritmoObjetivo,
      sexo,
    ],
  );

  const toggleDiaSemana = (numero: number) => {
    setErrorMsg(null);
    setDiasPreferidos((prev) => {
      const existe = prev.includes(numero);
      if (existe) {
        if (prev.length <= 3) {
          setErrorMsg("Elige al menos 3 días por semana.");
          return prev;
        }
        return prev.filter((d) => d !== numero);
      }
      if (prev.length >= 6) {
        setErrorMsg("Puedes seleccionar hasta 6 días por semana aquí.");
        return prev;
      }
      return [...prev, numero].sort((a, b) => a - b);
    });
  };

  const toggleMolestia = (zona: MolestiaZona) => {
    setMolestiasZonas((prev) => {
      if (zona === "ninguna") return ["ninguna"];
      const sinNinguna = prev.filter((z) => z !== "ninguna");
      const existe = sinNinguna.includes(zona);
      const next = existe
        ? sinNinguna.filter((z) => z !== zona)
        : [...sinNinguna, zona];
      return next.length > 0 ? next : ["ninguna"];
    });
  };

  const toggleMusculoFoco = (zona: MusculoPrioritario) => {
    setErrorMsg(null);
    setMusculosPrioritarios((prev) => {
      if (zona === "todo_cuerpo") return ["todo_cuerpo"];
      const sinTodo = prev.filter((z) => z !== "todo_cuerpo");
      const existe = sinTodo.includes(zona);
      if (existe) {
        const next = sinTodo.filter((z) => z !== zona);
        return next.length > 0 ? next : ["todo_cuerpo"];
      }
      if (sinTodo.length >= 3) {
        setErrorMsg("Puedes destacar hasta 3 zonas prioritarias.");
        return prev;
      }
      return [...sinTodo, zona];
    });
  };

  const handleSelectLugar = (nuevoLugar: LugarEntrenamiento) => {
    setLugarEntrenamiento(nuevoLugar);
    if (nuevoLugar === "gimnasio") {
      const atajo = ATAJOS_EQUIPAMIENTO.find(
        (a) => a.id === "gimnasio_completo",
      );
      if (atajo) setEquipamiento(atajo.items);
    } else if (nuevoLugar === "calistenia") {
      const atajo = ATAJOS_EQUIPAMIENTO.find(
        (a) => a.id === "calistenia_parque",
      );
      if (atajo) setEquipamiento(atajo.items);
    } else {
      const atajo = ATAJOS_EQUIPAMIENTO.find((a) => a.id === "casa_mancuernas");
      if (atajo) setEquipamiento(atajo.items);
    }
  };

  const toggleEquipo = (id: EquipamientoHogar) => {
    setEquipamiento((prev) => {
      if (id === "ninguno") return ["ninguno"];
      const sinNinguno = prev.filter((item) => item !== "ninguno");
      const existe = sinNinguno.includes(id);
      const next = existe
        ? sinNinguno.filter((item) => item !== id)
        : [...sinNinguno, id];
      return next.length > 0 ? next : ["ninguno"];
    });
  };

  const generarPlanEnServidor = async () => {
    setErrorMsg(null);
    setPaso("armando");
    setPorcentajeArmando(22);

    const timer = window.setInterval(() => {
      setPorcentajeArmando((prev) => (prev < 92 ? prev + 12 : prev));
    }, 220);

    try {
      const zonaHoraria =
        Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Lima";

      const res = await fetch("/api/private/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          nombre_completo: nombreCompleto.trim() || "Atleta SudoFit",
          edad,
          sexo,
          estatura_cm: estaturaCm,
          peso_actual_kg: pesoActualKg,
          peso_objetivo_kg: pesoObjetivoKg,
          nivel_experiencia: nivelExperiencia,
          dias_entrenamiento_semana: Math.min(
            7,
            Math.max(3, diasPreferidos.length),
          ),
          equipamiento_disponible:
            equipamiento.length > 0 ? equipamiento : ["ninguno"],
          equipo_personalizado: equipoPersonalizado.trim() || null,
          unidad_peso: unidadPeso,
          unidad_cargas_gym: unidadCargasGym,
          objetivo_entrenamiento: objetivoEntrenamiento,
          dias_semana_preferidos: diasPreferidos,
          minutos_por_sesion: minutosPorSesion,
          molestias_zonas: molestiasZonas.filter((m) => m !== "ninguna"),
          division_preferida: divisionPreferida,
          musculos_prioritarios: musculosPrioritarios.filter(
            (m) => m !== "todo_cuerpo",
          ),
          lugar_entrenamiento: lugarEntrenamiento,
          actividad_diaria: actividadDiaria,
          ritmo_objetivo: ritmoObjetivo,
          dia_inicio_rutina: diaInicioRutina,
          zona_horaria: zonaHoraria,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(
          data.error || "No se pudo generar tu plan. Verifica los datos.",
        );
        setPaso("rutina_equipo");
        return;
      }

      setPorcentajeArmando(100);
      setMetaCalorias(data.plan_metabolico?.meta_calorias_diarias ?? 2200);
      setMetaProteina(data.plan_metabolico?.meta_proteina_gramos ?? 150);

      const fallbackResumen: ResumenPlanCompleto = data.resumen_plan ?? {
        division_aplicada:
          divisionPreferida === "auto"
            ? diasPreferidos.length <= 3
              ? "full_body"
              : diasPreferidos.length === 4
                ? "torso_pierna"
                : "ppl"
            : divisionPreferida,
        duracion_estimada_min_promedio: minutosPorSesion,
        total_series_semanales: diasPreferidos.length * 14,
        total_ejercicios_unicos: diasPreferidos.length * 5,
        volumen_por_musculo: {},
        explicaciones_adaptacion: [
          `Plan configurado para ${diasPreferidos.length} días de ${minutosPorSesion} min.`,
        ],
        dias_semana_preferidos: diasPreferidos,
        dias_detalle: diasPreferidos.map((_, i) => ({
          numero_dia: i + 1,
          titulo: `Día ${i + 1}`,
          es_descanso_activo: false,
          duracion_estimada_min: minutosPorSesion,
          series_totales: 14,
          ejercicios: [],
        })),
      };

      setResumenPlan(fallbackResumen);
      if (typeof window !== "undefined") {
        window.localStorage.removeItem(DRAFT_KEY);
      }

      window.setTimeout(() => {
        setPaso("tu_plan");
      }, 450);
    } catch {
      setErrorMsg("Error de red al guardar tu perfil y rutina.");
      setPaso("rutina_equipo");
    } finally {
      window.clearInterval(timer);
    }
  };

  const guardarAjusteComida = async () => {
    setGuardandoAjuste(true);
    try {
      const res = await fetch("/api/private/perfil", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          actividad_diaria: actividadDiaria,
          ritmo_objetivo: ritmoObjetivo,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json?.plan_metabolico) {
          setMetaCalorias(json.plan_metabolico.meta_calorias_diarias);
          setMetaProteina(json.plan_metabolico.meta_proteina_gramos);
        } else {
          setMetaCalorias(planPreview.meta_calorias_diarias);
          setMetaProteina(planPreview.meta_proteina_gramos);
        }
      }
      setPaso("tu_plan");
    } finally {
      setGuardandoAjuste(false);
    }
  };

  const guardarDiaInicio = async (nuevoDia: number) => {
    setDiaInicioRutina(nuevoDia);
    await fetch("/api/private/perfil", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ dia_inicio_rutina: nuevoDia }),
    }).catch(() => null);
  };

  const avanzarPaso = () => {
    setErrorMsg(null);
    if (paso === "vos_nombre" && nombreCompleto.trim().length < 2) {
      setErrorMsg("Ingresá tu nombre (al menos 2 letras).");
      return;
    }
    if (paso === "rutina_equipo") {
      void generarPlanEnServidor();
      return;
    }
    const idx = ORDEN_PASOS_BASE.indexOf(paso);
    if (idx !== -1 && idx + 1 < ORDEN_PASOS_BASE.length) {
      setPaso(ORDEN_PASOS_BASE[idx + 1]);
    }
  };

  const retrocederPaso = () => {
    setErrorMsg(null);
    if (paso === "dia_por_dia" || paso === "tu_comida" || paso === "plan_activo") {
      setPaso("tu_plan");
      return;
    }
    if (paso === "tu_plan") {
      setPaso("rutina_equipo");
      return;
    }
    const idx = ORDEN_PASOS_BASE.indexOf(paso);
    if (idx > 0) {
      setPaso(ORDEN_PASOS_BASE[idx - 1]);
    } else if (yaCompletóAntes) {
      router.push("/dashboard");
    }
  };

  if (cargandoInicial) {
    return (
      <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 px-5">
        <div className="h-8 w-44 animate-pulse rounded-xl bg-zinc-800" />
        <div className="h-64 animate-pulse rounded-3xl bg-zinc-900" />
      </div>
    );
  }

  const { activo: bloqueActivo, subProgreso } = obtenerBloqueProgreso(paso);
  const bloques = ["Para ti", "Tu meta", "Tu rutina", "Tu plan"];
  const mostrarCtaInferior = ORDEN_PASOS_BASE.includes(paso);

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-between px-5 pt-4 pb-8">
      <div>
        {/* Barra superior / Stepper */}
        <header className="mb-6 space-y-3 border-b border-zinc-800/80 pb-3">
          <div className="flex items-center justify-between gap-3">
            {paso !== "armando" &&
            (ORDEN_PASOS_BASE.indexOf(paso) > 0 ||
              paso === "tu_plan" ||
              paso === "dia_por_dia" ||
              paso === "tu_comida" ||
              paso === "plan_activo" ||
              yaCompletóAntes) ? (
              <button
                type="button"
                onClick={retrocederPaso}
                aria-label="Volver"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-zinc-800 bg-zinc-900 text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-800"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            ) : (
              <div className="h-10 w-10 shrink-0" />
            )}

            {bloqueActivo === -1 ? (
              <p className="text-[11px] font-extrabold tracking-[0.22em] text-zinc-400 uppercase">
                Antes de empezar
              </p>
            ) : (
              <div className="grid flex-1 grid-cols-4 gap-2">
                {bloques.map((nombreBloque, idx) => {
                  const widthPct =
                    idx < bloqueActivo
                      ? 100
                      : idx === bloqueActivo
                        ? subProgreso
                        : 0;
                  return (
                    <div key={nombreBloque} className="space-y-1">
                      <div className="h-1 w-full overflow-hidden rounded-full bg-zinc-800">
                        <div
                          className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                      <p
                        className={`truncate text-[10px] font-bold ${
                          idx === bloqueActivo
                            ? "text-zinc-100"
                            : idx < bloqueActivo
                              ? "text-emerald-400"
                              : "text-zinc-500"
                        }`}
                      >
                        {nombreBloque}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            {yaCompletóAntes ? (
              <Link
                href="/dashboard"
                className="shrink-0 text-xs font-semibold text-zinc-400 hover:text-zinc-100"
              >
                Panel
              </Link>
            ) : (
              <div className="w-8 shrink-0" />
            )}
          </div>
        </header>

        {/* Contenido del paso activo */}
        {paso === "pwa" && (
          <div className="space-y-6 py-2">
            <div>
              <p className="text-sm font-medium text-zinc-400">
                Antes de empezar,
              </p>
              <h1 className="text-3xl font-black tracking-tight text-zinc-50 uppercase">
                Guárdala en tu inicio.
              </h1>
              <p className="mt-1.5 text-sm text-zinc-400">
                Así la abres como cualquier app nativa desde tu ícono y recibes
                tus alarmas.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3">
                <Maximize2 className="mx-auto mb-1.5 h-4 w-4 text-emerald-400" />
                <p className="font-bold text-zinc-200">Pantalla completa</p>
              </div>
              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3">
                <Zap className="mx-auto mb-1.5 h-4 w-4 text-emerald-400" />
                <p className="font-bold text-zinc-200">Se abre al toque</p>
              </div>
              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3">
                <ShieldCheck className="mx-auto mb-1.5 h-4 w-4 text-emerald-400" />
                <p className="font-bold text-zinc-200">Lista offline</p>
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 text-sm text-zinc-300">
              En el menú del navegador (los tres puntos en Chrome/Android o{" "}
              <strong className="text-zinc-100">Compartir</strong> en Safari),
              elige{" "}
              <strong className="text-zinc-100">
                Agregar a la pantalla principal
              </strong>{" "}
              o <strong className="text-zinc-100">Instalar app</strong>.
            </div>
          </div>
        )}

        {paso === "privacidad" && (
          <div className="space-y-5 py-2">
            <div>
              <p className="text-sm font-medium text-zinc-400">
                Antes de seguir
              </p>
              <h1 className="text-3xl font-black tracking-tight text-zinc-50 uppercase">
                Tu privacidad
              </h1>
              <p className="mt-1 text-sm text-zinc-400">
                Tus datos de salud, fotos y entrenamiento están protegidos bajo
                tu cuenta privada.
              </p>
            </div>

            <div className="space-y-3 rounded-3xl border border-zinc-800 bg-zinc-900/70 p-5">
              <div className="rounded-2xl border border-zinc-800 bg-zinc-950/70 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-zinc-100">
                    Bóveda privada (RLS)
                  </p>
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300 uppercase">
                    Solo tú
                  </span>
                </div>
                <p className="mt-1 text-xs text-zinc-400">
                  Tus pesos, medidas, series, comidas y fotos privadas en
                  Storage solo son visibles con tu sesión autenticada.
                </p>
              </div>

              <div className="rounded-2xl border border-zinc-800 bg-zinc-950/70 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-zinc-100">
                    Respaldo offline local
                  </p>
                  <span className="rounded-full bg-zinc-800 px-2.5 py-0.5 text-[10px] font-bold text-zinc-300 uppercase">
                    En tu dispositivo
                  </span>
                </div>
                <p className="mt-1 text-xs text-zinc-400">
                  Si entrenas sin señal, tus series se guardan en cola local y
                  sincronizan al volver la conexión.
                </p>
              </div>

              <ul className="space-y-1.5 pt-1 text-xs text-zinc-300">
                <li className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  Sin publicidad ni venta de datos personales.
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  Puedes ajustar preferencias cuando quieras en tu perfil.
                </li>
              </ul>
            </div>
          </div>
        )}

        {paso === "vos_nombre" && (
          <div className="space-y-5">
            <div>
              <p className="text-sm font-medium text-zinc-400">
                Empecemos por ti,
              </p>
              <h1 className="text-3xl font-black tracking-tight text-zinc-50 uppercase">
                ¿Cómo te llamas?
              </h1>
            </div>

            <input
              type="text"
              required
              value={nombreCompleto}
              onChange={(e) => setNombreCompleto(e.target.value)}
              placeholder="Ej. Frank"
              className="min-h-[52px] w-full rounded-full border border-zinc-700 bg-zinc-900/90 px-5 text-center text-base font-bold text-zinc-50 outline-none focus:border-emerald-500"
            />

            <div className="space-y-2.5">
              <p className="text-xs font-bold text-zinc-200">
                ¿Con quién te identificas para entrenar?
              </p>
              <div className="grid grid-cols-2 gap-3">
                {(
                  [
                    { id: "masculino", titulo: "Hombre", sub: "Fórmula TMB +" },
                    { id: "femenino", titulo: "Mujer", sub: "Fórmula TMB" },
                  ] as Array<{
                    id: SexoBiologico;
                    titulo: string;
                    sub: string;
                  }>
                ).map((item) => {
                  const activo = sexo === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSexo(item.id)}
                      className={`relative flex min-h-[120px] flex-col justify-between rounded-2xl border p-4 text-left transition ${
                        activo
                          ? "border-emerald-400 bg-emerald-500/10"
                          : "border-zinc-800 bg-zinc-900/70 hover:border-zinc-700"
                      }`}
                    >
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full border ${
                          activo
                            ? "border-zinc-100 bg-zinc-100 text-zinc-950"
                            : "border-zinc-600 text-transparent"
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" />
                      </span>
                      <div>
                        <p className="text-lg font-black text-zinc-50 uppercase">
                          {item.titulo}
                        </p>
                        <p className="text-[11px] text-zinc-400">{item.sub}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-zinc-500">
                Ajusta tus descansos, tus calorías basales y tus metas de
                recuperación.
              </p>
            </div>
          </div>
        )}

        {paso === "vos_edad" && (
          <div className="space-y-4">
            <div>
              <p className="text-sm font-medium text-zinc-400">¿Cuántos años</p>
              <h1 className="text-3xl font-black tracking-tight text-zinc-50 uppercase">
                Tienes?
              </h1>
            </div>

            <SelectorRuletaEdad edad={edad} onChange={setEdad} />

            {edad < 18 && (
              <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                Con menos de 18 años entrena bajo supervisión. La rutina
                priorizará técnica limpia (6 reps o más).
              </div>
            )}
          </div>
        )}

        {paso === "vos_estatura" && (
          <div className="space-y-6">
            <div>
              <p className="text-sm font-medium text-zinc-400">¿Cuánto</p>
              <h1 className="text-3xl font-black tracking-tight text-zinc-50 uppercase">
                Mides?
              </h1>
            </div>

            <ReglaDeslizable
              valor={estaturaCm}
              min={120}
              max={230}
              step={1}
              unidad="CM"
              marcasGuia={[150, 165, 175, 185, 200]}
              onChange={(v) => setEstaturaCm(Math.round(v))}
            />
          </div>
        )}

        {paso === "vos_peso" && (
          <div className="space-y-5">
            <div>
              <p className="text-sm font-medium text-zinc-400">¿Cuál es tu</p>
              <h1 className="text-3xl font-black tracking-tight text-zinc-50 uppercase">
                Peso actual?
              </h1>
            </div>

            <div className="grid grid-cols-2 rounded-full border border-zinc-800 bg-zinc-900 p-1">
              {(
                [
                  { id: "kg", label: "Kilos (kg)" },
                  { id: "lb", label: "Libras (lb)" },
                ] as Array<{ id: UnidadPeso; label: string }>
              ).map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => setUnidadPeso(u.id)}
                  className={`min-h-[40px] rounded-full text-xs font-bold transition ${
                    unidadPeso === u.id
                      ? "bg-emerald-500 text-zinc-950"
                      : "text-zinc-300 hover:text-zinc-100"
                  }`}
                >
                  {u.label}
                </button>
              ))}
            </div>

            <ReglaDeslizable
              valor={unidadPeso === "lb" ? kgALb(pesoActualKg) : pesoActualKg}
              min={unidadPeso === "lb" ? 75 : 35}
              max={unidadPeso === "lb" ? 450 : 220}
              step={1}
              unidad={unidadPeso.toUpperCase()}
              marcasGuia={
                unidadPeso === "lb"
                  ? [120, 160, 200, 240, 300]
                  : [55, 75, 95, 115, 140]
              }
              onChange={(v) =>
                setPesoActualKg(unidadPeso === "lb" ? lbAKg(v) : v)
              }
            />

            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-3">
              <p className="text-xs font-bold text-zinc-200">
                ¿Y las pesas y máquinas de tu gimnasio o casa?
              </p>
              <div className="grid grid-cols-2 rounded-full border border-zinc-800 bg-zinc-950 p-1">
                {(
                  [
                    { id: "kg", label: "En kilos" },
                    { id: "lb", label: "En libras" },
                  ] as Array<{ id: UnidadPeso; label: string }>
                ).map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => setUnidadCargasGym(u.id)}
                    className={`min-h-[38px] rounded-full text-xs font-bold transition ${
                      unidadCargasGym === u.id
                        ? "bg-emerald-500 text-zinc-950"
                        : "text-zinc-300"
                    }`}
                  >
                    {u.label}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-zinc-400">
                Tus series se anotan así. Muchos gimnasios tienen las placas en
                libras. Se cambia luego en Perfil.
              </p>
            </div>
          </div>
        )}

        {paso === "meta" && (
          <div className="space-y-5">
            <div>
              <p className="text-sm font-medium text-zinc-400">¿Qué quieres</p>
              <h1 className="text-3xl font-black tracking-tight text-zinc-50 uppercase">
                Lograr?
              </h1>
            </div>

            <div className="space-y-2.5">
              {OBJETIVOS_OPCIONES.map((obj, idx) => {
                const activo = objetivoEntrenamiento === obj.id;
                const Icono =
                  idx === 0 ? Dumbbell : idx === 1 ? Flame : Trophy;
                return (
                  <button
                    key={obj.id}
                    type="button"
                    onClick={() => {
                      setObjetivoEntrenamiento(obj.id);
                      setRitmoObjetivo(obj.ritmoDefault);
                      if (obj.id === "ganar_musculo" && pesoObjetivoKg <= pesoActualKg) {
                        setPesoObjetivoKg(Math.round(pesoActualKg + 4));
                      } else if (
                        obj.id === "recomposicion" &&
                        pesoObjetivoKg >= pesoActualKg
                      ) {
                        setPesoObjetivoKg(Math.max(45, Math.round(pesoActualKg - 6)));
                      }
                    }}
                    className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left transition ${
                      activo
                        ? "border-zinc-100 bg-zinc-100 text-zinc-950"
                        : "border-zinc-800 bg-zinc-900/70 text-zinc-100 hover:border-zinc-700"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                          activo
                            ? "bg-zinc-200 text-zinc-950"
                            : "bg-zinc-800 text-emerald-400"
                        }`}
                      >
                        <Icono className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-sm font-bold">{obj.titulo}</p>
                        <p
                          className={`text-xs ${
                            activo ? "text-zinc-600" : "text-zinc-400"
                          }`}
                        >
                          {obj.descripcion}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                        activo
                          ? "border-zinc-950 bg-zinc-950 text-zinc-50"
                          : "border-zinc-700 text-transparent"
                      }`}
                    >
                      <Check className="h-3 w-3" />
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Peso objetivo compacto para calculadoras de SudoFit */}
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/60 px-4 py-3">
              <div>
                <p className="text-xs font-bold text-zinc-200">
                  Peso objetivo de referencia
                </p>
                <p className="text-[11px] text-zinc-400">
                  Alimenta el cálculo metabólico y de progreso
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  inputMode="decimal"
                  value={
                    pesoObjTexto !== null
                      ? pesoObjTexto
                      : String(
                          unidadPeso === "lb"
                            ? kgALb(pesoObjetivoKg)
                            : pesoObjetivoKg,
                        )
                  }
                  onFocus={() =>
                    setPesoObjTexto(
                      String(
                        unidadPeso === "lb"
                          ? kgALb(pesoObjetivoKg)
                          : pesoObjetivoKg,
                      ),
                    )
                  }
                  onChange={(e) => {
                    const limpio = e.target.value
                      .replace(",", ".")
                      .replace(/[^\d.]/g, "");
                    setPesoObjTexto(limpio);
                    if (limpio !== "" && !limpio.endsWith(".")) {
                      const n = Number(limpio);
                      const kgEquiv = unidadPeso === "lb" ? lbAKg(n) : n;
                      if (Number.isFinite(n) && kgEquiv >= 35 && kgEquiv <= 300) {
                        setPesoObjetivoKg(kgEquiv);
                      }
                    }
                  }}
                  onBlur={() => {
                    if (pesoObjTexto !== null) {
                      const limpio = pesoObjTexto.replace(",", ".").trim();
                      const n = Number(limpio);
                      if (limpio !== "" && Number.isFinite(n) && n > 0) {
                        const kgEquiv = unidadPeso === "lb" ? lbAKg(n) : n;
                        setPesoObjetivoKg(
                          Math.min(300, Math.max(35, kgEquiv)),
                        );
                      }
                    }
                    setPesoObjTexto(null);
                  }}
                  aria-label="Peso objetivo"
                  className="w-20 rounded-xl border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-center text-sm font-bold text-zinc-100 outline-none focus:border-emerald-500"
                />
                <span className="text-xs font-bold text-zinc-400">
                  {unidadPeso}
                </span>
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-bold text-zinc-200">
                ¿Cuánto tiempo llevas entrenando?
              </p>
              <div className="grid grid-cols-3 gap-2">
                {EXPERIENCIAS_OPCIONES.map((exp) => {
                  const activo = nivelExperiencia === exp.id;
                  return (
                    <button
                      key={exp.id}
                      type="button"
                      onClick={() => setNivelExperiencia(exp.id)}
                      className={`relative rounded-2xl border p-3 text-left transition ${
                        activo
                          ? "border-zinc-100 bg-zinc-100 text-zinc-950"
                          : "border-zinc-800 bg-zinc-900/70 text-zinc-200 hover:border-zinc-700"
                      }`}
                    >
                      <div className="mb-3 flex items-end justify-between">
                        <div className="flex items-end gap-1">
                          {[1, 2, 3].map((b) => (
                            <span
                              key={b}
                              className={`w-1.5 rounded-full ${
                                b === 1 ? "h-2" : b === 2 ? "h-3.5" : "h-5"
                              } ${
                                b <= exp.barras
                                  ? activo
                                    ? "bg-zinc-950"
                                    : "bg-emerald-500"
                                  : activo
                                    ? "bg-zinc-300"
                                    : "bg-zinc-700"
                              }`}
                            />
                          ))}
                        </div>
                        {activo && (
                          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-zinc-950 text-zinc-50">
                            <Check className="h-2.5 w-2.5" />
                          </span>
                        )}
                      </div>
                      <p className="text-xs leading-tight font-bold">
                        {exp.titulo}
                      </p>
                    </button>
                  );
                })}
              </div>

              <ResumenVolumenNivelBanner experiencia={nivelExperiencia} />
            </div>
          </div>
        )}

        {paso === "rutina_intro" && (
          <div className="flex min-h-[58vh] flex-col justify-between space-y-6 rounded-3xl border border-zinc-800/80 bg-gradient-to-b from-emerald-950/40 via-zinc-950 to-zinc-950 p-6">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-bold text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" />
                Paso 3 de 4
              </span>
              <span className="text-xs font-bold text-zinc-500">~45 seg</span>
            </div>

            <div className="space-y-4">
              <div>
                <p className="text-sm font-medium text-zinc-400">Ahora,</p>
                <h1 className="text-4xl font-black tracking-tight text-zinc-50 uppercase">
                  Tu rutina
                </h1>
                <p className="mt-1 text-sm text-zinc-400">
                  7 preguntas rápidas para armar tu semana:{" "}
                  <strong className="text-emerald-400">
                    {previsualizarSplit(
                      divisionPreferida,
                      diasPreferidos.length,
                    )}
                  </strong>
                  .
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {[
                  "Qué días",
                  "Cuánto tiempo",
                  "Molestias",
                  "Cómo repartes la semana",
                  "Qué destacar",
                  "Dónde entrenas",
                  "Tus máquinas",
                ].map((chip) => (
                  <span
                    key={chip}
                    className="rounded-full border border-zinc-800 bg-zinc-900/90 px-3.5 py-1.5 text-xs font-semibold text-zinc-200"
                  >
                    {chip}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {paso === "rutina_dias" && (
          <PasoDiasEntreno
            diasSeleccionados={diasPreferidos}
            onToggleDia={toggleDiaSemana}
          />
        )}

        {paso === "rutina_tiempo" && (
          <PasoMinutosSesion
            minutos={minutosPorSesion}
            onChange={setMinutosPorSesion}
          />
        )}

        {paso === "rutina_molestias" && (
          <PasoMolestias
            molestias={molestiasZonas}
            onToggleMolestia={toggleMolestia}
          />
        )}

        {paso === "rutina_division" && (
          <PasoDivisionSemana
            division={divisionPreferida}
            cantidadDias={diasPreferidos.length}
            onChange={setDivisionPreferida}
          />
        )}

        {paso === "rutina_destacar" && (
          <PasoMusculosDestacar
            prioridades={musculosPrioritarios}
            onTogglePrioridad={toggleMusculoFoco}
          />
        )}

        {paso === "rutina_lugar" && (
          <PasoLugarEntrenamiento
            lugar={lugarEntrenamiento}
            ejemplosCatalogo={ejemplosFiltrados}
            onSelectLugar={handleSelectLugar}
          />
        )}

        {paso === "rutina_equipo" && (
          <PasoEquipamientoAMano
            lugar={lugarEntrenamiento}
            equipamiento={equipamiento}
            equipoPersonalizado={equipoPersonalizado}
            onToggleEquipo={toggleEquipo}
            onAplicarAtajo={(items) => setEquipamiento(items)}
            onChangePersonalizado={setEquipoPersonalizado}
          />
        )}

        {paso === "armando" && (
          <ArmandoTuPlanView
            nombre={nombreCompleto}
            porcentaje={porcentajeArmando}
            minutos={minutosPorSesion}
            diasSemana={diasPreferidos.length}
            prioridades={musculosPrioritarios}
            resumen={resumenPlan}
          />
        )}

        {paso === "tu_plan" && resumenPlan && (
          <EsteEsTuPlanView
            nombre={nombreCompleto}
            resumen={resumenPlan}
            metaCalorias={metaCalorias}
            metaProteina={metaProteina}
            diasSemana={diasPreferidos.length}
            minutos={minutosPorSesion}
            diaInicioRutina={diaInicioRutina}
            edad={edad}
            sexo={sexo}
            estaturaCm={estaturaCm}
            pesoActualKg={pesoActualKg}
            pesoObjetivoKg={pesoObjetivoKg}
            nivelExperiencia={nivelExperiencia}
            actividadDiaria={actividadDiaria}
            ritmoObjetivo={ritmoObjetivo}
            onAbrirDiaPorDia={() => setPaso("dia_por_dia")}
            onAbrirTuComida={() => setPaso("tu_comida")}
            onEmpezarPrimerDia={() => {
              setAccionFinal("/entrenar");
              setPaso("plan_activo");
            }}
            onEntrarApp={() => {
              setAccionFinal("/dashboard");
              setPaso("plan_activo");
            }}
          />
        )}

        {paso === "dia_por_dia" && resumenPlan && (
          <DiaPorDiaView
            resumen={resumenPlan}
            diaInicioRutina={diaInicioRutina}
            onSelectDiaInicio={(d) => void guardarDiaInicio(d)}
            onEmpezar={() => {
              setAccionFinal("/entrenar");
              setPaso("plan_activo");
            }}
            onVolver={() => setPaso("tu_plan")}
          />
        )}

        {paso === "tu_comida" && (
          <TuComidaTuMetaView
            edad={edad}
            sexo={sexo}
            estaturaCm={estaturaCm}
            pesoActualKg={pesoActualKg}
            pesoObjetivoKg={pesoObjetivoKg}
            nivelExperiencia={nivelExperiencia}
            diasSemana={Math.min(7, Math.max(3, diasPreferidos.length))}
            actividadDiaria={actividadDiaria}
            ritmoObjetivo={ritmoObjetivo}
            guardando={guardandoAjuste}
            onChangeActividad={setActividadDiaria}
            onChangeRitmo={setRitmoObjetivo}
            onGuardarYVolver={() => void guardarAjusteComida()}
          />
        )}

        {paso === "plan_activo" && resumenPlan && (
          <TuPlanActivoView
            nombre={nombreCompleto}
            diasSemana={diasPreferidos.length}
            totalEjercicios={resumenPlan.total_ejercicios_unicos}
            totalSeries={resumenPlan.total_series_semanales}
            primerDia={
              resumenPlan.dias_detalle.find(
                (d) => d.numero_dia === diaInicioRutina,
              ) ?? resumenPlan.dias_detalle[0]
            }
            entrando={entrandoApp}
            onEntrar={() => {
              setEntrandoApp(true);
              router.push(accionFinal);
              router.refresh();
            }}
          />
        )}
      </div>

      {/* Pie fijo con error + CTA Continuar */}
      {mostrarCtaInferior && (
        <div className="mt-6 space-y-3 pt-2">
          {errorMsg && (
            <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
              {errorMsg}
            </p>
          )}
          <button
            type="button"
            onClick={avanzarPaso}
            className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-emerald-500 px-5 text-sm font-black tracking-wide text-zinc-950 uppercase shadow-lg shadow-emerald-500/15 transition hover:bg-emerald-400"
          >
            {paso === "pwa"
              ? "Ahora no, seguir"
              : paso === "rutina_equipo"
                ? "Generar mi rutina"
                : "Continuar"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
