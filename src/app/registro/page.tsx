"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Lock, Mail } from "lucide-react";
import {
  guardarPreferenciaEmail,
  leerRecordarActivo,
  solicitarGuardadoNavegador,
  subscribePreferenciaAuth,
} from "@/lib/auth/credenciales-cliente";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function RegistroPage() {
  const router = useRouter();
  const recordarGuardado = useSyncExternalStore(
    subscribePreferenciaAuth,
    leerRecordarActivo,
    () => true,
  );
  const [recordarEditado, setRecordarEditado] = useState<boolean | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [requiereConfirmacion, setRequiereConfirmacion] = useState(false);

  const recordar = recordarEditado ?? recordarGuardado;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (password !== confirmar) {
      setErrorMsg("Las contrasenas no coinciden.");
      return;
    }

    setCargando(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const emailLimpio = email.trim();
      const { data, error } = await supabase.auth.signUp({
        email: emailLimpio,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/api/auth/callback?next=/onboarding`,
        },
      });

      if (error) {
        setErrorMsg("No se pudo crear la cuenta. Verifica tu correo y clave.");
        return;
      }

      guardarPreferenciaEmail(emailLimpio, recordar);
      if (recordar) {
        await solicitarGuardadoNavegador(emailLimpio, password);
      }

      if (data.session) {
        router.push("/onboarding");
        router.refresh();
      } else {
        setRequiereConfirmacion(true);
      }
    } catch {
      setErrorMsg("Ocurrio un error registrando tu cuenta.");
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
              <h1 className="text-xl font-bold text-zinc-50">Crear cuenta</h1>
              <p className="text-sm text-zinc-400">
                Configura tu perfil biometrico en menos de 2 minutos
              </p>
            </div>
          </div>

          {requiereConfirmacion ? (
            <div className="space-y-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-sm text-emerald-200">
              <div className="flex items-center gap-2 font-semibold text-emerald-300">
                <CheckCircle2 className="h-5 w-5" />
                Revisa tu bandeja de entrada
              </div>
              <p>
                Enviamos un enlace de verificacion a{" "}
                <span className="font-semibold">{email}</span>. Al confirmarlo
                te llevaremos directo a tu configuracion inicial.
              </p>
              <Link
                href="/login"
                className="inline-flex min-h-[44px] items-center font-semibold text-emerald-400 hover:underline"
              >
                Volver a iniciar sesion
              </Link>
            </div>
          ) : (
            <form method="post" onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="reg-email"
                  className="mb-1.5 block text-sm font-medium text-zinc-300"
                >
                  Correo electronico
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <input
                    id="reg-email"
                    name="email"
                    type="email"
                    required
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="tu@correo.com"
                    className="min-h-[46px] w-full rounded-xl border border-zinc-700 bg-zinc-950 pr-4 pl-10 text-sm text-zinc-100 outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="reg-password"
                  className="mb-1.5 block text-sm font-medium text-zinc-300"
                >
                  Contrasena
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <input
                    id="reg-password"
                    name="password"
                    type={mostrarPassword ? "text" : "password"}
                    required
                    minLength={6}
                    autoComplete="new-password"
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

              <div>
                <label
                  htmlFor="reg-confirm"
                  className="mb-1.5 block text-sm font-medium text-zinc-300"
                >
                  Confirmar contrasena
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <input
                    id="reg-confirm"
                    name="confirm-password"
                    type={mostrarPassword ? "text" : "password"}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={confirmar}
                    onChange={(e) => setConfirmar(e.target.value)}
                    placeholder="Repite tu contrasena"
                    className="min-h-[46px] w-full rounded-xl border border-zinc-700 bg-zinc-950 pr-4 pl-10 text-sm text-zinc-100 outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <label
                htmlFor="reg-remember"
                className="flex cursor-pointer items-center gap-2.5 text-xs text-zinc-300 select-none"
              >
                <input
                  id="reg-remember"
                  type="checkbox"
                  checked={recordar}
                  onChange={(e) => setRecordarEditado(e.target.checked)}
                  className="h-4 w-4 rounded border-zinc-600 bg-zinc-950 accent-emerald-500"
                />
                <span>Recordar usuario y guardar acceso en el navegador</span>
              </label>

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
                {cargando ? "Creando cuenta..." : "Crear cuenta y continuar"}
              </button>
            </form>
          )}

          <p className="mt-6 text-center text-sm text-zinc-400">
            ¿Ya tienes cuenta?{" "}
            <Link
              href="/login"
              className="font-semibold text-emerald-400 hover:underline"
            >
              Inicia sesion
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
