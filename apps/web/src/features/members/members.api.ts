import {
  addedUserSchema,
  createdInviteSchema,
  invitePreviewSchema,
  inviteSchema,
  memberSchema,
  type AcceptInviteInput,
  type AddUserInput,
  type AssignableRole,
  type CreateInviteInput,
} from "@devidian/shared";
import { z } from "zod";
import { ApiError, apiFetch } from "../../lib/api.js";

export async function listMembers() {
  const response = await apiFetch("/api/members");
  return z.array(memberSchema).parse(await response.json());
}

export async function addUser(input: AddUserInput) {
  const response = await apiFetch("/api/members", "POST", input);
  return addedUserSchema.parse(await response.json());
}

export async function changeRole(id: string, role: AssignableRole) {
  await apiFetch(`/api/members/${id}`, "PATCH", { role });
}

export async function removeMember(id: string) {
  await apiFetch(`/api/members/${id}`, "DELETE");
}

export async function listInvites() {
  const response = await apiFetch("/api/invites");
  return z.array(inviteSchema).parse(await response.json());
}

export async function createInvite(input: CreateInviteInput) {
  const response = await apiFetch("/api/invites", "POST", input);
  return createdInviteSchema.parse(await response.json());
}

export async function revokeInvite(id: string) {
  await apiFetch(`/api/invites/${id}`, "DELETE");
}

// Resolves to undefined when the invite is used, revoked or expired.
export async function getInvitePreview(token: string) {
  try {
    const response = await apiFetch(`/api/join/${encodeURIComponent(token)}`);
    return invitePreviewSchema.parse(await response.json());
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return undefined;
    }
    throw error;
  }
}

export async function acceptInvite(token: string, input: AcceptInviteInput) {
  await apiFetch(`/api/join/${encodeURIComponent(token)}`, "POST", input);
}
