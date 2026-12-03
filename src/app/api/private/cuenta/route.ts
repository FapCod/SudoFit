import { NextResponse } from "next/server";
import { requireAuthenticatedContext } from "@/lib/supabase/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { handleApiError, parseJsonBody } from "@/lib/api/http";
import { eliminarCuentaSchema } from "@/lib/schemas/sudofit";
import { safeServerLogger } from "@/lib/security/logger";

const BUCKET_FOTOS = "fotos_progreso";

async function recolectarRutasStorageRecursivo(
  admin: ReturnType<typeof createSupabaseAdminClient>,
  prefijo: string,
  acumulado: Set<string>,
): Promise<void> {
  const { data: items } = await admin.storage
    .from(BUCKET_FOTOS)
    .list(prefijo, { limit: 200 });

  for (const item of items ?? []) {
    const rutaItem = prefijo ? `${prefijo}/${item.name}` : item.name;
    if (item.id) {
      acumulado.add(rutaItem);
    } else if (item.name) {
      await recolectarRutasStorageRecursivo(admin, rutaItem, acumulado);
    }
  }
}

export async function DELETE(request: Request) {
  try {
    const { user, supabase } = await requireAuthenticatedContext();
    await parseJsonBody(request, eliminarCuentaSchema);

    const admin = createSupabaseAdminClient();

    // 1. Eliminar todas las fotos privadas en Storage (rutas registradas + recorrido recursivo bajo user.id)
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

    await recolectarRutasStorageRecursivo(admin, user.id, rutas);

    if (rutas.size > 0) {
      const listaRutas = Array.from(rutas);
      for (let i = 0; i < listaRutas.length; i += 100) {
        const lote = listaRutas.slice(i, i + 100);
        const { error: storageErr } = await admin.storage
          .from(BUCKET_FOTOS)
          .remove(lote);
        if (storageErr) {
          safeServerLogger.warn("cuenta_delete_storage_warn", {
            message: storageErr.message,
          });
        }
      }
    }

    // 2. Eliminar tablas hijas en orden topologico estricto antes de perfiles_usuario:
    //    - sesiones_entrenamiento antes que rutinas_usuario (rutina_id tiene ON DELETE RESTRICT)
    //    - registros_comidas y registros_hidratacion antes que registros_diarios (sus triggers AFTER DELETE hacen upsert en registros_diarios)
    const operacionesLimpieza = [
      {
        nombre: "sesiones_entrenamiento",
        exec: () =>
          admin
            .from("sesiones_entrenamiento")
            .delete()
            .eq("usuario_id", user.id),
      },
      {
        nombre: "rutinas_usuario",
        exec: () =>
          admin.from("rutinas_usuario").delete().eq("usuario_id", user.id),
      },
      {
        nombre: "alarmas_usuario",
        exec: () =>
          admin.from("alarmas_usuario").delete().eq("usuario_id", user.id),
      },
      {
        nombre: "ajustes_caloricos_tdee",
        exec: () =>
          admin
            .from("ajustes_caloricos_tdee")
            .delete()
            .eq("usuario_id", user.id),
      },
      {
        nombre: "metricas_corporales",
        exec: () =>
          admin.from("metricas_corporales").delete().eq("usuario_id", user.id),
      },
      {
        nombre: "registros_comidas",
        exec: () =>
          admin.from("registros_comidas").delete().eq("usuario_id", user.id),
      },
      {
        nombre: "registros_hidratacion",
        exec: () =>
          admin
            .from("registros_hidratacion")
            .delete()
            .eq("usuario_id", user.id),
      },
      {
        nombre: "plantillas_comidas",
        exec: () =>
          admin.from("plantillas_comidas").delete().eq("usuario_id", user.id),
      },
      {
        nombre: "registros_diarios",
        exec: () =>
          admin.from("registros_diarios").delete().eq("usuario_id", user.id),
      },
      {
        nombre: "perfiles_usuario",
        exec: () => admin.from("perfiles_usuario").delete().eq("id", user.id),
      },
    ];

    for (const paso of operacionesLimpieza) {
      const { error: stepErr } = await paso.exec();
      if (stepErr) {
        safeServerLogger.error("cuenta_delete_tabla_error", {
          tabla: paso.nombre,
          code: stepErr.code,
          message: stepErr.message,
        });
        return NextResponse.json(
          {
            ok: false,
            codigo: "DB_DELETE_ERROR",
            error: `No se pudo limpiar ${paso.nombre} al eliminar la cuenta.`,
          },
          { status: 500 },
        );
      }
    }

    // 3. Eliminar usuario de Supabase Auth (softDelete=false por defecto -> borrado fisico para poder re-registrarse)
    const { error: authDelErr } = await admin.auth.admin.deleteUser(
      user.id,
      false,
    );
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
