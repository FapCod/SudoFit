"use client";

import { useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
} from "lucide-react";
import {
  guardarPreferenciaEmail,
  solicitarGuardadoNavegador,
} from "@/lib/auth/credenciales-cliente";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type EstadoSesion = "cargando" | "listo" | "invalido";

export default function ActualizarContrasenaPage() {
  const router = useRouter();
  const [estadoSesion, setEstadoSesion] = useState<EstadoSesion>("cargando");
  const [userEmail, setUserEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [actualizada, setActualizada] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    let activo = true;

    const verificarSesion = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!activo) return;
      if (user) {
        setUserEmail(user.email ?? "");
        setEstadoSesion("listo");
      } else {
        setEstadoSesion("invalido");
      }
    };

    void verificarSesion();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!activo) return;
      if (
        (event === "PASSWORD_RECOVERY" ||
          event === "SIGNED_IN" ||
          event === "TOKEN_REFRESHED") &&
        session?.user
      ) {
        setUserEmail(session.user.email ?? "");
        setEstadoSesion("listo");
      }
    });

    return () => {
      activo = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (password.length < 6) {
      setErrorMsg("La nueva contrasena debe tener al menos 6 caracteres.");
      return;
    }

    if (password !== confirmar) {
      setErrorMsg("Las contrasenas no coinciden.");
      return;
    }

    setCargando(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.updateUser({ password });

      if (error) {
        setErrorMsg(
          "No se pudo actualizar tu contrasena. Solicita un nuevo enlace si el actual expiro.",
        );
        return;
      }

      if (userEmail) {
        guardarPreferenciaEmail(userEmail, true);
        await solicitarGuardadoNavegador(userEmail, password);
      }

      setActualizada(true);
    } catch {
      setErrorMsg("Ocurrio un error al guardar tu nueva contrasena.");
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
              <h1 className="text-xl font-bold text-zinc-50">
                Nueva contrasena
              </h1>
              <p className="text-sm text-zinc-400">
                Define tu nueva clave de acceso a SudoFit
              </p>
            </div>
          </div>

          {estadoSesion === "cargando" ? (
            <div className="space-y-3 py-4">
              <div className="h-11 animate-pulse rounded-xl bg-zinc-800" />
              <div className="h-11 animate-pulse rounded-xl bg-zinc-800" />
              <div className="h-12 animate-pulse rounded-xl bg-zinc-800" />
            </div>
          ) : estadoSesion === "invalido" ? (
            <div className="space-y-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 text-sm text-amber-200">
              <div className="flex items-center gap-2 font-semibold text-amber-300">
                <AlertTriangle className="h-5 w-5 shrink-0" />
                Enlace expirado o invalido
              </div>
              <p>
                Para cambiar tu contrasena necesitas abrir el enlace reciente
                desde tu correo electronico.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Link
                  href="/recuperar-contrasena"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-emerald-500 px-4 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400"
                >
                  Solicitar nuevo enlace
                </Link>
                <Link
                  href="/login"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-zinc-700 px-4 text-xs font-semibold text-zinc-200 transition hover:bg-zinc-800"
                >
                  Ir a iniciar sesion
                </Link>
              </div>
            </div>
          ) : actualizada ? (
            <div className="space-y-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-sm text-emerald-200">
              <div className="flex items-center gap-2 font-semibold text-emerald-300">
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                Contrasena actualizada
              </div>
              <p>
                Tu nueva contrasena se guardo correctamente. Ya puedes continuar
                en tu panel de entrenamiento.
              </p>
              <button
                type="button"
                onClick={() => {
                  router.push("/dashboard");
                  router.refresh();
                }}
                className="flex min-h-[46px] w-full items-center justify-center rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
              >
                Ir a mi panel
              </button>
            </div>
          ) : (
            <form method="post" onSubmit={handleSubmit} className="space-y-4">
              {userEmail && (
                <input
                  type="email"
                  name="email"
                  autoComplete="username"
                  value={userEmail}
                  readOnly
                  tabIndex={-1}
                  aria-hidden="true"
                  className="sr-only"
                />
              )}

              <div>
                <label
                  htmlFor="upd-password"
                  className="mb-1.5 block text-sm font-medium text-zinc-300"
                >
                  Nueva contrasena
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <input
                    id="upd-password"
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
                  htmlFor="upd-confirm"
                  className="mb-1.5 block text-sm font-medium text-zinc-300"
                >
                  Confirmar nueva contrasena
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <input
                    id="upd-confirm"
                    name="confirm-password"
                    type={mostrarPassword ? "text" : "password"}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={confirmar}
                    onChange={(e) => setConfirmar(e.target.value)}
                    placeholder="Repite tu nueva contrasena"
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
                {cargando ? "Guardando clave..." : "Guardar nueva contrasena"}
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
