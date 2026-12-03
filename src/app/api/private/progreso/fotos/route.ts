import { NextResponse } from "next/server";
import {
  ApiHttpError,
  assertOwnership,
  requireAuthenticatedContext,
} from "@/lib/supabase/auth";
import { handleApiError, parseJsonBody } from "@/lib/api/http";
import {
  confirmarFotoSubidaSchema,
  eliminarFotoORegistroSchema,
  solicitarSubidaFotoSchema,
} from "@/lib/schemas/sudofit";
import { safeServerLogger } from "@/lib/security/logger";

const BUCKET_FOTOS = "fotos_progreso";

const EXTENSION_POR_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function construirUpdateFoto(
  vista: "frente" | "perfil" | "espalda",
  rutaStorage: string,
) {
  switch (vista) {
    case "frente":
      return { ruta_foto_frente: rutaStorage, aviso_seguridad_aceptado: true };
    case "perfil":
      return { ruta_foto_perfil: rutaStorage, aviso_seguridad_aceptado: true };
    case "espalda":
      return { ruta_foto_espalda: rutaStorage, aviso_seguridad_aceptado: true };
  }
}

export async function POST(request: Request) {
  try {
    const { user, supabase } = await requireAuthenticatedContext();
    const input = await parseJsonBody(request, solicitarSubidaFotoSchema);

    const { data: metrica, error: fetchErr } = await supabase
      .from("metricas_corporales")
      .select("id, usuario_id")
      .eq("id", input.metrica_id)
      .single();

    if (fetchErr || !metrica) {
      return NextResponse.json(
        {
          ok: false,
          codigo: "NO_ENCONTRADO",
          error: "Registro de metrica corporal no encontrado.",
        },
        { status: 404 },
      );
    }

    assertOwnership(metrica.usuario_id, user.id);

    const ext = EXTENSION_POR_MIME[input.mime_type];
    const rutaStorage = `${user.id}/${input.metrica_id}/${input.vista}.${ext}`;

    const { data: uploadData, error: uploadErr } = await supabase.storage
      .from(BUCKET_FOTOS)
      .createSignedUploadUrl(rutaStorage, { upsert: true });

    if (uploadErr || !uploadData) {
      safeServerLogger.error("foto_signed_upload_error", {
        status: "storage_error",
      });
      return NextResponse.json(
        {
          ok: false,
          codigo: "STORAGE_ERROR",
          error: "No se pudo generar la URL firmada de subida privada.",
        },
        { status: 500 },
      );
    }

    await supabase
      .from("metricas_corporales")
      .update({ aviso_seguridad_aceptado: true })
      .eq("id", input.metrica_id)
      .eq("usuario_id", user.id);

    return NextResponse.json({
      ok: true,
      ruta_storage: rutaStorage,
      signed_upload_url: uploadData.signedUrl,
      token: uploadData.token,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const { user, supabase } = await requireAuthenticatedContext();
    const input = await parseJsonBody(request, confirmarFotoSubidaSchema);

    const prefijoPermitido = `${user.id}/${input.metrica_id}/${input.vista}.`;
    if (
      !input.ruta_storage.startsWith(prefijoPermitido) ||
      input.ruta_storage.includes("..")
    ) {
      throw new ApiHttpError(
        403,
        "RUTA_NO_PERMITIDA",
        "La ruta de almacenamiento no pertenece al usuario autenticado.",
      );
    }

    const { data: metrica, error: fetchErr } = await supabase
      .from("metricas_corporales")
      .select("id, usuario_id")
      .eq("id", input.metrica_id)
      .single();

    if (fetchErr || !metrica) {
      return NextResponse.json(
        {
          ok: false,
          codigo: "NO_ENCONTRADO",
          error: "Metrica corporal no encontrada.",
        },
        { status: 404 },
      );
    }

    assertOwnership(metrica.usuario_id, user.id);

    const updatePayload = construirUpdateFoto(input.vista, input.ruta_storage);
    const { data: actualizada, error: updateErr } = await supabase
      .from("metricas_corporales")
      .update(updatePayload)
      .eq("id", input.metrica_id)
      .eq("usuario_id", user.id)
      .select("*")
      .single();

    if (updateErr || !actualizada) {
      safeServerLogger.error("foto_confirmar_error", { code: updateErr?.code });
      return NextResponse.json(
        {
          ok: false,
          codigo: "DB_ERROR",
          error: "No se pudo vincular la foto privada.",
        },
        { status: 500 },
      );
    }

    const { data: signedRead } = await supabase.storage
      .from(BUCKET_FOTOS)
      .createSignedUrl(input.ruta_storage, 600);

    return NextResponse.json({
      ok: true,
      metrica: actualizada,
      signed_read_url: signedRead?.signedUrl ?? null,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const { user, supabase } = await requireAuthenticatedContext();
    const input = await parseJsonBody(request, eliminarFotoORegistroSchema);

    const { data: metrica, error: fetchErr } = await supabase
      .from("metricas_corporales")
      .select(
        "id, usuario_id, ruta_foto_frente, ruta_foto_perfil, ruta_foto_espalda",
      )
      .eq("id", input.metrica_id)
      .single();

    if (fetchErr || !metrica) {
      return NextResponse.json(
        {
          ok: false,
          codigo: "NO_ENCONTRADO",
          error: "Registro corporal no encontrado.",
        },
        { status: 404 },
      );
    }

    assertOwnership(metrica.usuario_id, user.id);

    if (input.eliminar_registro) {
      const rutasAEliminar = [
        metrica.ruta_foto_frente,
        metrica.ruta_foto_perfil,
        metrica.ruta_foto_espalda,
      ].filter((r): r is string => Boolean(r));

      if (rutasAEliminar.length > 0) {
        const { error: storageErr } = await supabase.storage
          .from(BUCKET_FOTOS)
          .remove(rutasAEliminar);
        if (storageErr) {
          safeServerLogger.error("foto_storage_delete_registro_error", {
            message: storageErr.message,
          });
          return NextResponse.json(
            {
              ok: false,
              codigo: "STORAGE_ERROR",
              error: "No se pudieron eliminar las fotos del almacenamiento.",
            },
            { status: 500 },
          );
        }
      }

      const { error: delErr } = await supabase
        .from("metricas_corporales")
        .delete()
        .eq("id", input.metrica_id)
        .eq("usuario_id", user.id);

      if (delErr) {
        safeServerLogger.error("metrica_delete_error", { code: delErr.code });
        return NextResponse.json(
          {
            ok: false,
            codigo: "DB_ERROR",
            error: "No se pudo eliminar el registro biometrico.",
          },
          { status: 500 },
        );
      }

      return NextResponse.json({
        ok: true,
        eliminado: "registro",
        metrica_id: input.metrica_id,
      });
    }

    const vista = input.vista!;
    const rutaActual =
      vista === "frente"
        ? metrica.ruta_foto_frente
        : vista === "perfil"
          ? metrica.ruta_foto_perfil
          : metrica.ruta_foto_espalda;

    if (rutaActual) {
      const { error: storageErr } = await supabase.storage
        .from(BUCKET_FOTOS)
        .remove([rutaActual]);
      if (storageErr) {
        safeServerLogger.error("foto_storage_delete_error", {
          message: storageErr.message,
        });
        return NextResponse.json(
          {
            ok: false,
            codigo: "STORAGE_ERROR",
            error: "No se pudo eliminar la imagen del almacenamiento privado.",
          },
          { status: 500 },
        );
      }
    }

    const limpiezaPayload =
      vista === "frente"
        ? { ruta_foto_frente: null }
        : vista === "perfil"
          ? { ruta_foto_perfil: null }
          : { ruta_foto_espalda: null };

    const { data: actualizada, error: updErr } = await supabase
      .from("metricas_corporales")
      .update(limpiezaPayload)
      .eq("id", input.metrica_id)
      .eq("usuario_id", user.id)
      .select("*")
      .single();

    if (updErr || !actualizada) {
      safeServerLogger.error("foto_clear_column_error", { code: updErr?.code });
      return NextResponse.json(
        {
          ok: false,
          codigo: "DB_ERROR",
          error: "No se pudo desvincular la foto del registro.",
        },
        { status: 500 },
      );
    }

    return NextResponse.json({
      ok: true,
      eliminado: "foto",
      vista,
      metrica: actualizada,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
