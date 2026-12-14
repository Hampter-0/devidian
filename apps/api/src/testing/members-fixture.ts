import { eq, user, type Database } from "@devidian/db";
import type { Role } from "@devidian/shared";
import type { FastifyInstance } from "fastify";
import { createUserWithPassword } from "../modules/auth/auth.service.js";
import type { Services } from "../services.js";

export const PASSWORD = "correct-horse-battery";

interface TestServer {
  app: FastifyInstance;
  services: Services;
  db: Database;
}

export function cookieHeader(setCookie: string | string[] | undefined) {
  return [setCookie ?? []]
    .flat()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");
}

export async function signIn(app: FastifyInstance, email: string, password = PASSWORD) {
  const response = await app.inject({
    method: "POST",
    url: "/api/auth/sign-in/email",
    payload: { email, password },
  });
  return cookieHeader(response.headers["set-cookie"]);
}

// Creates a signed-in user, e.g. addUser(server, "Jane Doe", "owner").
export async function addUser({ app, services, db }: TestServer, name: string, role: Role) {
  const email = `${name.toLowerCase().replace(/\s+/g, ".")}@example.com`;
  const created = await createUserWithPassword(services.auth, { name, email, password: PASSWORD });
  await db.update(user).set({ role }).where(eq(user.id, created.id));
  return { id: created.id, name, email, cookie: await signIn(app, email) };
}
