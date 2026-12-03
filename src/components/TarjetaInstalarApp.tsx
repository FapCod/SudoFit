"use client";

import { useState } from "react";
import { CheckCircle2, Download, MoreVertical, Smartphone } from "lucide-react";
import { usePwaRuntime } from "@/components/PwaRuntimeProvider";

export function TarjetaInstalarApp({ compacto = false }: { compacto?: boolean }) {
  const { puedeInstalarPwa, esAppInstalada, instalarAppPwa } = usePwaRuntime();
  const [instalando, setInstalando] = useState(false);

  const handleInstalar = async () => {
    setInstalando(true);
    try {
      await instalarAppPwa();
    } finally {
      setInstalando(false);
    }
  };

  if (esAppInstalada) {
    return (
      <div
        className={`flex items-center gap-3 text-xs text-emerald-300 ${
          compacto
            ? "px-4 py-4"
            : "rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm"
        }`}
      >
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
        <span className="font-semibold">
          SudoFit ya está instalada como aplicación en tu dispositivo.
        </span>
      </div>
    );
  }

  return (
    <div
      className={`space-y-3 ${
        compacto
          ? "px-4 py-4 text-xs"
          : "rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 text-sm"
      } text-zinc-300`}
    >
      <div className="flex items-start gap-3">
        <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
        <div className="space-y-1.5">
          <p className="font-bold text-zinc-100">
            Instalar SudoFit en tu celular o PC
          </p>
          <p className="leading-relaxed text-zinc-400">
            En el menú del navegador (los tres puntos{" "}
            <MoreVertical className="inline h-3.5 w-3.5 align-text-bottom text-zinc-200" />{" "}
            arriba a la derecha), busca la opción{" "}
            <strong className="text-zinc-100">
              Instalar y crear acceso directo
            </strong>
            , <strong className="text-zinc-100">Instalar app</strong> o{" "}
            <strong className="text-zinc-100">
              Agregar a la pantalla principal
            </strong>{" "}
            (según tu navegador).
          </p>
          <p className="text-[11px] text-zinc-500">
            En iPhone / Safari: toca{" "}
            <strong className="text-zinc-300">Compartir</strong> y elige{" "}
            <strong className="text-zinc-300">Agregar a inicio</strong>.
          </p>
        </div>
      </div>

      {puedeInstalarPwa && (
        <button
          type="button"
          disabled={instalando}
          onClick={() => void handleInstalar()}
          className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 text-xs font-black text-zinc-950 uppercase transition hover:bg-emerald-400 disabled:opacity-60"
        >
          <Download className="h-4 w-4" />
          {instalando ? "Abriendo instalador..." : "Instalar SudoFit ahora"}
        </button>
      )}
    </div>
  );
}
