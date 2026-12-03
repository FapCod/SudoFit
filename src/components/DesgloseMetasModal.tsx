"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Info } from "lucide-react";
import { calcularPlanMetabolico } from "@/lib/domain/calculadoras-metabolicas";
import type {
  ActividadDiaria,
  NivelExperiencia,
  RitmoObjetivo,
  SexoBiologico,
} from "@/types/database";

interface Props {
  edad: number;
  sexo: SexoBiologico;
  estaturaCm: number;
  pesoActualKg: number;
  pesoObjetivoKg: number;
  nivelExperiencia: NivelExperiencia;
  diasSemana: number;
  actividadDiaria?: ActividadDiaria;
  ritmoObjetivo?: RitmoObjetivo;
}

export function DesgloseMetasFormula({
  edad,
  sexo,
  estaturaCm,
  pesoActualKg,
  pesoObjetivoKg,
  nivelExperiencia,
  diasSemana,
  actividadDiaria = "baja",
  ritmoObjetivo,
}: Props) {
  const [abierto, setAbierto] = useState(false);

  const plan = calcularPlanMetabolico({
    edad,
    sexo,
    estatura_cm: estaturaCm,
    peso_actual_kg: pesoActualKg,
    peso_objetivo_kg: pesoObjetivoKg,
    nivel_experiencia: nivelExperiencia,
    dias_entrenamiento_semana: Math.min(7, Math.max(3, diasSemana)),
    actividad_diaria: actividadDiaria,
    ritmo_objetivo: ritmoObjetivo,
  });

  const ajusteTexto =
    plan.deficit_aplicado_kcal > 0
      ? `−${plan.deficit_aplicado_kcal} kcal (déficit controlado, piso 1,600 kcal)`
      : plan.deficit_aplicado_kcal < 0
        ? `+${Math.abs(plan.deficit_aplicado_kcal)} kcal (superávit limpio)`
        : "0 kcal (mantenimiento)";

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60">
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-semibold text-emerald-400 hover:text-emerald-300"
      >
        <span className="inline-flex items-center gap-1.5">
          <Info className="h-3.5 w-3.5 shrink-0" />
          ¿Cómo calculamos tus metas?
        </span>
        {abierto ? (
          <ChevronUp className="h-3.5 w-3.5 shrink-0" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5 shrink-0" />
        )}
      </button>

      {abierto && (
        <div className="space-y-2 border-t border-zinc-800/80 px-3.5 py-3 text-[11px] leading-relaxed text-zinc-300">
          <div className="flex justify-between gap-2">
            <span className="text-zinc-400">
              1. TMB (Mifflin-St Jeor{" "}
              {sexo === "masculino" ? "Hombre +5" : "Mujer -161"}):
            </span>
            <strong className="shrink-0 text-zinc-100">
              {plan.tmb_kcal.toLocaleString("es-PE")} kcal
            </strong>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-zinc-400">
              2. Gasto Diario (TMB × {plan.factor_actividad} trabajo remoto):
            </span>
            <strong className="shrink-0 text-zinc-100">
              {plan.tdee_estimado_kcal.toLocaleString("es-PE")} kcal
            </strong>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-zinc-400">3. Ajuste aplicado:</span>
            <strong className="shrink-0 text-zinc-100">{ajusteTexto}</strong>
          </div>
          <div className="flex justify-between gap-2 border-t border-zinc-800/70 pt-1.5">
            <span className="font-bold text-emerald-400">
              Meta Calórica Final:
            </span>
            <strong className="shrink-0 text-emerald-300">
              {plan.meta_calorias_diarias.toLocaleString("es-PE")} kcal / día
            </strong>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-zinc-400">
              4. Proteína ({plan.peso_referencia_proteina_kg} kg obj. × 2.1 g):
            </span>
            <strong className="shrink-0 text-emerald-300">
              {plan.meta_proteina_gramos} g / día
            </strong>
          </div>
        </div>
      )}
    </div>
  );
}
