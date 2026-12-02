import { NextResponse } from "next/server";
import { requireAuthenticatedContext } from "@/lib/supabase/auth";
import {
  getFechaIsoHoy,
  handleApiError,
  parseJsonBody,
} from "@/lib/api/http";
import { registrarMetricaSchema } from "@/lib/schemas/sudofit";
import { calcularTendenciaMovil7Dias } from "@/lib/domain/evaluador-tdee";
import { AVISO_SEGURIDAD_FOTOS } from "@/lib/domain/catalogos-estaticos";
import { safeServerLogger } from "@/lib/security/logger";

const BUCKET_FOTOS = "fotos_progreso";
const SIGNED_URL_EXPIRES_SECONDS = 600;

export async function GET() {
  try {
    const { user, supabase } = await requireAuthenticatedContext();

    const { data: metricas, error } = await supabase
      .from("metricas_corporales")
      .select("*")
      .eq("usuario_id", user.id)
      .order("fecha_registro", { ascending: true })
      .order("creado_en", { ascending: true });

    if (error) {
      safeServerLogger.error("metricas_get_error", { code: error.code });
      return NextResponse.json(
        {
          ok: false,
          codigo: "DB_ERROR",
          error: "No se pudieron obtener las metricas corporales.",
        },
        { status: 500 },
      );
    }

    const lista = metricas ?? [];
    const tendencia = calcularTendenciaMovil7Dias(
      lista.map((m) => ({
        fecha_registro: m.fecha_registro,
        peso_kg: Number(m.peso_kg),
        cintura_cm: m.cintura_cm !== null ? Number(m.cintura_cm) : null,
      })),
    );

    // Generar Signed URLs temporales exclusivamente para las rutas del usuario autenticado
    const pathsToSign: string[] = [];
    for (const m of lista) {
      for (const path of [
        m.ruta_foto_frente,
        m.ruta_foto_perfil,
        m.ruta_foto_espalda,
      ]) {
        if (path && path.startsWith(`${user.id}/`)) {
          pathsToSign.push(path);
        }
      }
    }

    const signedUrlMap = new Map<string, string>();
    if (pathsToSign.length > 0) {
      const { data: signedList } = await supabase.storage
        .from(BUCKET_FOTOS)
        .createSignedUrls(pathsToSign, SIGNED_URL_EXPIRES_SECONDS);

      for (const entry of signedList ?? []) {
        if (entry.path && entry.signedUrl) {
          signedUrlMap.set(entry.path, entry.signedUrl);
        }
      }
    }

    const registrosConFotos = lista.map((m) => ({
      id: m.id,
      fecha_registro: m.fecha_registro,
      peso_kg: Number(m.peso_kg),
      cintura_cm: m.cintura_cm !== null ? Number(m.cintura_cm) : null,
      aviso_seguridad_aceptado: m.aviso_seguridad_aceptado,
      fotos_firmadas: {
        frente: m.ruta_foto_frente
          ? (signedUrlMap.get(m.ruta_foto_frente) ?? null)
          : null,
        perfil: m.ruta_foto_perfil
          ? (signedUrlMap.get(m.ruta_foto_perfil) ?? null)
          : null,
        espalda: m.ruta_foto_espalda
          ? (signedUrlMap.get(m.ruta_foto_espalda) ?? null)
          : null,
      },
    }));

    const conFotos = registrosConFotos.filter(
      (r) =>
        r.fotos_firmadas.frente ||
        r.fotos_firmadas.perfil ||
        r.fotos_firmadas.espalda,
    );

    return NextResponse.json({
      ok: true,
      metricas: registrosConFotos,
      tendencia_7_dias: tendencia,
      comparativa_fotos: {
        dia_1: conFotos[0] ?? null,
        actual: conFotos.length > 0 ? conFotos[conFotos.length - 1] : null,
      },
      aviso_seguridad_fotos: AVISO_SEGURIDAD_FOTOS,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const { user, supabase } = await requireAuthenticatedContext();
    const input = await parseJsonBody(request, registrarMetricaSchema);

    const { data: perfil } = await supabase
      .from("perfiles_usuario")
      .select("zona_horaria")
      .eq("id", user.id)
      .maybeSingle();

    const fecha =
      input.fecha_registro ??
      getFechaIsoHoy(perfil?.zona_horaria ?? "America/Lima");

    const { data: metrica, error } = await supabase
      .from("metricas_corporales")
      .insert({
        usuario_id: user.id,
        fecha_registro: fecha,
        peso_kg: input.peso_kg,
        cintura_cm: input.cintura_cm ?? null,
      })
      .select("*")
      .single();

    if (error || !metrica) {
      safeServerLogger.error("metrica_insert_error", { code: error?.code });
      return NextResponse.json(
        {
          ok: false,
          codigo: "DB_ERROR",
          error: "No se pudo registrar la metrica corporal.",
        },
        { status: 500 },
      );
    }

    return NextResponse.json({ ok: true, metrica }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
