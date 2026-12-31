import { z } from "zod";
import { PASSWORD_MIN_LENGTH } from "./setup.js";
import { teamIdsSchema } from "./teams.js";

export const INVITE_TTL_DAYS = 7;
export const INVITE_USES_MAX = 1000;
const USES_ERROR = `Enter a number from 1 to ${String(INVITE_USES_MAX)}`;

export const roleSchema = z.enum(["owner", "admin", "member", "guest"]);
// The owner role comes from the setup wizard only; guests arrive with projects later.
export const assignableRoleSchema = z.enum(["admin", "member"]);

export const memberSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  image: z.string().nullable(),
  role: roleSchema,
  createdAt: z.coerce.date(),
});

export const updateMemberSchema = z.object({ role: assignableRoleSchema });

function emptyAsUndefined(value: unknown) {
  if (value === "") {
    return undefined;
  }
  return value;
}

export const addUserSchema = z.object({
  name: z.string().trim().min(1, "Enter a name").max(80),
  email: z.email("Enter a valid email address").trim().toLowerCase(),
  role: assignableRoleSchema,
  teamIds: teamIdsSchema,
});

export const addedUserSchema = z.object({
  member: memberSchema,
  temporaryPassword: z.string(),
});

export const createInviteSchema = z.object({
  email: z.preprocess(
    emptyAsUndefined,
    z.email("Enter a valid email address").trim().toLowerCase().optional(),
  ),
  role: assignableRoleSchema,
  teamIds: teamIdsSchema,
  // How many people can join with the link. One with an email address is for that person only.
  maxUses: z.coerce
    .number(USES_ERROR)
    .int(USES_ERROR)
    .min(1, USES_ERROR)
    .max(INVITE_USES_MAX, USES_ERROR)
    .default(1),
});

export const inviteSchema = z.object({
  id: z.string(),
  email: z.string().nullable(),
  role: roleSchema,
  invitedBy: z.string().nullable(),
  // They asked for it themselves, as registration is open.
  selfRegistered: z.boolean(),
  teamIds: z.array(z.string()),
  maxUses: z.number(),
  uses: z.number(),
  expiresAt: z.coerce.date(),
});

export const createdInviteSchema = z.object({
  invite: inviteSchema,
  url: z.string(),
  emailSent: z.boolean(),
});

export const invitePreviewSchema = z.object({
  workspaceName: z.string(),
  email: z.string().nullable(),
  role: roleSchema,
  selfRegistered: z.boolean(),
});

export const acceptInviteSchema = z
  .object({
    name: z.string().trim().min(1, "Enter your name").max(80),
    email: z.email("Enter a valid email address").trim().toLowerCase(),
    password: z
      .string()
      .min(PASSWORD_MIN_LENGTH, `Use at least ${String(PASSWORD_MIN_LENGTH)} characters`)
      .max(128),
    confirmPassword: z.string(),
  })
  .refine((input) => input.password === input.confirmPassword, {
    error: "Passwords don't match",
    path: ["confirmPassword"],
  });

interface RoleHolder {
  id: string;
  role: Role;
}

// Admins manage members; only the owner manages admins. Nobody changes the owner or themselves.
export function canManageMember(actor: RoleHolder, target: RoleHolder, newRole?: AssignableRole) {
  if (target.id === actor.id || target.role === "owner") {
    return false;
  }
  if (actor.role === "owner") {
    return true;
  }
  return actor.role === "admin" && target.role !== "admin" && newRole !== "admin";
}

// What someone wrote can be deleted by them, an admin and the owner.
export function canDeleteFrom(actor: RoleHolder, authorId: string | null | undefined) {
  return actor.id === authorId || actor.role === "admin" || actor.role === "owner";
}

export type Role = z.infer<typeof roleSchema>;
export type AssignableRole = z.infer<typeof assignableRoleSchema>;
export type Member = z.infer<typeof memberSchema>;
export type UpdateMemberInput = z.infer<typeof updateMemberSchema>;
export type AddUserInput = z.infer<typeof addUserSchema>;
export type AddedUser = z.infer<typeof addedUserSchema>;
export type CreateInviteInput = z.infer<typeof createInviteSchema>;
export type Invite = z.infer<typeof inviteSchema>;
export type CreatedInvite = z.infer<typeof createdInviteSchema>;
export type InvitePreview = z.infer<typeof invitePreviewSchema>;
export type AcceptInviteInput = z.infer<typeof acceptInviteSchema>;
