import { z } from "zod";

const DOMAIN = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$/;

export const emailDomainSchema = z
  .string()
  .trim()
  .toLowerCase()
  .transform((domain) => domain.replace(/^@/, ""))
  .refine(
    (domain) => domain.length <= 253 && DOMAIN.test(domain),
    "Enter domains like example.com",
  );

export const registrationSchema = z.object({
  // Whether people can make an account without being invited.
  open: z.boolean(),
  // Only addresses at one of these; empty means any address.
  domains: z.array(z.string()),
});

export const updateRegistrationSchema = z.object({
  open: z.boolean(),
  domains: z
    .array(emailDomainSchema)
    .max(50)
    .transform((domains) => [...new Set(domains)]),
});

export const registerSchema = z.object({
  email: z.email("Enter a valid email address").trim().toLowerCase(),
});

// Subdomains don't count: whoever runs one may not be part of the company.
export function admitsEmail({ open, domains }: Registration, email: string) {
  const domain = email.toLowerCase().split("@").at(-1) ?? "";
  return open && (domains.length === 0 || domains.includes(domain));
}

export type Registration = z.infer<typeof registrationSchema>;
export type UpdateRegistrationInput = z.infer<typeof updateRegistrationSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
