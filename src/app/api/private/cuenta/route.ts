import { NextResponse } from "next/server";
import { requireAuthenticatedContext } from "@/lib/supabase/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { handleApiError, parseJsonBody } from "@/lib/api/http";
import { eliminarCuentaSchema } from "@/lib/schemas/sudofit";
import { safeServerLogger } from "@/lib/security/logger";

const BUCKET_FOTOS = "fotos_progreso";

export async function DELETE(request: Request) {
  try {
    const { user, supabase } = await requireAuthenticatedContext();
    await parseJsonBody(request, eliminarCuentaSchema);

    const admin = createSupabaseAdminClient();

    // 1. Eliminar todas las fotos privadas en Storage (rutas en DB + listado bajo carpeta user.id)
    const { data: metricasFotos } = await admin
      .from("metricas_corporales")
      .select("ruta_foto_frente, ruta_foto_perfil, ruta_foto_espalda")
      .eq("usuario_id", user.id);

    const rutas = new Set<string>();
    for (const m of metricasFotos ?? []) {
      if (m.ruta_foto_frente) rutas.add(m.ruta_foto_frente);
      if (m.ruta_foto_perfil) rutas.add(m.ruta_foto_perfil);
      if (m.ruta_foto_espalda) rutas.add(m.ruta_foto_espalda);
    }

    const { data: carpetas } = await admin.storage
      .from(BUCKET_FOTOS)
      .list(user.id, { limit: 200 });

    if (carpetas && carpetas.length > 0) {
      for (const item of carpetas) {
        if (item.id) {
          rutas.add(`${user.id}/${item.name}`);
        } else {
          const { data: archivosSub } = await admin.storage
            .from(BUCKET_FOTOS)
            .list(`${user.id}/${item.name}`, { limit: 100 });
          for (const sub of archivosSub ?? []) {
            rutas.add(`${user.id}/${item.name}/${sub.name}`);
          }
        }
      }
    }

    if (rutas.size > 0) {
      const { error: storageErr } = await admin.storage
        .from(BUCKET_FOTOS)
        .remove(Array.from(rutas));
      if (storageErr) {
        safeServerLogger.warn("cuenta_delete_storage_warn", {
          message: storageErr.message,
        });
      }
    }

    // 2. Limpiar en orden seguro por FK (sesiones_entrenamiento -> rutinas_usuario -> perfiles_usuario)
    await admin
      .from("sesiones_entrenamiento")
      .delete()
      .eq("usuario_id", user.id);

    await admin
      .from("rutinas_usuario")
      .delete()
      .eq("usuario_id", user.id);

    await admin
      .from("perfiles_usuario")
      .delete()
      .eq("id", user.id);

    // 3. Eliminar usuario de Supabase Auth para permitir volver a registrarse desde cero
    const { error: authDelErr } = await admin.auth.admin.deleteUser(user.id);
    if (authDelErr) {
      safeServerLogger.error("cuenta_delete_auth_error", {
        message: authDelErr.message,
      });
      return NextResponse.json(
        {
          ok: false,
          codigo: "AUTH_DELETE_ERROR",
          error: "No se pudo eliminar la cuenta de autenticación.",
        },
        { status: 500 },
      );
    }

    await supabase.auth.signOut().catch(() => null);

    return NextResponse.json({
      ok: true,
      mensaje: "Cuenta y todos los datos eliminados permanentemente.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
