import { NextResponse } from "next/server";
import {
  assertOwnership,
  requireAuthenticatedContext,
} from "@/lib/supabase/auth";
import { handleApiError, parseJsonBody } from "@/lib/api/http";
import { actualizarPerfilSchema } from "@/lib/schemas/sudofit";
import { calcularPlanMetabolico } from "@/lib/domain/calculadoras-metabolicas";
import { safeServerLogger } from "@/lib/security/logger";

export async function GET() {
  try {
    const { user, supabase } = await requireAuthenticatedContext();

    const { data: perfil, error } = await supabase
      .from("perfiles_usuario")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();

    if (error) {
      safeServerLogger.error("perfil_get_error", { code: error.code });
      return NextResponse.json(
        { ok: false, codigo: "DB_ERROR", error: "No se pudo consultar el perfil." },
        { status: 500 },
      );
    }

    if (!perfil) {
      return NextResponse.json({
        ok: true,
        perfil: null,
        onboarding_requerido: true,
      });
    }

    assertOwnership(perfil.id, user.id);

    const { count: ajustesPendientes } = await supabase
      .from("ajustes_caloricos_tdee")
      .select("id", { count: "exact", head: true })
      .eq("usuario_id", user.id)
      .is("aceptado_por_usuario", null);

    return NextResponse.json({
      ok: true,
      perfil,
      onboarding_requerido: !perfil.onboarding_completado,
      ajustes_tdee_pendientes: ajustesPendientes ?? 0,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const { user, supabase } = await requireAuthenticatedContext();
    const input = await parseJsonBody(request, actualizarPerfilSchema);

    const { data: actual, error: fetchError } = await supabase
      .from("perfiles_usuario")
      .select("*")
      .eq("id", user.id)
      .single();

    if (fetchError || !actual) {
      return NextResponse.json(
        { ok: false, codigo: "PERFIL_NO_ENCONTRADO", error: "Completa el onboarding primero." },
        { status: 404 },
      );
    }

    assertOwnership(actual.id, user.id);

    const edad = input.edad ?? actual.edad;
    const sexo = input.sexo ?? actual.sexo;
    const estatura_cm = input.estatura_cm ?? actual.estatura_cm;
    const peso_actual_kg = input.peso_actual_kg ?? Number(actual.peso_actual_kg);
    const peso_objetivo_kg =
      input.peso_objetivo_kg ?? Number(actual.peso_objetivo_kg);
    const nivel_experiencia =
      input.nivel_experiencia ?? actual.nivel_experiencia;
    const dias_entrenamiento_semana =
      input.dias_entrenamiento_semana ?? actual.dias_entrenamiento_semana;

    const recalculaPlan =
      input.edad !== undefined ||
      input.sexo !== undefined ||
      input.estatura_cm !== undefined ||
      input.peso_actual_kg !== undefined ||
      input.peso_objetivo_kg !== undefined ||
      input.nivel_experiencia !== undefined ||
      input.dias_entrenamiento_semana !== undefined;

    const plan = recalculaPlan
      ? calcularPlanMetabolico({
          edad,
          sexo,
          estatura_cm,
          peso_actual_kg,
          peso_objetivo_kg,
          nivel_experiencia,
          dias_entrenamiento_semana,
        })
      : null;

    const { data: actualizado, error: updateError } = await supabase
      .from("perfiles_usuario")
      .update({
        nombre_completo: input.nombre_completo ?? actual.nombre_completo,
        edad,
        sexo,
        estatura_cm,
        peso_actual_kg,
        peso_objetivo_kg,
        nivel_experiencia,
        dias_entrenamiento_semana,
        equipamiento_disponible:
          input.equipamiento_disponible ?? actual.equipamiento_disponible,
        equipo_personalizado:
          input.equipo_personalizado !== undefined
            ? input.equipo_personalizado
            : actual.equipo_personalizado,
        inventario_discos:
          input.inventario_discos ?? actual.inventario_discos,
        zona_horaria: input.zona_horaria ?? actual.zona_horaria,
        ...(plan
          ? {
              meta_calorias_diarias: plan.meta_calorias_diarias,
              meta_proteina_gramos: plan.meta_proteina_gramos,
              meta_agua_ml: plan.meta_agua_ml,
              meta_pasos_diarios: plan.meta_pasos_diarios,
            }
          : {}),
      })
      .eq("id", user.id)
      .select("*")
      .single();

    if (updateError || !actualizado) {
      safeServerLogger.error("perfil_patch_error", { code: updateError?.code });
      return NextResponse.json(
        { ok: false, codigo: "DB_ERROR", error: "No se pudo actualizar el perfil." },
        { status: 500 },
      );
    }

    return NextResponse.json({
      ok: true,
      perfil: actualizado,
      plan_metabolico: plan,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
