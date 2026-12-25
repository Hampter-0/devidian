import {
  eq,
  inArray,
  label,
  project,
  projectMember,
  projectTeam,
  section,
  teamMember,
} from "@devidian/db";
import { DEFAULT_LABELS, type ProjectWords } from "@devidian/shared";
import type { Writer } from "../tasks/task-numbering.js";
import type { Snapshot } from "./template-content.js";
import { writeFields } from "./write-fields.js";
import { writeMeetings } from "./template-meetings.js";
import { writeTasks } from "./write-tasks.js";
import { writeVault } from "./write-vault.js";

export interface Building extends Snapshot {
  tx: Writer;
  projectId: string;
  actorId: string;
  // The date its days count from now.
  startDate: string;
  // What goes in place of the variables; without it they stay.
  words?: ProjectWords;
  // Who can see the new project.
  people: Set<string>;
  // From what something was called in the template to its id in the new project.
  ids: Map<string, string>;
}

async function peopleOf(tx: Writer, projectId: string) {
  const members = await tx
    .select({ id: projectMember.userId })
    .from(projectMember)
    .where(eq(projectMember.projectId, projectId));
  const teams = tx
    .select({ id: projectTeam.teamId })
    .from(projectTeam)
    .where(eq(projectTeam.projectId, projectId));
  const inTeams = await tx
    .select({ id: teamMember.userId })
    .from(teamMember)
    .where(inArray(teamMember.teamId, teams));
  return new Set([...members, ...inTeams].map(({ id }) => id));
}

async function writeSections({ tx, projectId, content }: Building) {
  const rows = content.sections.map((name, index) => ({
    id: crypto.randomUUID(),
    projectId,
    name,
    position: index + 1,
  }));
  if (rows.length > 0) {
    await tx.insert(section).values(rows);
  }
  return rows.map(({ id }) => id);
}

async function writeLabels({ tx, projectId, content }: Building) {
  let labels = DEFAULT_LABELS;
  if (content.parts.includes("labels")) {
    ({ labels } = content);
  }
  if (labels.length === 0) {
    return new Map<string, string>();
  }
  const rows = await tx
    .insert(label)
    .values(labels.map((preset) => ({ projectId, ...preset })))
    .returning({ id: label.id, name: label.name });
  return new Map(rows.map(({ id, name }) => [name, id]));
}

export type ProjectSource = Snapshot & Pick<Building, "actorId" | "startDate" | "words">;

// Copies everything of a template or another project into a project that has nothing yet.
export async function buildProject(tx: Writer, projectId: string, source: ProjectSource) {
  const people = await peopleOf(tx, projectId);
  const building: Building = { ...source, tx, projectId, people, ids: new Map() };
  const { cardImages } = source.content;
  await tx.update(project).set({ cardImages }).where(eq(project.id, projectId));
  const sectionIds = await writeSections(building);
  const labels = await writeLabels(building);
  await writeFields(building);
  await writeTasks(building, sectionIds, labels);
  await writeVault(building);
  await writeMeetings(building);
}
