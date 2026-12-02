import "server-only";
import { NextResponse } from "next/server";
import { ZodError, type ZodType } from "zod";
import { ApiHttpError } from "@/lib/supabase/auth";

export async function parseJsonBody<T>(
  request: Request,
  schema: ZodType<T>,
): Promise<T> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    throw new ApiHttpError(
      400,
      "JSON_INVALIDO",
      "El cuerpo de la peticion debe ser JSON valido.",
    );
  }

  try {
    return schema.parse(raw);
  } catch (error) {
    if (error instanceof ZodError) {
      const detalles = error.issues.map((issue) => ({
        campo: issue.path.join("."),
        mensaje: issue.message,
      }));
      throw new ApiValidationError(detalles);
    }
    throw error;
  }
}

export class ApiValidationError extends ApiHttpError {
  readonly detalles: Array<{ campo: string; mensaje: string }>;

  constructor(detalles: Array<{ campo: string; mensaje: string }>) {
    super(
      422,
      "VALIDACION_FALLIDA",
      "Los datos enviados no cumplen el esquema requerido.",
    );
    this.detalles = detalles;
  }
}

export function handleApiError(error: unknown): NextResponse {
  if (error instanceof ApiValidationError) {
    return NextResponse.json(
      {
        ok: false,
        codigo: error.code,
        error: error.message,
        detalles: error.detalles,
      },
      { status: error.status },
    );
  }

  if (error instanceof ApiHttpError) {
    return NextResponse.json(
      {
        ok: false,
        codigo: error.code,
        error: error.message,
      },
      { status: error.status },
    );
  }

  return NextResponse.json(
    {
      ok: false,
      codigo: "ERROR_INTERNO",
      error: "Ocurrio un error inesperado en el servidor.",
    },
    { status: 500 },
  );
}

export function getFechaIsoHoy(zonaHoraria = "America/Lima"): string {
  try {
    const formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone: zonaHoraria,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    return formatter.format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}
