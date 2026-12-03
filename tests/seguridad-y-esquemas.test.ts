import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  redactSensitiveData,
  redactSensitiveText,
} from "@/lib/security/logger";
import {
  actualizarActividadDiariaSchema,
  onboardingSchema,
  registrarComidaSchema,
  registrarHidratacionSchema,
  solicitarSubidaFotoSchema,
} from "@/lib/schemas/sudofit";

describe("Seguridad, Sanitizacion, Esquemas Zod y SQL RLS", () => {
  it("redacta tokens JWT, claves de Supabase y secretos en logs", () => {
    const fakeJwt = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.abc123signature";
    const redactedText = redactSensitiveText(
      `Authorization: Bearer ${fakeJwt} key=sb_secret_supersecreto123`,
    );

    expect(redactedText).not.toContain(fakeJwt);
    expect(redactedText).not.toContain("sb_secret_supersecreto123");
    expect(redactedText).toContain("[REDACTADO]");

    const redactedObj = redactSensitiveData({
      SUPABASE_SERVICE_ROLE_KEY: "secret_value",
      password: "MiPassword123",
      nested: { access_token: fakeJwt, evento: "ok" },
    }) as Record<string, unknown>;

    expect(redactedObj.SUPABASE_SERVICE_ROLE_KEY).toBe("[REDACTADO]");
    expect(redactedObj.password).toBe("[REDACTADO]");
    expect((redactedObj.nested as Record<string, unknown>).access_token).toBe(
      "[REDACTADO]",
    );
    expect((redactedObj.nested as Record<string, unknown>).evento).toBe("ok");
  });

  it("valida aviso de seguridad obligatorio antes de subir fotos privadas", () => {
    const rechazada = solicitarSubidaFotoSchema.safeParse({
      metrica_id: "11111111-1111-4111-8111-111111111111",
      vista: "frente",
      mime_type: "image/webp",
      tamano_bytes: 102400,
      aviso_seguridad_aceptado: false,
    });
    expect(rechazada.success).toBe(false);

    const aceptada = solicitarSubidaFotoSchema.safeParse({
      metrica_id: "11111111-1111-4111-8111-111111111111",
      vista: "frente",
      mime_type: "image/webp",
      tamano_bytes: 102400,
      aviso_seguridad_aceptado: true,
    });
    expect(aceptada.success).toBe(true);
  });

  it("valida dias de entrenamiento (3-7) y recipientes de hidratacion", () => {
    const invalido = onboardingSchema.safeParse({
      nombre_completo: "Carlos",
      edad: 30,
      sexo: "masculino",
      estatura_cm: 173,
      peso_actual_kg: 98,
      peso_objetivo_kg: 80,
      nivel_experiencia: "principiante",
      dias_entrenamiento_semana: 2,
      equipamiento_disponible: ["silla"],
    });
    expect(invalido.success).toBe(false);

    const botella3l = registrarHidratacionSchema.safeParse({
      tipo_recipiente: "botella_3l",
    });
    expect(botella3l.success).toBe(true);

    const personalizadoSinMl = registrarHidratacionSchema.safeParse({
      tipo_recipiente: "personalizado",
    });
    expect(personalizadoSinMl.success).toBe(false);

    const comidaCero = registrarComidaSchema.safeParse({
      nombre_plato: "Ensalada",
      calorias: 0,
      proteina_gramos: 0,
    });
    expect(comidaCero.success).toBe(false);

    const pasosCero = actualizarActividadDiariaSchema.safeParse({
      pasos_diarios: 0,
    });
    expect(pasosCero.success).toBe(false);
  });

  it("verifica ausencia de console.* y prefijos NEXT_PUBLIC_ en secretos dentro de src/", () => {
    const srcRoot = path.resolve(process.cwd(), "src");
    const files: string[] = [];

    function walk(dir: string) {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) files.push(full);
      }
    }
    walk(srcRoot);

    for (const file of files) {
      const content = fs.readFileSync(file, "utf8");
      expect(content, `No debe existir console.* en ${file}`).not.toMatch(
        /\bconsole\.(log|error|warn|dir|info|debug)\s*\(/,
      );
      expect(content, `No debe existir NEXT_PUBLIC_SUPABASE_SERVICE_ROLE`).not.toMatch(
        /NEXT_PUBLIC_.*SERVICE_ROLE/,
      );
    }
  });

  it("verifica scripts SQL ordenados con RLS en las 13 tablas y seed jsDelivr", () => {
    const sqlDir = path.resolve(process.cwd(), "supabase/sql");
    const rlsSql = fs.readFileSync(
      path.join(sqlDir, "04_politicas_rls.sql"),
      "utf8",
    );
    const storageSql = fs.readFileSync(
      path.join(sqlDir, "05_storage_privado.sql"),
      "utf8",
    );
    const seedSql = fs.readFileSync(
      path.join(sqlDir, "06_seed_catalogo_ejercicios.sql"),
      "utf8",
    );

    const tablas = [
      "perfiles_usuario",
      "alarmas_usuario",
      "catalogo_ejercicios",
      "rutinas_usuario",
      "rutina_ejercicios",
      "sesiones_entrenamiento",
      "registro_series",
      "plantillas_comidas",
      "registros_diarios",
      "registros_comidas",
      "registros_hidratacion",
      "ajustes_caloricos_tdee",
      "metricas_corporales",
    ];

    for (const tabla of tablas) {
      expect(rlsSql).toContain(
        `ALTER TABLE public.${tabla} ENABLE ROW LEVEL SECURITY;`,
      );
    }

    expect(storageSql).toContain("FALSE");
    expect(storageSql).toContain("fotos_progreso");
    expect(seedSql.toLowerCase()).toContain(
      "https://cdn.jsdelivr.net/gh/fapcod/sudofit-assets@main/webp/",
    );
    expect((seedSql.match(/\('0001'/g) ?? []).length).toBe(1);
  });
});
