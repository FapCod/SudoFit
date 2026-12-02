"use client";

export interface AlarmaProgramada {
  id: string;
  etiqueta: string;
  hora_alarma: string;
  dias_semana: number[];
  sonido_activo: boolean;
  activa: boolean;
}

/**
 * Reproduce un tono suave sintetizado con Web Audio API (sin archivos ni APIs externas).
 */
export function reproducirTonoAlarmaSuave(): void {
  if (typeof window === "undefined") return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const notas = [523.25, 659.25, 783.99]; // Do5 - Mi5 - Sol5
    notas.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const inicio = ctx.currentTime + idx * 0.18;

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, inicio);

      gain.gain.setValueAtTime(0.001, inicio);
      gain.gain.exponentialRampToValueAtTime(0.18, inicio + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, inicio + 0.35);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(inicio);
      osc.stop(inicio + 0.36);
    });
  } catch {
    // El navegador puede requerir interaccion previa del usuario para AudioContext
  }
}

export async function registrarServiceWorkerSudoFit(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
    return null;
  }
  try {
    return await navigator.serviceWorker.register("/sw.js", { scope: "/" });
  } catch {
    return null;
  }
}

export async function dispararNotificacionAlarma(
  alarma: Pick<AlarmaProgramada, "id" | "etiqueta" | "sonido_activo">,
): Promise<void> {
  if (alarma.sonido_activo) {
    reproducirTonoAlarmaSuave();
  }

  if (typeof Notification === "undefined" || Notification.permission !== "granted") {
    return;
  }

  const titulo = "SudoFit — Pausa Activa";
  const opciones: NotificationOptions = {
    body: alarma.etiqueta || "Hora de pararte 5 min y tomar agua",
    icon: "/favicon.ico",
    tag: `sudofit-alarma-${alarma.id}`,
    requireInteraction: true,
    data: {
      alarmaId: alarma.id,
      acciones: ["+250 ml agua", "Pausa completada", "Posponer 10 min"],
    },
  };

  const reg = await registrarServiceWorkerSudoFit();
  if (reg?.active) {
    reg.active.postMessage({
      type: "SHOW_ALARM_NOTIFICATION",
      title: titulo,
      options: opciones,
    });
    return;
  }

  new Notification(titulo, opciones);
}

/**
 * Evalua si una alarma debe dispararse en el minuto actual (1=Lunes ... 7=Domingo).
 */
export function alarmaCorrespondeAHora(
  alarma: AlarmaProgramada,
  fecha: Date,
): boolean {
  if (!alarma.activa) return false;

  // JS getDay(): 0=Dom..6=Sab -> ISO 1=Lun..7=Dom
  const diaIso = fecha.getDay() === 0 ? 7 : fecha.getDay();
  if (!alarma.dias_semana.includes(diaIso)) return false;

  const hh = String(fecha.getHours()).padStart(2, "0");
  const mm = String(fecha.getMinutes()).padStart(2, "0");
  return alarma.hora_alarma.slice(0, 5) === `${hh}:${mm}`;
}
