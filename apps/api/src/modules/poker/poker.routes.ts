import { dealSchema, playCardSchema, type Poker } from "@devidian/shared";
import type { FastifyInstance, FastifyReply } from "fastify";
import { z } from "zod";
import type { Auth } from "../auth/auth.js";
import { requireRole, signedInUser } from "../auth/require-role.js";
import type { PokerProblem, PokerService } from "./poker.service.js";

interface KeyParams {
  Params: { key: string };
}

const PROBLEMS: Record<PokerProblem, { code: number; message: string }> = {
  "not-found": { code: 404, message: "Project or task not found" },
  "wrong-card": { code: 400, message: "This card isn't in the deck" },
  "too-late": { code: 409, message: "The cards are turned already" },
};

function sendPoker(reply: FastifyReply, result: Poker | PokerProblem) {
  if (typeof result !== "string") {
    return reply.send(result);
  }
  const { code, message } = PROBLEMS[result];
  return reply.code(code).send({ message });
}

export function registerPokerRoutes(app: FastifyInstance, poker: PokerService, auth: Auth) {
  const membersOnly = { preHandler: requireRole(auth, ["owner", "admin", "member"]) };
  const path = "/api/projects/:key/poker";

  app.post<KeyParams>(`${path}/seat`, membersOnly, async (request, reply) =>
    sendPoker(reply, await poker.sit(signedInUser(request), request.params.key)),
  );

  app.put<KeyParams>(`${path}/card`, membersOnly, async (request, reply) => {
    const body = playCardSchema.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ message: z.prettifyError(body.error) });
    }
    const { key } = request.params;
    return sendPoker(reply, await poker.play(signedInUser(request), key, body.data.card));
  });

  app.post<KeyParams>(`${path}/reveal`, membersOnly, async (request, reply) =>
    sendPoker(reply, await poker.reveal(signedInUser(request), request.params.key)),
  );

  app.put<KeyParams>(`${path}/task`, membersOnly, async (request, reply) => {
    const body = dealSchema.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ message: z.prettifyError(body.error) });
    }
    return sendPoker(reply, await poker.deal(signedInUser(request), request.params.key, body.data));
  });
}
