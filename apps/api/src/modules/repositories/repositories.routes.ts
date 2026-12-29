import {
  connectRepositorySchema,
  makeGithubAppSchema,
  updateRepositorySchema,
} from "@devidian/shared";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Auth } from "../auth/auth.js";
import { requireRole, signedInUser } from "../auth/require-role.js";
import type { GithubAppService } from "./github-app.service.js";
import { RepoHostError } from "./repo-host.js";
import { RepositoryProblem, type RepositoriesService } from "./repositories.service.js";

interface RoutesParts {
  repositories: RepositoriesService;
  githubApp: GithubAppService;
  auth: Auth;
}

const paramsSchema = z.object({
  id: z.uuid().catch("00000000-0000-0000-0000-000000000000"),
  taskId: z.uuid().catch("00000000-0000-0000-0000-000000000000"),
  key: z.string().catch(""),
});
const branchSchema = z.object({ branch: z.string().min(1).max(500) });
const madeSchema = z.object({ code: z.string().min(1), state: z.string().min(1) });

const paramsOf = (request: FastifyRequest) => paramsSchema.parse(request.params);

async function answer(reply: FastifyReply, work: () => Promise<object | undefined>, code = 200) {
  try {
    const result = await work();
    if (!result) {
      return await reply.code(404).send({ message: "Not found" });
    }
    return await reply.code(code).send(result);
  } catch (error) {
    if (error instanceof RepositoryProblem) {
      return reply.code(error.code).send({ message: error.message });
    }
    if (error instanceof RepoHostError) {
      return reply.code(409).send({ message: error.message });
    }
    throw error;
  }
}

function refuse(reply: FastifyReply, error: z.ZodError) {
  return reply.code(400).send({ message: z.prettifyError(error) });
}

const NOT_CONNECTED = "/settings/integrations?github=failed";

export function registerRepositoriesRoutes(app: FastifyInstance, parts: RoutesParts) {
  const { repositories, githubApp, auth } = parts;
  const everyone = { preHandler: requireRole(auth, ["owner", "admin", "member", "guest"]) };
  const membersOnly = { preHandler: requireRole(auth, ["owner", "admin", "member"]) };
  const adminsOnly = { preHandler: requireRole(auth, ["owner", "admin"]) };

  app.get("/api/projects/:key/code", everyone, (request, reply) =>
    answer(reply, () => repositories.code(signedInUser(request), paramsOf(request).key)),
  );

  app.get("/api/tasks/:taskId/code", everyone, (request, reply) =>
    answer(reply, () => repositories.ofTask(signedInUser(request), paramsOf(request).taskId)),
  );

  app.post("/api/projects/:key/repositories", membersOnly, (request, reply) => {
    const input = connectRepositorySchema.safeParse(request.body);
    if (!input.success) {
      return refuse(reply, input.error);
    }
    const { key } = paramsOf(request);
    const connect = () => repositories.connect(signedInUser(request), key, input.data);
    return answer(reply, connect, 201);
  });

  app.patch("/api/projects/:key/repositories/:id", membersOnly, (request, reply) => {
    const input = updateRepositorySchema.safeParse(request.body);
    if (!input.success) {
      return refuse(reply, input.error);
    }
    const { id } = paramsOf(request);
    return answer(reply, () => repositories.update(signedInUser(request), id, input.data));
  });

  app.delete("/api/projects/:key/repositories/:id", membersOnly, async (request, reply) => {
    if (!(await repositories.remove(signedInUser(request), paramsOf(request).id))) {
      return reply.code(404).send({ message: "Not found" });
    }
    return reply.code(204).send();
  });

  app.post("/api/projects/:key/repositories/:id/refresh", everyone, (request, reply) =>
    answer(reply, () => repositories.refresh(signedInUser(request), paramsOf(request).id)),
  );

  app.get("/api/projects/:key/repositories/:id/commits", everyone, (request, reply) => {
    const query = branchSchema.safeParse(request.query);
    if (!query.success) {
      return refuse(reply, query.error);
    }
    const { id } = paramsOf(request);
    return answer(reply, () => repositories.commits(signedInUser(request), id, query.data.branch));
  });

  app.get("/api/github-app", membersOnly, async () => ({ app: await githubApp.get() }));

  app.post("/api/github-app/manifest", adminsOnly, (request, reply) => {
    const input = makeGithubAppSchema.safeParse(request.body);
    if (!input.success) {
      return refuse(reply, input.error);
    }
    return reply.send(githubApp.manifest(signedInUser(request), input.data));
  });

  // GitHub sends the browser here once the app is made.
  app.get("/api/github-app/made", adminsOnly, async (request, reply) => {
    const query = madeSchema.safeParse(request.query);
    if (!query.success) {
      return reply.redirect(NOT_CONNECTED);
    }
    const { code, state } = query.data;
    const next = await githubApp.finish(signedInUser(request), code, state);
    return reply.redirect(next ?? NOT_CONNECTED);
  });

  app.delete("/api/github-app", adminsOnly, async (_request, reply) => {
    await githubApp.remove();
    return reply.code(204).send();
  });

  app.get("/api/github-app/repositories", adminsOnly, (_request, reply) =>
    answer(reply, async () => {
      const found = await githubApp.repositories();
      return found.map(({ externalId, path, private: isPrivate }) => ({
        externalId,
        path,
        private: isPrivate,
      }));
    }),
  );
}
