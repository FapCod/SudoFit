import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/**/*.{ts,tsx,js,jsx}"],
    rules: {
      // Regla estricta de seguridad: prohibido usar console.* en cliente o servidor
      // para evitar fuga accidental de tokens, variables de entorno o payloads sensibles.
      "no-console": "error",
      "no-restricted-properties": [
        "error",
        {
          object: "process",
          property: "env",
          message:
            "Usa src/lib/env.server.ts o src/lib/env.public.ts en lugar de acceder directamente a process.env.",
        },
      ],
    },
  },
  {
    files: ["src/lib/env.server.ts", "src/lib/env.public.ts"],
    rules: {
      "no-restricted-properties": "off",
    },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "sudofit-tmp/**",
  ]),
]);

export default eslintConfig;
