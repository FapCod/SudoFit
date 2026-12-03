"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Mail } from "lucide-react";
import {
  leerEmailRecordado,
  subscribePreferenciaAuth,
} from "@/lib/auth/credenciales-cliente";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function RecuperarContrasenaPage() {
  const emailGuardado = useSyncExternalStore(
    subscribePreferenciaAuth,
    leerEmailRecordado,
    () => "",
  );
  const [emailEditado, setEmailEditado] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const email = emailEditado ?? emailGuardado;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setCargando(true);

    try {
      const supabase = createSupabaseBrowserClient();
      const emailLimpio = email.trim();
      const { error } = await supabase.auth.resetPasswordForEmail(emailLimpio, {
        redirectTo: `${window.location.origin}/api/auth/callback?next=/actualizar-contrasena`,
      });

      if (error) {
        setErrorMsg(
          "No se pudo enviar el correo de recuperacion. Verifica tu correo o intenta en unos minutos.",
        );
        return;
      }

      setEnviado(true);
    } catch {
      setErrorMsg("Ocurrio un error al solicitar el cambio de contrasena.");
    } finally {
      setCargando(false);
    }
  };

  return (
    <main className="flex flex-1 items-center justify-center bg-zinc-950 px-4 py-10">
      <div className="w-full max-w-md space-y-4">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/60 px-3.5 text-xs font-semibold text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-900 hover:text-zinc-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Volver al inicio
          </Link>
          <Link
            href="/login"
            className="inline-flex min-h-[40px] items-center px-2 text-xs font-semibold text-emerald-400 hover:underline"
          >
            Ir a iniciar sesion
          </Link>
        </div>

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
              <h1 className="text-xl font-bold text-zinc-50">
                Recuperar contrasena
              </h1>
              <p className="text-sm text-zinc-400">
                Te enviaremos un enlace seguro para crear una nueva clave
              </p>
            </div>
          </div>

          {enviado ? (
            <div className="space-y-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-sm text-emerald-200">
              <div className="flex items-center gap-2 font-semibold text-emerald-300">
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                Correo de recuperacion enviado
              </div>
              <p>
                Si existe una cuenta asociada a{" "}
                <span className="font-semibold text-emerald-100">{email}</span>,
                recibiras un enlace en tu bandeja de entrada o carpeta de spam
                para restablecer tu contrasena.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Link
                  href="/login"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-emerald-500 px-4 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400"
                >
                  Volver a iniciar sesion
                </Link>
                <button
                  type="button"
                  onClick={() => setEnviado(false)}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-emerald-500/40 px-4 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/15"
                >
                  Enviar a otro correo
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="rec-email"
                  className="mb-1.5 block text-sm font-medium text-zinc-300"
                >
                  Correo electronico registrado
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <input
                    id="rec-email"
                    name="email"
                    type="email"
                    required
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmailEditado(e.target.value)}
                    placeholder="tu@correo.com"
                    className="min-h-[46px] w-full rounded-xl border border-zinc-700 bg-zinc-950 pr-4 pl-10 text-sm text-zinc-100 outline-none focus:border-emerald-500"
                  />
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
                {cargando ? "Enviando enlace..." : "Enviar enlace de recuperacion"}
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
