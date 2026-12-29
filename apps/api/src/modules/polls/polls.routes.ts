import {
  createDecisionSchema,
  createNotePollSchema,
  LIVE_HEADER,
  pollArgumentInputSchema,
  pollOptionInputSchema,
  pollOutcomeInputSchema,
  updatePollSchema,
  votePollSchema,
} from "@devidian/shared";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Auth } from "../auth/auth.js";
import { requireRole, signedInUser } from "../auth/require-role.js";
import type { PollActor, PollProblem, PollsService } from "./polls.service.js";

interface OnProject {
  Params: { key: string };
}
interface OnPoll {
  Params: { pollId: string };
}
interface OnOption {
  Params: { pollId: string; optionId: string };
}
interface OnArgument {
  Params: { pollId: string; argumentId: string };
}

const uuid = z.uuid();

const PROBLEMS: Record<PollProblem, [number, string]> = {
  "not-found": [404, "This poll isn't here"],
  "not-allowed": [403, "You can't change this poll"],
  "too-late": [409, "This poll has changed or closed"],
};

function send(reply: FastifyReply, result: object | PollProblem | undefined, code = 200) {
  if (typeof result === "string") {
    const [status, message] = PROBLEMS[result];
    return reply.code(status).send({ message });
  }
  if (!result) {
    return reply.code(204).send();
  }
  return reply.code(code).send(result);
}

function parsed<Schema extends z.ZodType>(schema: Schema, value: unknown, reply: FastifyReply) {
  const result = schema.safeParse(value);
  if (!result.success) {
    void reply.code(400).send({ message: z.prettifyError(result.error) });
    return undefined;
  }
  return result.data;
}

async function idsAreValid(request: FastifyRequest, reply: FastifyReply) {
  const { key: _key, ...ids } = request.params as Record<string, string>;
  if (!Object.values(ids).every((id) => uuid.safeParse(id).success)) {
    await send(reply, "not-found");
  }
}

function actorOf(request: FastifyRequest): PollActor {
  return { user: signedInUser(request), from: [request.headers[LIVE_HEADER]].flat()[0] };
}

export function registerPollsRoutes(app: FastifyInstance, polls: PollsService, auth: Auth) {
  const options = { preHandler: [requireRole(auth, ["owner", "admin", "member"]), idsAreValid] };
  const path = "/api/polls/:pollId";

  app.get<OnProject>("/api/projects/:key/decisions", options, async (request, reply) => {
    const found = await polls.decisions(signedInUser(request), request.params.key);
    return send(reply, found ?? "not-found");
  });

  app.post<OnProject>("/api/projects/:key/decisions", options, async (request, reply) => {
    const body = parsed(createDecisionSchema, request.body, reply);
    if (!body) {
      return reply;
    }
    const input = { ...body, open: true };
    return send(reply, await polls.ask(signedInUser(request), request.params.key, input), 201);
  });

  app.post("/api/polls", options, async (request, reply) => {
    const body = parsed(createNotePollSchema, request.body, reply);
    if (!body) {
      return reply;
    }
    const { noteId, poll } = body;
    return send(reply, await polls.addToNote(signedInUser(request), noteId, poll), 201);
  });

  app.get<OnPoll>(path, options, async (request, reply) =>
    send(reply, await polls.get(signedInUser(request), request.params.pollId)),
  );

  app.patch<OnPoll>(path, options, async (request, reply) => {
    const body = parsed(updatePollSchema, request.body, reply);
    if (!body) {
      return reply;
    }
    return send(reply, await polls.update(actorOf(request), request.params.pollId, body));
  });

  app.delete<OnPoll>(path, options, async (request, reply) =>
    send(reply, await polls.remove(actorOf(request), request.params.pollId)),
  );

  app.put<OnPoll>(`${path}/votes`, options, async (request, reply) => {
    const body = parsed(votePollSchema, request.body, reply);
    if (!body) {
      return reply;
    }
    const { pollId } = request.params;
    return send(reply, await polls.vote(actorOf(request), pollId, body.optionIds));
  });

  app.post<OnPoll>(`${path}/options`, options, async (request, reply) => {
    const body = parsed(pollOptionInputSchema, request.body, reply);
    if (!body) {
      return reply;
    }
    const { pollId } = request.params;
    return send(reply, await polls.addOption(actorOf(request), pollId, body.text), 201);
  });

  app.patch<OnOption>(`${path}/options/:optionId`, options, async (request, reply) => {
    const body = parsed(pollOptionInputSchema, request.body, reply);
    if (!body) {
      return reply;
    }
    const { pollId, optionId } = request.params;
    return send(reply, await polls.renameOption(actorOf(request), pollId, optionId, body.text));
  });

  app.delete<OnOption>(`${path}/options/:optionId`, options, async (request, reply) => {
    const { pollId, optionId } = request.params;
    return send(reply, await polls.removeOption(actorOf(request), pollId, optionId));
  });

  app.post<OnOption>(`${path}/options/:optionId/arguments`, options, async (request, reply) => {
    const body = parsed(pollArgumentInputSchema, request.body, reply);
    if (!body) {
      return reply;
    }
    const { pollId, optionId } = request.params;
    return send(reply, await polls.addArgument(actorOf(request), pollId, optionId, body), 201);
  });

  app.delete<OnArgument>(`${path}/arguments/:argumentId`, options, async (request, reply) => {
    const { pollId, argumentId } = request.params;
    return send(reply, await polls.removeArgument(actorOf(request), pollId, argumentId));
  });

  app.put<OnPoll>(`${path}/outcome`, options, async (request, reply) => {
    const body = parsed(pollOutcomeInputSchema, request.body, reply);
    if (!body) {
      return reply;
    }
    return send(reply, await polls.decide(actorOf(request), request.params.pollId, body));
  });

  app.delete<OnPoll>(`${path}/outcome`, options, async (request, reply) =>
    send(reply, await polls.reopen(actorOf(request), request.params.pollId)),
  );
}
