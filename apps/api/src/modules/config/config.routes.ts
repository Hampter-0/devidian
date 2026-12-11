import type { FastifyInstance } from "fastify";
import type { Env } from "../../config/env.js";

// Tells the web app which optional features this server has, such as GitHub sign-in.
export function registerConfigRoutes(app: FastifyInstance, env: Env) {
  const config = { github: Boolean(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET) };
  app.get("/api/config", () => config);
}
