"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Bell,
  Dumbbell,
  LayoutDashboard,
  LogOut,
  SlidersHorizontal,
  Utensils,
  Wifi,
  WifiOff,
} from "lucide-react";
import type { ReactNode } from "react";
import { usePwaRuntime } from "@/components/PwaRuntimeProvider";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Inicio", icon: LayoutDashboard },
  { href: "/entrenar", label: "Entrenar", icon: Dumbbell },
  { href: "/nutricion", label: "Nutricion", icon: Utensils },
  { href: "/progreso", label: "Progreso", icon: Activity },
  { href: "/alarmas", label: "Alarmas", icon: Bell },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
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

  return (
    <div className="flex min-h-screen flex-col bg-zinc-950 text-zinc-100 md:flex-row">
      {/* Sidebar Desktop */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-zinc-800/80 bg-zinc-900/50 p-5 md:flex">
        <div className="space-y-6">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500 font-bold text-zinc-950">
              SF
            </div>
            <div>
              <p className="text-lg font-bold leading-none text-zinc-50">
                SudoFit
              </p>
              <p className="text-xs text-zinc-400">Recomposicion en casa</p>
            </div>
          </Link>

          <nav className="space-y-1.5" aria-label="Navegacion principal">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition ${
                    active
                      ? "bg-emerald-500/15 text-emerald-400"
                      : "text-zinc-400 hover:bg-zinc-800/70 hover:text-zinc-100"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/onboarding"
              className={`flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition ${
                pathname === "/onboarding"
                  ? "bg-emerald-500/15 text-emerald-400"
                  : "text-zinc-400 hover:bg-zinc-800/70 hover:text-zinc-100"
              }`}
            >
              <SlidersHorizontal className="h-5 w-5" />
              Perfil y Equipo
            </Link>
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
      <div className="flex flex-1 flex-col pb-24 md:pb-8">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-zinc-800/80 bg-zinc-950/90 px-4 py-3 backdrop-blur-md md:px-8">
          <div className="flex items-center gap-2 md:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500 text-sm font-bold text-zinc-950">
              SF
            </div>
            <span className="font-bold text-zinc-50">SudoFit</span>
          </div>

          <div className="ml-auto flex items-center gap-2.5">
            {escritorioActivo && (
              <Link
                href="/alarmas"
                className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 font-mono text-xs text-emerald-300 md:hidden"
              >
                PC {formatTimer(escritorioSegundosRestantes)}
              </Link>
            )}

            {colaPendiente > 0 && (
              <button
                type="button"
                onClick={() => void sincronizarAhora()}
                className="min-h-[36px] rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 text-xs font-medium text-amber-300"
              >
                Sincronizar ({colaPendiente})
              </button>
            )}

            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                isOnline
                  ? "bg-emerald-500/10 text-emerald-400"
                  : "bg-amber-500/15 text-amber-300"
              }`}
            >
              {isOnline ? (
                <>
                  <Wifi className="h-3.5 w-3.5" />
                  En linea
                </>
              ) : (
                <>
                  <WifiOff className="h-3.5 w-3.5" />
                  Offline (IndexedDB)
                </>
              )}
            </span>

            <Link
              href="/onboarding"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-zinc-800 text-zinc-300 hover:bg-zinc-900 md:hidden"
              aria-label="Perfil y equipo"
            >
              <SlidersHorizontal className="h-5 w-5" />
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-zinc-800 text-zinc-300 hover:bg-zinc-900 md:hidden"
              aria-label="Cerrar sesion"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:px-8">
          {children}
        </main>
      </div>

      {/* Bottom Mobile Nav (>= 44px touch targets) */}
      <nav
        aria-label="Navegacion movil"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-zinc-800 bg-zinc-950/95 px-1 py-1.5 backdrop-blur-md md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-medium transition ${
                active ? "text-emerald-400" : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
