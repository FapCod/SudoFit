export default function HomePage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center p-8 text-center">
      <div className="max-w-xl space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-8">
        <span className="inline-block rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-400">
          Fase 1 · Backend y Seguridad Activos
        </span>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-50">
          SudoFit PWA
        </h1>
        <p className="text-sm leading-relaxed text-zinc-400">
          Arquitectura backend, esquemas SQL/RLS, motor adaptativo de rutinas,
          calculadora de discos, evaluador TDEE, cache IndexedDB y endpoints
          protegidos listos para la fase de interfaz de usuario.
        </p>
        <div className="pt-2">
          <a
            href="/api/health"
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
          >
            Verificar estado del backend (/api/health)
          </a>
        </div>
      </div>
    </main>
  );
}
