import { createWebhookSchema, updateWebhookSchema } from "@devidian/shared";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Auth } from "../auth/auth.js";
import { requireRole, signedInUser } from "../auth/require-role.js";
import type { WebhookProblem, WebhooksService } from "./webhooks.service.js";

const PROBLEMS: Record<WebhookProblem, { code: number; message: string }> = {
  "not-found": { code: 404, message: "Not found" },
  "not-allowed": { code: 403, message: "You don't have permission to do this" },
  "turned-off": { code: 409, message: "Turn the webhook on first" },
};

function send(reply: FastifyReply, result: object | WebhookProblem | undefined, code = 200) {
  if (result === undefined) {
    return reply.code(204).send();
  }
  if (typeof result === "string") {
    const { code: problem, message } = PROBLEMS[result];
    return reply.code(problem).send({ message });
  }
  return reply.code(code).send(result);
}

const paramsSchema = z.object({ id: z.uuid() });

// An id that can't exist isn't found, like one that doesn't.
function idOf(request: FastifyRequest) {
  return paramsSchema.safeParse(request.params).data?.id ?? "00000000-0000-0000-0000-000000000000";
}

function keyOf(request: FastifyRequest) {
  return z.object({ key: z.string() }).safeParse(request.params).data?.key ?? null;
}

export function registerWebhooksRoutes(
  app: FastifyInstance,
  webhooks: WebhooksService,
  auth: Auth,
) {
  const membersOnly = { preHandler: requireRole(auth, ["owner", "admin", "member"]) };

  for (const path of ["/api/webhooks", "/api/projects/:key/webhooks"]) {
    app.get(path, membersOnly, async (request, reply) =>
      send(reply, await webhooks.list(signedInUser(request), keyOf(request))),
    );

    app.post(path, membersOnly, async (request, reply) => {
      const body = createWebhookSchema.safeParse(request.body);
      if (!body.success) {
        return reply.code(400).send({ message: z.prettifyError(body.error) });
      }
      const made = await webhooks.create(signedInUser(request), keyOf(request), body.data);
      return send(reply, made, 201);
    });
  }

  app.patch("/api/webhooks/:id", membersOnly, async (request, reply) => {
    const body = updateWebhookSchema.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ message: z.prettifyError(body.error) });
    }
    return send(reply, await webhooks.update(signedInUser(request), idOf(request), body.data));
  });

  app.delete("/api/webhooks/:id", membersOnly, async (request, reply) =>
    send(reply, await webhooks.remove(signedInUser(request), idOf(request))),
  );

  app.post("/api/webhooks/:id/secret", membersOnly, async (request, reply) =>
    send(reply, await webhooks.newSecret(signedInUser(request), idOf(request))),
  );

  app.post("/api/webhooks/:id/test", membersOnly, async (request, reply) =>
    send(reply, await webhooks.test(signedInUser(request), idOf(request))),
  );

  app.get("/api/webhooks/:id/deliveries", membersOnly, async (request, reply) =>
    send(reply, await webhooks.deliveries(signedInUser(request), idOf(request))),
  );

  app.post("/api/webhook-deliveries/:id/again", membersOnly, async (request, reply) =>
    send(reply, await webhooks.sendAgain(signedInUser(request), idOf(request))),
  );
}
