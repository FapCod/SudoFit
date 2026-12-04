"use client";

import { useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Bell,
  ClipboardList,
  Dumbbell,
  LayoutDashboard,
  LogOut,
  Plus,
  Scale,
  User,
  Utensils,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { usePwaRuntime } from "@/components/PwaRuntimeProvider";
import { reproducirClickSuave } from "@/lib/alarmas/motor-alarmas-pwa";

const NAV_DESKTOP = [
  { href: "/dashboard", label: "Inicio", icon: LayoutDashboard },
  { href: "/entrenar", label: "Rutina y Entreno", icon: Dumbbell },
  { href: "/nutricion", label: "Nutricion", icon: Utensils },
  { href: "/progreso", label: "Progreso", icon: Activity },
  { href: "/alarmas", label: "Alarmas", icon: Bell },
  { href: "/perfil", label: "Perfil", icon: User },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [modalRapidoAbierto, setModalRapidoAbierto] = useState(false);
  const [tourHighlight, setTourHighlight] = useState<string | null>(null);

  useEffect(() => {
    const handler = (ev: Event) => {
      const custom = ev as CustomEvent<string | null>;
      setTourHighlight(custom.detail ?? null);
    };
    window.addEventListener("sudofit-tour-highlight", handler);
    return () => {
      window.removeEventListener("sudofit-tour-highlight", handler);
    };
  }, []);

  const {
    isOnline,
    colaPendiente,
    sincronizarAhora,
    escritorioActivo,
    escritorioSegundosRestantes,
  } = usePwaRuntime();

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
    router.push("/login");
    router.refresh();
  };

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  if (pathname === "/onboarding" || pathname.startsWith("/onboarding/")) {
    return (
      <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-zinc-950 text-zinc-100">
        {children}
      </div>
    );
  }

  const esActivo = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  const notificarIrARutina = () => {
    if (typeof window === "undefined") return;
    try {
      window.sessionStorage.setItem("sudofit:force_rutina_tab", "1");
    } catch {
      // Ignorar
    }
    window.dispatchEvent(new CustomEvent("sudofit-reset-rutina-tab"));
  };

  return (
    <div className="flex min-h-screen w-full max-w-full flex-col overflow-x-hidden bg-zinc-950 text-zinc-100 md:flex-row">
      {/* Sidebar Desktop */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-zinc-800/80 bg-zinc-900/50 p-5 md:flex">
        <div className="space-y-6">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <Image
              src="/logo-sudofit.webp"
              alt="Logo SudoFit"
              width={40}
              height={40}
              className="h-10 w-10 rounded-xl object-cover"
            />
            <div>
              <p className="text-lg font-bold leading-none text-zinc-50">
                SudoFit
              </p>
              <p className="text-xs text-zinc-400">Hipertrofia y nutricion</p>
            </div>
          </Link>

          <nav className="space-y-1.5" aria-label="Navegacion principal">
            {NAV_DESKTOP.map((item) => {
              const Icon = item.icon;
              const active = esActivo(item.href);
              const resaltadoTour =
                (tourHighlight === "nav_tabs" &&
                  ["/entrenar", "/progreso", "/perfil"].includes(item.href)) ||
                (tourHighlight === "quick_add" &&
                  ["/nutricion", "/progreso", "/alarmas"].includes(item.href));
              const notificarIrARutina = () => {
    if (typeof window === "undefined") return;
    try {
      window.sessionStorage.setItem("sudofit:force_rutina_tab", "1");
    } catch {
      // Ignorar
    }
    window.dispatchEvent(new CustomEvent("sudofit-reset-rutina-tab"));
  };

  return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => {
                    if (tourHighlight) reproducirClickSuave();
                    if (item.href === "/entrenar") notificarIrARutina();
                  }}
                  className={`flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition ${
                    resaltadoTour
                      ? "animate-pulse bg-emerald-500/20 text-emerald-300 ring-2 ring-emerald-400"
                      : active
                        ? "bg-emerald-500/15 text-emerald-400"
                        : "text-zinc-400 hover:bg-zinc-800/70 hover:text-zinc-100"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 border-t border-zinc-800 pt-4">
          {escritorioActivo && (
            <Link
              href="/alarmas"
              className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300"
            >
              <span>Temporizador PC</span>
              <span className="font-mono font-semibold">
                {formatTimer(escritorioSegundosRestantes)}
              </span>
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 text-sm font-medium text-zinc-400 transition hover:bg-rose-500/10 hover:text-rose-300"
          >
            <LogOut className="h-5 w-5" />
            Cerrar sesion
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 max-w-full flex-1 flex-col overflow-x-hidden pb-28 md:pb-8">
        <header className="sticky top-0 z-30 flex w-full items-center justify-between gap-2 border-b border-zinc-800/80 bg-zinc-950/90 px-3 py-2.5 backdrop-blur-md sm:px-4 sm:py-3 md:px-8">
          <Link href="/dashboard" className="flex shrink-0 items-center gap-2 md:hidden">
            <Image
              src="/logo-sudofit.webp"
              alt="Logo SudoFit"
              width={36}
              height={36}
              className="h-9 w-9 rounded-lg object-cover"
            />
            <span className="text-sm font-bold text-zinc-50 sm:text-base">
              SudoFit
            </span>
          </Link>

          <div className="ml-auto flex min-w-0 items-center gap-1.5 sm:gap-2.5">
            {escritorioActivo && (
              <Link
                href="/alarmas"
                className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 font-mono text-[11px] text-emerald-300 md:hidden"
              >
                PC {formatTimer(escritorioSegundosRestantes)}
              </Link>
            )}

            {colaPendiente > 0 && (
              <button
                type="button"
                onClick={() => void sincronizarAhora()}
                className="min-h-[36px] rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 text-xs font-medium text-amber-300"
              >
                Sync ({colaPendiente})
              </button>
            )}

            <span
              className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium sm:px-3 sm:text-xs ${
                isOnline
                  ? "bg-emerald-500/10 text-emerald-400"
                  : "bg-amber-500/15 text-amber-300"
              }`}
            >
              {isOnline ? (
                <>
                  <Wifi className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">En linea</span>
                </>
              ) : (
                <>
                  <WifiOff className="h-3.5 w-3.5" />
                  <span>Offline</span>
                </>
              )}
            </span>

            <Link
              href="/alarmas"
              className="flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl border border-zinc-800 text-zinc-300 hover:bg-zinc-900 md:hidden"
              aria-label="Alarmas"
            >
              <Bell className="h-4 w-4" />
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 px-4 py-5 md:px-8">
          {children}
        </main>
      </div>

      {/* Modal "+" Cargar Rapido en Movil */}
      {modalRapidoAbierto && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/80 p-4 backdrop-blur-sm md:items-center"
          role="dialog"
          aria-modal="true"
          aria-label="Cargar algo rapido"
        >
          <div className="w-full max-w-md rounded-3xl border border-zinc-800 bg-zinc-900 p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold tracking-wider text-emerald-400 uppercase">
                  Acceso rapido
                </p>
                <h2 className="text-lg font-black text-zinc-50">
                  Cargar algo rapido
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalRapidoAbierto(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-zinc-700 text-zinc-400 hover:text-zinc-100"
                aria-label="Cerrar menu rapido"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              <Link
                href="/nutricion"
                onClick={() => setModalRapidoAbierto(false)}
                className="flex items-center gap-3 rounded-2xl border border-zinc-800 bg-zinc-950/70 p-3.5 transition hover:border-emerald-500/50"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
                  <Utensils className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-bold text-zinc-100">
                    Comidas e hidratacion
                  </p>
                  <p className="text-xs text-zinc-400">
                    Anota kcal, proteina y vasos de agua de hoy
                  </p>
                </div>
              </Link>

              <Link
                href="/progreso?tab=cuerpo"
                onClick={() => setModalRapidoAbierto(false)}
                className="flex items-center gap-3 rounded-2xl border border-zinc-800 bg-zinc-950/70 p-3.5 transition hover:border-emerald-500/50"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                  <Scale className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-bold text-zinc-100">
                    Peso corporal y cintura
                  </p>
                  <p className="text-xs text-zinc-400">
                    Registra medicion de hoy para tu tendencia
                  </p>
                </div>
              </Link>

              <Link
                href="/entrenar"
                onClick={() => {
                  notificarIrARutina();
                  setModalRapidoAbierto(false);
                }}
                className="flex items-center gap-3 rounded-2xl border border-zinc-800 bg-zinc-950/70 p-3.5 transition hover:border-emerald-500/50"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                  <Dumbbell className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-bold text-zinc-100">
                    Ir a mi rutina / entrenar
                  </p>
                  <p className="text-xs text-zinc-400">
                    Edita ejercicios o inicia tu sesion guiada
                  </p>
                </div>
              </Link>

              <Link
                href="/alarmas"
                onClick={() => setModalRapidoAbierto(false)}
                className="flex items-center gap-3 rounded-2xl border border-zinc-800 bg-zinc-950/70 p-3.5 transition hover:border-emerald-500/50"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-800 text-zinc-200">
                  <Bell className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-bold text-zinc-100">
                    Alarmas y pausas activas
                  </p>
                  <p className="text-xs text-zinc-400">
                    Programa recordatorios y tono de descanso
                  </p>
                </div>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Mobile Nav (Hoy | Rutina | + | Progreso | Perfil) */}
      <nav
        aria-label="Navegacion movil"
        className="fixed inset-x-0 bottom-0 z-40 grid w-full max-w-[100vw] grid-cols-5 items-center border-t border-zinc-800 bg-zinc-950/95 px-1 py-1.5 backdrop-blur-md md:hidden"
      >
        <Link
          href="/dashboard"
          className={`flex min-h-[48px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 text-[11px] font-medium transition ${
            esActivo("/dashboard")
              ? "text-emerald-400"
              : "text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <LayoutDashboard className="h-5 w-5 shrink-0" />
          <span className="max-w-full truncate">Hoy</span>
        </Link>

        <Link
          href="/entrenar"
          onClick={() => {
            if (tourHighlight) reproducirClickSuave();
            notificarIrARutina();
          }}
          className={`flex min-h-[48px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 text-[11px] font-medium transition ${
            tourHighlight === "nav_tabs"
              ? "animate-pulse bg-emerald-500/20 text-emerald-300 ring-2 ring-emerald-400"
              : esActivo("/entrenar")
                ? "text-emerald-400"
                : "text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <ClipboardList className="h-5 w-5 shrink-0" />
          <span className="max-w-full truncate">Rutina</span>
        </Link>

        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={() => {
              if (tourHighlight) reproducirClickSuave();
              setModalRapidoAbierto(true);
            }}
            aria-label="Cargar algo rapido"
            className={`flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500 text-zinc-950 shadow-lg shadow-emerald-500/25 transition hover:bg-emerald-400 active:scale-95 ${
              tourHighlight === "quick_add"
                ? "scale-110 animate-pulse ring-4 ring-emerald-300 ring-offset-2 ring-offset-zinc-950"
                : ""
            }`}
          >
            <Plus className="h-6 w-6" />
          </button>
        </div>

        <Link
          href="/progreso"
          onClick={() => {
            if (tourHighlight) reproducirClickSuave();
          }}
          className={`flex min-h-[48px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 text-[11px] font-medium transition ${
            tourHighlight === "nav_tabs"
              ? "animate-pulse bg-emerald-500/20 text-emerald-300 ring-2 ring-emerald-400"
              : esActivo("/progreso")
                ? "text-emerald-400"
                : "text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <Activity className="h-5 w-5 shrink-0" />
          <span className="max-w-full truncate">Progreso</span>
        </Link>

        <Link
          href="/perfil"
          onClick={() => {
            if (tourHighlight) reproducirClickSuave();
          }}
          className={`flex min-h-[48px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 text-[11px] font-medium transition ${
            tourHighlight === "nav_tabs"
              ? "animate-pulse bg-emerald-500/20 text-emerald-300 ring-2 ring-emerald-400"
              : esActivo("/perfil")
                ? "text-emerald-400"
                : "text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <User className="h-5 w-5 shrink-0" />
          <span className="max-w-full truncate">Perfil</span>
        </Link>
      </nav>
    </div>
  );
}
