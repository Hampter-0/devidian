import {
  noteSchema,
  noteTitleSchema,
  openNoteSchema,
  projectSchema,
  type Note,
} from "@devidian/shared";
import { z } from "zod";
import { diagramsOf } from "./drawing-tools.js";
import { leaveOutEmpty } from "./leave-out-empty.js";
import { changedText, textChanges } from "./note-changes.js";
import type { ToolParts } from "./tool-parts.js";
import {
  folderAt,
  folderPath,
  myTeams,
  noteLink,
  noteUrl,
  openVault,
  sharedVaults,
  vaultUrl,
} from "./vault-ref.js";

const vault = z
  .string()
  .describe('"own", "workspace", "project:DEV", "team:Design", or the id of a vault');
const note = z.string().describe("The id of the note, or its name");

export function addNoteTools(parts: ToolParts) {
  const { tools, api, appUrl } = parts;

  async function linkTo(vaultRef: string, { id }: Pick<Note, "id">) {
    const { id: vaultId } = await openVault(parts, await vaultUrl(parts, vaultRef));
    return noteLink(appUrl, vaultId, id);
  }

  tools.add(
    "list_vaults",
    {
      title: "List vaults",
      description: "The places with notes you can see: your own, and those of others.",
      input: z.strictObject({}),
    },
    async () => {
      const [projects, teams, shared] = await Promise.all([
        api.get(z.array(projectSchema), "/api/projects?archived=false"),
        myTeams(parts),
        sharedVaults(parts),
      ]);
      return [
        { vault: "own", name: "Your own notes" },
        { vault: "workspace", name: "Notes for everyone in the workspace" },
        ...projects.map(({ key, name }) => ({ vault: `project:${key}`, name })),
        ...teams.map(({ name }) => ({ vault: `team:${name}`, name })),
        ...shared.map(({ id, home }) => ({ vault: id, name: `Shared with you by ${home.name}` })),
      ];
    },
  );

  tools.add(
    "list_notes",
    {
      title: "List notes",
      description: "The folders and notes in a vault, without what is in them.",
      input: z.strictObject({ vault }),
    },
    async ({ vault: ref }) => {
      const found = await openVault(parts, await vaultUrl(parts, ref));
      return {
        folders: found.folders.map(({ id }) => folderPath(found, id)),
        notes: found.notes.map(({ id, title, folderId, tags }) =>
          leaveOutEmpty({ note: id, title, folder: folderPath(found, folderId), tags }),
        ),
      };
    },
  );

  tools.add(
    "get_note",
    {
      title: "Open a note",
      description: "The text of a note in Markdown, with the version you need to replace it.",
      input: z.strictObject({ vault, note }),
    },
    async ({ vault: ref, note: wanted }) => {
      const found = await api.get(openNoteSchema, await noteUrl(parts, ref, wanted));
      return {
        note: found.id,
        title: found.title,
        url: await linkTo(ref, found),
        version: found.version,
        content: found.content,
        ...leaveOutEmpty({
          properties: found.properties,
          linkedFrom: found.backlinks.map(({ title }) => title),
          diagrams: diagramsOf(found.canvas),
          drawing: found.canvas && "What else is on its canvas only shows in the app.",
        }),
        updatedAt: found.updatedAt,
      };
    },
  );

  tools.add(
    "create_note",
    {
      title: "Make a note",
      description: "Makes a note. A name can only be used once in a vault.",
      writes: "adds",
      input: z.strictObject({
        vault,
        title: noteTitleSchema,
        content: z.string().default("").describe("Markdown; [[Name]] links to another note"),
        folder: z.string().default("").describe('Such as "Docs/Specs"; empty for the top'),
      }),
    },
    async ({ vault: ref, title, content, folder }) => {
      const url = await vaultUrl(parts, ref);
      const found = await openVault(parts, url);
      const folderId = folderAt(found, folder);
      const made = await api.send(noteSchema, "POST", `${url}/notes`, { title, folderId });
      if (content !== "") {
        const body = { content, version: made.version };
        await api.send(noteSchema, "PUT", `${url}/notes/${made.id}/content`, body);
      }
      return { note: made.id, title: made.title, url: noteLink(appUrl, found.id, made.id) };
    },
  );

  tools.add(
    "update_note",
    {
      title: "Change a note",
      description:
        "Renames a note, or changes its text: add something at the end, replace one piece, or replace everything.",
      writes: "overwrites",
      input: z.strictObject({ vault, note, title: noteTitleSchema.optional(), ...textChanges }),
    },
    async ({ vault: ref, note: wanted, title, ...changes }) => {
      const url = await noteUrl(parts, ref, wanted);
      const before = await api.get(openNoteSchema, url);
      const text = changedText(before, changes);
      let saved: Note = before;
      if (text) {
        saved = await api.send(noteSchema, "PUT", `${url}/content`, text);
      }
      if (title) {
        saved = await api.send(noteSchema, "PATCH", url, { title });
      }
      return { note: saved.id, title: saved.title, version: saved.version };
    },
  );
}
