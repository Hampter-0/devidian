import {
  attachmentIdsIn,
  type Field,
  type Label,
  type Note,
  type OpenNote,
  type Planning,
  type ProjectTemplate,
  type Task,
  type Vault,
} from "@devidian/shared";
import { projectTemplate, storedFile } from "@devidian/db";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addUser } from "../../testing/members-fixture.js";
import {
  notificationsFixture,
  type NotificationsFixture,
  type TestUser,
} from "../../testing/notifications-fixture.js";

const ALL = ["sections", "labels", "fields", "tasks", "dates", "assignees", "notes", "meetings"];
const URL = "/api/project-templates";

let world: NotificationsFixture;

beforeEach(async () => {
  world = await notificationsFixture();
});

afterEach(async () => {
  await world.app.close();
});

const read = async <T>(url: string, actor: TestUser = world.jane) =>
  (await world.call(actor, "GET", url)).json<T>();

async function save(changes: object = {}, actor: TestUser = world.jane) {
  const body = { name: "Hampter", description: "", shared: false, projectKey: "DEV", parts: ALL };
  const made = await world.call(actor, "POST", URL, { ...body, ...changes });
  expect(made.statusCode).toBe(201);
  return made.json<ProjectTemplate>();
}

function start(template: { id: string }, more: object = {}, actor: TestUser = world.jane) {
  const { startDate = "2027-03-01", values = {}, ...rest } = more as Record<string, unknown>;
  return world.call(actor, "POST", "/api/projects", {
    name: "New | cage",
    key: "NEW",
    color: "#22c55e",
    template: { id: template.id, startDate, values },
    ...rest,
  });
}

const tasksOf = (key: string) => read<Task[]>(`/api/projects/${key}/tasks?filter=all`);

async function upload(url: string, name: string) {
  const made = await world.app.inject({
    method: "POST",
    url: `${url}?name=${encodeURIComponent(name)}`,
    headers: { cookie: world.jane.cookie, "content-type": "application/octet-stream" },
    payload: Buffer.from("hampter"),
  });
  return made.json<{ id: string }>().id;
}

async function addNote(title: string, content: string, folderId: string | null = null) {
  const base = "/api/projects/DEV/vault/notes";
  const note = (await world.call(world.jane, "POST", base, { title, folderId })).json<Note>();
  await world.call(world.jane, "PUT", `${base}/${note.id}/content`, { content, version: 1 });
  return note;
}

describe("what a project gets from a template", () => {
  it("gets the sections, labels and tasks, all still to do", async () => {
    const section = (
      await world.call(world.jane, "POST", "/api/projects/DEV/sections", { name: "To do" })
    ).json<{ id: string }>();
    const labels = await read<Label[]>("/api/projects/DEV/labels");
    const [first] = labels;
    await world.call(world.jane, "DELETE", `/api/projects/DEV/labels/${labels[1]?.id ?? ""}`);
    const gone = await world.addTask("Gone");
    const cage = await world.addTask("Clean the cage", {
      sectionId: section.id,
      labelIds: [first?.id],
      priority: "high",
      estimate: 3,
      description: "Of {{project}}",
      completed: true,
    });
    const hay = await world.addTask("Buy hay");
    await world.call(world.jane, "PATCH", `/api/projects/DEV/tasks/${String(hay.number)}`, {
      parentId: cage.id,
    });
    await world.call(world.jane, "DELETE", `/api/projects/DEV/tasks/${String(gone.number)}`);

    const template = await save();
    expect(template.counts).toMatchObject({ sections: 1, labels: 5, tasks: 2 });
    expect((await start(template)).statusCode).toBe(201);

    const [sections, newLabels, tasks] = await Promise.all([
      read<{ id: string; name: string }[]>("/api/projects/NEW/sections"),
      read<Label[]>("/api/projects/NEW/labels"),
      tasksOf("NEW"),
    ]);
    expect(sections.map(({ name }) => name)).toEqual(["To do"]);
    expect(newLabels).toHaveLength(5);
    const copy = tasks.find(({ title }) => title === "Clean the cage");
    expect(copy).toMatchObject({
      number: 1,
      sectionId: sections[0]?.id,
      labels: [{ name: first?.name }],
      priority: "high",
      estimate: 3,
      description: "Of New | cage",
      completed: false,
    });
    expect(tasks.find(({ title }) => title === "Buy hay")).toMatchObject({
      number: 2,
      parentId: copy?.id,
    });
    const next = await world.call(world.jane, "POST", "/api/projects/NEW/tasks", { title: "More" });
    expect(next.json<Task>().number).toBe(3);
  });

  it("counts the dates from the start date and keeps who waits for what", async () => {
    const hay = await world.addTask("Buy hay", {
      startDate: "2026-12-01",
      dueDate: "2026-12-03",
      dueTime: "09:30",
    });
    const cage = await world.addTask("Clean the cage", {
      dueDate: "2026-12-10",
      repeat: { kind: "daily" },
    });
    await world.call(world.jane, "PUT", `/api/tasks/${cage.id}/blocked-by/${hay.id}`);

    await start(await save());
    const tasks = await tasksOf("NEW");
    const newHay = tasks.find(({ title }) => title === "Buy hay");
    const newCage = tasks.find(({ title }) => title === "Clean the cage");
    expect(newHay).toMatchObject({
      startDate: "2027-03-01",
      dueDate: "2027-03-03",
      dueTime: "09:30",
    });
    expect(newCage).toMatchObject({ dueDate: "2027-03-10", repeat: { kind: "daily" } });

    const without = await save({ parts: ["tasks"] });
    await start(without, { key: "BARE" });
    expect((await tasksOf("BARE"))[0]).toMatchObject({ dueDate: null, dueTime: null });
  });

  it("only assigns who can see the new project", async () => {
    await world.addTask("Clean the cage", { assigneeIds: [world.jane.id, world.john.id] });
    const template = await save();
    await start(template);
    expect((await tasksOf("NEW"))[0]?.assignees.map(({ name }) => name)).toEqual(["Jane Doe"]);
    await start(template, { key: "BOTH", memberIds: [world.john.id] });
    expect((await tasksOf("BOTH"))[0]?.assignees).toHaveLength(2);
    expect(await world.inbox(world.john)).toHaveLength(1);
  });

  it("copies custom fields with their values and what they point to", async () => {
    const add = async (input: object) =>
      (await world.call(world.jane, "POST", "/api/projects/DEV/fields", input)).json<Field>();
    const size = await add({
      name: "Size",
      type: "single_select",
      options: [{ name: "Big", color: "#7c5cff" }],
    });
    const points = await add({ name: "Points", type: "number" });
    await add({
      name: "Double",
      type: "formula",
      config: { expression: `Add({field:${points.id}}, {field:${points.id}})` },
    });
    const day = await add({ name: "Day", type: "date" });
    const about = await add({ name: "About", type: "reference", config: { source: "tasks" } });
    const code = await add({ name: "Code", type: "id", config: { prefix: "H" } });
    const shared = await add({ name: "Shared", type: "text", inLibrary: true });
    const hay = await world.addTask("Buy hay", { dueDate: "2026-12-01" });
    const cage = await world.addTask("Clean the cage");
    const values: [Field, unknown][] = [
      [size, size.options[0]?.id],
      [points, 4],
      [day, "2026-12-05"],
      [about, [hay.id]],
      [shared, "hampter"],
    ];
    for (const [field, value] of values) {
      const url = `/api/projects/DEV/tasks/${String(cage.number)}/fields/${field.id}`;
      expect((await world.call(world.jane, "PUT", url, { value })).statusCode).toBeLessThan(300);
    }

    await start(await save());
    const fields = await read<Field[]>("/api/projects/NEW/fields");
    const tasks = await tasksOf("NEW");
    const id = (name: string) => fields.find((field) => field.name === name)?.id ?? "";
    expect(fields.map(({ name }) => name)).toEqual([
      "Size",
      "Points",
      "Double",
      "Day",
      "About",
      "Code",
      "Shared",
    ]);
    expect(id("Shared")).toBe(shared.id);
    expect([id("Size"), id("Code")]).not.toContain(size.id);
    expect(id("Code")).not.toBe(code.id);
    const copy = tasks.find(({ title }) => title === "Clean the cage");
    const newHay = tasks.find(({ title }) => title === "Buy hay");
    expect(copy?.fields).toMatchObject({
      [id("Size")]: fields[0]?.options[0]?.id,
      [id("Points")]: 4,
      [id("Double")]: 8,
      [id("Day")]: "2027-03-05",
      [id("About")]: [newHay?.id],
      [id("Shared")]: "hampter",
    });
    expect(tasks.map((task) => task.fields[id("Code")]).sort()).toEqual([1, 2]);
  });

  it("fills in the notes, their titles and the links between them", async () => {
    const vault = "/api/projects/DEV/vault";
    const folder = (
      await world.call(world.jane, "POST", `${vault}/folders`, { name: "Of {{client}}" })
    ).json<{ id: string }>();
    await addNote("{{project}} plan", "For {{Client}}, by {{unknown}}. {{date}}", folder.id);
    await addNote("Checklist", "- [ ] Read [[{{project}} plan]] on {{startdate:D MMMM}}");

    const template = await save();
    expect(template.variables).toEqual(["client", "unknown"]);
    await start(template, { values: { client: "Hampter Inc" } });

    const made = await read<Vault>("/api/projects/NEW/vault");
    expect(made.folders.map(({ name }) => name)).toEqual(["Of Hampter Inc"]);
    const plan = made.notes.find(({ title }) => title === "New cage plan");
    expect(plan?.folderId).toBe(made.folders[0]?.id);
    const opened = await read<OpenNote>(`/api/projects/NEW/vault/notes/${plan?.id ?? ""}`);
    expect(opened.content).toBe("For Hampter Inc, by {{unknown}}. {{date}}");
    expect(opened.backlinks.map(({ title }) => title)).toEqual(["Checklist"]);
    const list = made.notes.find(({ title }) => title === "Checklist");
    const { content } = await read<OpenNote>(`/api/projects/NEW/vault/notes/${list?.id ?? ""}`);
    expect(content).toBe("- [ ] Read [[New cage plan]] on 1 March");
  });

  it("keeps the files, also when the first project is gone", async () => {
    const cage = await world.addTask("Clean the cage");
    await upload(`/api/tasks/${cage.id}/attachments`, "cage.pdf");
    const inNote = await upload("/api/projects/DEV/vault/files", "plan.png");
    await addNote("Plan", `![plan.png](/api/attachments/${inNote}/file)`);
    const template = await save();
    expect(template.counts.files).toBe(2);

    await world.call(world.jane, "DELETE", "/api/projects/DEV");
    await world.services.files.discard({ before: new Date(Date.now() + 1000) });
    await start(template);
    const [task] = await tasksOf("NEW");
    const files = await read<{ id: string; name: string }[]>(
      `/api/tasks/${task?.id ?? ""}/attachments`,
    );
    expect(files.map(({ name }) => name)).toEqual(["cage.pdf"]);
    const { notes } = await read<Vault>("/api/projects/NEW/vault");
    const note = await read<OpenNote>(`/api/projects/NEW/vault/notes/${notes[0]?.id ?? ""}`);
    for (const id of [files[0]?.id ?? "", ...attachmentIdsIn(note.content)]) {
      expect(id).not.toBe(inNote);
      expect((await world.call(world.jane, "GET", `/api/attachments/${id}/file`)).body).toBe(
        "hampter",
      );
    }

    await world.call(world.jane, "DELETE", "/api/projects/NEW");
    await world.call(world.jane, "DELETE", `${URL}/${template.id}`);
    await world.services.files.discard({ before: new Date(Date.now() + 1000) });
    expect(await world.db.select().from(storedFile)).toEqual([]);
  });

  it("only gets what was picked", async () => {
    await world.addTask("Clean the cage", { assigneeIds: [world.jane.id] });
    await addNote("Plan", "");
    await start(await save({ parts: ["labels"] }));
    expect(await tasksOf("NEW")).toEqual([]);
    expect((await read<Vault>("/api/projects/NEW/vault")).notes).toEqual([]);
    expect(await read<Label[]>("/api/projects/NEW/labels")).toHaveLength(6);
  });
});

describe("who can use a template", () => {
  it("shows an own one to its maker and a shared one to everyone but guests", async () => {
    const own = await save();
    const shared = await save({ name: "For all", shared: true });
    expect((await read<ProjectTemplate[]>(URL)).map(({ name }) => name)).toEqual([
      "For all",
      "Hampter",
    ]);
    const forJohn = await read<ProjectTemplate[]>(URL, world.john);
    expect(forJohn).toMatchObject([{ id: shared.id, canManage: false }]);
    expect((await start(own, {}, world.john)).statusCode).toBe(404);
    expect((await start(shared, {}, world.john)).statusCode).toBe(201);
    const guest = await addUser(world, "Hampter Guest", "guest");
    expect((await world.call(guest, "GET", URL)).statusCode).toBe(403);
  });

  it("lets only its maker and admins change it", async () => {
    const template = await save({ shared: true });
    const url = `${URL}/${template.id}`;
    const change = (actor: TestUser) => world.call(actor, "PATCH", url, { name: "Better" });
    expect((await change(world.john)).statusCode).toBe(403);
    expect((await world.call(world.john, "DELETE", url)).statusCode).toBe(403);
    expect((await change(world.jane)).json()).toMatchObject({ name: "Better" });

    const johns = await save({ shared: true }, world.john);
    const taken = await world.call(world.jane, "PATCH", `${URL}/${johns.id}`, { shared: false });
    expect(taken.statusCode).toBe(200);
    expect((await world.call(world.jane, "DELETE", `${URL}/${johns.id}`)).statusCode).toBe(404);
  });

  it("only takes from projects someone can see", async () => {
    await world.call(world.jane, "POST", "/api/projects", {
      name: "Secret",
      key: "SEC",
      color: "#7c5cff",
    });
    const body = { name: "x", description: "", shared: false, projectKey: "SEC", parts: ALL };
    expect((await world.call(world.john, "POST", URL, body)).statusCode).toBe(404);
    const own = await save({}, world.john);
    const from = { projectKey: "SEC", parts: ALL };
    const refreshed = await world.call(world.john, "PUT", `${URL}/${own.id}/content`, from);
    expect(refreshed.statusCode).toBe(404);
  });

  it("can take what the project has now", async () => {
    const template = await save();
    await world.addTask("Clean the cage");
    const url = `${URL}/${template.id}/content`;
    const from = { projectKey: "DEV", parts: ["tasks"] };
    const after = (await world.call(world.jane, "PUT", url, from)).json<ProjectTemplate>();
    expect(after).toMatchObject({ parts: ["tasks"], counts: { tasks: 1, labels: 0 } });
  });

  it("clears the own templates of who is gone", async () => {
    await save({}, world.john);
    await save({ name: "For all", shared: true }, world.john);
    await world.call(world.jane, "DELETE", `/api/members/${world.john.id}`);
    await world.services.projectTemplates.cleanUp();
    const left = await world.db.select({ name: projectTemplate.name }).from(projectTemplate);
    expect(left).toEqual([{ name: "For all" }]);
  });

  it("starts the meetings that come back again, for who is in the new project", async () => {
    const meeting = {
      title: "Standup {{project}}",
      description: "",
      location: "",
      startDate: "2026-12-01",
      startTime: "09:15",
      minutes: 15,
      timezone: "Europe/Amsterdam",
      repeat: { kind: "weekly", days: [1] },
      untilDate: "2026-12-29",
      everyone: false,
      personIds: [world.john.id],
      teamIds: [],
    };
    const url = "/api/projects/DEV/meetings";
    await world.call(world.jane, "POST", url, meeting);
    const once = { ...meeting, title: "Demo", repeat: null, untilDate: null };
    await world.call(world.jane, "POST", url, once);
    const template = await save();
    expect(template.counts.meetings).toBe(1);

    await start(template);
    const planning = await read<Planning>(
      "/api/projects/NEW/meetings?from=2027-03-01&to=2027-04-30",
    );
    expect(planning.meetings).toMatchObject([
      {
        title: "Standup New | cage",
        startDate: "2027-03-02",
        untilDate: "2027-03-30",
        everyone: true,
        personIds: [],
      },
    ]);
    expect(planning.occurrences).toHaveLength(5);
  });
});
