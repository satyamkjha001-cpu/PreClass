import "server-only";

import { z } from "zod";

const envSchema = z
  .object({
    // Application
    NODE_ENV: z
      .enum(["development", "production", "test"])
      .default("development"),

    NEXT_PUBLIC_APP_URL: z
      .url()
      .default("http://localhost:3000"),

    // Database
    DATABASE_URL: z.string()
         .min(1, "DATABASE_URL is required")
         .regex( /^postgres(ql)?:\/\//, "DATABASE_URL must be a PostgreSQL connection string", ),

    // Authentication
    JWT_SECRET: z.string()
      .min(32, "JWT_SECRET must be at least 32 characters")
      .refine(
        (value) => !value.startsWith("replace_with"),
        "JWT_SECRET still has its placeholder value",
      ),

    JWT_EXPIRES_IN: z
      .string()
      .regex(/^\d+[smhd]$/, "Use formats like 15m, 12h or 7d")
      .default("15m"),

    // Required to register as a teacher. When it is not set, teacher
    // registration is disabled and only student accounts can be created.
    TEACHER_INVITE_CODE: z
      .string()
      .min(12, "TEACHER_INVITE_CODE must be at least 12 characters")
      .optional(),

    // Cookies
    COOKIE_NAME: z
      .string()
      .min(1)
      .default("preclass_session"),

    COOKIE_SECURE: z
      .enum(["true", "false"])
      .optional(),

    // Folder for uploaded PDFs. It must never be inside "public".
    STORAGE_DIR: z
      .string()
      .min(1)
      .default("storage"),
  })
  .transform((env) => ({
    ...env,

    COOKIE_SECURE:
      env.COOKIE_SECURE !== undefined
        ? env.COOKIE_SECURE === "true"
        : env.NODE_ENV === "production",
  }));

export type Environment = z.infer<typeof envSchema>;

let cachedEnv: Environment | undefined;

/**
 * Validates process.env once and returns the typed result.
 * Always read configuration through this function, never process.env directly.
 */
export function getEnv(): Environment {
  if (cachedEnv) {
    return cachedEnv;
  }

  // Treat "KEY=" (empty) as "not set" so defaults and optional keys work.
  const values = Object.fromEntries(
    Object.entries(process.env).filter(
      ([, value]) => value !== "",
    ),
  );

  const result = envSchema.safeParse(values);

  if (!result.success) {
    throw new Error(
      `Invalid environment variables:\n${z.prettifyError(result.error)}`,
    );
  }

  cachedEnv = result.data;

  return cachedEnv;
}
