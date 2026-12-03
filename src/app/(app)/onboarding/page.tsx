"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Dumbbell,
  HeartPulse,
  Sparkles,
} from "lucide-react";
import type {
  EquipamientoHogar,
  NivelExperiencia,
  SexoBiologico,
} from "@/types/database";

interface OpcionEquipo {
  id: EquipamientoHogar;
  titulo: string;
  grupo: string;
}

const OPCIONES_EQUIPO: OpcionEquipo[] = [
  { id: "ninguno", titulo: "Ninguno / Solo peso corporal", grupo: "Sin equipo" },
  { id: "silla", titulo: "Silla firme o mesa resistente", grupo: "Mobiliario" },
  { id: "colchoneta", titulo: "Colchoneta o mat de suelo", grupo: "Accesorios" },
  { id: "bandas", titulo: "Bandas elasticas", grupo: "Accesorios" },
  {
    id: "soportes_flexiones",
    titulo: "Soportes de flexiones (push-up bars)",
    grupo: "Calistenia",
  },
  {
    id: "barra_dominadas",
    titulo: "Barra de dominadas (puerta o pared)",
    grupo: "Calistenia",
  },
  { id: "rueda_abdominal", titulo: "Rueda abdominal", grupo: "Calistenia" },
  { id: "soga_saltar", titulo: "Soga de saltar", grupo: "Cardio" },
  {
    id: "mancuernas_regulables",
    titulo: "Mancuernas regulables con discos",
    grupo: "Pesas",
  },
  {
    id: "barra_conectora",
    titulo: "Barra conectora acolchada",
    grupo: "Pesas",
  },
  {
    id: "barra_recta",
    titulo: "Barra recta / Z olimpica o estandar",
    grupo: "Pesas",
  },
  { id: "pesas_rusas", titulo: "Pesas rusas (kettlebells)", grupo: "Pesas" },
  { id: "banco", titulo: "Banco plano o inclinable", grupo: "Pesas" },
];

interface SnapshotFormulario {
  nombreCompleto: string;
  edad: string;
  sexo: SexoBiologico;
  estaturaCm: string;
  pesoActualKg: string;
  pesoObjetivoKg: string;
  nivelExperiencia: NivelExperiencia;
  diasSemana: number;
  equipamiento: EquipamientoHogar[];
  equipoPersonalizado: string;
}

function normalizarSnapshot(s: SnapshotFormulario): string {
  return JSON.stringify({
    ...s,
    nombreCompleto: s.nombreCompleto.trim(),
    equipoPersonalizado: s.equipoPersonalizado.trim(),
    equipamiento: [...s.equipamiento].sort(),
  });
}

export default function OnboardingPage() {
  const router = useRouter();
  const [cargandoInicial, setCargandoInicial] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [snapshotInicial, setSnapshotInicial] = useState<string | null>(null);

  const [nombreCompleto, setNombreCompleto] = useState("");
  const [edad, setEdad] = useState("32");
  const [sexo, setSexo] = useState<SexoBiologico>("masculino");
  const [estaturaCm, setEstaturaCm] = useState("173");
  const [pesoActualKg, setPesoActualKg] = useState("98");
  const [pesoObjetivoKg, setPesoObjetivoKg] = useState("80");
  const [nivelExperiencia, setNivelExperiencia] =
    useState<NivelExperiencia>("principiante");
  const [diasSemana, setDiasSemana] = useState(4);
  const [equipamiento, setEquipamiento] = useState<EquipamientoHogar[]>([
    "silla",
    "colchoneta",
  ]);
  const [equipoPersonalizado, setEquipoPersonalizado] = useState("");

  const [resultadoPlan, setResultadoPlan] = useState<{
    meta_calorias_diarias: number;
    meta_proteina_gramos: number;
    meta_agua_ml: number;
    meta_pasos_diarios: number;
    advertencia_principiante: string | null;
    recomendaciones_recuperacion: string[];
    rutinas_generadas: number;
  } | null>(null);

  useEffect(() => {
    fetch("/api/private/perfil", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.perfil) {
          const p = data.perfil;
          const cargado: SnapshotFormulario = {
            nombreCompleto: String(p.nombre_completo || ""),
            edad: String(p.edad ?? ""),
            sexo: p.sexo || "masculino",
            estaturaCm: String(p.estatura_cm ?? ""),
            pesoActualKg: String(p.peso_actual_kg ?? ""),
            pesoObjetivoKg: String(p.peso_objetivo_kg ?? ""),
            nivelExperiencia: p.nivel_experiencia || "principiante",
            diasSemana: Number(p.dias_entrenamiento_semana || 4),
            equipamiento: Array.isArray(p.equipamiento_disponible)
              ? p.equipamiento_disponible
              : ["ninguno"],
            equipoPersonalizado: String(p.equipo_personalizado || ""),
          };
          setNombreCompleto(cargado.nombreCompleto);
          setEdad(cargado.edad);
          setSexo(cargado.sexo);
          setEstaturaCm(cargado.estaturaCm);
          setPesoActualKg(cargado.pesoActualKg);
          setPesoObjetivoKg(cargado.pesoObjetivoKg);
          setNivelExperiencia(cargado.nivelExperiencia);
          setDiasSemana(cargado.diasSemana);
          setEquipamiento(cargado.equipamiento);
          setEquipoPersonalizado(cargado.equipoPersonalizado);
          setSnapshotInicial(normalizarSnapshot(cargado));
        }
      })
      .catch(() => null)
      .finally(() => setCargandoInicial(false));
  }, []);

  const toggleEquipo = (id: EquipamientoHogar) => {
    setEquipamiento((prev) => {
      if (id === "ninguno") {
        return ["ninguno"];
      }
      const sinNinguno = prev.filter((item) => item !== "ninguno");
      const existe = sinNinguno.includes(id);
      const next = existe
        ? sinNinguno.filter((item) => item !== id)
        : [...sinNinguno, id];
      return next.length > 0 ? next : ["ninguno"];
    });
  };

  const validacion = useMemo(() => {
    const edadNum = Number(edad);
    const estaturaNum = Number(estaturaCm);
    const pesoActualNum = Number(pesoActualKg);
    const pesoObjNum = Number(pesoObjetivoKg);

    if (nombreCompleto.trim().length < 2) {
      return { valido: false, error: "Ingresa tu nombre completo (minimo 2 letras)." };
    }
    if (!edad || !Number.isInteger(edadNum) || edadNum < 14 || edadNum > 110) {
      return { valido: false, error: "Ingresa una edad valida entre 14 y 110 anos." };
    }
    if (
      !estaturaCm ||
      !Number.isInteger(estaturaNum) ||
      estaturaNum < 100 ||
      estaturaNum > 250
    ) {
      return { valido: false, error: "Ingresa una estatura valida entre 100 y 250 cm." };
    }
    if (!pesoActualKg || !Number.isFinite(pesoActualNum) || pesoActualNum < 30 || pesoActualNum > 350) {
      return { valido: false, error: "Ingresa un peso actual valido entre 30 y 350 kg." };
    }
    if (!pesoObjetivoKg || !Number.isFinite(pesoObjNum) || pesoObjNum < 30 || pesoObjNum > 350) {
      return { valido: false, error: "Ingresa un peso objetivo valido entre 30 y 350 kg." };
    }
    return { valido: true, error: null };
  }, [edad, estaturaCm, nombreCompleto, pesoActualKg, pesoObjetivoKg]);

  const hayCambios = useMemo(() => {
    if (!snapshotInicial) return true;
    const actual = normalizarSnapshot({
      nombreCompleto,
      edad,
      sexo,
      estaturaCm,
      pesoActualKg,
      pesoObjetivoKg,
      nivelExperiencia,
      diasSemana,
      equipamiento,
      equipoPersonalizado,
    });
    return actual !== snapshotInicial;
  }, [
    diasSemana,
    edad,
    equipamiento,
    equipoPersonalizado,
    estaturaCm,
    nivelExperiencia,
    nombreCompleto,
    pesoActualKg,
    pesoObjetivoKg,
    sexo,
    snapshotInicial,
  ]);

  const mostrarAdvertenciaPrincipiante =
    nivelExperiencia === "principiante" && diasSemana >= 6;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!validacion.valido) {
      setErrorMsg(validacion.error);
      return;
    }

    if (snapshotInicial && !hayCambios) {
      setErrorMsg("No realizaste ningun cambio en tu perfil ni en tu equipamiento.");
      return;
    }

    setGuardando(true);

    try {
      const res = await fetch("/api/private/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          nombre_completo: nombreCompleto.trim(),
          edad: Number(edad),
          sexo,
          estatura_cm: Number(estaturaCm),
          peso_actual_kg: Number(pesoActualKg),
          peso_objetivo_kg: Number(pesoObjetivoKg),
          nivel_experiencia: nivelExperiencia,
          dias_entrenamiento_semana: diasSemana,
          equipamiento_disponible: equipamiento,
          equipo_personalizado: equipoPersonalizado.trim() || null,
          zona_horaria:
            Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Lima",
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "No se pudo guardar tu configuracion.");
        return;
      }

      setSnapshotInicial(
        normalizarSnapshot({
          nombreCompleto,
          edad,
          sexo,
          estaturaCm,
          pesoActualKg,
          pesoObjetivoKg,
          nivelExperiencia,
          diasSemana,
          equipamiento,
          equipoPersonalizado,
        }),
      );
      setResultadoPlan({
        ...json.plan_metabolico,
        rutinas_generadas: json.rutinas_generadas ?? 0,
      });
    } catch {
      setErrorMsg("Error de red guardando tu onboarding.");
    } finally {
      setGuardando(false);
    }
  };

  if (cargandoInicial) {
    return (
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-8 text-center text-sm text-zinc-400">
        Cargando tu perfil biometrico...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-50">
          Onboarding Biometrico y Equipamiento en Casa
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          Ajustamos calorias, proteina, hidratacion y tu rutina semanal segun tu
          nivel, dias disponibles y equipo real.
        </p>
      </div>

      {resultadoPlan ? (
        <section className="space-y-5 rounded-2xl border border-emerald-500/40 bg-zinc-900/70 p-6">
          <div className="flex items-center gap-3 text-emerald-400">
            <CheckCircle2 className="h-7 w-7" />
            <div>
              <h2 className="text-xl font-bold text-zinc-50">
                Plan SudoFit Calculado
              </h2>
              <p className="text-sm text-zinc-400">
                Se generaron {resultadoPlan.rutinas_generadas} dias de rutina
                adaptada y tus alarmas base (10:00, 12:00 y 16:00).
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
              <p className="text-xs text-zinc-400">Calorias objetivo</p>
              <p className="mt-1 text-2xl font-bold text-emerald-400">
                {resultadoPlan.meta_calorias_diarias} kcal
              </p>
            </div>
            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
              <p className="text-xs text-zinc-400">Proteina diaria</p>
              <p className="mt-1 text-2xl font-bold text-zinc-100">
                {resultadoPlan.meta_proteina_gramos} g
              </p>
            </div>
            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
              <p className="text-xs text-zinc-400">Meta de agua</p>
              <p className="mt-1 text-2xl font-bold text-sky-400">
                {resultadoPlan.meta_agua_ml} ml
              </p>
            </div>
            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
              <p className="text-xs text-zinc-400">Meta de pasos</p>
              <p className="mt-1 text-2xl font-bold text-amber-400">
                {resultadoPlan.meta_pasos_diarios.toLocaleString("es-PE")}
              </p>
            </div>
          </div>

          {resultadoPlan.advertencia_principiante && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-200">
              <p className="font-semibold text-amber-300">
                Asesoria preventiva de recuperacion
              </p>
              <p className="mt-1">{resultadoPlan.advertencia_principiante}</p>
            </div>
          )}

          <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-zinc-200">
              <HeartPulse className="h-4 w-4 text-emerald-400" />
              Recomendaciones para dias de descanso activo y postura de oficina
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-zinc-400">
              {resultadoPlan.recomendaciones_recuperacion.map((rec) => (
                <li key={rec}>{rec}</li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => {
                router.push("/dashboard");
                router.refresh();
              }}
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-emerald-500 px-6 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
            >
              <Sparkles className="h-4 w-4" />
              Ir a mi Dashboard
            </button>
            <button
              type="button"
              onClick={() => router.push("/entrenar")}
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800 px-6 text-sm font-medium text-zinc-100 hover:bg-zinc-700"
            >
              <Dumbbell className="h-4 w-4" />
              Ver mi rutina generada
            </button>
          </div>
        </section>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 sm:p-6">
            <h2 className="text-base font-semibold text-zinc-100">
              1. Datos Biometricos y Nivel
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="sm:col-span-2 lg:col-span-1">
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Nombre completo
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={nombreCompleto}
                  onChange={(e) => setNombreCompleto(e.target.value)}
                  placeholder="Ej. Carlos Mendoza"
                  className="min-h-[46px] w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 text-sm text-zinc-100 outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Edad (anos)
                </label>
                <input
                  type="number"
                  required
                  min={14}
                  max={110}
                  value={edad}
                  onChange={(e) => setEdad(e.target.value)}
                  className="min-h-[46px] w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 text-sm text-zinc-100 outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Sexo biologico (calculo TMB)
                </label>
                <select
                  value={sexo}
                  onChange={(e) => setSexo(e.target.value as SexoBiologico)}
                  className="min-h-[46px] w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 text-sm text-zinc-100 outline-none focus:border-emerald-500"
                >
                  <option value="masculino">Masculino</option>
                  <option value="femenino">Femenino</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Estatura (cm)
                </label>
                <input
                  type="number"
                  required
                  min={100}
                  max={250}
                  value={estaturaCm}
                  onChange={(e) => setEstaturaCm(e.target.value)}
                  className="min-h-[46px] w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 text-sm text-zinc-100 outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Peso actual (kg)
                </label>
                <input
                  type="number"
                  required
                  step="0.1"
                  min={30}
                  max={350}
                  value={pesoActualKg}
                  onChange={(e) => setPesoActualKg(e.target.value)}
                  className="min-h-[46px] w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 text-sm text-zinc-100 outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Peso objetivo (kg)
                </label>
                <input
                  type="number"
                  required
                  step="0.1"
                  min={30}
                  max={350}
                  value={pesoObjetivoKg}
                  onChange={(e) => setPesoObjetivoKg(e.target.value)}
                  className="min-h-[46px] w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 text-sm text-zinc-100 outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div>
                <p className="mb-2 text-xs font-medium text-zinc-400">
                  Nivel de experiencia
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(["principiante", "intermedio", "avanzado"] as const).map(
                    (nivel) => (
                      <button
                        key={nivel}
                        type="button"
                        onClick={() => setNivelExperiencia(nivel)}
                        className={`min-h-[46px] rounded-xl border px-2 text-xs font-semibold capitalize transition sm:text-sm ${
                          nivelExperiencia === nivel
                            ? "border-emerald-500 bg-emerald-500/15 text-emerald-300"
                            : "border-zinc-700 bg-zinc-950 text-zinc-400 hover:text-zinc-200"
                        }`}
                      >
                        {nivel}
                      </button>
                    ),
                  )}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-medium text-zinc-400">
                  Dias disponibles por semana (3 a 7 dias)
                </p>
                <div className="grid grid-cols-5 gap-2">
                  {[3, 4, 5, 6, 7].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDiasSemana(d)}
                      className={`min-h-[46px] rounded-xl border text-sm font-bold transition ${
                        diasSemana === d
                          ? "border-emerald-500 bg-emerald-500 text-zinc-950"
                          : "border-zinc-700 bg-zinc-950 text-zinc-300 hover:border-zinc-500"
                      }`}
                    >
                      {d}d
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {mostrarAdvertenciaPrincipiante && (
              <div className="mt-4 flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-200">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                <div>
                  <p className="font-semibold text-amber-300">
                    Recomendacion preventiva de recuperacion
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed sm:text-sm">
                    Como principiante, entrenar 6 o 7 dias puede fatigar el
                    sistema nervioso y las articulaciones. Te recomendamos
                    empezar con 3 o 4 dias efectivos; si eliges 6 o 7,
                    incluiremos dias automaticos de descanso activo (caminata +
                    automasaje lumbar/cervical).
                  </p>
                </div>
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 sm:p-6">
            <h2 className="text-base font-semibold text-zinc-100">
              2. Equipamiento Disponible en Casa
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              Marca todo lo que tengas en casa. Si solo marcas silla o ninguno,
              sustituiremos automaticamente pesas y barras por variantes seguras
              de calistenia.
            </p>

            <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {OPCIONES_EQUIPO.map((item) => {
                const seleccionado = equipamiento.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleEquipo(item.id)}
                    aria-pressed={seleccionado}
                    className={`flex min-h-[54px] items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition ${
                      seleccionado
                        ? "border-emerald-500 bg-emerald-500/12 text-zinc-50"
                        : "border-zinc-800 bg-zinc-950/70 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                    }`}
                  >
                    <div>
                      <p className="text-sm font-medium">{item.titulo}</p>
                      <p className="text-[11px] text-zinc-500">{item.grupo}</p>
                    </div>
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${
                        seleccionado
                          ? "border-emerald-500 bg-emerald-500 text-zinc-950"
                          : "border-zinc-700 bg-zinc-900"
                      }`}
                    >
                      {seleccionado && <Check className="h-4 w-4" />}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-4">
              <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                Otro equipo opcional (ej. mochila con libros, botellas de 3L)
              </label>
              <input
                type="text"
                maxLength={140}
                value={equipoPersonalizado}
                onChange={(e) => setEquipoPersonalizado(e.target.value)}
                placeholder="Opcional: describe otro elemento que tengas en casa"
                className="min-h-[46px] w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 text-sm text-zinc-100 outline-none focus:border-emerald-500"
              />
            </div>
          </section>

          {!validacion.valido && (
            <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-200">
              {validacion.error}
            </p>
          )}

          {errorMsg && (
            <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={
              guardando || !validacion.valido || (Boolean(snapshotInicial) && !hayCambios)
            }
            className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-6 text-base font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {guardando
              ? "Generando plan personalizado..."
              : snapshotInicial && !hayCambios
                ? "Sin cambios pendientes por guardar"
                : "Guardar perfil y generar rutina adaptativa"}
          </button>
        </form>
      )}
    </div>
  );
}
