"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setCargando(true);

    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setErrorMsg("Correo o contrasena incorrectos. Verifica tus datos.");
        return;
      }

      const perfilRes = await fetch("/api/private/perfil", {
        credentials: "include",
      });
      if (perfilRes.ok) {
        const perfilJson = (await perfilRes.json()) as {
          onboarding_requerido?: boolean;
        };
        router.push(
          perfilJson.onboarding_requerido ? "/onboarding" : "/dashboard",
        );
      } else {
        router.push("/dashboard");
      }
      router.refresh();
    } catch {
      setErrorMsg("No se pudo iniciar sesion. Intenta nuevamente.");
    } finally {
      setCargando(false);
    }
  };

  return (
    <main className="flex flex-1 items-center justify-center bg-zinc-950 px-4 py-10">
      <div className="w-full max-w-md space-y-4">
        <Link
          href="/"
          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/60 px-3.5 text-xs font-semibold text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-900 hover:text-zinc-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Volver al inicio
        </Link>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6 sm:p-8">
          <div className="mb-6 flex items-center gap-3">
            <Link
              href="/"
              aria-label="Ir al inicio"
              className="shrink-0 rounded-xl transition hover:opacity-85"
            >
              <Image
                src="/logo-sudofit.webp"
                alt="Logo SudoFit"
                width={44}
                height={44}
                className="h-11 w-11 rounded-xl object-cover"
              />
            </Link>
            <div>
              <h1 className="text-xl font-bold text-zinc-50">Iniciar sesion</h1>
              <p className="text-sm text-zinc-400">
                Accede a tu plan de recomposicion corporal
              </p>
            </div>
          </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-sm font-medium text-zinc-300"
            >
              Correo electronico
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu@correo.com"
                className="min-h-[46px] w-full rounded-xl border border-zinc-700 bg-zinc-950 pr-4 pl-10 text-sm text-zinc-100 outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-sm font-medium text-zinc-300"
            >
              Contrasena
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                id="password"
                type={mostrarPassword ? "text" : "password"}
                required
                minLength={6}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimo 6 caracteres"
                className="min-h-[46px] w-full rounded-xl border border-zinc-700 bg-zinc-950 pr-12 pl-10 text-sm text-zinc-100 outline-none focus:border-emerald-500"
              />
              <button
                type="button"
                onClick={() => setMostrarPassword((v) => !v)}
                className="absolute top-1/2 right-1 flex min-h-[40px] min-w-[40px] -translate-y-1/2 items-center justify-center rounded-lg text-zinc-400 hover:text-zinc-200"
                aria-label="Mostrar u ocultar contrasena"
              >
                {mostrarPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {errorMsg && (
            <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={cargando}
            className="flex min-h-[48px] w-full items-center justify-center rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-60"
          >
            {cargando ? "Verificando sesion..." : "Entrar a SudoFit"}
          </button>
        </form>

          <p className="mt-6 text-center text-sm text-zinc-400">
            ¿Aun no tienes cuenta?{" "}
            <Link
              href="/registro"
              className="font-semibold text-emerald-400 hover:underline"
            >
              Registrate gratis
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
