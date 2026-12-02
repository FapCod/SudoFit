import { NextResponse } from "next/server";
import {
  assertOwnership,
  requireAuthenticatedContext,
} from "@/lib/supabase/auth";
import { handleApiError, parseJsonBody } from "@/lib/api/http";
import {
  finalizarSesionEntrenamientoSchema,
  iniciarSesionEntrenamientoSchema,
} from "@/lib/schemas/sudofit";
import { safeServerLogger } from "@/lib/security/logger";

export async function GET() {
  try {
    const { user, supabase } = await requireAuthenticatedContext();

    const { data: sesiones, error } = await supabase
      .from("sesiones_entrenamiento")
      .select("*")
      .eq("usuario_id", user.id)
      .order("iniciada_en", { ascending: false })
      .limit(30);

    if (error) {
      safeServerLogger.error("sesiones_get_error", { code: error.code });
      return NextResponse.json(
        { ok: false, codigo: "DB_ERROR", error: "Error listando sesiones." },
        { status: 500 },
      );
    }

    return NextResponse.json({ ok: true, sesiones: sesiones ?? [] });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const { user, supabase } = await requireAuthenticatedContext();
    const input = await parseJsonBody(
      request,
      iniciarSesionEntrenamientoSchema,
    );

    const { data: rutina, error: rutinaErr } = await supabase
      .from("rutinas_usuario")
      .select("id, usuario_id")
      .eq("id", input.rutina_id)
      .single();

    if (rutinaErr || !rutina) {
      return NextResponse.json(
        { ok: false, codigo: "NO_ENCONTRADO", error: "Rutina no encontrada." },
        { status: 404 },
      );
    }

    assertOwnership(rutina.usuario_id, user.id);

    const { data: sesion, error: insertErr } = await supabase
      .from("sesiones_entrenamiento")
      .insert({
        usuario_id: user.id,
        rutina_id: input.rutina_id,
        notas: input.notas ?? null,
      })
      .select("*")
      .single();

    if (insertErr || !sesion) {
      safeServerLogger.error("sesion_insert_error", { code: insertErr?.code });
      return NextResponse.json(
        { ok: false, codigo: "DB_ERROR", error: "No se pudo iniciar la sesion." },
        { status: 500 },
      );
    }

    return NextResponse.json({ ok: true, sesion }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const { user, supabase } = await requireAuthenticatedContext();
    const input = await parseJsonBody(
      request,
      finalizarSesionEntrenamientoSchema,
    );

    const { data: sesionExistente, error: fetchErr } = await supabase
      .from("sesiones_entrenamiento")
      .select("id, usuario_id")
      .eq("id", input.sesion_id)
      .single();

    if (fetchErr || !sesionExistente) {
      return NextResponse.json(
        { ok: false, codigo: "NO_ENCONTRADO", error: "Sesion no encontrada." },
        { status: 404 },
      );
    }

    assertOwnership(sesionExistente.usuario_id, user.id);

    const { data: sesion, error: updateErr } = await supabase
      .from("sesiones_entrenamiento")
      .update({
        finalizada_en: new Date().toISOString(),
        ...(input.notas !== undefined ? { notas: input.notas } : {}),
      })
      .eq("id", input.sesion_id)
      .eq("usuario_id", user.id)
      .select("*")
      .single();

    if (updateErr || !sesion) {
      safeServerLogger.error("sesion_patch_error", { code: updateErr?.code });
      return NextResponse.json(
        {
          ok: false,
          codigo: "DB_ERROR",
          error: "No se pudo finalizar la sesion.",
        },
        { status: 500 },
      );
    }

    return NextResponse.json({ ok: true, sesion });
  } catch (error) {
    return handleApiError(error);
  }
}
