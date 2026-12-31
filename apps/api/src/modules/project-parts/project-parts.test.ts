import type { ProjectParts } from "@devidian/shared";
import { afterEach, beforeEach, expect, it } from "vitest";
import { addUser } from "../../testing/members-fixture.js";
import { createTestServer } from "../../testing/test-server.js";

type Server = Awaited<ReturnType<typeof createTestServer>>;
type TestUser = Awaited<ReturnType<typeof addUser>>;

let server: Server;
let jane: TestUser;
let john: TestUser;

async function call<T>(
  actor: TestUser,
  method: "GET" | "POST" | "PUT",
  url: string,
  body?: object,
) {
  const headers = { cookie: actor.cookie };
  const response = await server.app.inject({ method, url, headers, payload: body });
  expect(response.statusCode, response.body).toBeLessThan(300);
  if (!response.body) {
    return {} as T;
  }
  return response.json<T>();
}

beforeEach(async () => {
  server = await createTestServer();
  jane = await addUser(server, "Jane Doe", "owner");
  john = await addUser(server, "John Doe", "member");
});

afterEach(async () => {
  await server.app.close();
});

it("gives the labels, people and fields of every project you see at once", async () => {
  const { id: team } = await call<{ id: string }>(jane, "POST", "/api/teams", { name: "Hampters" });
  await call(jane, "PUT", `/api/teams/${team}/members`, { userIds: [john.id, jane.id] });
  const project = { color: "#7c5cff", memberIds: [jane.id] };
  await call(jane, "POST", "/api/projects", { ...project, name: "A", key: "AA", teamIds: [team] });
  await call(jane, "POST", "/api/projects", { ...project, name: "B", key: "BB" });
  await call(jane, "POST", "/api/projects/AA/labels", { name: "hay", color: "#7c5cff" });
  await call(jane, "POST", "/api/projects/AA/fields", {
    name: "Mood",
    type: "single_select",
    options: [{ name: "Sleepy", color: "#7c5cff" }],
  });

  const { people, projects } = await call<ProjectParts>(jane, "GET", "/api/project-parts");
  expect(Object.keys(projects)).toEqual(["AA", "BB"]);
  expect(people.map(({ name }) => name)).toEqual(["Jane Doe", "John Doe"]);
  expect(projects.AA?.peopleIds).toEqual([jane.id, john.id]);
  expect(projects.BB?.peopleIds).toEqual([jane.id]);
  // The same as what each project gives by itself.
  for (const [key, parts] of Object.entries(projects)) {
    expect(parts.labels).toEqual(await call(jane, "GET", `/api/projects/${key}/labels`));
    expect(parts.fields).toEqual(await call(jane, "GET", `/api/projects/${key}/fields`));
  }
  const seen = await call<ProjectParts>(john, "GET", "/api/project-parts");
  expect(Object.keys(seen.projects)).toEqual(["AA"]);
});
