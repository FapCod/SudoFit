"use client";

export type TipoSonidoAlarma =
  | "campana_suave"
  | "bambu_zen"
  | "pulso_digital"
  | "acorde_matinal"
  | "energia_fit"
  | "alerta_clasica";

export interface DefinicionSonidoAlarma {
  id: TipoSonidoAlarma;
  nombre: string;
  descripcion: string;
}

export const CATALOGO_SONIDOS_ALARMA: DefinicionSonidoAlarma[] = [
  {
    id: "campana_suave",
    nombre: "Campana Suave",
    descripcion: "Tono armonico relajado de 3 notas (Do-Mi-Sol).",
  },
  {
    id: "bambu_zen",
    nombre: "Bambu Zen",
    descripcion: "Golpes calidos suaves tipo marimba para oficina.",
  },
  {
    id: "pulso_digital",
    nombre: "Pulso Digital",
    descripcion: "Doble pulso limpio estilo reloj inteligente.",
  },
  {
    id: "acorde_matinal",
    nombre: "Acorde Matinal",
    descripcion: "Arpegio brillante ascendente de 4 notas.",
  },
  {
    id: "energia_fit",
    nombre: "Energia Fit",
    descripcion: "Secuencia ritmica energica ideal para series y descansos.",
  },
  {
    id: "alerta_clasica",
    nombre: "Alerta Clasica",
    descripcion: "Timbre nitido de 3 repeticiones para no pasarla por alto.",
  },
];

export interface AlarmaProgramada {
  id: string;
  etiqueta: string;
  hora_alarma: string;
  dias_semana: number[];
  sonido_activo: boolean;
  activa: boolean;
}

export interface PreferenciasSonido {
  predeterminado: TipoSonidoAlarma;
  descanso_entrenamiento: TipoSonidoAlarma;
  por_alarma: Record<string, TipoSonidoAlarma>;
}

const SOUND_PREFS_KEY = "sudofit_alarm_sound_prefs_v1";
const SOUND_PREFS_EVENT = "sudofit-sound-prefs-changed";

export const PREFS_SONIDO_DEFAULT: PreferenciasSonido = {
  predeterminado: "campana_suave",
  descanso_entrenamiento: "energia_fit",
  por_alarma: {},
};

let cachedRawSoundPrefs: string | null | undefined = undefined;
let cachedParsedSoundPrefs: PreferenciasSonido = PREFS_SONIDO_DEFAULT;

export function obtenerPreferenciasSonido(): PreferenciasSonido {
  if (typeof window === "undefined") return PREFS_SONIDO_DEFAULT;
  try {
    const raw = localStorage.getItem(SOUND_PREFS_KEY);
    if (raw === cachedRawSoundPrefs) {
      return cachedParsedSoundPrefs;
    }
    cachedRawSoundPrefs = raw;
    if (!raw) {
      cachedParsedSoundPrefs = PREFS_SONIDO_DEFAULT;
      return cachedParsedSoundPrefs;
    }
    const parsed = JSON.parse(raw) as Partial<PreferenciasSonido>;
    cachedParsedSoundPrefs = {
      predeterminado: parsed.predeterminado ?? PREFS_SONIDO_DEFAULT.predeterminado,
      descanso_entrenamiento:
        parsed.descanso_entrenamiento ??
        PREFS_SONIDO_DEFAULT.descanso_entrenamiento,
      por_alarma: parsed.por_alarma ?? {},
    };
    return cachedParsedSoundPrefs;
  } catch {
    return PREFS_SONIDO_DEFAULT;
  }
}

export function suscribirPreferenciasSonido(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(SOUND_PREFS_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(SOUND_PREFS_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export function guardarPreferenciasSonido(prefs: PreferenciasSonido): void {
  if (typeof window === "undefined") return;
  try {
    const serialized = JSON.stringify(prefs);
    localStorage.setItem(SOUND_PREFS_KEY, serialized);
    cachedRawSoundPrefs = serialized;
    cachedParsedSoundPrefs = prefs;
    window.dispatchEvent(new Event(SOUND_PREFS_EVENT));
  } catch {
    // localStorage no disponible
  }
}

export function obtenerSonidoParaAlarma(alarmaId: string): TipoSonidoAlarma {
  const prefs = obtenerPreferenciasSonido();
  return prefs.por_alarma[alarmaId] ?? prefs.predeterminado;
}

interface PasoNota {
  freq: number;
  inicio: number;
  duracion: number;
  tipo: OscillatorType;
  volumen: number;
}

const PATRONES_AUDIO: Record<TipoSonidoAlarma, PasoNota[]> = {
  campana_suave: [
    { freq: 523.25, inicio: 0, duracion: 0.35, tipo: "sine", volumen: 0.18 },
    { freq: 659.25, inicio: 0.18, duracion: 0.35, tipo: "sine", volumen: 0.18 },
    { freq: 783.99, inicio: 0.36, duracion: 0.45, tipo: "sine", volumen: 0.2 },
  ],
  bambu_zen: [
    { freq: 392.0, inicio: 0, duracion: 0.22, tipo: "triangle", volumen: 0.22 },
    { freq: 493.88, inicio: 0.22, duracion: 0.22, tipo: "triangle", volumen: 0.2 },
    { freq: 587.33, inicio: 0.44, duracion: 0.32, tipo: "triangle", volumen: 0.18 },
  ],
  pulso_digital: [
    { freq: 880, inicio: 0, duracion: 0.12, tipo: "sine", volumen: 0.18 },
    { freq: 880, inicio: 0.18, duracion: 0.12, tipo: "sine", volumen: 0.18 },
    { freq: 1046.5, inicio: 0.4, duracion: 0.2, tipo: "sine", volumen: 0.2 },
  ],
  acorde_matinal: [
    { freq: 440, inicio: 0, duracion: 0.25, tipo: "sine", volumen: 0.16 },
    { freq: 554.37, inicio: 0.14, duracion: 0.25, tipo: "sine", volumen: 0.16 },
    { freq: 659.25, inicio: 0.28, duracion: 0.25, tipo: "sine", volumen: 0.18 },
    { freq: 880, inicio: 0.42, duracion: 0.45, tipo: "sine", volumen: 0.2 },
  ],
  energia_fit: [
    { freq: 587.33, inicio: 0, duracion: 0.14, tipo: "triangle", volumen: 0.22 },
    { freq: 739.99, inicio: 0.15, duracion: 0.14, tipo: "triangle", volumen: 0.22 },
    { freq: 880, inicio: 0.3, duracion: 0.16, tipo: "triangle", volumen: 0.24 },
    { freq: 1174.66, inicio: 0.48, duracion: 0.32, tipo: "sine", volumen: 0.24 },
  ],
  alerta_clasica: [
    { freq: 987.77, inicio: 0, duracion: 0.14, tipo: "square", volumen: 0.08 },
    { freq: 987.77, inicio: 0.22, duracion: 0.14, tipo: "square", volumen: 0.08 },
    { freq: 987.77, inicio: 0.44, duracion: 0.2, tipo: "square", volumen: 0.09 },
  ],
};

let sharedAudioCtx: AudioContext | null = null;

function obtenerAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === "suspended") {
    void sharedAudioCtx.resume().catch(() => null);
  }
  return sharedAudioCtx;
}

/**
 * Desbloquea el AudioContext ante un clic del usuario para permitir alertas futuras.
 */
export function desbloquearAudioAlarma(): void {
  const ctx = obtenerAudioContext();
  if (!ctx) return;
  try {
    if (ctx.state === "suspended") {
      void ctx.resume().catch(() => null);
    }
  } catch {
    // Ignorar si navegador bloquea
  }
}

/**
 * Hace vibrar el dispositivo movil (si el navegador soporta Vibration API).
 */
export function vibrarDispositivoAlarma(
  patron: number[] = [320, 120, 320, 120, 480],
): void {
  if (typeof navigator === "undefined" || !("vibrate" in navigator)) return;
  try {
    navigator.vibrate(patron);
  } catch {
    // Ignorar si navegador restringe vibracion
  }
}

/**
 * Reproduce un tic suave de reloj cada segundo mientras corre un cronometro.
 */
export function reproducirTicReloj(acento = false): void {
  const ctx = obtenerAudioContext();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t0 = ctx.currentTime;
    const duracion = acento ? 0.055 : 0.032;

    osc.type = acento ? "triangle" : "sine";
    osc.frequency.setValueAtTime(acento ? 1480 : 1120, t0);

    gain.gain.setValueAtTime(0.001, t0);
    gain.gain.exponentialRampToValueAtTime(acento ? 0.08 : 0.045, t0 + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duracion);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duracion + 0.01);
  } catch {
    // El navegador puede requerir interaccion previa
  }
}

/**
 * Reproduce un sonido breve tipo pop/clic al interactuar con el tutorial o botones clave.
 */
export function reproducirClickSuave(): void {
  const ctx = obtenerAudioContext();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t0 = ctx.currentTime;

    osc.type = "sine";
    osc.frequency.setValueAtTime(640, t0);
    osc.frequency.exponentialRampToValueAtTime(980, t0 + 0.035);

    gain.gain.setValueAtTime(0.001, t0);
    gain.gain.exponentialRampToValueAtTime(0.07, t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.045);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.05);
  } catch {
    // El navegador puede requerir interaccion previa
  }
}

/**
 * Reproduce cualquiera de los 6 sonidos sintetizados con Web Audio API
 * aprovechando el maximo volumen seguro del dispositivo con compresor anticlip.
 */
export function reproducirSonidoAlarma(
  tipo: TipoSonidoAlarma = "campana_suave",
): void {
  const ctx = obtenerAudioContext();
  if (!ctx) return;

  const patron = PATRONES_AUDIO[tipo] ?? PATRONES_AUDIO.campana_suave;

  try {
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-12, ctx.currentTime);
    compressor.knee.setValueAtTime(18, ctx.currentTime);
    compressor.ratio.setValueAtTime(6, ctx.currentTime);
    compressor.attack.setValueAtTime(0.003, ctx.currentTime);
    compressor.release.setValueAtTime(0.15, ctx.currentTime);

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.98, ctx.currentTime);

    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);

    // Amplificador seguro (de 0.08..0.24 originales a ~0.75..0.95 real) + armonico de presencia
    for (const nota of patron) {
      const t0 = ctx.currentTime + nota.inicio;
      const dur = nota.duracion + 0.08;
      const amplitudPrincipal = Math.min(0.95, Math.max(0.65, nota.volumen * 3.8));

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = nota.tipo === "sine" ? "triangle" : nota.tipo;
      osc.frequency.setValueAtTime(nota.freq, t0);

      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.exponentialRampToValueAtTime(amplitudPrincipal, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);

      osc.connect(gain);
      gain.connect(compressor);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);

      // Segundo armonico una octava arriba para destacar mejor en parlantes de laptop
      const oscArm = ctx.createOscillator();
      const gainArm = ctx.createGain();
      oscArm.type = "sine";
      oscArm.frequency.setValueAtTime(nota.freq * 2, t0);

      gainArm.gain.setValueAtTime(0.001, t0);
      gainArm.gain.exponentialRampToValueAtTime(amplitudPrincipal * 0.45, t0 + 0.02);
      gainArm.gain.exponentialRampToValueAtTime(0.001, t0 + dur * 0.85);

      oscArm.connect(gainArm);
      gainArm.connect(compressor);
      oscArm.start(t0);
      oscArm.stop(t0 + dur + 0.02);
    }
  } catch {
    // El navegador puede requerir interaccion previa del usuario para AudioContext
  }
}

export function reproducirTonoAlarmaSuave(): void {
  const prefs = obtenerPreferenciasSonido();
  reproducirSonidoAlarma(prefs.predeterminado);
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
  alarma: Pick<AlarmaProgramada, "id" | "etiqueta" | "sonido_activo"> & {
    tipo_sonido?: TipoSonidoAlarma;
  },
): Promise<void> {
  if (alarma.sonido_activo) {
    const tono = alarma.tipo_sonido ?? obtenerSonidoParaAlarma(alarma.id);
    reproducirSonidoAlarma(tono);
  }
  vibrarDispositivoAlarma();

  if (
    typeof Notification === "undefined" ||
    Notification.permission !== "granted"
  ) {
    return;
  }

  const titulo = "SudoFit — Pausa Activa";
  const opciones: NotificationOptions & {
    vibrate?: number[];
    renotify?: boolean;
  } = {
    body: alarma.etiqueta || "Hora de levantarte 5 min y tomar agua",
    icon: "/icon-192.png",
    tag: `sudofit-alarma-${alarma.id}`,
    requireInteraction: true,
    renotify: true,
    vibrate: [320, 120, 320, 120, 480],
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
