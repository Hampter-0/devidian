import { z } from "zod";

export const teamSchema = z.object({
  id: z.string(),
  name: z.string(),
  memberIds: z.array(z.string()),
});

export const teamNameSchema = z.object({
  name: z.string().trim().min(1, "Enter a team name").max(60),
});

export const teamMembersSchema = z.object({
  userIds: z.array(z.uuid()).max(1000),
});

// Optional list of teams to put someone in, used by invites and "Add user".
export const teamIdsSchema = z.array(z.uuid()).max(100).default([]);

export type Team = z.infer<typeof teamSchema>;
export type TeamNameInput = z.infer<typeof teamNameSchema>;
export type TeamMembersInput = z.infer<typeof teamMembersSchema>;
