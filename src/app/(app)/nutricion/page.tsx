"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  BookmarkPlus,
  Check,
  Droplets,
  Flame,
  Plus,
  Sparkles,
  Trash2,
  Utensils,
} from "lucide-react";
import { usePwaRuntime } from "@/components/PwaRuntimeProvider";
import type { SnackSaciedad } from "@/lib/domain/catalogos-estaticos";
import type { TipoRecipienteHidratacion } from "@/types/database";

interface ResumenNutricionData {
  fecha: string;
  metas: {
    meta_calorias_diarias: number;
    meta_proteina_gramos: number;
    meta_agua_ml: number;
  };
  resumen_diario: {
    calorias_consumidas: number;
    proteina_consumida_gramos: number;
    agua_consumida_ml: number;
  };
  comidas: Array<{
    id: string;
    nombre_plato: string;
    calorias: number;
    proteina_gramos: number;
    indice_saciedad: number;
    es_comida_libre: boolean;
  }>;
  hidratacion: Array<{
    id: string;
    tipo_recipiente: TipoRecipienteHidratacion;
    cantidad_ml: number;
    registrado_en: string;
  }>;
  plantillas: Array<{
    id: string;
    nombre_plato: string;
    calorias: number;
    proteina_gramos: number;
    indice_saciedad: number;
  }>;
  snacks_alta_saciedad: SnackSaciedad[];
  protocolo_anti_ansiedad: Array<{
    id: string;
    titulo: string;
    descripcion: string;
  }>;
}

export default function NutricionPage() {
  const { ejecutarConResiliencia } = usePwaRuntime();
  const [data, setData] = useState<ResumenNutricionData | null>(null);
  const [cargando, setCargando] = useState(true);
  const [mlPersonalizado, setMlPersonalizado] = useState("500");

  // Form comida con estado de texto estricto para evitar 0 involuntario
  const [nombrePlato, setNombrePlato] = useState("");
  const [calorias, setCalorias] = useState("");
  const [proteina, setProteina] = useState("");
  const [saciedad, setSaciedad] = useState(4);
  const [aguaPrevia, setAguaPrevia] = useState(false);
  const [mitadVegetales, setMitadVegetales] = useState(false);
  const [esComidaLibre, setEsComidaLibre] = useState(false);
  const [guardarComoPlantilla, setGuardarComoPlantilla] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const cargarResumen = useCallback(async () => {
    try {
      const res = await fetch("/api/private/nutricion/resumen", {
        credentials: "include",
      });
      if (res.ok) {
        setData(await res.json());
      }
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargarResumen();
  }, [cargarResumen]);

  const mlNum = Number(mlPersonalizado);
  const mlPersonalizadoValido =
    mlPersonalizado.trim() !== "" &&
    Number.isInteger(mlNum) &&
    mlNum >= 50 &&
    mlNum <= 5000;

  const validacionComida = useMemo(() => {
    const kcal = Number(calorias);
    const prot = Number(proteina);

    if (nombrePlato.trim().length < 2) {
      return { valido: false, error: null };
    }
    if (
      calorias.trim() === "" ||
      !Number.isInteger(kcal) ||
      kcal < 1 ||
      kcal > 5000
    ) {
      return {
        valido: false,
        error: "Las calorias deben ser un numero entero mayor a 0 (1 - 5000).",
      };
    }
    if (
      proteina.trim() === "" ||
      !Number.isInteger(prot) ||
      prot < 0 ||
      prot > 300
    ) {
      return {
        valido: false,
        error: "Indica los gramos de proteina (0 - 300).",
      };
    }
    return { valido: true, error: null };
  }, [calorias, nombrePlato, proteina]);

  const registrarAgua = async (
    tipo: TipoRecipienteHidratacion,
    cantidadMl?: number,
  ) => {
    setErrorMsg(null);
    if (tipo === "personalizado" && !mlPersonalizadoValido) {
      setErrorMsg("Ingresa una cantidad valida entre 50 y 5000 ml.");
      return;
    }

    await ejecutarConResiliencia({
      endpoint: "/api/private/nutricion/hidratacion",
      metodo: "POST",
      payload: {
        tipo_recipiente: tipo,
        ...(cantidadMl ? { cantidad_ml: cantidadMl } : {}),
      },
    });
    setMensaje("Hidratacion registrada.");
    void cargarResumen();
  };

  const eliminarHidratacion = async (id: string) => {
    await fetch(`/api/private/nutricion/hidratacion/${id}`, {
      method: "DELETE",
      credentials: "include",
    });
    void cargarResumen();
  };

  const registrarComidaSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!validacionComida.valido) {
      setErrorMsg(
        validacionComida.error ||
          "Completa nombre del plato, calorias (>0) y proteina.",
      );
      return;
    }

    await ejecutarConResiliencia({
      endpoint: "/api/private/nutricion/comidas",
      metodo: "POST",
      payload: {
        nombre_plato: nombrePlato.trim(),
        calorias: Number(calorias),
        proteina_gramos: Number(proteina),
        indice_saciedad: saciedad,
        agua_previa_tomada: aguaPrevia,
        mitad_vegetales: mitadVegetales,
        es_comida_libre: esComidaLibre,
      },
    });

    if (guardarComoPlantilla) {
      await fetch("/api/private/nutricion/plantillas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          nombre_plato: nombrePlato.trim(),
          calorias: Number(calorias),
          proteina_gramos: Number(proteina),
          indice_saciedad: saciedad,
        }),
      });
    }

    setNombrePlato("");
    setCalorias("");
    setProteina("");
    setGuardarComoPlantilla(false);
    setEsComidaLibre(false);
    setMensaje("Comida registrada correctamente.");
    void cargarResumen();
  };

  const usarPlantillaOsnack = async (
    item: {
      id?: string;
      nombre_plato?: string;
      nombre?: string;
      calorias: number;
      proteina_gramos: number;
      indice_saciedad: number;
    },
    esPlantilla = false,
  ) => {
    await ejecutarConResiliencia({
      endpoint: "/api/private/nutricion/comidas",
      metodo: "POST",
      payload: {
        nombre_plato: item.nombre_plato || item.nombre || "Plato",
        calorias: item.calorias,
        proteina_gramos: item.proteina_gramos,
        indice_saciedad: item.indice_saciedad,
        agua_previa_tomada: aguaPrevia,
        mitad_vegetales: mitadVegetales,
        plantilla_id: esPlantilla ? item.id : null,
      },
    });
    setMensaje(`Agregado en 1 clic: ${item.nombre_plato || item.nombre}`);
    void cargarResumen();
  };

  const eliminarComida = async (id: string) => {
    await fetch(`/api/private/nutricion/comidas/${id}`, {
      method: "DELETE",
      credentials: "include",
    });
    void cargarResumen();
  };

  if (cargando || !data) {
    return (
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-8 text-center text-sm text-zinc-400">
        Cargando nutricion e hidratacion...
      </div>
    );
  }

  const pctAgua = Math.min(
    100,
    Math.round(
      (data.resumen_diario.agua_consumida_ml / data.metas.meta_agua_ml) * 100,
    ),
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-50">
          Nutricion, Saciedad e Hidratacion
        </h1>
        <p className="text-sm text-zinc-400">
          Control de ansiedad frente a la PC, platos frecuentes en 1 clic e
          hidratacion por vasos o botellas.
        </p>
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

      {/* Hidratacion Flexible (Vasos o Botellas 1L / 2.5L / 3L) */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sky-400">
            <Droplets className="h-5 w-5" />
            <h2 className="text-base font-bold text-zinc-50">
              Hidratacion Flexible
            </h2>
          </div>
          <p className="font-mono text-sm font-bold text-sky-300">
            {data.resumen_diario.agua_consumida_ml} / {data.metas.meta_agua_ml}{" "}
            ml ({pctAgua}%)
          </p>
        </div>

        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-zinc-800">
          <div
            className="h-full bg-sky-400 transition-all"
            style={{ width: `${pctAgua}%` }}
          />
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <button
            type="button"
            onClick={() => void registrarAgua("vaso")}
            className="min-h-[48px] rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 text-xs font-semibold text-sky-200 hover:bg-sky-500/20"
          >
            +1 Vaso (250 ml)
          </button>
          <button
            type="button"
            onClick={() => void registrarAgua("botella_1l")}
            className="min-h-[48px] rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 text-xs font-semibold text-sky-200 hover:bg-sky-500/20"
          >
            + Botella 1 L
          </button>
          <button
            type="button"
            onClick={() => void registrarAgua("botella_2_5l")}
            className="min-h-[48px] rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 text-xs font-semibold text-sky-200 hover:bg-sky-500/20"
          >
            + Botella 2.5 L
          </button>
          <button
            type="button"
            onClick={() => void registrarAgua("botella_3l")}
            className="min-h-[48px] rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 text-xs font-semibold text-sky-200 hover:bg-sky-500/20"
          >
            + Botella 3 L
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <input
            type="number"
            min={50}
            max={5000}
            step={50}
            value={mlPersonalizado}
            onChange={(e) => setMlPersonalizado(e.target.value)}
            placeholder="ml (ej. 500)"
            className="min-h-[44px] w-36 rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-sm"
          />
          <button
            type="button"
            disabled={!mlPersonalizadoValido}
            onClick={() =>
              void registrarAgua("personalizado", Number(mlPersonalizado))
            }
            className="min-h-[44px] rounded-xl border border-zinc-700 bg-zinc-800 px-4 text-xs font-semibold text-zinc-100 hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-45"
          >
            + Agregar ml personalizado
          </button>
        </div>

        {data.hidratacion.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {data.hidratacion.slice(0, 6).map((h) => (
              <span
                key={h.id}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-xs text-zinc-300"
              >
                +{h.cantidad_ml} ml
                <button
                  type="button"
                  onClick={() => void eliminarHidratacion(h.id)}
                  className="text-zinc-500 hover:text-rose-400"
                  aria-label="Deshacer toma de agua"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Protocolo Anti-Ansiedad + Formulario Comida */}
      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={registrarComidaSubmit}
          className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-zinc-50">
              <Utensils className="h-4 w-4 text-emerald-400" />
              Registrar Comida
            </h2>
            <span className="flex items-center gap-1 text-xs text-zinc-400">
              <Flame className="h-3.5 w-3.5 text-orange-400" />
              {data.resumen_diario.calorias_consumidas} /{" "}
              {data.metas.meta_calorias_diarias} kcal ·{" "}
              {data.resumen_diario.proteina_consumida_gramos} /{" "}
              {data.metas.meta_proteina_gramos} g prot
            </span>
          </div>

          <div>
            <label className="mb-1 block text-xs text-zinc-400">
              Nombre del plato
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={nombrePlato}
              onChange={(e) => setNombrePlato(e.target.value)}
              placeholder="Ej. Pechuga a la plancha con ensalada y papa"
              className="min-h-[46px] w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-xs text-zinc-400">
                Calorias
              </label>
              <input
                type="number"
                required
                min={1}
                max={5000}
                value={calorias}
                onChange={(e) => setCalorias(e.target.value)}
                placeholder="Ej. 450"
                className="min-h-[46px] w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">
                Proteina (g)
              </label>
              <input
                type="number"
                required
                min={0}
                max={300}
                value={proteina}
                onChange={(e) => setProteina(e.target.value)}
                placeholder="Ej. 35"
                className="min-h-[46px] w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">
                Saciedad (1-5)
              </label>
              <select
                value={saciedad}
                onChange={(e) => setSaciedad(Number(e.target.value))}
                className="min-h-[46px] w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-sm"
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n} / 5
                  </option>
                ))}
              </select>
            </div>
          </div>

          {validacionComida.error && (calorias !== "" || proteina !== "") && (
            <p className="text-xs text-amber-300">{validacionComida.error}</p>
          )}

          {/* Checklist pre-comida anti-ansiedad */}
          <div className="space-y-2 rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5">
            <p className="text-xs font-semibold text-emerald-400">
              Checklist pre-comida anti-ansiedad
            </p>
            <button
              type="button"
              onClick={() => setAguaPrevia((v) => !v)}
              className="flex min-h-[40px] w-full items-center justify-between rounded-lg px-2 text-left text-xs text-zinc-300 hover:bg-zinc-900"
            >
              <span>Tome un vaso de agua antes de comer</span>
              <span
                className={`flex h-5 w-5 items-center justify-center rounded border ${aguaPrevia ? "border-emerald-500 bg-emerald-500 text-zinc-950" : "border-zinc-700"}`}
              >
                {aguaPrevia && <Check className="h-3.5 w-3.5" />}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setMitadVegetales((v) => !v)}
              className="flex min-h-[40px] w-full items-center justify-between rounded-lg px-2 text-left text-xs text-zinc-300 hover:bg-zinc-900"
            >
              <span>Mitad del plato con vegetales / volumen</span>
              <span
                className={`flex h-5 w-5 items-center justify-center rounded border ${mitadVegetales ? "border-emerald-500 bg-emerald-500 text-zinc-950" : "border-zinc-700"}`}
              >
                {mitadVegetales && <Check className="h-3.5 w-3.5" />}
              </span>
            </button>
          </div>

          <div className="flex flex-wrap gap-4 text-xs text-zinc-300">
            <label className="flex min-h-[36px] cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={guardarComoPlantilla}
                onChange={(e) => setGuardarComoPlantilla(e.target.checked)}
                className="h-4 w-4 accent-emerald-500"
              />
              <BookmarkPlus className="h-4 w-4 text-emerald-400" />
              Guardar como plantilla 1 clic
            </label>
            <label className="flex min-h-[36px] cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={esComidaLibre}
                onChange={(e) => setEsComidaLibre(e.target.checked)}
                className="h-4 w-4 accent-amber-500"
              />
              Marcar como comida libre
            </label>
          </div>

          <button
            type="submit"
            disabled={!validacionComida.valido}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Plus className="h-4 w-4" />
            Registrar Comida
          </button>
        </form>

        {/* Plantillas 1-clic + Snacks de alta saciedad */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
            <h2 className="text-base font-bold text-zinc-50">
              Mis Plantillas Rapidas (1 clic)
            </h2>
            {data.plantillas.length === 0 ? (
              <p className="mt-2 text-xs text-zinc-400">
                Marca &ldquo;Guardar como plantilla 1 clic&rdquo; al registrar tus
                platos frecuentes.
              </p>
            ) : (
              <div className="mt-3 grid gap-2">
                {data.plantillas.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => void usarPlantillaOsnack(p, true)}
                    className="flex min-h-[46px] items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-left text-xs hover:border-emerald-500/50"
                  >
                    <span className="font-semibold text-zinc-100">
                      {p.nombre_plato}
                    </span>
                    <span className="text-emerald-400">
                      {p.calorias} kcal · {p.proteina_gramos}g prot +
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
            <h2 className="flex items-center gap-2 text-base font-bold text-zinc-50">
              <Sparkles className="h-4 w-4 text-emerald-400" />
              Snacks de Alta Saciedad (Trabajo en PC)
            </h2>
            <div className="mt-3 grid gap-2">
              {data.snacks_alta_saciedad.map((snack) => (
                <button
                  key={snack.id}
                  type="button"
                  onClick={() => void usarPlantillaOsnack(snack, false)}
                  className="flex min-h-[52px] flex-col rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-left transition hover:border-emerald-500/50"
                >
                  <div className="flex w-full items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-zinc-100">
                      {snack.nombre}
                    </span>
                    <span className="shrink-0 font-semibold text-emerald-400">
                      {snack.calorias} kcal · {snack.proteina_gramos}g
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-zinc-400">
                    {snack.porcion} — {snack.nota_pc}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Comidas de hoy */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
        <h2 className="text-base font-bold text-zinc-50">
          Comidas registradas hoy ({data.comidas.length})
        </h2>
        {data.comidas.length === 0 ? (
          <p className="mt-2 text-sm text-zinc-400">
            Aun no has registrado comidas hoy.
          </p>
        ) : (
          <div className="mt-3 divide-y divide-zinc-800">
            {data.comidas.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between gap-3 py-3"
              >
                <div>
                  <p className="text-sm font-medium text-zinc-100">
                    {c.nombre_plato}
                  </p>
                  <p className="text-xs text-zinc-400">
                    {c.calorias} kcal · {c.proteina_gramos} g proteina · Saciedad{" "}
                    {c.indice_saciedad}/5
                    {c.es_comida_libre ? " · Comida libre" : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void eliminarComida(c.id)}
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-rose-400 hover:bg-rose-500/15"
                  aria-label="Eliminar comida"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
