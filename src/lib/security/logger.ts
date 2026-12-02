import "server-only";

const SENSITIVE_KEY_PATTERN =
  /(password|contrasena|token|secret|service_role|anon_key|api_key|apikey|authorization|cookie|jwt|credential|credencial|signature|signedurl)/i;

const JWT_PATTERN = /eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{4,}/g;
const BEARER_PATTERN = /Bearer\s+[A-Za-z0-9._~+/=-]+/gi;
const SUPABASE_KEY_PATTERN = /\bsb_(secret|publishable)_[A-Za-z0-9_-]+\b/g;
const QUERY_TOKEN_PATTERN = /([?&](?:token|access_token|refresh_token|apikey|key)=)[^&\s]+/gi;

const REDACTED = "[REDACTADO]";

export function redactSensitiveText(input: string): string {
  return input
    .replace(JWT_PATTERN, REDACTED)
    .replace(BEARER_PATTERN, `Bearer ${REDACTED}`)
    .replace(SUPABASE_KEY_PATTERN, REDACTED)
    .replace(QUERY_TOKEN_PATTERN, `$1${REDACTED}`);
}

export function redactSensitiveData(
  value: unknown,
  seen = new WeakSet<object>(),
  depth = 0,
): unknown {
  if (depth > 6) {
    return "[MAX_DEPTH]";
  }

  if (typeof value === "string") {
    return redactSensitiveText(value);
  }

  if (
    value === null ||
    typeof value === "number" ||
    typeof value === "boolean" ||
    typeof value === "undefined"
  ) {
    return value;
  }

  if (value instanceof Error) {
    return {
      name: value.name,
      message: redactSensitiveText(value.message),
    };
  }

  if (Array.isArray(value)) {
    return value.map((item) => redactSensitiveData(item, seen, depth + 1));
  }

  if (typeof value === "object") {
    if (seen.has(value)) {
      return "[CIRCULAR]";
    }
    seen.add(value);

    const sanitized: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      if (SENSITIVE_KEY_PATTERN.test(key)) {
        sanitized[key] = REDACTED;
      } else {
        sanitized[key] = redactSensitiveData(entry, seen, depth + 1);
      }
    }
    return sanitized;
  }

  return String(value);
}

type LogLevel = "info" | "warn" | "error";

function emitSanitizedLog(
  level: LogLevel,
  event: string,
  meta?: Record<string, unknown>,
): void {
  const payload = {
    timestamp: new Date().toISOString(),
    level,
    event: redactSensitiveText(event),
    ...(meta ? { meta: redactSensitiveData(meta) } : {}),
  };

  const line = `${JSON.stringify(payload)}\n`;
  if (level === "error") {
    process.stderr.write(line);
  } else {
    process.stdout.write(line);
  }
}

export const safeServerLogger = {
  info(event: string, meta?: Record<string, unknown>) {
    emitSanitizedLog("info", event, meta);
  },
  warn(event: string, meta?: Record<string, unknown>) {
    emitSanitizedLog("warn", event, meta);
  },
  error(event: string, meta?: Record<string, unknown>) {
    emitSanitizedLog("error", event, meta);
  },
};
