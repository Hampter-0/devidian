import { randomUUID } from "node:crypto";
import {
  STICKY_NAME_MAX,
  STICKY_TEXT_MAX,
  sprintSchema,
  stickyBoardSchema,
  stickyLayoutSchema,
  taskRef,
  type StickyBoard,
} from "@devidian/shared";
import { z } from "zod";
import { findByName } from "./find-by-name.js";
import { projectUrl } from "./project-details.js";
import { projectInput } from "./project-tools.js";
import { boardInput, boardLink, colorId, noteOn, openBoard, stickiesUrl } from "./sticky-board.js";
import { freePlaces, heightFor } from "./sticky-places.js";
import { sprintId } from "./task-changes.js";
import type { ToolParts } from "./tool-parts.js";

const NOTES_MAX = 50;
const SECTION = { width: 640, height: 720, gap: 40 };

const text = z.string().trim().min(1).max(STICKY_TEXT_MAX).describe("Plain text, best kept short");
const color = z.string().optional().describe("The name of a colour, such as yellow");
const name = z.string().trim().min(1).max(STICKY_NAME_MAX);

const topOf = ({ notes }: StickyBoard) => Math.max(0, ...notes.map(({ z: height }) => height)) + 1;

// Free places in a section, which grows when it is full.
function placesIn(board: StickyBoard, wanted: string | undefined, count: number) {
  const section = wanted && findByName(board.sections, wanted, "section");
  if (!section) {
    return { places: freePlaces(board, undefined, count), sections: [] };
  }
  const places = freePlaces(board, section, count);
  const height = heightFor(section, places);
  if (!height) {
    return { places, sections: [] };
  }
  return { places, sections: [{ id: section.id, height }] };
}

export function addWriteStickyTools({ tools, api, appUrl }: ToolParts) {
  tools.add(
    "create_sticky_board",
    {
      title: "Make a sticky board",
      description:
        "Makes a board for sticky notes. A retro has Went well, Could be better and Actions; planning has Now, Next and Later; blank has the sections you name.",
      writes: "adds",
      input: z.strictObject({
        project: projectInput,
        name,
        layout: stickyLayoutSchema.default("blank"),
        sections: z.array(name).max(10).default([]).describe("Names of sections to add"),
      }),
    },
    async ({ project, sections, ...input }) => {
      const url = `${stickiesUrl(project)}/boards`;
      const made = await api.send(stickyBoardSchema, "POST", url, input);
      const step = SECTION.width + SECTION.gap;
      const added = sections.map((section, index) => ({
        id: randomUUID(),
        name: section,
        x: (made.sections.length + index) * step,
        y: 0,
        width: SECTION.width,
        height: SECTION.height,
      }));
      if (added.length > 0) {
        await api.send(stickyBoardSchema, "POST", `${url}/${made.id}/changes`, { sections: added });
      }
      return {
        board: made.id,
        name: made.name,
        url: boardLink(appUrl, project, made.id),
        sections: [...made.sections, ...added].map((section) => section.name),
      };
    },
  );

  tools.add(
    "add_sticky_notes",
    {
      title: "Add sticky notes",
      description:
        "Puts sticky notes on a board, next to those that are there. Without a section they go below the sections.",
      writes: "adds",
      input: z.strictObject({
        project: projectInput,
        board: boardInput,
        section: z.string().optional().describe("The name of the section to put them in"),
        notes: z.array(z.strictObject({ text, color })).min(1).max(NOTES_MAX),
      }),
    },
    async ({ project, board: wanted, section, notes }) => {
      const { board, boardUrl } = await openBoard(api, project, wanted);
      const { places, sections } = placesIn(board, section, notes.length);
      const top = topOf(board);
      const [first] = board.colors;
      const added = places.flatMap((place, index) => {
        const note = notes[index];
        if (!note) {
          return [];
        }
        const noteColor = colorId(board.colors, note.color ?? first?.id ?? "");
        return [{ id: randomUUID(), text: note.text, color: noteColor, ...place, z: top + index }];
      });
      const changes = { notes: added, sections };
      await api.send(stickyBoardSchema, "POST", `${boardUrl}/changes`, changes);
      return { board: board.id, notes: added.map((note) => ({ note: note.id, text: note.text })) };
    },
  );

  tools.add(
    "update_sticky_note",
    {
      title: "Change a sticky note",
      description: "Changes the text or colour of a sticky note, or moves it to another section.",
      writes: "overwrites",
      input: z.strictObject({
        project: projectInput,
        board: boardInput,
        note: z.string().describe("Its id, from get_sticky_board"),
        text: text.optional(),
        color,
        section: z.string().optional().describe("The name of the section to move it to"),
      }),
    },
    async ({ project, board: wanted, note: id, text: newText, color: newColor, section }) => {
      const { board, boardUrl } = await openBoard(api, project, wanted);
      const note = noteOn(board, id);
      const { places, sections } = placesIn(board, section, 1);
      const change = {
        id: note.id,
        text: newText,
        color: newColor && colorId(board.colors, newColor),
        ...(section && { ...places[0], z: topOf(board) }),
      };
      const changes = { notes: [change], sections };
      await api.send(stickyBoardSchema, "POST", `${boardUrl}/changes`, changes);
      return { board: board.id, note: note.id };
    },
  );

  tools.add(
    "make_tasks_from_stickies",
    {
      title: "Make tasks from sticky notes",
      description:
        "Makes a task of each of these sticky notes. The first line is its title and the rest its description. A note that is a task already is left alone.",
      writes: "adds",
      input: z.strictObject({
        project: projectInput,
        board: boardInput,
        notes: z.array(z.string()).min(1).max(100).describe("Their ids, from get_sticky_board"),
        sprint: z.string().default("backlog").describe('A name, "current", or "backlog"'),
      }),
    },
    async ({ project, board: wanted, notes, sprint }) => {
      const { board, boardUrl } = await openBoard(api, project, wanted);
      const noteIds = notes.map((id) => noteOn(board, id).id);
      const sprints = await api.get(z.array(sprintSchema), `${projectUrl(project)}/sprints`);
      const body = { noteIds, sprintId: sprintId(sprint, { sprints }) };
      const after = await api.send(stickyBoardSchema, "POST", `${boardUrl}/tasks`, body);
      return after.notes.flatMap(({ id, task }) => {
        if (!task || !noteIds.includes(id)) {
          return [];
        }
        return [{ note: id, task: taskRef(task.projectKey, task.number), title: task.title }];
      });
    },
  );
}
