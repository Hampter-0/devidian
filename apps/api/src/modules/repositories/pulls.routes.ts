import {
  commentPullSchema,
  connectGithubAccountSchema,
  connectGitlabAccountSchema,
  createBranchSchema,
  mergePullSchema,
  replyPullSchema,
  resolvePullThreadSchema,
  reviewPullSchema,
} from "@devidian/shared";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Auth } from "../auth/auth.js";
import { requireRole, signedInUser } from "../auth/require-role.js";
import { answer, refuse } from "./answers.js";
import type { CodeAccountsService } from "./code-accounts.service.js";
import { SignInAgainError } from "./pull-host.js";
import type { PullDeed, PullsService } from "./pulls.service.js";
import { RepoHostError } from "./repo-host.js";

interface PullsRoutesParts {
  pulls: PullsService;
  codeAccounts: CodeAccountsService;
  auth: Auth;
}

const paramsSchema = z.object({
  id: z.uuid().catch("00000000-0000-0000-0000-000000000000"),
  number: z.coerce.number().int().positive().max(2_147_483_647).catch(0),
});
const callbackSchema = z.object({ code: z.string().min(1), state: z.string().min(1) });

const REPOSITORY = "/api/projects/:key/repositories/:id";
const PULL = `${REPOSITORY}/pulls/:number`;
const NOT_CONNECTED = "/settings/account?github=failed";

// Those who may not use an account there, or said no.
const isRefusal = (error: unknown) =>
  error instanceof SignInAgainError || error instanceof RepoHostError;

export function registerPullsRoutes(app: FastifyInstance, parts: PullsRoutesParts) {
  const { pulls, codeAccounts, auth } = parts;
  const everyone = { preHandler: requireRole(auth, ["owner", "admin", "member", "guest"]) };

  app.get(PULL, everyone, (request, reply) => {
    const { id, number } = paramsSchema.parse(request.params);
    return answer(reply, () => pulls.page(signedInUser(request), id, number));
  });

  async function act(request: FastifyRequest, reply: FastifyReply, deed: PullDeed) {
    const { id, number } = paramsSchema.parse(request.params);
    return answer(reply, async () => {
      const done = await pulls.act(signedInUser(request), id, number, deed);
      return (done && {}) || undefined;
    });
  }

  function onPull<T extends object>(
    path: string,
    schema: z.ZodType<T>,
    deedFrom: (input: T) => PullDeed,
  ) {
    app.post(`${PULL}/${path}`, everyone, (request, reply) => {
      const input = schema.safeParse(request.body);
      if (!input.success) {
        return refuse(reply, input.error);
      }
      return act(request, reply, deedFrom(input.data));
    });
  }

  onPull("comments", commentPullSchema, (input) => ({ kind: "comment", ...input }));
  onPull("replies", replyPullSchema, (input) => ({ kind: "reply", ...input }));
  onPull("threads", resolvePullThreadSchema, (input) => ({ kind: "resolve", ...input }));
  onPull("reviews", reviewPullSchema, (input) => ({ kind: "review", ...input }));
  onPull("merge", mergePullSchema, (input) => ({ kind: "merge", ...input }));

  app.post(`${REPOSITORY}/branches`, everyone, (request, reply) => {
    const input = createBranchSchema.safeParse(request.body);
    if (!input.success) {
      return refuse(reply, input.error);
    }
    const { id } = paramsSchema.parse(request.params);
    return answer(reply, () => pulls.createBranch(signedInUser(request), id, input.data), 201);
  });

  app.get("/api/code-accounts", everyone, (request) => codeAccounts.list(signedInUser(request)));

  app.delete("/api/code-accounts/:id", everyone, async (request, reply) => {
    const { id } = paramsSchema.parse(request.params);
    if (!(await codeAccounts.remove(signedInUser(request), id))) {
      return reply.code(404).send({ message: "Not found" });
    }
    return reply.code(204).send();
  });

  app.post("/api/code-accounts/gitlab", everyone, (request, reply) => {
    const input = connectGitlabAccountSchema.safeParse(request.body);
    if (!input.success) {
      return refuse(reply, input.error);
    }
    const { repositoryId, token } = input.data;
    return answer(reply, async () => {
      const done = await pulls.connectGitlab(signedInUser(request), repositoryId, token);
      return (done && {}) || undefined;
    });
  });

  app.post("/api/code-accounts/github", everyone, (request, reply) => {
    const input = connectGithubAccountSchema.safeParse(request.body);
    if (!input.success) {
      return refuse(reply, input.error);
    }
    return answer(reply, async () => ({
      url: await codeAccounts.startGithub(signedInUser(request), input.data.next),
    }));
  });

  // GitHub sends the browser here, also when someone said no.
  app.get("/api/github-account/callback", everyone, async (request, reply) => {
    const query = callbackSchema.safeParse(request.query);
    if (!query.success) {
      return reply.redirect(NOT_CONNECTED);
    }
    const { code, state } = query.data;
    try {
      const next = await codeAccounts.finishGithub(signedInUser(request), code, state);
      return await reply.redirect(next ?? NOT_CONNECTED);
    } catch (error) {
      if (isRefusal(error)) {
        return reply.redirect(NOT_CONNECTED);
      }
      throw error;
    }
  });
}
