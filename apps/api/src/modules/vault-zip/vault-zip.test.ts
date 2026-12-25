import {
  attachmentIdsIn,
  type Note,
  type OpenNote,
  type Vault,
  type VaultImport,
} from "@devidian/shared";
import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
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

const read = async <T>(url: string) => (await world.call(world.jane, "GET", url)).json<T>();

async function open(base: string, title: string) {
  const { notes } = await read<Vault>(base);
  const id = notes.find((note) => note.title === title)?.id ?? "";
  return read<OpenNote>(`${base}/notes/${id}`);
}

function send(zip: Uint8Array, base = MINE, query = "", actor: TestUser = world.jane) {
  return world.app.inject({
    method: "POST",
    url: `${base}/import${query}`,
    headers: { cookie: actor.cookie, "content-type": "application/zip" },
    payload: Buffer.from(zip),
  });
}

const pack = (files: Record<string, string>) =>
  zipSync(Object.fromEntries(Object.entries(files).map(([path, text]) => [path, strToU8(text)])));

async function addNote(input: object, content: string) {
  const { id } = (await world.call(world.jane, "POST", `${MINE}/notes`, input)).json<Note>();
  await world.call(world.jane, "PUT", `${MINE}/notes/${id}/content`, { content, version: 1 });
  return id;
}

async function fill() {
  const file = await world.app.inject({
    method: "POST",
    url: `${MINE}/files?name=${encodeURIComponent("my cage.txt")}`,
    headers: { cookie: world.jane.cookie, "content-type": "application/octet-stream" },
    payload: Buffer.from("hampter"),
  });
  const path = `/api/attachments/${file.json<{ id: string }>().id}/file`;
  const folder = await world.call(world.jane, "POST", `${MINE}/folders`, { name: "Care" });
  const folderId = folder.json<{ id: string }>().id;
  const food = await addNote(
    { title: "Food: hay?", folderId },
    `See [[Water]] ![my cage.txt](${path})`,
  );
  await addNote({ title: "Water" }, "Goes with [[Food: hay?|the food]]\n\n![[Food: hay?#^canvas]]");
  const properties = [
    { type: "tags", name: "tags", value: ["pets"] },
    { type: "number", name: "Weight", value: 30 },
    { type: "date", name: "Born", value: "2026-01-02" },
    { type: "checkbox", name: "Happy", value: true },
    { type: "list", name: "Toys", value: ["Wheel", "Tunnel"] },
    { type: "datetime", name: "Seen", value: "2026-12-24T10:30" },
    { type: "text", name: "Colour", value: "Golden: brown" },
  ];
  const body = { properties, before: [] };
  await world.call(world.jane, "PUT", `${MINE}/notes/${food}/properties`, body);
  const canvas = {
    nodes: [
      {
        id: "a",
        kind: "table",
        x: 10,
        y: 20,
        color: "blue",
        parentId: null,
        text: "hampters",
        columns: [{ id: "c", text: "id", type: "uuid", key: "primary" }],
      },
    ],
    edges: [],
  };
  await world.call(world.jane, "PUT", `${MINE}/notes/${food}/canvas`, { canvas, version: 1 });
  return { properties, canvas };
}

describe("exporting a vault", () => {
  it("gives markdown files that others can read", async () => {
    await fill();
    const sent = await world.call(world.jane, "GET", `${MINE}/export`);
    expect(sent.headers["content-type"]).toBe("application/zip");
    const files = unzipSync(sent.rawPayload);
    expect(Object.keys(files).sort()).toEqual([
      "Care/Food- hay-.canvas",
      "Care/Food- hay-.md",
      "Water.md",
      "attachments/my cage.txt",
    ]);
    const food = strFromU8(files["Care/Food- hay-.md"] ?? new Uint8Array());
    expect(food).toContain('devidian-title: "Food: hay?"');
    expect(food).toContain("Weight: 30");
    expect(food).toContain("![my cage.txt](../attachments/my%20cage.txt)");
    const water = strFromU8(files["Water.md"] ?? new Uint8Array());
    expect(water).toBe("Goes with [[Food- hay-|the food]]\n\n![[Food- hay-.canvas]]");
    const drawing = strFromU8(files["Care/Food- hay-.canvas"] ?? new Uint8Array());
    expect(JSON.parse(drawing)).toMatchObject({ nodes: [{ type: "text", x: 10, y: 20 }] });
    expect(strFromU8(files["attachments/my cage.txt"] ?? new Uint8Array())).toBe("hampter");
  });

  it("comes back the same in another vault", async () => {
    const { properties, canvas } = await fill();
    const zip = (await world.call(world.jane, "GET", `${MINE}/export`)).rawPayload;
    const sent = await send(zip, PROJECT);
    expect(sent.json<VaultImport>()).toEqual({ notes: 2, folders: 1, files: 1, skipped: [] });
    const food = await open(PROJECT, "Food: hay?");
    expect(food).toMatchObject({ properties, canvas });
    const [file = ""] = attachmentIdsIn(food.content);
    expect(food.content).toBe(`See [[Water]] ![my cage.txt](/api/attachments/${file}/file)`);
    const opened = await world.call(world.john, "GET", `/api/attachments/${file}/file`);
    expect(opened.body).toBe("hampter");
    const water = await open(PROJECT, "Water");
    expect(water.content).toBe("Goes with [[Food: hay?|the food]]\n\n![[Food: hay?#^canvas]]");
  });
});

describe("importing notes", () => {
  it("reads a vault from another app", async () => {
    const zip = pack({
      "Vault/.settings/app.json": "{}",
      "Vault/Home.md":
        "---\ntags: [pets, home]\naliases: Start\nrating: 4\n---\nSee [[Pets/Hampter|him]] and [him](Pets/Hampter.md)\n\n![[hampter.png|300]] `[[Pets/Hampter]]` [web](https://example.com)",
      "Vault/Pets/Hampter.md": "# Hampter\n![](../img/hampter.png)\n[[Nobody]]",
      "Vault/Pets/Plan.canvas": JSON.stringify({
        nodes: [
          { id: "1", type: "text", text: "Hay", x: 0, y: 0, width: 200, height: 60, color: "4" },
          { id: "2", type: "file", file: "Pets/Hampter.md", x: 300, y: 0, width: 200, height: 60 },
        ],
        edges: [{ id: "e", fromNode: "1", fromSide: "right", toNode: "2", toSide: "left" }],
      }),
      "Vault/img/hampter.png": "png",
      "Vault/img/unused.png": "png",
    });
    const sent = await send(zip);
    expect(sent.json<VaultImport>()).toEqual({
      notes: 3,
      folders: 1,
      files: 1,
      skipped: [{ path: "img/unused.png", reason: "no note shows it" }],
    });
    const home = await open(MINE, "Home");
    const [file = ""] = attachmentIdsIn(home.content);
    const shown = `![hampter.png](/api/attachments/${file}/file)`;
    expect(home.content).toBe(
      `See [[Hampter|him]] and [[Hampter|him]]\n\n${shown} \`[[Pets/Hampter]]\` [web](https://example.com)`,
    );
    expect(home.properties).toEqual([
      { type: "tags", name: "tags", value: ["pets", "home"] },
      { type: "text", name: "aliases", value: "Start" },
      { type: "number", name: "rating", value: 4 },
    ]);
    expect((await open(MINE, "Hampter")).content).toBe(`# Hampter\n${shown}\n[[Nobody]]`);
    const plan = await open(MINE, "Plan");
    expect(plan.canvas?.nodes.map(({ text }) => text)).toEqual(["Hay", "Hampter"]);
    expect(plan.canvas?.edges).toHaveLength(1);
  });

  it("goes in a folder, next to what is there, with names that are free", async () => {
    await addNote({ title: "Food" }, "Mine");
    const folder = await world.call(world.jane, "POST", `${MINE}/folders`, { name: "In" });
    const folderId = folder.json<{ id: string }>().id;
    const zip = pack({ "Food.md": "New", "a/Same.md": "See [[Food]]", "b/Same.md": "Other" });
    await send(zip, MINE, `?folderId=${folderId}`);
    const { notes, folders } = await read<Vault>(MINE);
    expect(notes.map(({ title }) => title).sort()).toEqual(["Food", "Food 2", "Same", "Same 2"]);
    expect(notes.find(({ title }) => title === "Food 2")?.folderId).toBe(folderId);
    expect(folders.filter(({ parentId }) => parentId === folderId)).toHaveLength(2);
    expect((await open(MINE, "Same")).content).toBe("See [[Food 2]]");
    await send(pack({ "a/More.md": "" }), MINE, `?folderId=${folderId}`);
    expect((await read<Vault>(MINE)).folders).toHaveLength(3);
  });

  it("refuses what isn't a zip and people who can't write there", async () => {
    expect((await send(strToU8("hampter"))).statusCode).toBe(400);
    const zip = pack({ "../../Food.md": "Hay" });
    expect((await send(zip)).statusCode).toBe(201);
    const id = await addNote({ title: "Shared" }, "");
    await world.call(world.jane, "POST", `${MINE}/shares`, {
      target: { noteId: id },
      personIds: [world.john.id],
      teamIds: [],
      level: "editor",
    });
    const base = `/api/vaults/${(await read<Vault>(MINE)).id}`;
    expect((await send(zip, base, "", world.john)).statusCode).toBe(403);
    const seen = await world.call(world.john, "GET", `${base}/export`);
    expect(Object.keys(unzipSync(seen.rawPayload))).toEqual(["Shared.md"]);
  });
});
