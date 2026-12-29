import { createHmac, timingSafeEqual } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { GithubAppService } from "./github-app.service.js";
import type { RepositoriesRepository } from "./repositories.repository.js";
import type { RepositoriesService } from "./repositories.service.js";

interface EventsParts {
  githubApp: Pick<GithubAppService, "hookSecret">;
  repositories: Pick<RepositoriesService, "isFromGitlab">;
  store: Pick<RepositoriesRepository, "hurry" | "update">;
}

const LARGEST = 5 * 1024 * 1024;

const githubSchema = z.object({ repository: z.object({ node_id: z.string() }) });
const idSchema = z.object({ id: z.uuid() });

function isSigned(body: Buffer, signature: string, secret: string) {
  const expected = Buffer.from(`sha256=${createHmac("sha256", secret).update(body).digest("hex")}`);
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

function repositoryIn(body: Buffer) {
  try {
    return githubSchema.safeParse(JSON.parse(body.toString("utf8"))).data?.repository.node_id;
  } catch {
    return undefined;
  }
}

// GitHub and GitLab only say that something changed. What it is gets read from them, so nothing in
// these messages has to be trusted.
export function registerRepoEventsRoutes(app: FastifyInstance, parts: EventsParts) {
  const { githubApp, repositories, store } = parts;

  void app.register((scope, _options, done) => {
    scope.removeAllContentTypeParsers();
    // The signature is about the bytes as they came in.
    scope.addContentTypeParser(
      "*",
      { parseAs: "buffer", bodyLimit: LARGEST },
      (_request, body, parsed) => {
        parsed(null, body);
      },
    );

    scope.post("/api/repo-events/github", async (request, reply) => {
      const secret = await githubApp.hookSecret();
      const signature = request.headers["x-hub-signature-256"];
      const { body } = request;
      if (!secret || typeof signature !== "string" || !Buffer.isBuffer(body)) {
        return reply.code(401).send({ message: "This isn't signed" });
      }
      if (!isSigned(body, signature, secret)) {
        return reply.code(401).send({ message: "The signature is wrong" });
      }
      const externalId = repositoryIn(body);
      if (externalId) {
        await store.hurry("github", externalId);
      }
      return reply.code(204).send();
    });

    scope.post("/api/repo-events/gitlab/:id", async (request, reply) => {
      const id = idSchema.safeParse(request.params).data?.id;
      const secret = request.headers["x-gitlab-token"];
      if (!id || typeof secret !== "string" || !(await repositories.isFromGitlab(id, secret))) {
        return reply.code(401).send({ message: "The token is wrong" });
      }
      await store.update(id, { triedAt: null });
      return reply.code(204).send();
    });
    done();
  });
}
