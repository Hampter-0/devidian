import type {
  Canvas,
  Note,
  NoteMatch,
  OpenNote,
  Transferred,
  Vault,
  CanvasNode,
} from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  notificationsFixture,
  type NotificationsFixture,
  type TestUser,
} from "../../testing/notifications-fixture.js";

const MINE = "/api/vault";
const PROJECT = "/api/projects/DEV/vault";

let world: NotificationsFixture;

beforeEach(async () => {
  world = await notificationsFixture();
});

afterEach(async () => {
  await world.app.close();
});

const place = { x: 0, y: 0, width: 160, height: 80, color: "blue" as const, parentId: null };
const shape = (id: string, text: string): CanvasNode => ({
  ...place,
  id,
  kind: "shape",
  shape: "rounded",
  icon: "server",
  text,
  textSize: "medium",
});
const drawing: Canvas = {
  nodes: [
    shape("api", "Api of {{title}}"),
    {
      id: "tasks",
      kind: "table",
      x: 300,
      y: 0,
      color: "gray",
      parentId: null,
      text: "tasks",
      columns: [{ id: "c1", text: "hampter_id", type: "uuid", key: "foreign" }],
    },
  ],
  edges: [
    {
      id: "e1",
      source: "api",
      target: "tasks",
      sourceSide: "right",
      targetSide: "c1:left",
      text: "reads",
      color: "gray",
      line: "solid",
      route: "steps",
      start: "none",
      end: "arrow",
    },
  ],
};

async function addNote(title: string, base = MINE) {
  return (await world.call(world.jane, "POST", `${base}/notes`, { title })).json<Note>();
}

function draw(id: string, input: object = {}, base = MINE, actor: TestUser = world.jane) {
  const body = { canvas: drawing, version: 1, ...input };
  return world.call(actor, "PUT", `${base}/notes/${id}/canvas`, body);
}

const open = async (id: string, base = MINE) =>
  (await world.call(world.jane, "GET", `${base}/notes/${id}`)).json<OpenNote>();

describe("the canvas of a note", () => {
  it("is saved next to the text, each with its own version", async () => {
    const { id } = await addNote("Plan");
    expect(await open(id)).toMatchObject({ canvas: null, canvasVersion: 1 });
    expect((await draw(id)).statusCode).toBe(200);
    const text = { content: "Hay", version: 1 };
    const saved = await world.call(world.jane, "PUT", `${MINE}/notes/${id}/content`, text);
    expect(saved.statusCode).toBe(200);
    expect(await open(id)).toMatchObject({
      content: "Hay",
      version: 2,
      canvas: drawing,
      canvasVersion: 2,
    });
    expect((await draw(id)).statusCode).toBe(409);
    expect((await draw(id, { version: 2, canvas: { nodes: [], edges: [] } })).statusCode).toBe(200);
  });

  it("refuses parts that don't fit together", async () => {
    const { id } = await addNote("Plan");
    const [node] = drawing.nodes;
    const wrong: object[] = [
      { nodes: [], edges: drawing.edges },
      { nodes: [node, node], edges: [] },
      { nodes: [{ ...node, parentId: "tasks" }, drawing.nodes[1]], edges: [] },
      { nodes: [{ ...node, color: "red; }" }], edges: [] },
    ];
    for (const canvas of wrong) {
      expect((await draw(id, { canvas })).statusCode).toBe(400);
    }
  });

  it("keeps a diagram with its code and what was dragged in it", async () => {
    const { id } = await addNote("Plan");
    const diagram = {
      id: "flow",
      kind: "diagram",
      diagram: "flow",
      text: "title Cage\nFeed > Clean",
      moved: { Feed: { x: 40, y: -10 } },
      color: "default",
      parentId: null,
      x: 0,
      y: 0,
    };
    const canvas = { nodes: [diagram], edges: [] };
    expect((await draw(id, { canvas })).statusCode).toBe(200);
    expect((await open(id)).canvas).toEqual(canvas);
    const wrong = { nodes: [{ ...diagram, diagram: "hampter" }], edges: [] };
    expect((await draw(id, { canvas: wrong, version: 2 })).statusCode).toBe(400);
  });

  it("is for editors to change and for readers to see", async () => {
    const { id } = await addNote("Plan");
    await draw(id);
    await world.call(world.jane, "POST", `${MINE}/shares`, {
      target: { noteId: id },
      personIds: [world.john.id],
      teamIds: [],
      level: "viewer",
    });
    const mine = (await world.call(world.jane, "GET", MINE)).json<Vault>().id;
    const base = `/api/vaults/${mine}`;
    const seen = await world.call(world.john, "GET", `${base}/notes/${id}`);
    expect(seen.json<OpenNote>().canvas).toEqual(drawing);
    expect((await draw(id, { version: 2 }, base, world.john)).statusCode).toBe(403);
    expect((await draw(id, { version: 2 }, MINE, world.john)).statusCode).toBe(404);
  });

  it("goes along with a copy, to another vault and into a note from a template", async () => {
    const { id } = await addNote("Plan");
    await draw(id);
    const twin = await world.call(world.jane, "POST", `${MINE}/notes/${id}/duplicate`);
    expect(twin.json<Note>().canvas).toEqual(drawing);

    const vaultId = (await world.call(world.jane, "GET", PROJECT)).json<Vault>().id;
    const input = { vaultId, copy: true };
    const copy = await world.call(world.jane, "POST", `${MINE}/notes/${id}/transfer`, input);
    expect((await open(copy.json<Transferred>().id, PROJECT)).canvas).toEqual(drawing);

    const template = { id, day: "2026-12-24", time: "09:00" };
    const body = { title: "Cage", template };
    const made = await world.call(world.jane, "POST", `${MINE}/notes`, body);
    expect(made.json<Note>().canvas?.nodes[0]?.text).toBe("Api of Cage");
  });

  it("goes along in a template of a project, with its variables", async () => {
    const { id } = await addNote("Plan", PROJECT);
    const canvas = { nodes: [shape("a", "{{project}} for {{client}}")], edges: [] };
    await draw(id, { canvas }, PROJECT);
    const template = await world.call(world.jane, "POST", "/api/project-templates", {
      name: "Hampter",
      description: "",
      shared: false,
      projectKey: "DEV",
      parts: ["notes"],
    });
    const { id: templateId, variables } = template.json<{ id: string; variables: string[] }>();
    expect(variables).toEqual(["client"]);
    await world.call(world.jane, "POST", "/api/projects", {
      name: "Cage",
      key: "CAGE",
      color: "#22c55e",
      template: { id: templateId, startDate: "2027-01-01", values: { client: "Jane" } },
    });
    const base = "/api/projects/CAGE/vault";
    const [note] = (await world.call(world.jane, "GET", base)).json<Vault>().notes;
    expect((await open(note?.id ?? "", base)).canvas?.nodes[0]?.text).toBe("Cage for Jane");
  });

  it("is found by what is written on it, not by how it is drawn", async () => {
    const { id } = await addNote("Plan");
    await draw(id);
    const search = async (words: string) =>
      (await world.call(world.jane, "GET", `${MINE}/search?q=${words}`)).json<NoteMatch[]>();
    expect((await search("hampter_id")).map((match) => match.id)).toEqual([id]);
    expect(await search("rounded")).toEqual([]);
    const everywhere = await world.call(world.jane, "GET", "/api/search?q=reads");
    expect(everywhere.json<{ notes: { id: string }[] }>().notes.map((one) => one.id)).toEqual([id]);
  });
});
