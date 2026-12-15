import type { createAuthMiddleware } from "better-auth/api";

export type AuthHookContext = Parameters<Parameters<typeof createAuthMiddleware>[0]>[0];
