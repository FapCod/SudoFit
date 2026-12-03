"use client";

import { useState, type ReactNode } from "react";
import { ArrowLeft, Check, Loader2, Minus, Plus } from "lucide-react";
import { DesgloseMetasFormula } from "@/components/DesgloseMetasModal";
import { PasoEquipamientoAMano } from "@/components/onboarding/PasosRutinaYPlan";
import { SiluetaAnatomicaSvg } from "@/components/onboarding/SiluetaAnatomicaSvg";
import { calcularPlanMetabolico } from "@/lib/domain/calculadoras-metabolicas";
import {
  ATAJOS_EQUIPAMIENTO,
  DIAS_SEMANA_OPCIONES,
  DIVISIONES_OPCIONES,
  LUGARES_ENTRENAMIENTO_OPCIONES,
  MOLESTIAS_OPCIONES,
  MUSCULOS_FOCO_OPCIONES,
} from "@/lib/domain/catalogos-onboarding";
import type {
  ActividadDiaria,
  Database,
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

export type PerfilRow = Database["public"]["Tables"]["perfiles_usuario"]["Row"];
export type SubvistaPerfilId =
  | "cuerpo"
  | "semana"
  | "entreno"
  | "enfasis"
  | "molestias"
  | "comida"
  | "equipo";

function kgALb(kg: number): number {
  return Math.round(kg * 2.20462);
}

function lbAKg(lb: number): number {
  return Math.round((lb / 2.20462) * 10) / 10;
}

function StepperNumericoInline({
  label,
  unidad,
  valor,
  min,
  max,
  step = 1,
  decimal = false,
  onChange,
}: {
  label: string;
  unidad?: string;
  valor: number;
  min: number;
  max: number;
  step?: number;
  decimal?: boolean;
  onChange: (nuevo: number) => void;
}) {
  const [texto, setTexto] = useState<string | null>(null);

  const ajustar = (delta: number) => {
    const siguiente = Math.min(max, Math.max(min, Math.round((valor + delta) * 10) / 10));
    onChange(siguiente);
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
        <span>{label}</span>
        {unidad && <span className="lowercase text-zinc-500">{unidad}</span>}
      </div>
      <div className="flex items-center justify-between rounded-full border border-zinc-800 bg-zinc-950/90 px-2 py-1.5">
        <button
          type="button"
          onClick={() => ajustar(-step)}
          aria-label={`Restar ${label}`}
          className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>

        <input
          type="text"
          inputMode={decimal ? "decimal" : "numeric"}
          value={texto !== null ? texto : String(valor)}
          onFocus={() => setTexto(String(valor))}
          onChange={(e) => {
            const limpio = decimal
              ? e.target.value.replace(",", ".").replace(/[^\d.]/g, "")
              : e.target.value.replace(/[^\d]/g, "");
            setTexto(limpio);
            if (limpio !== "" && !limpio.endsWith(".")) {
              const n = Number(limpio);
              if (Number.isFinite(n) && n >= min && n <= max) {
                onChange(decimal ? Math.round(n * 10) / 10 : Math.round(n));
              }
            }
          }}
          onBlur={() => {
            if (texto !== null && texto.trim() !== "") {
              const n = Number(texto);
              if (Number.isFinite(n) && n > 0) {
                const clamped = Math.min(max, Math.max(min, n));
                onChange(
                  decimal ? Math.round(clamped * 10) / 10 : Math.round(clamped),
                );
              }
            }
            setTexto(null);
          }}
          aria-label={label}
          className="w-14 bg-transparent text-center text-base font-black text-zinc-50 outline-none"
        />

        <button
          type="button"
          onClick={() => ajustar(step)}
          aria-label={`Sumar ${label}`}
          className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

function MarcoSubvistaPerfil({
  titulo,
  guardando,
  hayCambios,
  onVolverYGuardar,
  children,
}: {
  titulo: string;
  guardando: boolean;
  hayCambios: boolean;
  onVolverYGuardar: () => void;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-xl space-y-5 pb-6">
      <div className="space-y-4">
        <button
          type="button"
          disabled={guardando}
          onClick={onVolverYGuardar}
          aria-label={hayCambios ? "Volver y guardar" : "Volver"}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-zinc-800 bg-zinc-900 text-zinc-200 transition hover:border-emerald-500/60 hover:bg-zinc-800 disabled:opacity-60"
        >
          {guardando ? (
            <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
          ) : (
            <ArrowLeft className="h-4 w-4" />
          )}
        </button>

        <div>
          <p className="text-[11px] font-extrabold tracking-widest text-emerald-400 uppercase">
            Perfil
          </p>
          <h1 className="mt-0.5 text-3xl font-black tracking-tight text-zinc-50 uppercase">
            {titulo}
          </h1>
        </div>
      </div>

      {children}

      <p className="pt-1 text-center text-xs text-zinc-500">
        {guardando
          ? "Guardando cambios y actualizando tu plan..."
          : hayCambios
            ? "Cambios listos · se guardan al volver."
            : "Sin cambios · toca la flecha para volver."}
      </p>
    </div>
  );
}

function mismasListas(a: Array<string | number>, b: Array<string | number>): boolean {
  if (a.length !== b.length) return false;
  const sa = [...a].map(String).sort();
  const sb = [...b].map(String).sort();
  return sa.every((v, idx) => v === sb[idx]);
}

interface SubvistaProps {
  subvista: SubvistaPerfilId;
  perfil: PerfilRow;
  onCerrarYGuardar: (patch: Record<string, unknown> | null) => Promise<void>;
}

export function GestorSubvistaPerfil({
  subvista,
  perfil,
  onCerrarYGuardar,
}: SubvistaProps) {
  const [guardando, setGuardando] = useState(false);

  // Estado local de edicion inicializado del perfil actual
  const [edad, setEdad] = useState(perfil.edad);
  const [estaturaCm, setEstaturaCm] = useState(perfil.estatura_cm);
  const [pesoActualKg, setPesoActualKg] = useState(Number(perfil.peso_actual_kg));
  const [pesoObjetivoKg, setPesoObjetivoKg] = useState(
    Number(perfil.peso_objetivo_kg),
  );
  const [unidadPeso, setUnidadPeso] = useState<UnidadPeso>(
    perfil.unidad_peso ?? "kg",
  );
  const [unidadCargas, setUnidadCargas] = useState<UnidadPeso>(
    perfil.unidad_cargas_gym ?? "kg",
  );

  const [diasPreferidos, setDiasPreferidos] = useState<number[]>(
    perfil.dias_semana_preferidos && perfil.dias_semana_preferidos.length > 0
      ? perfil.dias_semana_preferidos
      : Array.from(
          { length: perfil.dias_entrenamiento_semana },
          (_, i) => i + 1,
        ),
  );
  const [minutosSesion, setMinutosSesion] = useState(
    perfil.minutos_por_sesion ?? 45,
  );
  const [errorSemana, setErrorSemana] = useState<string | null>(null);

  const [objetivo, setObjetivo] = useState<ObjetivoEntrenamiento>(
    perfil.objetivo_entrenamiento ?? "recomposicion",
  );
  const [experiencia, setExperiencia] = useState<NivelExperiencia>(
    perfil.nivel_experiencia ?? "principiante",
  );
  const [division, setDivision] = useState<DivisionPreferida>(
    perfil.division_preferida ?? "auto",
  );

  const [prioridades, setPrioridades] = useState<MusculoPrioritario[]>(
    perfil.musculos_prioritarios && perfil.musculos_prioritarios.length > 0
      ? perfil.musculos_prioritarios
      : ["todo_cuerpo"],
  );

  const [molestias, setMolestias] = useState<MolestiaZona[]>(
    perfil.molestias_zonas && perfil.molestias_zonas.length > 0
      ? perfil.molestias_zonas
      : ["ninguna"],
  );

  const [actividadDiaria, setActividadDiaria] = useState<ActividadDiaria>(
    perfil.actividad_diaria ?? "baja",
  );
  const [ritmoObjetivo, setRitmoObjetivo] = useState<RitmoObjetivo>(
    perfil.ritmo_objetivo ?? "recomposicion",
  );
  const [metasManualesActivas, setMetasManualesActivas] = useState(false);
  const [caloriasManual, setCaloriasManual] = useState(
    perfil.meta_calorias_diarias,
  );
  const [proteinaManual, setProteinaManual] = useState(
    perfil.meta_proteina_gramos,
  );

  const [lugar, setLugar] = useState<LugarEntrenamiento>(
    perfil.lugar_entrenamiento ?? "casa",
  );
  const [equipamiento, setEquipamiento] = useState<EquipamientoHogar[]>(
    perfil.equipamiento_disponible?.length
      ? (perfil.equipamiento_disponible as EquipamientoHogar[])
      : ["ninguno"],
  );
  const [equipoPersonalizado, setEquipoPersonalizado] = useState(
    perfil.equipo_personalizado ?? "",
  );

  const planComidaPreview = calcularPlanMetabolico({
    edad,
    sexo: (perfil.sexo ?? "masculino") as SexoBiologico,
    estatura_cm: estaturaCm,
    peso_actual_kg: pesoActualKg,
    peso_objetivo_kg: pesoObjetivoKg,
    nivel_experiencia: experiencia,
    dias_entrenamiento_semana: Math.min(7, Math.max(3, diasPreferidos.length)),
    actividad_diaria: actividadDiaria,
    ritmo_objetivo: ritmoObjetivo,
  });

  const detectarCambios = (): boolean => {
    switch (subvista) {
      case "cuerpo":
        return (
          edad !== perfil.edad ||
          estaturaCm !== perfil.estatura_cm ||
          Math.round(pesoActualKg * 10) !==
            Math.round(Number(perfil.peso_actual_kg) * 10) ||
          Math.round(pesoObjetivoKg * 10) !==
            Math.round(Number(perfil.peso_objetivo_kg) * 10) ||
          unidadPeso !== (perfil.unidad_peso ?? "kg") ||
          unidadCargas !== (perfil.unidad_cargas_gym ?? "kg")
        );
      case "semana": {
        const diasOrig =
          perfil.dias_semana_preferidos &&
          perfil.dias_semana_preferidos.length > 0
            ? perfil.dias_semana_preferidos
            : Array.from(
                { length: perfil.dias_entrenamiento_semana },
                (_, i) => i + 1,
              );
        return (
          !mismasListas(diasPreferidos, diasOrig) ||
          minutosSesion !== (perfil.minutos_por_sesion ?? 45)
        );
      }
      case "entreno":
        return (
          objetivo !== (perfil.objetivo_entrenamiento ?? "recomposicion") ||
          experiencia !== (perfil.nivel_experiencia ?? "principiante") ||
          division !== (perfil.division_preferida ?? "auto")
        );
      case "enfasis":
        return !mismasListas(
          prioridades.filter((m) => m !== "todo_cuerpo"),
          perfil.musculos_prioritarios ?? [],
        );
      case "molestias":
        return !mismasListas(
          molestias.filter((m) => m !== "ninguna"),
          perfil.molestias_zonas ?? [],
        );
      case "comida":
        return (
          actividadDiaria !== (perfil.actividad_diaria ?? "baja") ||
          ritmoObjetivo !== (perfil.ritmo_objetivo ?? "recomposicion") ||
          (metasManualesActivas &&
            (Math.round(caloriasManual) !== perfil.meta_calorias_diarias ||
              Math.round(proteinaManual) !== perfil.meta_proteina_gramos))
        );
      case "equipo": {
        const equipoOrig = perfil.equipamiento_disponible?.length
          ? perfil.equipamiento_disponible
          : ["ninguno"];
        return (
          lugar !== (perfil.lugar_entrenamiento ?? "casa") ||
          !mismasListas(
            equipamiento.length > 0 ? equipamiento : ["ninguno"],
            equipoOrig,
          ) ||
          (equipoPersonalizado.trim() || null) !==
            (perfil.equipo_personalizado?.trim() || null)
        );
      }
    }
  };

  const hayCambios = detectarCambios();

  const volverYGuardar = async () => {
    if (!hayCambios) {
      await onCerrarYGuardar(null);
      return;
    }
    setGuardando(true);
    try {
      let patch: Record<string, unknown> = {};

      switch (subvista) {
        case "cuerpo":
          patch = {
            edad,
            estatura_cm: estaturaCm,
            peso_actual_kg: pesoActualKg,
            peso_objetivo_kg: pesoObjetivoKg,
            unidad_peso: unidadPeso,
            unidad_cargas_gym: unidadCargas,
          };
          break;
        case "semana":
          patch = {
            dias_semana_preferidos: diasPreferidos,
            dias_entrenamiento_semana: Math.min(
              7,
              Math.max(3, diasPreferidos.length),
            ),
            minutos_por_sesion: minutosSesion,
          };
          break;
        case "entreno":
          patch = {
            objetivo_entrenamiento: objetivo,
            nivel_experiencia: experiencia,
            division_preferida: division,
          };
          break;
        case "enfasis":
          patch = {
            musculos_prioritarios: prioridades.filter(
              (m) => m !== "todo_cuerpo",
            ),
          };
          break;
        case "molestias":
          patch = {
            molestias_zonas: molestias.filter((m) => m !== "ninguna"),
          };
          break;
        case "comida":
          patch = {
            actividad_diaria: actividadDiaria,
            ritmo_objetivo: ritmoObjetivo,
            ...(metasManualesActivas
              ? {
                  meta_calorias_diarias: Math.round(caloriasManual),
                  meta_proteina_gramos: Math.round(proteinaManual),
                }
              : {}),
          };
          break;
        case "equipo":
          patch = {
            lugar_entrenamiento: lugar,
            equipamiento_disponible:
              equipamiento.length > 0 ? equipamiento : ["ninguno"],
            equipo_personalizado: equipoPersonalizado.trim() || null,
          };
          break;
      }

      await onCerrarYGuardar(patch);
    } finally {
      setGuardando(false);
    }
  };

  if (subvista === "cuerpo") {
    const pesoActualMostrar =
      unidadPeso === "lb" ? kgALb(pesoActualKg) : pesoActualKg;
    const pesoObjetivoMostrar =
      unidadPeso === "lb" ? kgALb(pesoObjetivoKg) : pesoObjetivoKg;

    return (
      <MarcoSubvistaPerfil
        titulo="Tu cuerpo"
        guardando={guardando}
        hayCambios={hayCambios}
        onVolverYGuardar={() => void volverYGuardar()}
      >
        <div className="space-y-5 rounded-3xl border border-zinc-800 bg-zinc-900/75 p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <StepperNumericoInline
              label="Edad"
              valor={edad}
              min={14}
              max={110}
              onChange={setEdad}
            />
            <StepperNumericoInline
              label="Altura"
              unidad="cm"
              valor={estaturaCm}
              min={120}
              max={230}
              onChange={setEstaturaCm}
            />
            <StepperNumericoInline
              label="Peso"
              unidad={unidadPeso}
              valor={pesoActualMostrar}
              min={unidadPeso === "lb" ? 75 : 35}
              max={unidadPeso === "lb" ? 450 : 250}
              step={1}
              decimal
              onChange={(v) =>
                setPesoActualKg(unidadPeso === "lb" ? lbAKg(v) : v)
              }
            />
          </div>

          <StepperNumericoInline
            label="Peso objetivo"
            unidad={unidadPeso}
            valor={pesoObjetivoMostrar}
            min={unidadPeso === "lb" ? 75 : 35}
            max={unidadPeso === "lb" ? 450 : 250}
            step={1}
            decimal
            onChange={(v) =>
              setPesoObjetivoKg(unidadPeso === "lb" ? lbAKg(v) : v)
            }
          />

          <div className="space-y-2">
            <p className="text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
              Tu peso, en
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  { id: "kg", label: "Kilos (kg)" },
                  { id: "lb", label: "Libras (lb)" },
                ] as const
              ).map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => setUnidadPeso(u.id)}
                  className={`min-h-[44px] rounded-full border text-xs font-bold transition ${
                    unidadPeso === u.id
                      ? "border-emerald-500 bg-emerald-500/15 text-emerald-300"
                      : "border-zinc-800 bg-zinc-950/80 text-zinc-300 hover:border-zinc-700"
                  }`}
                >
                  {u.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
              Lo que levantas, en
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  { id: "kg", label: "Kilos (kg)" },
                  { id: "lb", label: "Libras (lb)" },
                ] as const
              ).map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => setUnidadCargas(u.id)}
                  className={`min-h-[44px] rounded-full border text-xs font-bold transition ${
                    unidadCargas === u.id
                      ? "border-emerald-500 bg-emerald-500/15 text-emerald-300"
                      : "border-zinc-800 bg-zinc-950/80 text-zinc-300 hover:border-zinc-700"
                  }`}
                >
                  {u.label}
                </button>
              ))}
            </div>
          </div>

          <p className="text-xs leading-relaxed text-zinc-400">
            Con esto se calculan tus calorías, tu proteína y la carga de los
            ejercicios con peso. Tu peso corporal y las cargas de pesas o
            máquinas pueden ir en unidades distintas.
          </p>
        </div>
      </MarcoSubvistaPerfil>
    );
  }

  if (subvista === "semana") {
    const toggleDia = (numero: number) => {
      setErrorSemana(null);
      setDiasPreferidos((prev) => {
        if (prev.includes(numero)) {
          if (prev.length <= 3) {
            setErrorSemana("Elige al menos 3 días por semana.");
            return prev;
          }
          return prev.filter((d) => d !== numero);
        }
        return [...prev, numero].sort((a, b) => a - b);
      });
    };

    return (
      <MarcoSubvistaPerfil
        titulo="Tu semana"
        guardando={guardando}
        hayCambios={hayCambios}
        onVolverYGuardar={() => void volverYGuardar()}
      >
        <div className="space-y-5 rounded-3xl border border-zinc-800 bg-zinc-900/75 p-5">
          <div className="space-y-3">
            <p className="text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
              Qué días entrenas
            </p>
            <div className="grid grid-cols-7 gap-2">
              {DIAS_SEMANA_OPCIONES.map((d) => {
                const activo = diasPreferidos.includes(d.numero);
                return (
                  <button
                    key={d.numero}
                    type="button"
                    onClick={() => toggleDia(d.numero)}
                    className={`flex h-11 w-11 items-center justify-center justify-self-center rounded-full text-xs font-black transition ${
                      activo
                        ? "bg-emerald-500 text-zinc-950 shadow-md shadow-emerald-500/20"
                        : "border border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700"
                    }`}
                  >
                    {d.letra}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-zinc-400">
              {diasPreferidos.length} días por semana. El Inicio y los
              recordatorios usan estos días.
            </p>
            {errorSemana && (
              <p className="text-xs text-amber-300">{errorSemana}</p>
            )}
          </div>

          <StepperNumericoInline
            label="Minutos por sesión"
            valor={minutosSesion}
            min={20}
            max={150}
            step={5}
            onChange={setMinutosSesion}
          />
        </div>
      </MarcoSubvistaPerfil>
    );
  }

  if (subvista === "entreno") {
    return (
      <MarcoSubvistaPerfil
        titulo="Tu entreno"
        guardando={guardando}
        hayCambios={hayCambios}
        onVolverYGuardar={() => void volverYGuardar()}
      >
        <div className="space-y-5 rounded-3xl border border-zinc-800 bg-zinc-900/75 p-5">
          <div className="space-y-2">
            <p className="text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
              Objetivo
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "ganar_musculo", label: "Músculo" },
                  { id: "recomposicion", label: "Recomposición" },
                  { id: "ganar_fuerza", label: "Fuerza" },
                ] as const
              ).map((op) => (
                <button
                  key={op.id}
                  type="button"
                  onClick={() => setObjetivo(op.id)}
                  className={`min-h-[42px] rounded-full border px-2 text-xs font-bold transition ${
                    objetivo === op.id
                      ? "border-emerald-500 bg-emerald-500/15 text-emerald-300"
                      : "border-zinc-800 bg-zinc-950/80 text-zinc-300 hover:border-zinc-700"
                  }`}
                >
                  {op.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
              Experiencia
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "principiante", label: "Principiante" },
                  { id: "intermedio", label: "Intermedio" },
                  { id: "avanzado", label: "Avanzado" },
                ] as const
              ).map((op) => (
                <button
                  key={op.id}
                  type="button"
                  onClick={() => setExperiencia(op.id)}
                  className={`min-h-[42px] rounded-full border px-2 text-xs font-bold transition ${
                    experiencia === op.id
                      ? "border-emerald-500 bg-emerald-500/15 text-emerald-300"
                      : "border-zinc-800 bg-zinc-950/80 text-zinc-300 hover:border-zinc-700"
                  }`}
                >
                  {op.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
              División
            </p>
            <div className="grid grid-cols-2 gap-2">
              {DIVISIONES_OPCIONES.map((op) => (
                <button
                  key={op.id}
                  type="button"
                  onClick={() => setDivision(op.id)}
                  className={`min-h-[46px] rounded-full border px-3 text-xs font-bold transition ${
                    division === op.id
                      ? "border-emerald-500 bg-emerald-500/15 text-emerald-300"
                      : "border-zinc-800 bg-zinc-950/80 text-zinc-300 hover:border-zinc-700"
                  }`}
                >
                  {op.titulo}
                </button>
              ))}
            </div>
          </div>

          <p className="text-xs leading-relaxed text-zinc-400">
            Con las mismas series por semana, todas rinden parecido. Elige la
            que más puedas sostener.
          </p>
        </div>
      </MarcoSubvistaPerfil>
    );
  }

  if (subvista === "enfasis") {
    const reales = prioridades.filter((p) => p !== "todo_cuerpo");
    const togglePrioridad = (zona: MusculoPrioritario) => {
      setPrioridades((prev) => {
        if (zona === "todo_cuerpo") return ["todo_cuerpo"];
        const sinTodo = prev.filter((z) => z !== "todo_cuerpo");
        if (sinTodo.includes(zona)) {
          const next = sinTodo.filter((z) => z !== zona);
          return next.length > 0 ? next : ["todo_cuerpo"];
        }
        if (sinTodo.length >= 3) return prev;
        return [...sinTodo, zona];
      });
    };

    return (
      <MarcoSubvistaPerfil
        titulo="Más énfasis"
        guardando={guardando}
        hayCambios={hayCambios}
        onVolverYGuardar={() => void volverYGuardar()}
      >
        <div className="space-y-4 rounded-3xl border border-zinc-800 bg-zinc-900/75 p-5">
          <SiluetaAnatomicaSvg prioridades={prioridades} compacto />

          <div className="grid grid-cols-2 gap-2">
            {MUSCULOS_FOCO_OPCIONES.map((m) => {
              const activo = prioridades.includes(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => togglePrioridad(m.id)}
                  className={`flex min-h-[42px] items-center justify-between rounded-full border px-3.5 text-xs font-bold transition ${
                    m.id === "todo_cuerpo" ? "col-span-2" : ""
                  } ${
                    activo
                      ? "border-emerald-500 bg-emerald-500/15 text-emerald-300"
                      : "border-zinc-800 bg-zinc-950/80 text-zinc-300 hover:border-zinc-700"
                  }`}
                >
                  <span className="truncate">{m.titulo}</span>
                  {activo && <Check className="h-3.5 w-3.5 shrink-0" />}
                </button>
              );
            })}
          </div>

          <p className="text-center text-xs text-zinc-400">
            {reales.length > 0
              ? `Hasta 3 zonas prioritarias (${reales.length}/3 seleccionadas).`
              : "Distribución equilibrada para todo el cuerpo."}
          </p>
        </div>
      </MarcoSubvistaPerfil>
    );
  }

  if (subvista === "molestias") {
    const toggleMolestia = (zona: MolestiaZona) => {
      setMolestias((prev) => {
        if (zona === "ninguna") return ["ninguna"];
        const sinNinguna = prev.filter((z) => z !== "ninguna");
        if (sinNinguna.includes(zona)) {
          const next = sinNinguna.filter((z) => z !== zona);
          return next.length > 0 ? next : ["ninguna"];
        }
        return [...sinNinguna, zona];
      });
    };

    return (
      <MarcoSubvistaPerfil
        titulo="Molestias"
        guardando={guardando}
        hayCambios={hayCambios}
        onVolverYGuardar={() => void volverYGuardar()}
      >
        <div className="space-y-5 rounded-3xl border border-zinc-800 bg-zinc-900/75 p-5">
          <div className="rounded-2xl border border-zinc-800/80 bg-zinc-950/60 p-4">
            <SiluetaAnatomicaSvg molestias={molestias} />
          </div>

          <div className="flex flex-wrap justify-center gap-2">
            {MOLESTIAS_OPCIONES.map((m) => {
              const activo = molestias.includes(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => toggleMolestia(m.id)}
                  className={`min-h-[40px] rounded-full border px-4 text-xs font-bold transition ${
                    activo
                      ? m.id === "ninguna"
                        ? "border-emerald-500 bg-emerald-500/15 text-emerald-300"
                        : "border-amber-400 bg-amber-500/15 text-amber-300"
                      : "border-zinc-800 bg-zinc-950/80 text-zinc-300 hover:border-zinc-700"
                  }`}
                >
                  {m.titulo}
                </button>
              );
            })}
          </div>
        </div>
      </MarcoSubvistaPerfil>
    );
  }

  if (subvista === "comida") {
    const descActividad: Record<ActividadDiaria, string> = {
      baja: "Trabajo sentado y menos de 7.500 pasos. Ya cuenta tus entrenamientos.",
      media: "Te mueves seguido en el día (7.500–10.000 pasos diarios).",
      alta: "Trabajo físico activo o más de 10.500 pasos diarios.",
    };

    const descRitmo: Record<RitmoObjetivo, string> = {
      bajar_grasa: "−0,5 % por semana: déficit controlado.",
      recomposicion: "−0,25 % por semana: perder grasa sosteniendo fuerza.",
      mantener: "0 % por semana: calorías de mantenimiento.",
      ganar_musculo: "+0,25 % por semana: superávit limpio.",
    };

    return (
      <MarcoSubvistaPerfil
        titulo="Tu comida"
        guardando={guardando}
        hayCambios={hayCambios}
        onVolverYGuardar={() => void volverYGuardar()}
      >
        <div className="space-y-5 rounded-3xl border border-zinc-800 bg-zinc-900/75 p-5">
          <div className="space-y-2">
            <p className="text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
              Cuánto te mueves en el día
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(["baja", "media", "alta"] as ActividadDiaria[]).map((nv) => (
                <button
                  key={nv}
                  type="button"
                  onClick={() => setActividadDiaria(nv)}
                  className={`min-h-[42px] rounded-full border text-xs font-bold capitalize transition ${
                    actividadDiaria === nv
                      ? "border-emerald-500 bg-emerald-500/15 text-emerald-300"
                      : "border-zinc-800 bg-zinc-950/80 text-zinc-300 hover:border-zinc-700"
                  }`}
                >
                  {nv}
                </button>
              ))}
            </div>
            <p className="text-xs text-zinc-400">
              {descActividad[actividadDiaria]}
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
              Tu ritmo
            </p>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: "bajar_grasa", label: "Bajar grasa" },
                  { id: "recomposicion", label: "Recomposición" },
                  { id: "mantener", label: "Mantener" },
                  { id: "ganar_musculo", label: "Ganar músculo" },
                ] as const
              ).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRitmoObjetivo(r.id)}
                  className={`min-h-[42px] rounded-full border px-3 text-xs font-bold transition ${
                    ritmoObjetivo === r.id
                      ? "border-emerald-500 bg-emerald-500/15 text-emerald-300"
                      : "border-zinc-800 bg-zinc-950/80 text-zinc-300 hover:border-zinc-700"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-zinc-400">{descRitmo[ritmoObjetivo]}</p>
          </div>

          <div className="space-y-2 rounded-2xl border border-zinc-800 bg-zinc-950/80 p-4 text-xs text-zinc-300">
            <p>
              En reposo gastas{" "}
              <strong className="text-zinc-50">
                {planComidaPreview.tmb_kcal.toLocaleString("es-PE")} kcal
              </strong>{" "}
              y en el día{" "}
              <strong className="text-zinc-50">
                {planComidaPreview.tdee_estimado_kcal.toLocaleString("es-PE")}{" "}
                kcal
              </strong>
              .
            </p>
            <p>
              Meta calculada:{" "}
              <strong className="text-emerald-400">
                {planComidaPreview.meta_calorias_diarias.toLocaleString(
                  "es-PE",
                )}{" "}
                kcal
              </strong>{" "}
              ·{" "}
              <strong className="text-zinc-100">
                {planComidaPreview.meta_proteina_gramos} g proteínas
              </strong>{" "}
              · {planComidaPreview.meta_carbohidratos_gramos} g carbohidratos ·{" "}
              {planComidaPreview.meta_grasas_gramos} g grasas.
            </p>
          </div>

          <DesgloseMetasFormula
            edad={edad}
            sexo={(perfil.sexo ?? "masculino") as SexoBiologico}
            estaturaCm={estaturaCm}
            pesoActualKg={pesoActualKg}
            pesoObjetivoKg={pesoObjetivoKg}
            nivelExperiencia={experiencia}
            diasSemana={diasPreferidos.length}
            actividadDiaria={actividadDiaria}
            ritmoObjetivo={ritmoObjetivo}
          />

          <div className="space-y-3 border-t border-zinc-800 pt-3">
            <button
              type="button"
              onClick={() => {
                setMetasManualesActivas((prev) => {
                  const next = !prev;
                  if (next) {
                    setCaloriasManual(planComidaPreview.meta_calorias_diarias);
                    setProteinaManual(planComidaPreview.meta_proteina_gramos);
                  }
                  return next;
                });
              }}
              className="flex min-h-[44px] w-full items-center justify-center rounded-full border border-zinc-700 bg-zinc-950 text-xs font-bold text-zinc-100 transition hover:border-emerald-500/60"
            >
              {metasManualesActivas
                ? "Usar metas calculadas automáticamente"
                : "Poner mis propias metas"}
            </button>

            {metasManualesActivas && (
              <div className="grid grid-cols-2 gap-3">
                <StepperNumericoInline
                  label="Calorías"
                  unidad="kcal"
                  valor={caloriasManual}
                  min={1200}
                  max={6000}
                  step={50}
                  onChange={setCaloriasManual}
                />
                <StepperNumericoInline
                  label="Proteína"
                  unidad="g"
                  valor={proteinaManual}
                  min={40}
                  max={400}
                  step={5}
                  onChange={setProteinaManual}
                />
              </div>
            )}
          </div>
        </div>
      </MarcoSubvistaPerfil>
    );
  }

  // Subvista "equipo" (Lugar y equipamiento en casa / gym / calistenia)
  const toggleEquipo = (id: EquipamientoHogar) => {
    setEquipamiento((prev) => {
      if (id === "ninguno") return ["ninguno"];
      const sinNinguno = prev.filter((e) => e !== "ninguno");
      if (sinNinguno.includes(id)) {
        const next = sinNinguno.filter((e) => e !== id);
        return next.length > 0 ? next : ["ninguno"];
      }
      return [...sinNinguno, id];
    });
  };

  return (
    <MarcoSubvistaPerfil
      titulo="Tu equipo"
      guardando={guardando}
      hayCambios={hayCambios}
      onVolverYGuardar={() => void volverYGuardar()}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-2">
          {LUGARES_ENTRENAMIENTO_OPCIONES.map((op) => (
            <button
              key={op.id}
              type="button"
              onClick={() => {
                setLugar(op.id);
                const key =
                  op.id === "gimnasio"
                    ? "gimnasio_completo"
                    : op.id === "calistenia"
                      ? "calistenia_parque"
                      : "casa_mancuernas";
                const atajo = ATAJOS_EQUIPAMIENTO.find((a) => a.id === key);
                if (atajo) setEquipamiento(atajo.items);
              }}
              className={`min-h-[42px] rounded-full border px-2 text-xs font-bold transition ${
                lugar === op.id
                  ? "border-emerald-500 bg-emerald-500/15 text-emerald-300"
                  : "border-zinc-800 bg-zinc-900 text-zinc-300"
              }`}
            >
              {op.titulo}
            </button>
          ))}
        </div>

        <PasoEquipamientoAMano
          lugar={lugar}
          equipamiento={equipamiento}
          equipoPersonalizado={equipoPersonalizado}
          onToggleEquipo={toggleEquipo}
          onAplicarAtajo={setEquipamiento}
          onChangePersonalizado={setEquipoPersonalizado}
        />
      </div>
    </MarcoSubvistaPerfil>
  );
}
