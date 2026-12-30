import { randomUUID } from "node:crypto";
import {
  CANVAS_CODE_MAX,
  CANVAS_DIAGRAMS,
  noteSchema,
  openNoteSchema,
  type Canvas,
} from "@devidian/shared";
import { z } from "zod";
import type { ToolParts } from "./tool-parts.js";
import { ToolProblem } from "./tool-problem.js";
import { noteUrl } from "./vault-ref.js";

// How big a diagram gets is only known once it is drawn, so the next one goes well below it.
const ROOM = 1200;

const CODE_HELP = [
  "One thing per line, such as:",
  "title Shop",
  "direction right",
  "Server { Api [icon: server, color: blue] }  (a group, with the brackets on lines of their own)",
  "Visitor [icon: user] > Api: asks",
  "Api > Database, Mail",
  "--> is a dashed line. Colours: blue, green, red, orange, yellow, purple, pink, gray.",
  "Icons are Lucide names or logos such as docker, github, postgresql.",
  "In a flow, a thing can have [shape: diamond] or [shape: oval].",
  "Entities are tables: users { id uuid pk } on separate lines, and users.team_id > teams.id.",
  "A sequence is only messages, in order: Client > Server: Question.",
].join("\n");

export function diagramsOf(canvas: Canvas | null) {
  return (canvas?.nodes ?? []).flatMap((node) => {
    if (node.kind !== "diagram") {
      return [];
    }
    return [{ diagram: node.id, kind: node.diagram, code: node.text }];
  });
}

function below({ nodes }: Canvas) {
  const free = nodes.filter(({ parentId }) => parentId === null).map(({ y }) => y + ROOM);
  return Math.max(0, ...free);
}

export function addDrawingTools(parts: ToolParts) {
  const { tools, api } = parts;

  tools.add(
    "draw_diagram",
    {
      title: "Draw a diagram",
      description: `Draws a diagram on the canvas of a note from code, or changes one that is there.\n${CODE_HELP}`,
      writes: "overwrites",
      input: z.strictObject({
        vault: z.string().describe("The vault, as in list_vaults"),
        note: z.string().describe("The id of the note, or its name"),
        kind: z.enum(CANVAS_DIAGRAMS),
        code: z.string().trim().min(1).max(CANVAS_CODE_MAX),
        diagram: z
          .string()
          .optional()
          .describe("The diagram to replace, from get_note; without it a new one is added"),
      }),
    },
    async ({ vault, note, kind, code, diagram }) => {
      const url = await noteUrl(parts, vault, note);
      const { canvas: drawn, canvasVersion } = await api.get(openNoteSchema, url);
      const canvas = drawn ?? { nodes: [], edges: [] };
      const old = canvas.nodes.find((node) => node.kind === "diagram" && node.id === diagram);
      if (diagram && !old) {
        throw new ToolProblem("That diagram isn't on this note. get_note lists them.");
      }
      const place = old ?? { x: 0, y: below(canvas), color: "default" as const, parentId: null };
      const { x, y, color, parentId } = place;
      const id = diagram ?? randomUUID();
      const made = {
        id,
        kind: "diagram" as const,
        diagram: kind,
        x,
        y,
        color,
        parentId,
        text: code,
      };
      const nodes = [...canvas.nodes.filter((node) => node.id !== id), made];
      const body = { canvas: { ...canvas, nodes }, version: canvasVersion };
      const saved = await api.send(noteSchema, "PUT", `${url}/canvas`, body);
      return { note: saved.id, diagram: id };
    },
  );
}
