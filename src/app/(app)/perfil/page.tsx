"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Bell,
  Calendar,
  Check,
  ChevronRight,
  Copy,
  Dumbbell,
  Heart,
  LogOut,
  Mail,
  MessageCircle,
  Ruler,
  ShieldCheck,
  Smartphone,
  Target,
  Utensils,
  Volume2,
} from "lucide-react";
import { CATALOGO_EQUIPAMIENTO_UI } from "@/lib/domain/catalogos-onboarding";
import { usePwaRuntime } from "@/components/PwaRuntimeProvider";
import type { Database } from "@/types/database";

type PerfilRow = Database["public"]["Tables"]["perfiles_usuario"]["Row"];
type SubTabPerfil = "datos" | "gimnasio" | "app";

const YAPE_NUMERO = "964972584";

const LABEL_OBJETIVO: Record<string, string> = {
  ganar_musculo: "Ganar musculo",
  recomposicion: "Bajar grasa sin perder musculo",
  ganar_fuerza: "Ganar fuerza",
};

const LABEL_EXPERIENCIA: Record<string, string> = {
  principiante: "Principiante",
  intermedio: "Intermedio",
  avanzado: "Avanzado",
};

export default function PerfilPage() {
  const router = useRouter();
  const { isOnline, colaPendiente, sincronizarAhora } = usePwaRuntime();
  const [cargando, setCargando] = useState(true);
  const [perfil, setPerfil] = useState<PerfilRow | null>(null);
  const [tab, setTab] = useState<SubTabPerfil>("datos");
  const [yapeCopiado, setYapeCopiado] = useState(false);

  // Encuesta de feedback en App y respaldo
  const [satisfaccion, setSatisfaccion] = useState<
    "me_costo" | "bien" | "me_encanto"
  >("bien");
  const [mensajeFeedback, setMensajeFeedback] = useState("");
  const [enviandoFeedback, setEnviandoFeedback] = useState(false);
  const [feedbackEnviado, setFeedbackEnviado] = useState<{
    correoEnviado: boolean;
    whatsappUrl: string;
    mailtoUrl: string;
  } | null>(null);

  useEffect(() => {
    let activo = true;
    fetch("/api/private/perfil", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!activo) return;
        if (json?.onboarding_requerido) {
          router.replace("/onboarding");
          return;
        }
        setPerfil(json?.perfil ?? null);
      })
      .finally(() => {
        if (activo) setCargando(false);
      });
    return () => {
      activo = false;
    };
  }, [router]);

  const copiarYape = async () => {
    try {
      await navigator.clipboard.writeText(YAPE_NUMERO);
      setYapeCopiado(true);
      window.setTimeout(() => setYapeCopiado(false), 2200);
    } catch {
      // Silenciar si el navegador bloquea clipboard
    }
  };

  const cambiarUnidadCargas = async (unidad: "kg" | "lb") => {
    if (!perfil) return;
    setPerfil({ ...perfil, unidad_cargas_gym: unidad });
    await fetch("/api/private/perfil", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ unidad_cargas_gym: unidad }),
    }).catch(() => null);
  };

  const enviarFeedback = async () => {
    setEnviandoFeedback(true);
    const nivelLabel =
      satisfaccion === "me_costo"
        ? "Me costó"
        : satisfaccion === "bien"
          ? "Bien"
          : "Me encantó";
    const texto = `Hola, soy ${perfil?.nombre_completo ?? "Atleta SudoFit"}. Mi experiencia con SudoFit fue: "${nivelLabel}". Comentario: ${mensajeFeedback.trim() || "(sin comentario adicional)"}`;
    const fallbackWhatsapp = `https://wa.me/51964972584?text=${encodeURIComponent(texto)}`;
    const fallbackMailto = `mailto:frankpininwork@gmail.com?subject=${encodeURIComponent(`[SudoFit Feedback] ${nivelLabel}`)}&body=${encodeURIComponent(texto)}`;

    try {
      const res = await fetch("/api/private/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          nivel: satisfaccion,
          comentario: mensajeFeedback.trim(),
        }),
      });
      const json = res.ok ? await res.json().catch(() => null) : null;

      setFeedbackEnviado({
        correoEnviado: Boolean(json?.correo_enviado),
        whatsappUrl: json?.whatsapp_url || fallbackWhatsapp,
        mailtoUrl: json?.mailto_url || fallbackMailto,
      });
      setMensajeFeedback("");
    } catch {
      setFeedbackEnviado({
        correoEnviado: false,
        whatsappUrl: fallbackWhatsapp,
        mailtoUrl: fallbackMailto,
      });
    } finally {
      setEnviandoFeedback(false);
    }
  };

  const cerrarSesion = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
    router.push("/login");
    router.refresh();
  };

  if (cargando) {
    return (
      <div className="space-y-4">
        <div className="h-28 animate-pulse rounded-3xl bg-zinc-900" />
        <div className="h-64 animate-pulse rounded-3xl bg-zinc-900" />
      </div>
    );
  }

  if (!perfil) {
    return (
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6 text-center text-sm text-zinc-400">
        Completa tu configuracion inicial para ver tu perfil.{" "}
        <Link href="/onboarding" className="text-emerald-400 underline">
          Ir al onboarding
        </Link>
      </div>
    );
  }

  const inicial = (perfil.nombre_completo || "S").trim().charAt(0).toUpperCase();
  const molestiasTexto =
    perfil.molestias_zonas && perfil.molestias_zonas.length > 0
      ? perfil.molestias_zonas.join(", ").replaceAll("_", " ")
      : "Ninguna";
  const enfasisTexto =
    perfil.musculos_prioritarios && perfil.musculos_prioritarios.length > 0
      ? perfil.musculos_prioritarios.join(", ")
      : "Todo el cuerpo";

  const itemsActivosNombres = (perfil.equipamiento_disponible ?? []).map(
    (id) => CATALOGO_EQUIPAMIENTO_UI.find((i) => i.id === id)?.titulo ?? id,
  );

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header>
        <p className="text-[11px] font-extrabold tracking-widest text-emerald-400 uppercase">
          Perfil
        </p>
        <h1 className="text-3xl font-black tracking-tight text-zinc-50 uppercase">
          Hola, {perfil.nombre_completo.split(" ")[0]}
        </h1>
      </header>

      {/* Tarjeta resumen corporal */}
      <div className="flex items-center justify-between gap-4 rounded-3xl border border-zinc-800 bg-zinc-900/75 p-5">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-2xl font-black text-zinc-950">
          {inicial}
        </div>
        <div className="grid flex-1 grid-cols-3 gap-2 text-center">
          <div>
            <p className="text-xl font-black text-zinc-50">{perfil.edad}</p>
            <p className="text-[11px] text-zinc-400">años</p>
          </div>
          <div>
            <p className="text-xl font-black text-zinc-50">
              {perfil.estatura_cm}
            </p>
            <p className="text-[11px] text-zinc-400">cm</p>
          </div>
          <div>
            <p className="text-xl font-black text-zinc-50">
              {Number(perfil.peso_actual_kg)}
            </p>
            <p className="text-[11px] text-zinc-400">kg</p>
          </div>
        </div>
      </div>

      {/* Switch de 3 sub-tabs */}
      <div className="grid grid-cols-3 rounded-full border border-zinc-800 bg-zinc-900 p-1">
        {(
          [
            { id: "datos", label: "Tus datos" },
            { id: "gimnasio", label: "Mi gimnasio" },
            { id: "app", label: "App y apoyo" },
          ] as Array<{ id: SubTabPerfil; label: string }>
        ).map((op) => (
          <button
            key={op.id}
            type="button"
            onClick={() => setTab(op.id)}
            className={`min-h-[40px] rounded-full px-2 text-xs font-bold transition ${
              tab === op.id
                ? "bg-emerald-500 text-zinc-950"
                : "text-zinc-300 hover:text-zinc-100"
            }`}
          >
            {op.label}
          </button>
        ))}
      </div>

      {tab === "datos" && (
        <div className="space-y-4">
          <div className="divide-y divide-zinc-800/80 rounded-3xl border border-zinc-800 bg-zinc-900/70">
            <Link
              href="/onboarding"
              className="flex items-center justify-between gap-3 px-4 py-4 transition hover:bg-zinc-800/40"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                  <Ruler className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-bold text-zinc-100">Tu cuerpo</p>
                  <p className="text-xs text-zinc-400">
                    {perfil.edad} años · {perfil.estatura_cm} cm ·{" "}
                    {Number(perfil.peso_actual_kg)} kg (objetivo{" "}
                    {Number(perfil.peso_objetivo_kg)} kg)
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-zinc-500" />
            </Link>

            <Link
              href="/onboarding"
              className="flex items-center justify-between gap-3 px-4 py-4 transition hover:bg-zinc-800/40"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                  <Calendar className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-bold text-zinc-100">Tu semana</p>
                  <p className="text-xs text-zinc-400">
                    {perfil.dias_entrenamiento_semana} días ·{" "}
                    {perfil.minutos_por_sesion ?? 45} min por sesión
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-zinc-500" />
            </Link>

            <Link
              href="/onboarding"
              className="flex items-center justify-between gap-3 px-4 py-4 transition hover:bg-zinc-800/40"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                  <Target className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-bold text-zinc-100">Tu entreno</p>
                  <p className="text-xs text-zinc-400">
                    {LABEL_OBJETIVO[
                      perfil.objetivo_entrenamiento ?? "recomposicion"
                    ] ?? "Recomposicion"}{" "}
                    ·{" "}
                    {LABEL_EXPERIENCIA[perfil.nivel_experiencia] ??
                      perfil.nivel_experiencia}
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-zinc-500" />
            </Link>

            <Link
              href="/onboarding"
              className="flex items-center justify-between gap-3 px-4 py-4 transition hover:bg-zinc-800/40"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                  <Dumbbell className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-bold text-zinc-100">Más énfasis</p>
                  <p className="text-xs capitalize text-zinc-400">
                    {enfasisTexto}
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-zinc-500" />
            </Link>

            <Link
              href="/onboarding"
              className="flex items-center justify-between gap-3 px-4 py-4 transition hover:bg-zinc-800/40"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
                  <AlertTriangle className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-bold text-zinc-100">Molestias</p>
                  <p className="text-xs capitalize text-zinc-400">
                    {molestiasTexto}
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-zinc-500" />
            </Link>

            <Link
              href="/nutricion"
              className="flex items-center justify-between gap-3 px-4 py-4 transition hover:bg-zinc-800/40"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                  <Utensils className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-bold text-zinc-100">Tu comida</p>
                  <p className="text-xs text-zinc-400">
                    {perfil.meta_calorias_diarias} kcal ·{" "}
                    {perfil.meta_proteina_gramos} g proteína ·{" "}
                    {perfil.meta_agua_ml} ml agua
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-zinc-500" />
            </Link>
          </div>

          <Link
            href="/onboarding"
            className="flex min-h-[48px] w-full items-center justify-center rounded-2xl border border-emerald-500/40 bg-emerald-500/10 text-sm font-bold text-emerald-300 transition hover:bg-emerald-500/20"
          >
            Reconfigurar plan completo en Wizard
          </Link>
        </div>
      )}

      {tab === "gimnasio" && (
        <div className="space-y-4">
          <div className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-zinc-400 uppercase">
                  Lugar principal
                </p>
                <p className="text-lg font-black capitalize text-zinc-50">
                  {perfil.lugar_entrenamiento ?? "Casa"}
                </p>
              </div>
              <Link
                href="/onboarding"
                className="rounded-xl border border-zinc-700 px-3 py-2 text-xs font-semibold text-zinc-200 hover:bg-zinc-800"
              >
                Cambiar equipo
              </Link>
            </div>

            <div className="space-y-2 border-t border-zinc-800 pt-4">
              <p className="text-xs font-bold text-zinc-300">
                Unidades al anotar pesas y máquinas
              </p>
              <div className="grid grid-cols-2 rounded-full border border-zinc-800 bg-zinc-950 p-1">
                {(["kg", "lb"] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => void cambiarUnidadCargas(u)}
                    className={`min-h-[38px] rounded-full text-xs font-bold uppercase transition ${
                      (perfil.unidad_cargas_gym ?? "kg") === u
                        ? "bg-emerald-500 text-zinc-950"
                        : "text-zinc-400 hover:text-zinc-100"
                    }`}
                  >
                    {u === "kg" ? "En kilos (kg)" : "En libras (lb)"}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 border-t border-zinc-800 pt-4">
              <p className="text-xs font-bold text-zinc-300">
                Equipamiento disponible ({itemsActivosNombres.length})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {itemsActivosNombres.map((nom) => (
                  <span
                    key={nom}
                    className="rounded-full border border-zinc-700 bg-zinc-950 px-3 py-1 text-xs text-zinc-200"
                  >
                    {nom}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <Link
            href="/entrenar"
            className="flex min-h-[48px] items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-900/70 px-4 text-sm font-bold text-zinc-100 transition hover:border-emerald-500/40"
          >
            <span>Abrir calculadora de discos y rutina</span>
            <ChevronRight className="h-4 w-4 text-zinc-400" />
          </Link>
        </div>
      )}

      {tab === "app" && (
        <div className="space-y-5">
          {/* Accesos App, Alarmas y Sincronizacion */}
          <div className="divide-y divide-zinc-800/80 rounded-3xl border border-zinc-800 bg-zinc-900/70">
            <Link
              href="/alarmas"
              className="flex items-center justify-between gap-3 px-4 py-4 transition hover:bg-zinc-800/40"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                  <Bell className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-bold text-zinc-100">
                    Alarmas y tonos de entrenamiento
                  </p>
                  <p className="text-xs text-zinc-400">
                    Pausas activas, descanso y temporizador de oficina
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-zinc-500" />
            </Link>

            <div className="flex items-center justify-between gap-3 px-4 py-4">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-zinc-800 text-emerald-400">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-bold text-zinc-100">
                    Respaldo en nube y estado offline
                  </p>
                  <p className="text-xs text-zinc-400">
                    {isOnline ? "Conectado a Supabase" : "Modo sin conexion"}{" "}
                    {colaPendiente > 0
                      ? `· ${colaPendiente} operaciones en cola`
                      : "· Todo sincronizado"}
                  </p>
                </div>
              </div>
              {colaPendiente > 0 && (
                <button
                  type="button"
                  onClick={() => void sincronizarAhora()}
                  className="rounded-xl bg-amber-500/20 px-3 py-1.5 text-xs font-bold text-amber-300"
                >
                  Sync
                </button>
              )}
            </div>

            <div className="flex items-center gap-3 px-4 py-4 text-xs text-zinc-400">
              <Smartphone className="h-4 w-4 shrink-0 text-zinc-500" />
              <span>
                Para instalar como app: abre el menú de tu navegador →{" "}
                <strong className="text-zinc-200">
                  Agregar a la pantalla principal
                </strong>
                .
              </span>
            </div>
          </div>

          {/* Feedback rapido */}
          <div className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Volume2 className="h-4 w-4 text-emerald-400" />
              <h2 className="text-sm font-black text-zinc-50 uppercase">
                Cuéntanos qué te parece SudoFit
              </h2>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "me_costo", label: "Me costó" },
                  { id: "bien", label: "Bien" },
                  { id: "me_encanto", label: "Me encantó" },
                ] as const
              ).map((op) => (
                <button
                  key={op.id}
                  type="button"
                  onClick={() => setSatisfaccion(op.id)}
                  className={`min-h-[40px] rounded-xl border text-xs font-bold transition ${
                    satisfaccion === op.id
                      ? "border-emerald-500 bg-emerald-500/15 text-emerald-300"
                      : "border-zinc-800 bg-zinc-950 text-zinc-400"
                  }`}
                >
                  {op.label}
                </button>
              ))}
            </div>

            <textarea
              rows={2}
              value={mensajeFeedback}
              onChange={(e) => setMensajeFeedback(e.target.value)}
              placeholder="Qué te gustó o qué mejorarías..."
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-xs text-zinc-100 outline-none focus:border-emerald-500"
            />

            {feedbackEnviado ? (
              <div className="space-y-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3.5">
                <p className="text-xs font-semibold text-emerald-300">
                  {feedbackEnviado.correoEnviado
                    ? "¡Gracias! Enviamos tu comentario a nuestro correo y lo guardamos en tu perfil."
                    : "¡Gracias! Guardamos tu comentario. Toca abajo para enviarlo directo por WhatsApp o correo:"}
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  <a
                    href={feedbackEnviado.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-emerald-500 px-3 text-xs font-black text-zinc-950 transition hover:bg-emerald-400"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Enviar por WhatsApp
                  </a>
                  <a
                    href={feedbackEnviado.mailtoUrl}
                    className="flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-xs font-bold text-zinc-100 transition hover:bg-zinc-800"
                  >
                    <Mail className="h-4 w-4" />
                    Enviar por correo
                  </a>
                </div>
                <button
                  type="button"
                  onClick={() => setFeedbackEnviado(null)}
                  className="text-[11px] font-semibold text-zinc-400 underline hover:text-zinc-200"
                >
                  Enviar otro comentario
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={enviandoFeedback}
                onClick={() => void enviarFeedback()}
                className="flex min-h-[44px] w-full items-center justify-center rounded-xl border border-zinc-700 bg-zinc-800 text-xs font-bold text-zinc-100 transition hover:bg-zinc-700 disabled:opacity-50"
              >
                {enviandoFeedback ? "Guardando..." : "Enviar comentario"}
              </button>
            )}
          </div>

          {/* Tarjeta exclusiva de apoyo por Yape */}
          <div className="rounded-3xl border border-emerald-500/30 bg-emerald-950/20 p-5 space-y-4">
            <div className="flex items-center gap-2 text-emerald-400">
              <Heart className="h-4 w-4 fill-emerald-400" />
              <h2 className="text-xs font-black tracking-wider uppercase">
                Apoya SudoFit
              </h2>
            </div>
            <p className="text-xs leading-relaxed text-zinc-300">
              Es gratis y lo va a seguir siendo. Si quieres ayudar a que siga
              creciendo, cualquier aporte suma.{" "}
              <strong className="text-zinc-100">Es totalmente opcional.</strong>
            </p>

            <div className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-950/90 px-4 py-3">
              <div>
                <p className="text-[10px] font-bold tracking-wider text-purple-300 uppercase">
                  Yape (Perú)
                </p>
                <p className="text-xl font-black tracking-wider text-zinc-50">
                  {YAPE_NUMERO}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void copiarYape()}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 text-xs font-bold text-zinc-100 transition hover:border-emerald-500/60"
              >
                {yapeCopiado ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    Copiado
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copiar
                  </>
                )}
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void cerrarSesion()}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 text-sm font-bold text-rose-300 transition hover:bg-rose-500/20"
          >
            <LogOut className="h-4 w-4" />
            Cerrar sesion
          </button>
        </div>
      )}
    </div>
  );
}
