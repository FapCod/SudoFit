import Image from "next/image";
import Link from "next/link";
import {
  Activity,
  Bell,
  Dumbbell,
  Droplets,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

const FEATURES = [
  {
    icon: Dumbbell,
    title: "Entrenamiento Adaptativo en Casa",
    desc: "Se adapta desde cero equipo o una silla hasta barra de dominadas, mancuernas regulables y barras con sustitucion biomecanica automatica.",
  },
  {
    icon: Sparkles,
    title: "Calculadora Dinamica de Discos",
    desc: "Configura tus discos una sola vez y calcula al instante la carga exacta por lado para mancuerna o barra armada.",
  },
  {
    icon: Droplets,
    title: "Saciedad e Hidratacion Flexible",
    desc: "Control de ansiedad frente a la PC, indice de saciedad 1-5, plantillas en 1 clic e hidratacion por vasos (250 ml) o botellas (2.5L / 3L).",
  },
  {
    icon: Activity,
    title: "TDEE Adaptativo cada 14 Dias",
    desc: "Evalua promedios moviles semanales y adherencia para proponer ajustes de -100 kcal o +1,500 pasos con 1 clic.",
  },
  {
    icon: Bell,
    title: "Alarmas Internas PWA",
    desc: "Recordatorios de pausas activas programables dentro de la app con Service Worker, Web Notifications y tono en navegador.",
  },
  {
    icon: ShieldCheck,
    title: "Progreso Privado y Seguro",
    desc: "Row Level Security en Supabase, URLs firmadas temporales para tus fotos y difuminador local de rostro antes de subir.",
  },
];

export default function HomePage() {
  return (
    <div className="flex flex-1 flex-col bg-zinc-950 text-zinc-100">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-4 py-4 sm:px-6 sm:py-5">
        <div className="flex shrink-0 items-center gap-2">
          <Image
            src="/logo-sudofit.webp"
            alt="Logo SudoFit"
            width={40}
            height={40}
            className="h-9 w-9 rounded-xl object-cover sm:h-10 sm:w-10"
            priority
          />
          <span className="text-base font-bold tracking-tight sm:text-lg">
            SudoFit
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <Link
            href="/login"
            className="flex min-h-[42px] items-center whitespace-nowrap rounded-xl border border-zinc-800 px-3 text-xs font-medium text-zinc-200 transition hover:bg-zinc-900 sm:min-h-[44px] sm:px-4 sm:text-sm"
          >
            Iniciar sesion
          </Link>
          <Link
            href="/registro"
            className="flex min-h-[42px] items-center whitespace-nowrap rounded-xl bg-emerald-500 px-3 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400 sm:min-h-[44px] sm:px-4 sm:text-sm"
          >
            Crear cuenta
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 py-10">
        <div className="max-w-3xl space-y-5">
          <span className="inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-medium text-emerald-400">
            PWA Mobile-First · Dark Mode · Offline-Ready
          </span>
          <h1 className="text-4xl font-bold tracking-tight text-zinc-50 sm:text-5xl">
            Combate el sedentarismo remoto y guia tu recomposicion corporal
            desde casa.
          </h1>
          <p className="text-base leading-relaxed text-zinc-400 sm:text-lg">
            Planificacion calorica y proteica automatica, rutinas inteligentes
            para el equipo que realmente tienes, calculadora de discos y pausas
            activas sin depender de aplicaciones externas.
          </p>
          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            <Link
              href="/registro"
              className="flex min-h-[48px] items-center justify-center rounded-xl bg-emerald-500 px-6 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
            >
              Comenzar evaluacion inicial
            </Link>
            <Link
              href="/dashboard"
              className="flex min-h-[48px] items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 px-6 text-sm font-medium text-zinc-200 transition hover:bg-zinc-800"
            >
              Ir a mi panel
            </Link>
          </div>
        </div>

        <section className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <article
                key={feat.title}
                className="rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-5"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-base font-semibold text-zinc-100">
                  {feat.title}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">
                  {feat.desc}
                </p>
              </article>
            );
          })}
        </section>
      </main>
    </div>
  );
}
