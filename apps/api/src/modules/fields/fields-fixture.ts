import type { Field, Task } from "@devidian/shared";
import { addUser } from "../../testing/members-fixture.js";
import { createTestServer } from "../../testing/test-server.js";

type Server = Awaited<ReturnType<typeof createTestServer>>;
export type TestUser = Awaited<ReturnType<typeof addUser>>;
type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

// Jane and John share the DEV project; a test server per test.
export async function fieldsFixture() {
  const server: Server = await createTestServer();
  const jane = await addUser(server, "Jane Doe", "member");
  const john = await addUser(server, "John Doe", "member");

  function call(actor: TestUser, method: Method, url: string, payload?: object) {
    return server.app.inject({ method, url, headers: { cookie: actor.cookie }, payload });
  }

  async function createField(input: object, key = "DEV") {
    const response = await call(jane, "POST", `/api/projects/${key}/fields`, input);
    if (response.statusCode !== 201) {
      throw new Error(response.body);
    }
    return response.json<Field>();
  }

  async function setValue(number: number, fieldId: string, value: unknown) {
    const url = `/api/projects/DEV/tasks/${String(number)}/fields/${fieldId}`;
    return call(jane, "PUT", url, { value });
  }

  async function tasks() {
    return (await call(jane, "GET", "/api/projects/DEV/tasks")).json<Task[]>();
  }

  async function task(number: number) {
    const found = (await tasks()).find((item) => item.number === number);
    if (!found) {
      throw new Error(`No task ${String(number)}`);
    }
    return found;
  }

  await call(jane, "POST", "/api/projects", { name: "Devidian", key: "DEV", color: "#7c5cff" });
  await call(jane, "PUT", "/api/projects/DEV/access", { memberIds: [jane.id, john.id] });
  await call(jane, "POST", "/api/projects/DEV/tasks", { title: "Write the setup guide" });
  await call(jane, "POST", "/api/projects/DEV/tasks", { title: "Fix the login" });

  return { server, jane, john, call, createField, setValue, tasks, task };
}
