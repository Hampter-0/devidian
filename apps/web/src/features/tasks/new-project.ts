import { projectSchema, PROJECT_COLORS, suggestProjectKey } from "@devidian/shared";
import { ApiError, apiFetch } from "../../lib/api.js";
import type { ProjectInfo } from "./task-list-context.js";

const ATTEMPTS = 20;

// The suggested key, then the same with a number behind it until one is free.
function keyFor(name: string, attempt: number) {
  const base = suggestProjectKey(name).padEnd(2, "X");
  if (attempt === 0) {
    return base;
  }
  const suffix = String(attempt + 1);
  return base.slice(0, 6 - suffix.length) + suffix;
}

// Undefined when another project already has the key.
async function createWithKey(name: string, key: string, color: string, userId: string) {
  try {
    const input = { name, key, color, memberIds: [userId], teamIds: [] };
    const response = await apiFetch("/api/projects", "POST", input);
    return projectSchema.parse(await response.json());
  } catch (error) {
    if (error instanceof ApiError && error.status === 409) {
      return undefined;
    }
    throw error;
  }
}

// Makes a project from only a name, for you alone; its settings change the rest later.
export async function createNamedProject(
  name: string,
  userId: string,
  count: number,
): Promise<ProjectInfo> {
  const color = PROJECT_COLORS[count % PROJECT_COLORS.length] ?? "#7c5cff";
  for (let attempt = 0; attempt < ATTEMPTS; attempt += 1) {
    const project = await createWithKey(name, keyFor(name, attempt), color, userId);
    if (project) {
      return project;
    }
  }
  throw new Error("Could not find a free project key");
}
