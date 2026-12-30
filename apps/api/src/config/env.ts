import { updateChannelSchema } from "@devidian/shared";
import { z } from "zod";
import { firebaseConfigSchema, serviceAccountSchema } from "./firebase-env.js";

function emptyAsUndefined(value: unknown) {
  if (value === "") {
    return undefined;
  }
  return value;
}

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    HOST: z.string().min(1).default("0.0.0.0"),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    LOG_LEVEL: z
      .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
      .default("info"),
    DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
    WEB_DIST_DIR: z.string().min(1).optional(),
    MIGRATIONS_DIR: z.string().min(1).optional(),
    DATA_DIR: z.string().min(1).default("data"),
    // A folder of its own can be on another disk; without one it is in DATA_DIR.
    BACKUP_DIR: z.preprocess(emptyAsUndefined, z.string().min(1).optional()),
    BACKUP_TIME: z.preprocess(
      emptyAsUndefined,
      z
        .string()
        .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "BACKUP_TIME must be a time such as 03:00")
        .default("03:00"),
    ),
    BACKUPS_KEPT: z.preprocess(
      emptyAsUndefined,
      z.coerce.number().int().min(0).max(1000).default(14),
    ),
    MAX_UPLOAD_MB: z.preprocess(
      emptyAsUndefined,
      z.coerce.number().int().min(1).max(10_000).default(100),
    ),
    SMTP_HOST: z.preprocess(emptyAsUndefined, z.string().trim().min(1).optional()),
    SMTP_PORT: z.preprocess(
      emptyAsUndefined,
      z.coerce.number().int().min(1).max(65535).default(587),
    ),
    SMTP_USER: z.preprocess(emptyAsUndefined, z.string().optional()),
    SMTP_PASSWORD: z.preprocess(emptyAsUndefined, z.string().optional()),
    // Unset means: TLS from the start on port 465, STARTTLS when the server offers it otherwise.
    SMTP_SECURE: z.preprocess(
      emptyAsUndefined,
      z
        .enum(["true", "false"], "SMTP_SECURE must be true or false")
        .transform((value) => value === "true")
        .optional(),
    ),
    MAIL_FROM: z.preprocess(emptyAsUndefined, z.string().min(3).optional()),
    GITHUB_CLIENT_ID: z.preprocess(emptyAsUndefined, z.string().trim().min(1).optional()),
    GITHUB_CLIENT_SECRET: z.preprocess(emptyAsUndefined, z.string().trim().min(1).optional()),
    FIREBASE_SERVICE_ACCOUNT: z.preprocess(emptyAsUndefined, serviceAccountSchema.optional()),
    FIREBASE_ANDROID_CONFIG: z.preprocess(emptyAsUndefined, firebaseConfigSchema.optional()),
    // Hosts inside the network of the server that webhooks and GitLab may be on, with a comma in between.
    ALLOWED_PRIVATE_HOSTS: z
      .string()
      .default("")
      .transform((value) =>
        value
          .toLowerCase()
          .split(",")
          .map((host) => host.trim())
          .filter(Boolean),
      ),
    // Set in the published images, see the Dockerfile.
    DEVIDIAN_CHANNEL: updateChannelSchema.default("source"),
    DEVIDIAN_COMMIT: z.preprocess(emptyAsUndefined, z.hash("sha1").optional()),
    APP_URL: z.url({ protocol: /^https?$/ }).default("http://localhost:3000"),
    AUTH_SECRET: z.string().min(32, "AUTH_SECRET must be at least 32 characters"),
    // Compose passes unset variables as empty strings.
    SETUP_TOKEN: z.preprocess(
      emptyAsUndefined,
      z.string().trim().min(12, "SETUP_TOKEN must be at least 12 characters").optional(),
    ),
  })
  .refine((env) => !env.GITHUB_CLIENT_ID === !env.GITHUB_CLIENT_SECRET, {
    error: "Set both GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET, or neither",
    path: ["GITHUB_CLIENT_SECRET"],
  })
  .refine(
    ({ FIREBASE_SERVICE_ACCOUNT: account, FIREBASE_ANDROID_CONFIG: app }) =>
      account?.projectId === app?.projectId,
    {
      error:
        "Set both FIREBASE_SERVICE_ACCOUNT and FIREBASE_ANDROID_CONFIG, of the same project, or neither",
      path: ["FIREBASE_ANDROID_CONFIG"],
    },
  );

export type Env = z.infer<typeof envSchema>;

export function parseEnv(source: NodeJS.ProcessEnv): Env {
  const result = envSchema.safeParse(source);

  if (!result.success) {
    throw new Error(`Invalid environment variables:\n${z.prettifyError(result.error)}`);
  }

  return result.data;
}
