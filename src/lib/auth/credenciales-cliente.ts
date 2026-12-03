"use client";

const STORAGE_EMAIL_KEY = "sudofit:remembered_email";
const STORAGE_REMEMBER_KEY = "sudofit:remember_enabled";
const PREF_EVENT = "sudofit-auth-pref-change";

interface BrowserPasswordCredentialCtor {
  new (data: {
    id: string;
    password: string;
    name?: string;
  }): Credential;
}

/**
 * Suscripcion estable para sincronizar preferencia de recordar usuario
 * entre pestañas y tras guardar desde formularios de auth.
 */
export function subscribePreferenciaAuth(callback: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  const onStorage = (event: StorageEvent) => {
    if (
      event.key === null ||
      event.key === STORAGE_EMAIL_KEY ||
      event.key === STORAGE_REMEMBER_KEY
    ) {
      callback();
    }
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(PREF_EVENT, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(PREF_EVENT, callback);
  };
}

export function leerEmailRecordado(): string {
  if (typeof window === "undefined") {
    return "";
  }
  try {
    const enabled = window.localStorage.getItem(STORAGE_REMEMBER_KEY);
    if (enabled === "0") {
      return "";
    }
    return window.localStorage.getItem(STORAGE_EMAIL_KEY) ?? "";
  } catch {
    return "";
  }
}

export function leerRecordarActivo(): boolean {
  if (typeof window === "undefined") {
    return true;
  }
  try {
    return window.localStorage.getItem(STORAGE_REMEMBER_KEY) !== "0";
  } catch {
    return true;
  }
}

/**
 * Guarda unicamente la preferencia de recordar y el correo electronico.
 * Nunca persiste contrasenas en localStorage por seguridad.
 */
export function guardarPreferenciaEmail(
  email: string,
  recordar: boolean,
): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_REMEMBER_KEY, recordar ? "1" : "0");
    if (recordar && email.trim()) {
      window.localStorage.setItem(STORAGE_EMAIL_KEY, email.trim());
    } else {
      window.localStorage.removeItem(STORAGE_EMAIL_KEY);
    }
    window.dispatchEvent(new Event(PREF_EVENT));
  } catch {
    // Ignorar errores de almacenamiento restringido (ej. modo incognito estricto).
  }
}

/**
 * Solicita al gestor de contrasenas nativo del navegador guardar o actualizar
 * el usuario y contrasena usando la Web Credential Management API cuando esta disponible.
 */
export async function solicitarGuardadoNavegador(
  email: string,
  password: string,
): Promise<void> {
  if (typeof window === "undefined") {
    return;
  }
  const emailLimpio = email.trim();
  if (!emailLimpio || !password) {
    return;
  }
  try {
    const win = window as Window & {
      PasswordCredential?: BrowserPasswordCredentialCtor;
    };
    if (
      typeof win.PasswordCredential === "function" &&
      navigator.credentials &&
      typeof navigator.credentials.store === "function"
    ) {
      const credential = new win.PasswordCredential({
        id: emailLimpio,
        password,
        name: emailLimpio,
      });
      await navigator.credentials.store(credential);
    }
  } catch {
    // El navegador puede omitir o rechazar silenciosamente el prompt segun configuracion del usuario.
  }
}
