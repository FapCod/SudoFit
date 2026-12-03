import { NextResponse } from "next/server";
import { requireAuthenticatedContext } from "@/lib/supabase/auth";
import { handleApiError, parseJsonBody } from "@/lib/api/http";
import { enviarFeedbackSchema } from "@/lib/schemas/sudofit";
import { safeServerLogger } from "@/lib/security/logger";
import { getFeedbackMailerEnv } from "@/lib/env.server";
import type { Json } from "@/types/database";

const WHATSAPP_DESTINO = "51964972584";

const ETIQUETAS_NIVEL: Record<"me_costo" | "bien" | "me_encanto", string> = {
  me_costo: "Me costó",
  bien: "Bien",
  me_encanto: "Me encantó",
};

export async function POST(request: Request) {
  try {
    const { user, supabase } = await requireAuthenticatedContext();
    const input = await parseJsonBody(request, enviarFeedbackSchema);

    const { data: perfil } = await supabase
      .from("perfiles_usuario")
      .select("nombre_completo, preferencias_tablero")
      .eq("id", user.id)
      .maybeSingle();

    const feedbackPayload = {
      nivel: input.nivel,
      comentario: input.comentario,
      fecha: new Date().toISOString(),
    };

    const actuales =
      perfil?.preferencias_tablero &&
      typeof perfil.preferencias_tablero === "object" &&
      !Array.isArray(perfil.preferencias_tablero)
        ? (perfil.preferencias_tablero as Record<string, Json>)
        : {};

    await supabase
      .from("perfiles_usuario")
      .update({
        preferencias_tablero: {
          ...actuales,
          ultimo_feedback: feedbackPayload,
        },
      })
      .eq("id", user.id);

    const nombre = perfil?.nombre_completo?.trim() || "Atleta SudoFit";
    const nivelLabel = ETIQUETAS_NIVEL[input.nivel];
    const comentarioTexto = input.comentario || "(sin comentario adicional)";
    const {
      resendApiKey,
      resendFromEmail,
      feedbackEmail: destinoCorreo,
    } = getFeedbackMailerEnv();

    const mensajeResumen = `Hola, soy ${nombre} (${user.email ?? "usuario SudoFit"}). Mi experiencia con SudoFit fue: "${nivelLabel}". Comentario: ${comentarioTexto}`;
    const whatsappUrl = `https://wa.me/${WHATSAPP_DESTINO}?text=${encodeURIComponent(mensajeResumen)}`;
    const asunto = `[SudoFit Feedback] ${nivelLabel} - ${nombre}`;
    const mailtoUrl = `mailto:${destinoCorreo}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(mensajeResumen)}`;

    let correoEnviado = false;
    if (resendApiKey) {
      try {
        const resendRes = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: resendFromEmail,
            to: [destinoCorreo],
            reply_to: user.email || undefined,
            subject: asunto,
            text: `${mensajeResumen}\n\nUsuario ID: ${user.id}\nFecha: ${feedbackPayload.fecha}`,
          }),
        });
        correoEnviado = resendRes.ok;
        if (!resendRes.ok) {
          safeServerLogger.warn("feedback_resend_no_ok", {
            status: resendRes.status,
          });
        }
      } catch {
        safeServerLogger.warn("feedback_resend_error", {});
      }
    }

    return NextResponse.json({
      ok: true,
      correo_enviado: correoEnviado,
      whatsapp_url: whatsappUrl,
      mailto_url: mailtoUrl,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
