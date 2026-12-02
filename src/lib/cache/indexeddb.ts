"use client";

import type { Database } from "@/types/database";

export type CatalogoEjercicioRow =
  Database["public"]["Tables"]["catalogo_ejercicios"]["Row"];

export interface OperacionOfflinePendiente {
  id: string;
  endpoint: string;
  metodo: "POST" | "PATCH" | "PUT" | "DELETE";
  payload: Record<string, unknown>;
  creado_en: string;
  reintentos: number;
}

interface MetadataCacheRow {
  clave: string;
  version_catalogo: number;
  version_estatica: number;
  actualizado_en: string;
  catalogos_estaticos?: Record<string, unknown>;
}

const DB_NAME = "sudofit_offline_db";
const DB_VERSION = 1;
const STORE_EJERCICIOS = "catalogo_ejercicios";
const STORE_META = "metadata_cache";
const STORE_COLA = "cola_sincronizacion";

function abrirDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB no disponible en este entorno."));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_EJERCICIOS)) {
        const store = db.createObjectStore(STORE_EJERCICIOS, {
          keyPath: "codigo_dataset",
        });
        store.createIndex("grupo_muscular", "grupo_muscular", {
          unique: false,
        });
        store.createIndex("equipamiento_requerido", "equipamiento_requerido", {
          unique: false,
        });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: "clave" });
      }
      if (!db.objectStoreNames.contains(STORE_COLA)) {
        db.createObjectStore(STORE_COLA, { keyPath: "id" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Error abriendo IndexedDB."));
  });
}

function promisifyRequest<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Error en IndexedDB."));
  });
}

export async function obtenerVersionCatalogoLocal(): Promise<MetadataCacheRow | null> {
  const db = await abrirDb();
  const tx = db.transaction(STORE_META, "readonly");
  const result = await promisifyRequest(
    tx.objectStore(STORE_META).get("principal"),
  );
  db.close();
  return (result as MetadataCacheRow | undefined) ?? null;
}

/**
 * Sincroniza catalogo_ejercicios y catalogos estaticos en IndexedDB una sola vez por version.
 * Minimiza lecturas repetitivas a Supabase (>80% ahorro de red).
 */
export async function sincronizarCatalogoLocal(): Promise<{
  desde_cache: boolean;
  version_catalogo: number;
  total: number;
}> {
  const metaLocal = await obtenerVersionCatalogoLocal().catch(() => null);
  const versionParam = metaLocal?.version_catalogo ?? 0;

  const response = await fetch(
    `/api/private/catalogo/ejercicios?version_cliente=${versionParam}`,
    { credentials: "include" },
  );

  if (!response.ok) {
    if (metaLocal) {
      const locales = await obtenerEjerciciosCacheados();
      return {
        desde_cache: true,
        version_catalogo: metaLocal.version_catalogo,
        total: locales.length,
      };
    }
    throw new Error("No se pudo sincronizar el catalogo de ejercicios.");
  }

  const data = (await response.json()) as {
    ok: boolean;
    sin_cambios: boolean;
    version_catalogo: number;
    version_estatica: number;
    ejercicios?: CatalogoEjercicioRow[];
    catalogos_estaticos?: Record<string, unknown>;
  };

  if (data.sin_cambios && metaLocal) {
    const locales = await obtenerEjerciciosCacheados();
    return {
      desde_cache: true,
      version_catalogo: metaLocal.version_catalogo,
      total: locales.length,
    };
  }

  const ejercicios = data.ejercicios ?? [];
  const db = await abrirDb();

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_EJERCICIOS, STORE_META], "readwrite");
    const storeEj = tx.objectStore(STORE_EJERCICIOS);
    storeEj.clear();
    for (const ej of ejercicios) {
      storeEj.put(ej);
    }

    tx.objectStore(STORE_META).put({
      clave: "principal",
      version_catalogo: data.version_catalogo,
      version_estatica: data.version_estatica,
      actualizado_en: new Date().toISOString(),
      catalogos_estaticos: data.catalogos_estaticos ?? {},
    } satisfies MetadataCacheRow);

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Error guardando cache."));
  });

  db.close();

  return {
    desde_cache: false,
    version_catalogo: data.version_catalogo,
    total: ejercicios.length,
  };
}

export async function obtenerEjerciciosCacheados(filtro?: {
  equipamiento?: string;
  grupo_muscular?: string;
}): Promise<CatalogoEjercicioRow[]> {
  const db = await abrirDb();
  const tx = db.transaction(STORE_EJERCICIOS, "readonly");
  const all = (await promisifyRequest(
    tx.objectStore(STORE_EJERCICIOS).getAll(),
  )) as CatalogoEjercicioRow[];
  db.close();

  return all.filter((item) => {
    if (
      filtro?.equipamiento &&
      item.equipamiento_requerido !== filtro.equipamiento
    ) {
      return false;
    }
    if (
      filtro?.grupo_muscular &&
      item.grupo_muscular !== filtro.grupo_muscular
    ) {
      return false;
    }
    return true;
  });
}

export async function encolarOperacionOffline(
  op: Omit<OperacionOfflinePendiente, "id" | "creado_en" | "reintentos">,
): Promise<OperacionOfflinePendiente> {
  const item: OperacionOfflinePendiente = {
    ...op,
    id: crypto.randomUUID(),
    creado_en: new Date().toISOString(),
    reintentos: 0,
  };

  const db = await abrirDb();
  const tx = db.transaction(STORE_COLA, "readwrite");
  await promisifyRequest(tx.objectStore(STORE_COLA).put(item));
  db.close();
  return item;
}

export async function obtenerColaOffline(): Promise<
  OperacionOfflinePendiente[]
> {
  const db = await abrirDb();
  const tx = db.transaction(STORE_COLA, "readonly");
  const items = (await promisifyRequest(
    tx.objectStore(STORE_COLA).getAll(),
  )) as OperacionOfflinePendiente[];
  db.close();
  return items.sort((a, b) => a.creado_en.localeCompare(b.creado_en));
}

/**
 * Reintenta en orden FIFO todas las mutaciones encoladas sin internet (RNF-03).
 */
export async function sincronizarColaOffline(): Promise<{
  procesadas: number;
  pendientes: number;
}> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    const actuales = await obtenerColaOffline();
    return { procesadas: 0, pendientes: actuales.length };
  }

  const cola = await obtenerColaOffline();
  let procesadas = 0;

  for (const op of cola) {
    try {
      const res = await fetch(op.endpoint, {
        method: op.metodo,
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(op.payload),
      });

      if (res.ok || (res.status >= 400 && res.status < 500 && res.status !== 401)) {
        const db = await abrirDb();
        const tx = db.transaction(STORE_COLA, "readwrite");
        await promisifyRequest(tx.objectStore(STORE_COLA).delete(op.id));
        db.close();
        if (res.ok) procesadas++;
      }
    } catch {
      break;
    }
  }

  const restantes = await obtenerColaOffline();
  return { procesadas, pendientes: restantes.length };
}
