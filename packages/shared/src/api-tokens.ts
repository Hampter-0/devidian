import { z } from "zod";

export const API_TOKEN_NAME_MAX = 60;
// Makes a token easy to recognise, also for programs that look for leaked ones.
export const API_TOKEN_PREFIX = "dvd_";
// After how many days a new one stops working.
export const API_TOKEN_DAYS = [30, 90, 365] as const;

export const apiTokenAccessSchema = z.enum(["read", "write"]);

export const createApiTokenSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Give the token a name")
    .max(API_TOKEN_NAME_MAX, `Keep it under ${String(API_TOKEN_NAME_MAX)} characters`),
  access: apiTokenAccessSchema,
  // Null for one that keeps working.
  days: z.union(API_TOKEN_DAYS.map((days) => z.literal(days))).nullable(),
});

export const apiTokenSchema = z.object({
  id: z.string(),
  name: z.string(),
  access: apiTokenAccessSchema,
  // Its last characters, to tell it from the others.
  ending: z.string(),
  createdAt: z.iso.datetime(),
  expiresAt: z.iso.datetime().nullable(),
  lastUsedAt: z.iso.datetime().nullable(),
});
export const apiTokensSchema = z.array(apiTokenSchema);

// The secret is only given once.
export const createdApiTokenSchema = z.object({ token: apiTokenSchema, secret: z.string() });

export type ApiTokenAccess = z.infer<typeof apiTokenAccessSchema>;
export type ApiToken = z.infer<typeof apiTokenSchema>;
export type CreateApiTokenInput = z.infer<typeof createApiTokenSchema>;
export type CreatedApiToken = z.infer<typeof createdApiTokenSchema>;
