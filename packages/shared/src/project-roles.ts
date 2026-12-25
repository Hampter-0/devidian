import { z } from "zod";
import { projectColorSchema } from "./projects.js";
import { personSchema } from "./people.js";

export const PROJECT_ROLES_MAX = 50;

const fields = {
  name: z.string().trim().min(1, "Give the role a name").max(40, "Keep it under 40 characters"),
  color: projectColorSchema,
};

// What someone does in a project, such as Scrum master. It says nothing about what they may do.
export const saveProjectRoleSchema = z.object(fields);
export const updateProjectRoleSchema = z.object(fields).partial();
export const projectRoleSchema = z.object({ id: z.string(), ...fields });

export const projectPersonSchema = personSchema.extend({ roleIds: z.array(z.string()) });
export const setProjectRolesSchema = z.object({
  roleIds: z.array(z.uuid()).max(PROJECT_ROLES_MAX),
});

export type ProjectRole = z.infer<typeof projectRoleSchema>;
export type SaveProjectRoleInput = z.infer<typeof saveProjectRoleSchema>;
export type UpdateProjectRoleInput = z.infer<typeof updateProjectRoleSchema>;
export type ProjectPerson = z.infer<typeof projectPersonSchema>;
