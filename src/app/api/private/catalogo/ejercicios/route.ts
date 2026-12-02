import { NextResponse, type NextRequest } from "next/server";
import { requireAuthenticatedContext } from "@/lib/supabase/auth";
import { handleApiError } from "@/lib/api/http";
import {
  AVISO_SEGURIDAD_FOTOS,
  GUIAS_POSTURA_OFICINA,
  PROTOCOLO_ANTI_ANSIEDAD,
  SNACKS_ALTA_SACIEDAD,
  VERSION_CATALOGO_ESTATICO,
} from "@/lib/domain/catalogos-estaticos";
import { safeServerLogger } from "@/lib/security/logger";

export async function GET(request: NextRequest) {
  try {
    const { supabase } = await requireAuthenticatedContext();
    const { searchParams } = request.nextUrl;

    const versionClienteParam = searchParams.get("version_cliente");
    const versionCliente = versionClienteParam
      ? Number.parseInt(versionClienteParam, 10)
      : null;
    const equipamiento = searchParams.get("equipamiento");
    const grupoMuscular = searchParams.get("grupo_muscular");

    const { data: versionRow, error: versionErr } = await supabase
      .from("catalogo_ejercicios")
      .select("version_catalogo")
      .order("version_catalogo", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (versionErr) {
      safeServerLogger.error("catalogo_version_error", { code: versionErr.code });
      return NextResponse.json(
        { ok: false, codigo: "DB_ERROR", error: "Error verificando catalogo." },
        { status: 500 },
      );
    }

    const versionActual = versionRow?.version_catalogo ?? 1;

    if (
      versionCliente !== null &&
      !Number.isNaN(versionCliente) &&
      versionCliente === versionActual &&
      !equipamiento &&
      !grupoMuscular
    ) {
      return NextResponse.json(
        {
          ok: true,
          sin_cambios: true,
          version_catalogo: versionActual,
          version_estatica: VERSION_CATALOGO_ESTATICO,
        },
        {
          headers: {
            "Cache-Control": "private, max-age=300",
          },
        },
      );
    }

    let query = supabase
      .from("catalogo_ejercicios")
      .select("*")
      .order("codigo_dataset", { ascending: true });

    if (equipamiento) {
      query = query.eq("equipamiento_requerido", equipamiento);
    }
    if (grupoMuscular) {
      query = query.eq("grupo_muscular", grupoMuscular);
    }

    const { data: ejercicios, error } = await query;

    if (error) {
      safeServerLogger.error("catalogo_fetch_error", { code: error.code });
      return NextResponse.json(
        {
          ok: false,
          codigo: "DB_ERROR",
          error: "No se pudo obtener el catalogo de ejercicios.",
        },
        { status: 500 },
      );
    }

    return NextResponse.json(
      {
        ok: true,
        sin_cambios: false,
        version_catalogo: versionActual,
        version_estatica: VERSION_CATALOGO_ESTATICO,
        total: ejercicios?.length ?? 0,
        ejercicios: ejercicios ?? [],
        catalogos_estaticos: {
          snacks_alta_saciedad: SNACKS_ALTA_SACIEDAD,
          protocolo_anti_ansiedad: PROTOCOLO_ANTI_ANSIEDAD,
          guias_postura_oficina: GUIAS_POSTURA_OFICINA,
          aviso_seguridad_fotos: AVISO_SEGURIDAD_FOTOS,
        },
      },
      {
        headers: {
          "Cache-Control": "private, max-age=300",
        },
      },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
