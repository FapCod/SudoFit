import { NextResponse } from "next/server";
import {
  assertOwnership,
  requireAuthenticatedContext,
} from "@/lib/supabase/auth";
import { handleApiError, parseJsonBody } from "@/lib/api/http";
import {
  calcularDiscosSchema,
  inventarioDiscosSchema,
} from "@/lib/schemas/sudofit";
import { calcularCargaDiscos } from "@/lib/domain/calculadora-discos";
import { safeServerLogger } from "@/lib/security/logger";

export async function POST(request: Request) {
  try {
    const { user, supabase } = await requireAuthenticatedContext();
    const input = await parseJsonBody(request, calcularDiscosSchema);

    const { data: perfil } = await supabase
      .from("perfiles_usuario")
      .select("id, inventario_discos")
      .eq("id", user.id)
      .maybeSingle();

    const inventarioBase = perfil?.inventario_discos ?? {
      barra_corta_kg: 1.5,
      barra_recta_kg: 8,
      barra_conectora_kg: 2.5,
      discos: [
        { peso_kg: 2.5, cantidad: 4 },
        { peso_kg: 2, cantidad: 4 },
        { peso_kg: 1.5, cantidad: 4 },
        { peso_kg: 1.25, cantidad: 4 },
      ],
    };

    const resultado = calcularCargaDiscos({
      tipo_equipo: input.tipo_equipo,
      peso_objetivo_kg: input.peso_objetivo_kg,
      inventario: {
        ...inventarioBase,
        discos: input.discos ?? inventarioBase.discos ?? [],
      },
      peso_barra_override_kg: input.peso_barra_kg,
    });

    return NextResponse.json({ ok: true, resultado });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: Request) {
  try {
    const { user, supabase } = await requireAuthenticatedContext();
    const inventario = await parseJsonBody(request, inventarioDiscosSchema);

    const { data: perfilExistente } = await supabase
      .from("perfiles_usuario")
      .select("id")
      .eq("id", user.id)
      .single();

    if (!perfilExistente) {
      return NextResponse.json(
        {
          ok: false,
          codigo: "PERFIL_NO_ENCONTRADO",
          error: "Completa el onboarding antes de guardar tu inventario.",
        },
        { status: 404 },
      );
    }

    assertOwnership(perfilExistente.id, user.id);

    const { data: perfil, error } = await supabase
      .from("perfiles_usuario")
      .update({ inventario_discos: inventario })
      .eq("id", user.id)
      .select("id, inventario_discos")
      .single();

    if (error || !perfil) {
      safeServerLogger.error("inventario_discos_put_error", { code: error?.code });
      return NextResponse.json(
        {
          ok: false,
          codigo: "DB_ERROR",
          error: "No se pudo guardar el inventario de discos.",
        },
        { status: 500 },
      );
    }

    return NextResponse.json({
      ok: true,
      inventario_discos: perfil.inventario_discos,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
