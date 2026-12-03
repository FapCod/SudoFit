"use client";

import { useState } from "react";
import Image from "next/image";
import {
  Activity,
  ArrowRight,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Dumbbell,
  Flame,
  Home,
  Loader2,
  Repeat,
  ShieldCheck,
  Sparkles,
  Trees,
  Utensils,
} from "lucide-react";
import { ReglaDeslizable } from "@/components/onboarding/ControlesTactiles";
import { SiluetaAnatomicaSvg } from "@/components/onboarding/SiluetaAnatomicaSvg";
import { DesgloseMetasFormula } from "@/components/DesgloseMetasModal";
import {
  ATAJOS_EQUIPAMIENTO,
  CATALOGO_EQUIPAMIENTO_UI,
  DIAS_SEMANA_OPCIONES,
  DIVISIONES_OPCIONES,
  LUGARES_ENTRENAMIENTO_OPCIONES,
  MOLESTIAS_OPCIONES,
  MUSCULOS_FOCO_OPCIONES,
  calcularProximosEntrenos,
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
  RitmoObjetivo,
  SexoBiologico,
} from "@/types/database";

export interface DiaDetallePlan {
  numero_dia: number;
  titulo: string;
  es_descanso_activo: boolean;
  duracion_estimada_min: number;
  series_totales: number;
  ejercicios: Array<{
    ejercicio_id: string;
    nombre: string;
    grupo_muscular: string;
    series_objetivo: number;
    repeticiones_min: number;
    repeticiones_max: number;
    descanso_segundos: number;
  }>;
}

export interface ResumenPlanCompleto {
  division_aplicada: Exclude<DivisionPreferida, "auto">;
  duracion_estimada_min_promedio: number;
  total_series_semanales: number;
  total_ejercicios_unicos: number;
  volumen_por_musculo: Record<string, number>;
  explicaciones_adaptacion: string[];
  dias_semana_preferidos: number[];
  dias_detalle: DiaDetallePlan[];
}

export interface PreviewCatalogoItem {
  id: string;
  nombre: string;
  grupo_muscular: string;
  equipamiento_requerido: string;
  ruta_miniatura?: string;
  ruta_animacion: string;
}

export function PasoDiasEntreno({
  diasSeleccionados,
  onToggleDia,
}: {
  diasSeleccionados: number[];
  onToggleDia: (dia: number) => void;
}) {
  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm font-medium text-zinc-400">¿Qué días</p>
        <h2 className="text-3xl font-black tracking-tight text-zinc-50 uppercase">
          Vas a entrenar?
        </h2>
        <p className="mt-1 text-sm text-zinc-400">
          Entre 3 y 6 días. Elige los que puedas sostener cada semana.
        </p>
      </div>

      <div className="space-y-2.5">
        {DIAS_SEMANA_OPCIONES.map((dia) => {
          const activo = diasSeleccionados.includes(dia.numero);
          return (
            <button
              key={dia.numero}
              type="button"
              onClick={() => onToggleDia(dia.numero)}
              className={`flex min-h-[50px] w-full items-center justify-between rounded-full border px-5 text-sm font-bold transition ${
                activo
                  ? "border-emerald-400 bg-zinc-100 text-zinc-950 shadow-sm"
                  : "border-zinc-800 bg-zinc-900/70 text-zinc-200 hover:border-zinc-700"
              }`}
            >
              <span>{dia.nombre}</span>
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full border ${
                  activo
                    ? "border-zinc-950 bg-zinc-950 text-emerald-400"
                    : "border-zinc-700 bg-transparent text-transparent"
                }`}
              >
                <Check className="h-3.5 w-3.5" />
              </span>
            </button>
          );
        })}
      </div>

      <p className="text-center text-sm font-semibold text-zinc-300">
        <span className="text-xl font-black text-emerald-400">
          {diasSeleccionados.length}
        </span>{" "}
        {diasSeleccionados.length === 1 ? "día" : "días"} por semana
      </p>
    </div>
  );
}

export function PasoMinutosSesion({
  minutos,
  onChange,
}: {
  minutos: number;
  onChange: (minutos: number) => void;
}) {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-zinc-400">¿Cuánto tiempo tienes</p>
        <h2 className="text-3xl font-black tracking-tight text-zinc-50 uppercase">
          Por sesión?
        </h2>
        <p className="mt-1 text-sm text-zinc-400">
          Cada día de tu rutina entra dentro de este tiempo.
        </p>
      </div>

      <ReglaDeslizable
        valor={minutos}
        min={20}
        max={120}
        step={5}
        unidad="MIN"
        marcasGuia={[30, 45, 60, 75, 90, 105]}
        onChange={onChange}
      />
    </div>
  );
}

export function PasoMolestias({
  molestias,
  onToggleMolestia,
}: {
  molestias: MolestiaZona[];
  onToggleMolestia: (zona: MolestiaZona) => void;
}) {
  const seleccionadas = molestias.length === 0 ? ["ninguna"] : molestias;

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm font-medium text-zinc-400">¿Tienes alguna</p>
        <h2 className="text-3xl font-black tracking-tight text-zinc-50 uppercase">
          Molestia?
        </h2>
        <p className="mt-1 text-sm text-zinc-400">
          Sacamos los ejercicios de riesgo y priorizamos variantes seguras.
        </p>
      </div>

      <SiluetaAnatomicaSvg molestias={seleccionadas} compacto />

      <div className="space-y-2.5">
        {MOLESTIAS_OPCIONES.map((m) => {
          const activo = seleccionadas.includes(m.id);
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => onToggleMolestia(m.id)}
              className={`flex min-h-[48px] w-full items-center justify-between rounded-full border px-5 text-sm font-bold transition ${
                activo
                  ? "border-amber-400/70 bg-zinc-100 text-zinc-950"
                  : "border-zinc-800 bg-zinc-900/70 text-zinc-200 hover:border-zinc-700"
              }`}
            >
              <span>{m.titulo}</span>
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                  activo
                    ? "border-zinc-950 bg-zinc-950 text-amber-400"
                    : "border-zinc-700 text-transparent"
                }`}
              >
                <Check className="h-3 w-3" />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function PasoDivisionSemana({
  division,
  cantidadDias,
  onChange,
}: {
  division: DivisionPreferida;
  cantidadDias: number;
  onChange: (div: DivisionPreferida) => void;
}) {
  const iconos: Record<DivisionPreferida, typeof Sparkles> = {
    auto: Sparkles,
    full_body: Repeat,
    torso_pierna: Activity,
    ppl: Dumbbell,
  };

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm font-medium text-zinc-400">¿Cómo repartimos</p>
        <h2 className="text-3xl font-black tracking-tight text-zinc-50 uppercase">
          La semana?
        </h2>
        <p className="mt-1 text-sm text-zinc-400">
          Con las mismas series semanales rinden parecido: elige la que más
          puedas sostener.
        </p>
      </div>

      <div className="space-y-3">
        {DIVISIONES_OPCIONES.map((op) => {
          const activo = division === op.id;
          const Icon = iconos[op.id];
          const preview = previsualizarSplit(op.id, cantidadDias);
          return (
            <button
              key={op.id}
              type="button"
              onClick={() => onChange(op.id)}
              className={`w-full rounded-2xl border p-4 text-left transition ${
                activo
                  ? "border-emerald-500 bg-emerald-500/10"
                  : "border-zinc-800 bg-zinc-900/70 hover:border-zinc-700"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      activo
                        ? "bg-emerald-500/20 text-emerald-400"
                        : "bg-zinc-800 text-zinc-400"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-extrabold text-zinc-50 uppercase">
                      {op.titulo}
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      {op.descripcion}
                    </p>
                  </div>
                </div>
                <span
                  className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                    activo
                      ? "border-emerald-500 bg-emerald-500 text-zinc-950"
                      : "border-zinc-700 text-transparent"
                  }`}
                >
                  <Check className="h-3 w-3" />
                </span>
              </div>
              <p className="mt-3 text-[11px] font-bold tracking-wide text-zinc-300 uppercase">
                {preview}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function PasoMusculosDestacar({
  prioridades,
  onTogglePrioridad,
}: {
  prioridades: MusculoPrioritario[];
  onTogglePrioridad: (zona: MusculoPrioritario) => void;
}) {
  const seleccionadas =
    prioridades.length === 0 ? ["todo_cuerpo"] : prioridades;
  const reales = seleccionadas.filter((p) => p !== "todo_cuerpo");

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm font-medium text-zinc-400">¿Qué quieres</p>
        <h2 className="text-3xl font-black tracking-tight text-zinc-50 uppercase">
          Destacar?
        </h2>
        <p className="mt-1 text-sm text-zinc-400">Hasta 3 zonas prioritarias.</p>
      </div>

      <SiluetaAnatomicaSvg prioridades={seleccionadas} compacto />

      <div className="grid grid-cols-2 gap-2">
        {MUSCULOS_FOCO_OPCIONES.map((m) => {
          const activo = seleccionadas.includes(m.id);
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => onTogglePrioridad(m.id)}
              className={`flex min-h-[44px] items-center justify-between rounded-full border px-3.5 text-xs font-bold transition ${
                m.id === "todo_cuerpo" ? "col-span-2" : ""
              } ${
                activo
                  ? "border-emerald-400 bg-zinc-100 text-zinc-950"
                  : "border-zinc-800 bg-zinc-900/70 text-zinc-200 hover:border-zinc-700"
              }`}
            >
              <span className="truncate">{m.titulo}</span>
              <span
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                  activo
                    ? "border-zinc-950 bg-zinc-950 text-emerald-400"
                    : "border-zinc-700 text-transparent"
                }`}
              >
                <Check className="h-2.5 w-2.5" />
              </span>
            </button>
          );
        })}
      </div>

      <p className="text-center text-xs text-zinc-400">
        {reales.length > 0
          ? `Más series semanales para: ${reales.join(", ")}.`
          : "Una rutina pareja para todo el cuerpo."}
      </p>
    </div>
  );
}

export function PasoLugarEntrenamiento({
  lugar,
  ejemplosCatalogo,
  onSelectLugar,
}: {
  lugar: LugarEntrenamiento;
  ejemplosCatalogo: PreviewCatalogoItem[];
  onSelectLugar: (lugar: LugarEntrenamiento) => void;
}) {
  const iconosLugar: Record<LugarEntrenamiento, typeof Home> = {
    gimnasio: Building2,
    casa: Home,
    calistenia: Trees,
  };

  const lugarObj =
    LUGARES_ENTRENAMIENTO_OPCIONES.find((l) => l.id === lugar) ??
    LUGARES_ENTRENAMIENTO_OPCIONES[1];

  const previews = ejemplosCatalogo.slice(0, 4);

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm font-medium text-zinc-400">¿Dónde</p>
        <h2 className="text-3xl font-black tracking-tight text-zinc-50 uppercase">
          Entrenas?
        </h2>
        <p className="mt-1 text-sm text-zinc-400">
          Con eso elegimos los ejercicios. Lo puedes cambiar cuando quieras en
          Perfil.
        </p>
      </div>

      <div className="space-y-3">
        {LUGARES_ENTRENAMIENTO_OPCIONES.map((op) => {
          const activo = op.id === lugar;
          const Icon = iconosLugar[op.id];
          return (
            <button
              key={op.id}
              type="button"
              onClick={() => onSelectLugar(op.id)}
              className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left transition ${
                activo
                  ? "border-emerald-500 bg-emerald-500/10"
                  : "border-zinc-800 bg-zinc-900/70 hover:border-zinc-700"
              }`}
            >
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                    activo
                      ? "bg-emerald-500 text-zinc-950"
                      : "bg-zinc-800 text-zinc-300"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-black text-zinc-50 uppercase">
                    {op.titulo}
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    {op.descripcion}
                  </p>
                </div>
              </div>
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                  activo
                    ? "border-emerald-500 bg-emerald-500 text-zinc-950"
                    : "border-zinc-700 text-transparent"
                }`}
              >
                <Check className="h-3.5 w-3.5" />
              </span>
            </button>
          );
        })}
      </div>

      <div className="space-y-2.5 pt-1">
        <p className="text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
          Algunos de tus ejercicios
        </p>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {previews.length > 0
            ? previews.map((ej) => (
                <div
                  key={ej.id}
                  className="rounded-xl border border-zinc-800 bg-zinc-900/80 p-2 text-center"
                >
                  <div className="relative mx-auto mb-1.5 h-16 w-full overflow-hidden rounded-lg bg-zinc-950">
                    <Image
                      src={ej.ruta_miniatura || ej.ruta_animacion}
                      alt={ej.nombre}
                      fill
                      sizes="120px"
                      className="object-cover"
                    />
                  </div>
                  <p className="line-clamp-2 text-[11px] font-semibold text-zinc-200">
                    {ej.nombre}
                  </p>
                </div>
              ))
            : lugarObj.ejemplos.map((ej) => (
                <div
                  key={ej}
                  className="flex min-h-[70px] items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900/70 p-2.5 text-center text-xs font-semibold text-zinc-200"
                >
                  {ej}
                </div>
              ))}
        </div>
      </div>
    </div>
  );
}

export function PasoEquipamientoAMano({
  lugar,
  equipamiento,
  equipoPersonalizado,
  onToggleEquipo,
  onAplicarAtajo,
  onChangePersonalizado,
}: {
  lugar: LugarEntrenamiento;
  equipamiento: EquipamientoHogar[];
  equipoPersonalizado: string;
  onToggleEquipo: (id: EquipamientoHogar) => void;
  onAplicarAtajo: (items: EquipamientoHogar[]) => void;
  onChangePersonalizado: (txt: string) => void;
}) {
  const categorias: Array<
    "Peso libre" | "Calistenia" | "Accesorios" | "Máquinas y poleas"
  > =
    lugar === "gimnasio"
      ? ["Máquinas y poleas", "Peso libre", "Calistenia", "Accesorios"]
      : lugar === "calistenia"
        ? ["Calistenia", "Accesorios", "Peso libre"]
        : ["Peso libre", "Accesorios", "Calistenia", "Máquinas y poleas"];

  const activosReales = equipamiento.filter((e) => e !== "ninguno").length;

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm font-medium text-zinc-400">¿Qué tienes</p>
        <h2 className="text-3xl font-black tracking-tight text-zinc-50 uppercase">
          A mano?
        </h2>
        <p className="mt-1 text-sm text-zinc-400">
          Marca lo que tengas. Sin nada también se puede: el piso alcanza.
        </p>
      </div>

      <div className="space-y-2.5">
        <p className="text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
          Atajos
        </p>
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {ATAJOS_EQUIPAMIENTO.map((atajo) => (
            <button
              key={atajo.id}
              type="button"
              onClick={() => onAplicarAtajo(atajo.items)}
              className="shrink-0 rounded-full border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-zinc-200 transition hover:border-emerald-500/60 hover:text-emerald-300"
            >
              {atajo.titulo}
            </button>
          ))}
        </div>
        <p className="pt-0.5 text-xs text-zinc-400">
          {activosReales} de {CATALOGO_EQUIPAMIENTO_UI.length} elementos
          activados.
        </p>
      </div>

      <div className="space-y-5">
        {categorias.map((cat) => {
          const items = CATALOGO_EQUIPAMIENTO_UI.filter(
            (i) => i.categoria === cat,
          );
          return (
            <div key={cat} className="space-y-2">
              <p className="text-xs font-extrabold tracking-wider text-emerald-400 uppercase">
                {cat}
              </p>
              <div className="space-y-2">
                {items.map((item) => {
                  const activo = equipamiento.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onToggleEquipo(item.id)}
                      className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition ${
                        activo
                          ? "border-emerald-500/70 bg-emerald-500/10"
                          : "border-zinc-800 bg-zinc-900/70 hover:border-zinc-700"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-zinc-100">
                          {item.titulo}
                        </p>
                        <p className="mt-0.5 text-xs text-zinc-400">
                          {item.descripcion}
                        </p>
                      </div>
                      <span
                        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition ${
                          activo ? "bg-emerald-500" : "bg-zinc-700"
                        }`}
                      >
                        <span
                          className={`inline-block h-5 w-5 rounded-full bg-zinc-950 transition ${
                            activo ? "translate-x-6" : "translate-x-1"
                          }`}
                        />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div>
        <label
          htmlFor="equipo-extra"
          className="mb-1.5 block text-xs font-semibold text-zinc-400"
        >
          Otro equipo o máquina puntual (opcional)
        </label>
        <input
          id="equipo-extra"
          type="text"
          value={equipoPersonalizado}
          onChange={(e) => onChangePersonalizado(e.target.value)}
          placeholder="Ej. mochila con libros, chaleco 10 kg..."
          className="min-h-[44px] w-full rounded-xl border border-zinc-800 bg-zinc-900/80 px-3.5 text-sm text-zinc-100 outline-none focus:border-emerald-500"
        />
      </div>
    </div>
  );
}

export function ArmandoTuPlanView({
  nombre,
  porcentaje,
  minutos,
  diasSemana,
  prioridades,
  resumen,
}: {
  nombre: string;
  porcentaje: number;
  minutos: number;
  diasSemana: number;
  prioridades: MusculoPrioritario[];
  resumen: ResumenPlanCompleto | null;
}) {
  const radio = 68;
  const circunferencia = 2 * Math.PI * radio;
  const offset = circunferencia - (porcentaje / 100) * circunferencia;

  const pasosChecklist = [
    "Eligiendo ejercicios para tu equipo",
    `Ajustando cada día a ${minutos} min`,
    `Repartiendo tus ${diasSemana} días`,
    prioridades.some((p) => p !== "todo_cuerpo")
      ? `Más series para ${prioridades
          .filter((p) => p !== "todo_cuerpo")
          .join(", ")}`
      : "Calculando calorías, macros e hidratación",
  ];

  return (
    <div className="space-y-6 py-4">
      <div>
        <p className="text-sm font-medium text-zinc-400">{nombre || "Atleta"},</p>
        <h2 className="text-3xl font-black tracking-tight text-zinc-50 uppercase">
          Armando tu plan
        </h2>
      </div>

      <div className="flex justify-center py-2">
        <div className="relative flex h-44 w-44 items-center justify-center">
          <svg className="h-44 w-44 -rotate-90" viewBox="0 0 160 160">
            <circle
              cx="80"
              cy="80"
              r={radio}
              stroke="#27272a"
              strokeWidth="10"
              fill="none"
            />
            <circle
              cx="80"
              cy="80"
              r={radio}
              stroke="#10b981"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circunferencia}
              strokeDashoffset={offset}
              fill="none"
              className="transition-all duration-300"
            />
          </svg>
          <div className="absolute text-center">
            <p className="text-4xl font-black text-zinc-50">{porcentaje}</p>
            <p className="text-[10px] font-bold tracking-widest text-zinc-400 uppercase">
              Por ciento
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3 text-center">
          <p className="text-2xl font-black text-zinc-50">
            {resumen?.total_ejercicios_unicos ?? Math.round(diasSemana * 4.5)}
          </p>
          <p className="text-[10px] font-bold text-zinc-400 uppercase">
            Ejercicios
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3 text-center">
          <p className="text-2xl font-black text-zinc-50">
            {resumen?.total_series_semanales ?? diasSemana * 13}
          </p>
          <p className="text-[10px] font-bold text-zinc-400 uppercase">Series</p>
        </div>
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3 text-center">
          <p className="text-2xl font-black text-zinc-50">{diasSemana}</p>
          <p className="text-[10px] font-bold text-zinc-400 uppercase">Días</p>
        </div>
      </div>

      <div className="space-y-3">
        {pasosChecklist.map((texto, idx) => {
          const threshold = (idx + 1) * 23;
          const completado = porcentaje >= threshold;
          return (
            <div key={texto} className="flex items-center gap-3 text-sm">
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                  completado
                    ? "bg-emerald-500 text-zinc-950"
                    : "border border-zinc-700 text-transparent"
                }`}
              >
                <Check className="h-3 w-3" />
              </span>
              <span className={completado ? "text-zinc-100" : "text-zinc-600"}>
                {texto}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const NOMBRES_DIVISION: Record<Exclude<DivisionPreferida, "auto">, string> = {
  full_body: "Cuerpo completo",
  torso_pierna: "Torso / Pierna",
  ppl: "Empuje / Tracción / Pierna",
};

export function EsteEsTuPlanView({
  nombre,
  resumen,
  metaCalorias,
  metaProteina,
  diasSemana,
  minutos,
  diaInicioRutina,
  edad,
  sexo,
  estaturaCm,
  pesoActualKg,
  pesoObjetivoKg,
  nivelExperiencia,
  actividadDiaria,
  ritmoObjetivo,
  onAbrirDiaPorDia,
  onAbrirTuComida,
  onEmpezarPrimerDia,
  onEntrarApp,
}: {
  nombre: string;
  resumen: ResumenPlanCompleto;
  metaCalorias: number;
  metaProteina: number;
  diasSemana: number;
  minutos: number;
  diaInicioRutina: number;
  edad?: number;
  sexo?: SexoBiologico;
  estaturaCm?: number;
  pesoActualKg?: number;
  pesoObjetivoKg?: number;
  nivelExperiencia?: NivelExperiencia;
  actividadDiaria?: ActividadDiaria;
  ritmoObjetivo?: RitmoObjetivo;
  onAbrirDiaPorDia: () => void;
  onAbrirTuComida: () => void;
  onEmpezarPrimerDia: () => void;
  onEntrarApp: () => void;
}) {
  const proximos = calcularProximosEntrenos(
    resumen.dias_detalle,
    resumen.dias_semana_preferidos,
    diaInicioRutina,
  );
  const primerDia = proximos[0]?.rutina ?? resumen.dias_detalle[0];
  const nombreDivision = NOMBRES_DIVISION[resumen.division_aplicada];

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm font-medium text-zinc-400">
          {nombre || "Atleta"}, este es
        </p>
        <h2 className="text-3xl font-black tracking-tight text-zinc-50 uppercase">
          Tu plan
        </h2>
      </div>

      {/* Tarjeta Hero Esmeralda */}
      <div className="rounded-3xl bg-emerald-500 p-5 text-zinc-950 shadow-lg shadow-emerald-500/15">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-950/15 px-3 py-1 text-xs font-bold">
          • {diasSemana} días · hasta {minutos} min
        </span>
        <h3 className="mt-3 text-2xl leading-tight font-black uppercase">
          {nombreDivision} ×{diasSemana}
        </h3>
        <p className="mt-1.5 text-sm font-semibold text-zinc-900">
          Empiezas {proximos[0]?.esHoy ? "hoy" : "pronto"} con{" "}
          {primerDia?.titulo ?? "Día 1"}.
        </p>
      </div>

      {/* 3 KPIs */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3 text-center">
          <p className="text-2xl font-black text-zinc-50">{diasSemana}</p>
          <p className="text-[10px] font-bold text-zinc-400 uppercase">
            Días / sem
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3 text-center">
          <p className="text-2xl font-black text-zinc-50">{minutos}</p>
          <p className="text-[10px] font-bold text-zinc-400 uppercase">
            Min / día
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3 text-center">
          <p className="text-2xl font-black text-zinc-50">
            {resumen.total_series_semanales}
          </p>
          <p className="text-[10px] font-bold text-zinc-400 uppercase">
            Series / sem
          </p>
        </div>
      </div>

      {/* Proximos Entrenos */}
      <div className="space-y-2">
        <p className="text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
          Tus próximos entrenos
        </p>
        <div className="divide-y divide-zinc-800/80 rounded-2xl border border-zinc-800 bg-zinc-900/60">
          {proximos.map((item) => (
            <button
              key={item.rutina.numero_dia}
              type="button"
              onClick={onAbrirDiaPorDia}
              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-zinc-800/40"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-full text-[10px] font-black ${
                    item.esHoy
                      ? "bg-emerald-500 text-zinc-950"
                      : "border border-zinc-700 bg-zinc-950 text-zinc-200"
                  }`}
                >
                  <span>{item.etiquetaDia}</span>
                  <span className="text-xs leading-none">
                    {item.numeroDiaMes}
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold text-zinc-100 uppercase">
                    {item.rutina.titulo}
                  </p>
                  <p className="text-xs text-zinc-400">
                    {item.rutina.duracion_estimada_min} min ·{" "}
                    {item.rutina.series_totales} series
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-zinc-500" />
            </button>
          ))}
        </div>
      </div>

      {/* 2 Tarjetas de Ajuste Fino */}
      <div className="divide-y divide-zinc-800/80 rounded-2xl border border-zinc-800 bg-zinc-900/60">
        <button
          type="button"
          onClick={onAbrirDiaPorDia}
          className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-zinc-800/40"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <Calendar className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-bold text-zinc-100">
                Tus {diasSemana} días
              </p>
              <p className="text-xs text-zinc-400">
                Ver ejercicios y con cuál empiezas:{" "}
                {primerDia?.titulo ?? "Día 1"}
              </p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-zinc-500" />
        </button>

        <button
          type="button"
          onClick={onAbrirTuComida}
          className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-zinc-800/40"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
              <Utensils className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-bold text-zinc-100">Tu comida</p>
              <p className="text-xs text-zinc-400">
                {metaCalorias.toLocaleString("es-PE")} kcal · {metaProteina} g de
                proteína
              </p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-zinc-500" />
        </button>
      </div>

      <p className="text-center text-xs text-zinc-500">
        Si no sabes qué elegir, déjalo así: lo recomendado rinde igual.
      </p>

      {edad && sexo && estaturaCm && pesoActualKg && pesoObjetivoKg && nivelExperiencia && (
        <DesgloseMetasFormula
          edad={edad}
          sexo={sexo}
          estaturaCm={estaturaCm}
          pesoActualKg={pesoActualKg}
          pesoObjetivoKg={pesoObjetivoKg}
          nivelExperiencia={nivelExperiencia}
          diasSemana={diasSemana}
          actividadDiaria={actividadDiaria}
          ritmoObjetivo={ritmoObjetivo}
        />
      )}

      <div className="grid grid-cols-2 gap-3 rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-3.5 text-xs">
        <div>
          <p className="font-bold text-zinc-100">Entrenas serie a serie</p>
          <p className="mt-0.5 text-zinc-400">
            Con carga sugerida, calentamiento y descanso medido.
          </p>
        </div>
        <div>
          <p className="font-bold text-zinc-100">La app ajusta tus cargas</p>
          <p className="mt-0.5 text-zinc-400">
            Si completas reps, subes; si molesta, protegemos.
          </p>
        </div>
      </div>

      <div className="space-y-2.5 pt-1">
        <button
          type="button"
          onClick={onEmpezarPrimerDia}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-emerald-500 px-5 text-sm font-black text-zinc-950 uppercase transition hover:bg-emerald-400"
        >
          <Check className="h-4 w-4" />
          Empezar {primerDia?.titulo.split(":")[0] ?? "Día 1"}
        </button>
        <button
          type="button"
          onClick={onEntrarApp}
          className="flex min-h-[44px] w-full items-center justify-center text-sm font-semibold text-zinc-300 hover:text-zinc-50"
        >
          Entrar a la app
        </button>
      </div>
    </div>
  );
}

export function DiaPorDiaView({
  resumen,
  diaInicioRutina,
  onSelectDiaInicio,
  onEmpezar,
  onVolver,
}: {
  resumen: ResumenPlanCompleto;
  diaInicioRutina: number;
  onSelectDiaInicio: (numeroDia: number) => void;
  onEmpezar: () => void;
  onVolver: () => void;
}) {
  const [expandido, setExpandido] = useState<number | null>(diaInicioRutina);
  const diaElegido =
    resumen.dias_detalle.find((d) => d.numero_dia === diaInicioRutina) ??
    resumen.dias_detalle[0];

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm font-medium text-zinc-400">Tu semana,</p>
        <h2 className="text-3xl font-black tracking-tight text-zinc-50 uppercase">
          Día por día.
        </h2>
        <p className="mt-1 text-sm text-zinc-400">
          Toca un día para ver sus ejercicios y elige con cuál empiezas.
        </p>
      </div>

      {/* Selector horizontal de dia inicial */}
      <div className="space-y-2">
        <p className="text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
          ¿Con qué día empiezas?
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {resumen.dias_detalle.map((d) => {
            const activo = d.numero_dia === diaInicioRutina;
            return (
              <button
                key={d.numero_dia}
                type="button"
                onClick={() => onSelectDiaInicio(d.numero_dia)}
                className={`flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-bold transition ${
                  activo
                    ? "border-emerald-400 bg-emerald-500/15 text-emerald-300"
                    : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700"
                }`}
              >
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-black ${
                    activo
                      ? "bg-emerald-500 text-zinc-950"
                      : "bg-zinc-800 text-zinc-400"
                  }`}
                >
                  {d.numero_dia}
                </span>
                <span>{d.titulo}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Acordeones por dia */}
      <div className="space-y-2.5">
        {resumen.dias_detalle.map((dia) => {
          const esInicio = dia.numero_dia === diaInicioRutina;
          const abierto = expandido === dia.numero_dia;
          return (
            <div
              key={dia.numero_dia}
              className="rounded-2xl border border-zinc-800 bg-zinc-900/70"
            >
              <button
                type="button"
                onClick={() =>
                  setExpandido((prev) =>
                    prev === dia.numero_dia ? null : dia.numero_dia,
                  )
                }
                className="flex w-full items-center justify-between gap-3 p-4 text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-full text-[10px] font-black ${
                      esInicio
                        ? "bg-emerald-500 text-zinc-950"
                        : "bg-zinc-800 text-zinc-200"
                    }`}
                  >
                    <span>DÍA</span>
                    <span className="text-xs leading-none">
                      {dia.numero_dia}
                    </span>
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-black text-zinc-50 uppercase">
                      {dia.titulo}
                    </p>
                    <p className="mt-0.5 flex items-center gap-2 text-xs text-zinc-400">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" /> {dia.duracion_estimada_min}{" "}
                        min
                      </span>
                      <span>
                        {dia.es_descanso_activo
                          ? "Descanso activo"
                          : `${dia.ejercicios.length} ejercicios · ${dia.series_totales} series`}
                      </span>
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
                <div className="border-t border-zinc-800/80 px-4 py-3 space-y-2">
                  {dia.es_descanso_activo ? (
                    <p className="text-xs text-zinc-300">
                      Caminata ligera, movilidad articular y descarga miofascial.
                    </p>
                  ) : (
                    dia.ejercicios.map((ej, idx) => (
                      <div
                        key={`${dia.numero_dia}-${ej.ejercicio_id}`}
                        className="flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="text-zinc-200">
                          {idx + 1}. {ej.nombre}
                        </span>
                        <span className="shrink-0 font-semibold text-emerald-400">
                          {ej.series_objetivo} × {ej.repeticiones_min}-
                          {ej.repeticiones_max}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Como se adapto a ti */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 space-y-2.5">
        <p className="text-xs font-black tracking-wider text-zinc-100 uppercase">
          Cómo se adaptó a ti
        </p>
        <ul className="space-y-2">
          {resumen.explicaciones_adaptacion.map((exp) => (
            <li
              key={exp}
              className="flex items-start gap-2 text-xs text-zinc-300"
            >
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span>{exp}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-2">
        <button
          type="button"
          onClick={onEmpezar}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-emerald-500 px-5 text-sm font-black text-zinc-950 uppercase transition hover:bg-emerald-400"
        >
          <Check className="h-4 w-4" />
          Empezar {diaElegido?.titulo.split(":")[0] ?? "Día 1"}
        </button>
        <button
          type="button"
          onClick={onVolver}
          className="flex min-h-[42px] w-full items-center justify-center text-sm font-semibold text-zinc-300 hover:text-zinc-50"
        >
          Volver
        </button>
      </div>
    </div>
  );
}

export function TuComidaTuMetaView({
  edad,
  sexo,
  estaturaCm,
  pesoActualKg,
  pesoObjetivoKg,
  nivelExperiencia,
  diasSemana,
  actividadDiaria,
  ritmoObjetivo,
  guardando,
  onChangeActividad,
  onChangeRitmo,
  onGuardarYVolver,
}: {
  edad: number;
  sexo: SexoBiologico;
  estaturaCm: number;
  pesoActualKg: number;
  pesoObjetivoKg: number;
  nivelExperiencia: NivelExperiencia;
  diasSemana: number;
  actividadDiaria: ActividadDiaria;
  ritmoObjetivo: RitmoObjetivo;
  guardando: boolean;
  onChangeActividad: (a: ActividadDiaria) => void;
  onChangeRitmo: (r: RitmoObjetivo) => void;
  onGuardarYVolver: () => void;
}) {
  const plan = calcularPlanMetabolico({
    edad,
    sexo,
    estatura_cm: estaturaCm,
    peso_actual_kg: pesoActualKg,
    peso_objetivo_kg: pesoObjetivoKg,
    nivel_experiencia: nivelExperiencia,
    dias_entrenamiento_semana: diasSemana,
    actividad_diaria: actividadDiaria,
    ritmo_objetivo: ritmoObjetivo,
  });

  const totalKcalMacros =
    plan.meta_proteina_gramos * 4 +
    plan.meta_carbohidratos_gramos * 4 +
    plan.meta_grasas_gramos * 9;

  const pctProt = Math.round(
    ((plan.meta_proteina_gramos * 4) / totalKcalMacros) * 100,
  );
  const pctCarb = Math.round(
    ((plan.meta_carbohidratos_gramos * 4) / totalKcalMacros) * 100,
  );
  const pctGrasa = Math.max(10, 100 - pctProt - pctCarb);

  const descActividad: Record<ActividadDiaria, string> = {
    baja: "Trabajo sentado y menos de 7.500 pasos. Tus entrenos ya están contados.",
    media: "Te mueves seguido en el día (7.500–10.000 pasos diarios).",
    alta: "Trabajo físico activo o más de 10.500 pasos diarios.",
  };

  const descRitmo: Record<RitmoObjetivo, string> = {
    bajar_grasa: "−0,5 % por semana: déficit moderado para perder grasa.",
    recomposicion:
      "−0,25 % por semana: bajar grasa despacio mientras ganas o sostienes fuerza.",
    mantener: "0 % por semana: calorías de mantenimiento y rendimiento.",
    ganar_musculo: "+0,25 % por semana: superávit limpio para ganar masa.",
  };

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm font-medium text-zinc-400">Tu comida,</p>
        <h2 className="text-3xl font-black tracking-tight text-zinc-50 uppercase">
          Tu meta
        </h2>
        <p className="mt-1 text-sm text-zinc-400">
          Toca las opciones y mira cómo cambia. La puedes cambiar cuando quieras.
        </p>
      </div>

      <div className="rounded-3xl border border-zinc-800 bg-zinc-900/75 p-5 space-y-4">
        <div>
          <p className="text-[11px] font-extrabold tracking-wider text-emerald-400 uppercase">
            Tu meta por día
          </p>
          <p className="mt-1 text-4xl font-black text-zinc-50">
            {plan.meta_calorias_diarias.toLocaleString("es-PE")}{" "}
            <span className="text-base font-bold text-zinc-400">kcal</span>
          </p>
        </div>

        {/* Barra tricolor */}
        <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-zinc-800">
          <div className="bg-emerald-500" style={{ width: `${pctProt}%` }} />
          <div className="bg-zinc-100" style={{ width: `${pctCarb}%` }} />
          <div className="bg-amber-400" style={{ width: `${pctGrasa}%` }} />
        </div>

        <div className="grid grid-cols-3 gap-2 text-center sm:text-left">
          <div>
            <p className="text-[10px] font-bold text-emerald-400 uppercase">
              • Proteínas
            </p>
            <p className="text-xl font-black text-zinc-50">
              {plan.meta_proteina_gramos} g
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold text-zinc-200 uppercase">
              • Carbohidratos
            </p>
            <p className="text-xl font-black text-zinc-50">
              {plan.meta_carbohidratos_gramos} g
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold text-amber-400 uppercase">
              • Grasas
            </p>
            <p className="text-xl font-black text-zinc-50">
              {plan.meta_grasas_gramos} g
            </p>
          </div>
        </div>

        <p className="text-xs leading-relaxed text-zinc-400">
          En reposo gastas unas {plan.tmb_kcal.toLocaleString("es-PE")} kcal y en
          el día unas {plan.tdee_estimado_kcal.toLocaleString("es-PE")}. Cuando
          cargues tus comidas y tu peso un par de semanas, el evaluador TDEE
          ajusta la meta a tu gasto real.
        </p>

        <DesgloseMetasFormula
          edad={edad}
          sexo={sexo}
          estaturaCm={estaturaCm}
          pesoActualKg={pesoActualKg}
          pesoObjetivoKg={pesoObjetivoKg}
          nivelExperiencia={nivelExperiencia}
          diasSemana={diasSemana}
          actividadDiaria={actividadDiaria}
          ritmoObjetivo={ritmoObjetivo}
        />
      </div>

      {/* Cuanto te mueves en el dia */}
      <div className="space-y-2">
        <p className="text-[11px] font-bold tracking-wider text-zinc-300 uppercase">
          Cuánto te mueves en el día
        </p>
        <div className="grid grid-cols-3 gap-2">
          {(["baja", "media", "alta"] as ActividadDiaria[]).map((nv) => {
            const activo = actividadDiaria === nv;
            return (
              <button
                key={nv}
                type="button"
                onClick={() => onChangeActividad(nv)}
                className={`min-h-[44px] rounded-full border px-3 text-xs font-bold capitalize transition ${
                  activo
                    ? "border-emerald-500 bg-emerald-500/15 text-emerald-300"
                    : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700"
                }`}
              >
                {nv}
              </button>
            );
          })}
        </div>
        <p className="text-xs text-zinc-400">{descActividad[actividadDiaria]}</p>
      </div>

      {/* A que ritmo */}
      <div className="space-y-2">
        <p className="text-[11px] font-bold tracking-wider text-zinc-300 uppercase">
          A qué ritmo
        </p>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              { id: "bajar_grasa", label: "Bajar grasa" },
              { id: "recomposicion", label: "Recomposición" },
              { id: "mantener", label: "Mantener" },
              { id: "ganar_musculo", label: "Ganar músculo" },
            ] as Array<{ id: RitmoObjetivo; label: string }>
          ).map((r) => {
            const activo = ritmoObjetivo === r.id;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => onChangeRitmo(r.id)}
                className={`min-h-[44px] rounded-full border px-3 text-xs font-bold transition ${
                  activo
                    ? "border-emerald-500 bg-emerald-500/15 text-emerald-300"
                    : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700"
                }`}
              >
                {r.label}
              </button>
            );
          })}
        </div>
        <p className="text-xs text-zinc-400">{descRitmo[ritmoObjetivo]}</p>
      </div>

      <button
        type="button"
        disabled={guardando}
        onClick={onGuardarYVolver}
        className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-emerald-500 px-5 text-sm font-black text-zinc-950 uppercase transition hover:bg-emerald-400 disabled:opacity-60"
      >
        <Check className="h-4 w-4" />
        {guardando ? "Guardando ajuste..." : "Listo"}
      </button>
    </div>
  );
}

export function TuPlanActivoView({
  nombre,
  diasSemana,
  totalEjercicios,
  totalSeries,
  primerDia,
  entrando = false,
  onEntrar,
}: {
  nombre: string;
  diasSemana: number;
  totalEjercicios: number;
  totalSeries: number;
  primerDia?: DiaDetallePlan;
  entrando?: boolean;
  onEntrar: () => void;
}) {
  return (
    <div className="flex min-h-[75vh] flex-col justify-between space-y-6 py-4">
      <div className="space-y-5">
        <div>
          <p className="text-xs font-extrabold tracking-widest text-emerald-400 uppercase">
            ¡Listo, {nombre || "Atleta"}!
          </p>
          <h2 className="mt-1 text-4xl leading-none font-black tracking-tight text-zinc-50 uppercase">
            Tu plan
            <br />
            <span className="text-emerald-400">está activo</span>
          </h2>
          <div className="mt-3 h-1 w-12 rounded-full bg-emerald-500" />
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/75 p-3.5">
            <p className="text-2xl font-black text-zinc-50">{diasSemana}</p>
            <p className="text-[11px] text-zinc-400">días / sem</p>
          </div>
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/75 p-3.5">
            <p className="text-2xl font-black text-zinc-50">
              {totalEjercicios}
            </p>
            <p className="text-[11px] text-zinc-400">ejercicios</p>
          </div>
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/75 p-3.5">
            <p className="text-2xl font-black text-zinc-50">{totalSeries}</p>
            <p className="text-[11px] text-zinc-400">series / sem</p>
          </div>
        </div>

        {primerDia && (
          <div className="rounded-2xl border border-emerald-500/30 bg-zinc-900/80 p-4">
            <p className="text-[11px] font-bold tracking-wider text-emerald-400 uppercase">
              Tu primer entreno
            </p>
            <p className="mt-1 text-xl font-black text-zinc-50 uppercase">
              Día {primerDia.numero_dia} · {primerDia.titulo}
            </p>
            <p className="mt-1 text-xs text-zinc-400">
              {primerDia.ejercicios.length} ejercicios · unos{" "}
              {primerDia.duracion_estimada_min} min
            </p>
          </div>
        )}
      </div>

      <div className="space-y-3">
        <div className="flex items-start gap-2 rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-3 text-xs text-zinc-400">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
          <span>
            Tus datos quedan respaldados de forma privada en tu cuenta SudoFit y
            sincronizan offline automáticamente.
          </span>
        </div>

        <button
          type="button"
          disabled={entrando}
          onClick={onEntrar}
          className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-emerald-500 px-5 text-sm font-black text-zinc-950 uppercase transition hover:bg-emerald-400 disabled:opacity-75"
        >
          {entrando ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Cargando entrenamiento...
            </>
          ) : (
            <>
              Entrar <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}

export function ResumenVolumenNivelBanner({
  experiencia,
}: {
  experiencia: NivelExperiencia;
}) {
  const map: Record<
    NivelExperiencia,
    { rango: string; texto: string; pie: string; icono: typeof Flame }
  > = {
    principiante: {
      rango: "5-10",
      texto:
        "Menos de 1 año entrenando. Arrancamos sin prisa. Tu plan: series por semana para cada músculo.",
      pie: "Menos series: alcanzan para crecer mientras aprendes la técnica.",
      icono: Flame,
    },
    intermedio: {
      rango: "10-16",
      texto:
        "Entre 1 y 3 años entrenando. Volumen moderado por músculo semanal.",
      pie: "Progresión estable buscando superar repeticiones o peso cada semana.",
      icono: Flame,
    },
    avanzado: {
      rango: "14-20",
      texto:
        "Más de 3 años entrenando. Mayor volumen y control estricto de RIR.",
      pie: "Controlamos tu fatiga semanal para sugerir descargas a tiempo.",
      icono: Flame,
    },
  };
  const info = map[experiencia];
  return (
    <div className="rounded-2xl border border-dashed border-zinc-700 bg-zinc-900/50 p-4 text-xs">
      <div className="flex items-start justify-between gap-3">
        <p className="text-zinc-300">{info.texto}</p>
        <span className="shrink-0 text-2xl font-black text-emerald-400">
          {info.rango}
        </span>
      </div>
      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
        <div
          className="h-full rounded-full bg-emerald-500"
          style={{
            width:
              experiencia === "principiante"
                ? "35%"
                : experiencia === "intermedio"
                  ? "65%"
                  : "92%",
          }}
        />
      </div>
      <p className="mt-2 text-zinc-500">{info.pie}</p>
    </div>
  );
}
