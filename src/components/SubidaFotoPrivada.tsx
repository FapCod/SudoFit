"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ChangeEvent,
  type MouseEvent,
} from "react";
import { Eraser, Lock, ShieldAlert, Upload, X } from "lucide-react";
import { AVISO_SEGURIDAD_FOTOS } from "@/lib/domain/catalogos-estaticos";

export type VistaFoto = "frente" | "perfil" | "espalda";

export interface SubidaFotoPrivadaHandle {
  seleccionarVista: (
    vista: VistaFoto,
    metricaObjetivoId?: string | null,
  ) => void;
}

interface Props {
  metricaId: string | null;
  onSubidaExitosa: () => void;
}

interface MarcaRostro {
  x: number;
  y: number;
  radio: number;
  modo: "circulo" | "difuminado";
}

export const SubidaFotoPrivada = forwardRef<SubidaFotoPrivadaHandle, Props>(
  function SubidaFotoPrivada({ metricaId, onSubidaExitosa }, ref) {
    const [avisoAceptado, setAvisoAceptado] = useState(false);
    const [avisoResaltado, setAvisoResaltado] = useState(false);
    const [vista, setVista] = useState<VistaFoto>("frente");
    const [metricaObjetivo, setMetricaObjetivo] = useState<string | null>(null);
    const [modoCobertura, setModoCobertura] = useState<
      "circulo" | "difuminado"
    >("circulo");
    const [radioCobertura, setRadioCobertura] = useState(44);
    const [imagenCargada, setImagenCargada] = useState<HTMLImageElement | null>(
      null,
    );
    const [marcas, setMarcas] = useState<MarcaRostro[]>([]);
    const [subiendo, setSubiendo] = useState(false);
    const [estadoMsg, setEstadoMsg] = useState<string | null>(null);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const avisoBoxRef = useRef<HTMLDivElement | null>(null);
    const sectionRef = useRef<HTMLElement | null>(null);

    const metricaActivaId = metricaObjetivo ?? metricaId;

    useImperativeHandle(
      ref,
      () => ({
        seleccionarVista(
          nuevaVista: VistaFoto,
          metricaObjetivoId?: string | null,
        ) {
          setErrorMsg(null);
          setEstadoMsg(null);
          setVista(nuevaVista);
          if (metricaObjetivoId) {
            setMetricaObjetivo(metricaObjetivoId);
          } else {
            setMetricaObjetivo(null);
          }

          const idFinal = metricaObjetivoId ?? metricaId;
          if (!avisoAceptado) {
            setAvisoResaltado(true);
            setErrorMsg(
              `Para subir la foto (${nuevaVista}), primero confirma el aviso obligatorio de privacidad y seguridad.`,
            );
            avisoBoxRef.current?.scrollIntoView({
              behavior: "smooth",
              block: "center",
            });
            return;
          }

          if (!idFinal) {
            setErrorMsg(
              "Registra primero un peso corporal arriba para habilitar la subida.",
            );
            sectionRef.current?.scrollIntoView({
              behavior: "smooth",
              block: "center",
            });
            return;
          }

          fileInputRef.current?.click();
        },
      }),
      [avisoAceptado, metricaId],
    );

  const redibujarCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !imagenCargada) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const maxAncho = 720;
    const escala = Math.min(1, maxAncho / imagenCargada.width);
    canvas.width = Math.round(imagenCargada.width * escala);
    canvas.height = Math.round(imagenCargada.height * escala);

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(imagenCargada, 0, 0, canvas.width, canvas.height);

    for (const m of marcas) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.radio, 0, Math.PI * 2);
      ctx.clip();

      if (m.modo === "circulo") {
        ctx.fillStyle = "#18181b";
        ctx.fillRect(m.x - m.radio, m.y - m.radio, m.radio * 2, m.radio * 2);
      } else {
        // Pixelado local irreversible en el canvas exportado
        const block = 10;
        const startX = Math.max(0, Math.floor(m.x - m.radio));
        const startY = Math.max(0, Math.floor(m.y - m.radio));
        const size = Math.ceil(m.radio * 2);
        const imgData = ctx.getImageData(startX, startY, size, size);
        for (let py = 0; py < size; py += block) {
          for (let px = 0; px < size; px += block) {
            const idx = (py * size + px) * 4;
            ctx.fillStyle = `rgb(${imgData.data[idx]}, ${imgData.data[idx + 1]}, ${imgData.data[idx + 2]})`;
            ctx.fillRect(startX + px, startY + py, block, block);
          }
        }
      }
      ctx.restore();
    }
  }, [imagenCargada, marcas]);

  useEffect(() => {
    redibujarCanvas();
  }, [redibujarCanvas]);

  const handleArchivo = (e: ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    setEstadoMsg(null);
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => {
        setImagenCargada(img);
        setMarcas([]);
        sectionRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleClickCanvas = (e: MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    setMarcas((prev) => [
      ...prev,
      { x, y, radio: radioCobertura, modo: modoCobertura },
    ]);
  };

  const subirFotoPrivada = async () => {
    if (!metricaActivaId) {
      setErrorMsg("Primero registra tu peso de hoy para asociar la foto.");
      return;
    }
    if (!avisoAceptado) {
      setAvisoResaltado(true);
      setErrorMsg("Debes aceptar el aviso obligatorio de seguridad primero.");
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas || !imagenCargada) {
      setErrorMsg("Selecciona una imagen primero.");
      return;
    }

    setSubiendo(true);
    setErrorMsg(null);
    setEstadoMsg(null);

    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/webp", 0.85),
      );
      if (!blob) {
        throw new Error("No se pudo procesar la imagen localmente.");
      }

      // 1. Solicitar Signed Upload URL validando aviso_seguridad_aceptado=true
      const signRes = await fetch("/api/private/progreso/fotos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          metrica_id: metricaActivaId,
          vista,
          mime_type: "image/webp",
          tamano_bytes: blob.size,
          aviso_seguridad_aceptado: true,
        }),
      });
      const signJson = await signRes.json();
      if (!signRes.ok) {
        throw new Error(
          signJson.error || "No se pudo autorizar la subida privada.",
        );
      }

      // 2. Subir archivo binario directo al bucket privado de Supabase Storage
      const uploadRes = await fetch(signJson.signed_upload_url, {
        method: "PUT",
        headers: { "Content-Type": "image/webp" },
        body: blob,
      });

      if (!uploadRes.ok) {
        throw new Error("Error subiendo la imagen al bucket privado.");
      }

      // 3. Confirmar vinculacion de ruta privada en metricas_corporales
      const confirmRes = await fetch("/api/private/progreso/fotos", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          metrica_id: metricaActivaId,
          vista,
          ruta_storage: signJson.ruta_storage,
          aviso_seguridad_aceptado: true,
        }),
      });

      if (!confirmRes.ok) {
        throw new Error("No se pudo confirmar la foto en tu registro.");
      }

      setEstadoMsg(`Foto privada (${vista}) subida de forma segura.`);
      setImagenCargada(null);
      setMarcas([]);
      setMetricaObjetivo(null);
      onSubidaExitosa();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Error subiendo foto privada.",
      );
    } finally {
      setSubiendo(false);
    }
  };

  return (
    <section
      ref={sectionRef}
      className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5"
    >
      <div className="flex items-center gap-2 text-emerald-400">
        <Lock className="h-5 w-5" />
        <h2 className="text-base font-bold text-zinc-50">
          Evidencia Fotografica Privada (Bucket Cifrado / URLs Firmadas)
        </h2>
      </div>

      {/* Cuadro obligatorio de privacidad y seguridad (RF-07.3) */}
      <div
        ref={avisoBoxRef}
        className={`rounded-xl border p-4 text-sm text-amber-100 transition ${
          avisoResaltado && !avisoAceptado
            ? "border-amber-400 bg-amber-500/20 ring-2 ring-amber-400/60"
            : "border-amber-500/40 bg-amber-500/10"
        }`}
      >
        <p className="flex items-center gap-2 font-bold text-amber-300">
          <ShieldAlert className="h-5 w-5" />
          {AVISO_SEGURIDAD_FOTOS.titulo}
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-amber-100/90 sm:text-sm">
          {AVISO_SEGURIDAD_FOTOS.reglas.map((regla) => (
            <li key={regla}>{regla}</li>
          ))}
        </ul>
        <p className="mt-2 text-[11px] text-amber-200/80">
          {AVISO_SEGURIDAD_FOTOS.almacenamiento}
        </p>

        <label className="mt-3 flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-lg bg-zinc-950/60 px-3 py-2 text-xs font-semibold text-zinc-100">
          <input
            type="checkbox"
            checked={avisoAceptado}
            onChange={(e) => {
              const checked = e.target.checked;
              setAvisoAceptado(checked);
              if (checked) {
                setAvisoResaltado(false);
                setErrorMsg(null);
              }
            }}
            className="h-5 w-5 accent-emerald-500"
          />
          Confirmo que la foto cumple estas normas (sin desnudos, sin ninos ni
          terceros) para habilitar el selector de archivos.
        </label>
      </div>

      {/* Selector de vista y archivo (deshabilitado hasta aceptar aviso) */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs text-zinc-400">
            Angulo de la foto
          </label>
          <select
            value={vista}
            onChange={(e) => setVista(e.target.value as VistaFoto)}
            className="min-h-[46px] w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-sm text-zinc-100"
          >
            <option value="frente">Frente</option>
            <option value="perfil">Perfil</option>
            <option value="espalda">Espalda</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs text-zinc-400">
            Seleccionar imagen (requiere aceptar aviso)
          </label>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={!avisoAceptado || !metricaActivaId}
            onChange={handleArchivo}
            className="min-h-[46px] w-full cursor-pointer rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-xs text-zinc-300 disabled:cursor-not-allowed disabled:opacity-40"
          />
          {!metricaActivaId && (
            <p className="mt-1 text-[11px] text-amber-300">
              Registra primero un peso corporal arriba para habilitar la subida.
            </p>
          )}
        </div>
      </div>

      {/* Herramienta en cliente para tapar o difuminar el rostro antes de subir */}
      {imagenCargada && (
        <div className="space-y-3 rounded-xl border border-zinc-700 bg-zinc-950 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-emerald-400">
              Toca o haz clic sobre tu rostro en la imagen para cubrirlo antes
              de subir:
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setModoCobertura("circulo")}
                className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold ${
                  modoCobertura === "circulo"
                    ? "bg-emerald-500 text-zinc-950"
                    : "bg-zinc-800 text-zinc-300"
                }`}
              >
                Circulo solido
              </button>
              <button
                type="button"
                onClick={() => setModoCobertura("difuminado")}
                className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold ${
                  modoCobertura === "difuminado"
                    ? "bg-emerald-500 text-zinc-950"
                    : "bg-zinc-800 text-zinc-300"
                }`}
              >
                Difuminado pixelado
              </button>
              <button
                type="button"
                onClick={() => setMarcas([])}
                className="flex min-h-[36px] items-center gap-1 rounded-lg border border-zinc-700 px-3 text-xs text-zinc-300"
              >
                <Eraser className="h-3.5 w-3.5" />
                Limpiar
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs text-zinc-400">
            <span>Tamano del cobertor: {radioCobertura}px</span>
            <input
              type="range"
              min={20}
              max={110}
              value={radioCobertura}
              onChange={(e) => setRadioCobertura(Number(e.target.value))}
              className="accent-emerald-500"
            />
          </div>

          <div className="flex justify-center overflow-hidden rounded-xl border border-zinc-800 bg-black">
            <canvas
              ref={canvasRef}
              onClick={handleClickCanvas}
              className="max-h-[420px] max-w-full cursor-crosshair object-contain"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void subirFotoPrivada()}
              disabled={subiendo}
              className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-60"
            >
              <Upload className="h-4 w-4" />
              {subiendo
                ? "Subiendo al bucket privado..."
                : `Subir foto (${vista}) cifrada`}
            </button>
            <button
              type="button"
              onClick={() => {
                setImagenCargada(null);
                setMarcas([]);
                setMetricaObjetivo(null);
              }}
              disabled={subiendo}
              className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-zinc-700 px-3.5 text-xs font-semibold text-zinc-300 hover:bg-zinc-800"
            >
              <X className="h-4 w-4" />
              Cancelar
            </button>
          </div>
        </div>
      )}

      {estadoMsg && (
        <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-300">
          {estadoMsg}
        </p>
      )}
      {errorMsg && (
        <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-300">
          {errorMsg}
        </p>
      )}
    </section>
  );
});
