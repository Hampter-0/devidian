import {
  attachmentPath,
  canvasFileIds,
  type Canvas,
  type Note,
  type OpenNote,
  type Vault,
} from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  notificationsFixture,
  type NotificationsFixture,
  type TestUser,
} from "../../testing/notifications-fixture.js";

const MINE = "/api/vault";
const PROJECT = "/api/projects/DEV/vault";
const HOUR = 60 * 60 * 1000;

let world: NotificationsFixture;

beforeEach(async () => {
  world = await notificationsFixture();
});

afterEach(async () => {
  await world.app.close();
});

const place = { x: 0, y: 0, color: "default" as const, parentId: null, text: "" };
const box = { ...place, width: 80, height: 80 };

function drawingWith(file: string): Canvas {
  return {
    nodes: [
      { ...box, id: "image", kind: "image", text: "cage.png", src: attachmentPath(file) },
      { ...box, id: "icon", kind: "icon", icon: "house", textSize: 14, bundles: ["b"] },
      { ...box, id: "phone", kind: "device", device: "phone", color: "#aabbcc" },
      {
        ...box,
        id: "sketch",
        kind: "sketch",
        brush: "pen",
        points: [0, 0, 80, 80],
        drawnWidth: 80,
        drawnHeight: 80,
      },
      { ...place, id: "point", kind: "point" },
    ],
    edges: [
      {
        id: "line",
        source: "image",
        sourceSide: "right",
        target: "point",
        targetSide: "any",
        text: "",
        color: "default",
        line: "solid",
        route: "steps",
        start: "none",
        end: "arrow",
        lineWidth: "xl",
      },
    ],
  };
}

async function setUp() {
  const sent = await world.app.inject({
    method: "POST",
    url: `${MINE}/files?name=cage.png`,
    headers: { cookie: world.jane.cookie, "content-type": "application/octet-stream" },
    payload: Buffer.from("hampter"),
  });
  const file = sent.json<{ id: string }>().id;
  const made = await world.call(world.jane, "POST", `${MINE}/notes`, { title: "Plan" });
  const { id } = made.json<Note>();
  const canvas = drawingWith(file);
  await world.call(world.jane, "PUT", `${MINE}/notes/${id}/canvas`, { canvas, version: 1 });
  return { id, file, canvas };
}

const read = async <T>(url: string) => (await world.call(world.jane, "GET", url)).json<T>();
const statusOf = async (file: string, actor: TestUser) =>
  (await world.call(actor, "GET", attachmentPath(file))).statusCode;

async function cleanUp() {
  await world.services.vaultFiles.cleanUp(new Date(Date.now() + HOUR));
  await world.services.vaultFiles.cleanUp(new Date(Date.now() + 100 * HOUR));
}

describe("images on a canvas", () => {
  it("stay as long as the canvas shows them, for who can see the note", async () => {
    const { id, file, canvas } = await setUp();
    expect((await read<OpenNote>(`${MINE}/notes/${id}`)).canvas).toEqual(canvas);
    await cleanUp();
    expect(await statusOf(file, world.jane)).toBe(200);
    expect(await statusOf(file, world.john)).toBe(404);
    await world.call(world.jane, "POST", `${MINE}/shares`, {
      target: { noteId: id },
      personIds: [world.john.id],
      teamIds: [],
      level: "viewer",
    });
    expect(await statusOf(file, world.john)).toBe(200);
  });

  it("go along to another vault", async () => {
    const { id, file } = await setUp();
    const { id: vaultId } = await read<Vault>(PROJECT);
    await world.call(world.jane, "POST", `${MINE}/notes/${id}/transfer`, { vaultId, copy: false });
    const [moved = ""] = canvasFileIds((await read<OpenNote>(`${PROJECT}/notes/${id}`)).canvas);
    expect(moved).not.toBe(file);
    await cleanUp();
    expect(await statusOf(moved, world.john)).toBe(200);
  });

  it("come back from a zip file with the rest of the drawing", async () => {
    const { canvas } = await setUp();
    const zip = (await world.call(world.jane, "GET", `${MINE}/export`)).rawPayload;
    const sent = await world.app.inject({
      method: "POST",
      url: `${PROJECT}/import`,
      headers: { cookie: world.jane.cookie, "content-type": "application/zip" },
      payload: zip,
    });
    expect(sent.json()).toMatchObject({ notes: 1, files: 1, skipped: [] });
    const { notes } = await read<Vault>(PROJECT);
    const back = await read<OpenNote>(`${PROJECT}/notes/${notes[0]?.id ?? ""}`);
    const [file = ""] = canvasFileIds(back.canvas);
    expect(back.canvas).toEqual(drawingWith(file));
    expect(back.canvas?.nodes).toHaveLength(canvas.nodes.length);
    expect(await statusOf(file, world.john)).toBe(200);
  });

  it("come along with a template of the project", async () => {
    const { id } = await setUp();
    const { id: vaultId } = await read<Vault>(PROJECT);
    await world.call(world.jane, "POST", `${MINE}/notes/${id}/transfer`, { vaultId, copy: false });
    const made = await world.call(world.jane, "POST", "/api/project-templates", {
      name: "Hampter",
      description: "",
      shared: false,
      projectKey: "DEV",
      parts: ["notes"],
    });
    await world.call(world.jane, "POST", "/api/projects", {
      name: "New cage",
      key: "NEW",
      color: "#22c55e",
      template: { id: made.json<{ id: string }>().id, startDate: "2027-03-01", values: {} },
    });
    const { notes } = await read<Vault>("/api/projects/NEW/vault");
    const url = `/api/projects/NEW/vault/notes/${notes[0]?.id ?? ""}`;
    const [file = ""] = canvasFileIds((await read<OpenNote>(url)).canvas);
    expect(await statusOf(file, world.jane)).toBe(200);
  });

  it("only come from here", async () => {
    const { id, canvas } = await setUp();
    const nodes = canvas.nodes.map((node) => ({ ...node, src: "https://example.com/cage.png" }));
    const body = { canvas: { ...canvas, nodes }, version: 2 };
    const sent = await world.call(world.jane, "PUT", `${MINE}/notes/${id}/canvas`, body);
    expect(sent.statusCode).toBe(400);
  });
});
