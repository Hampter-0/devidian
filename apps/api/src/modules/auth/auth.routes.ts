import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { Auth } from "./auth.js";

function toFetchRequest(request: FastifyRequest) {
  const url = new URL(request.url, `${request.protocol}://${request.host}`);
  const headers = new Headers();
  for (const [name, value] of Object.entries(request.headers)) {
    if (value !== undefined) {
      headers.set(name, String(value));
    }
  }

  let body: string | undefined;
  if (request.body !== undefined) {
    body = JSON.stringify(request.body);
  }

  return new Request(url, { method: request.method, headers, body });
}

async function sendFetchResponse(reply: FastifyReply, response: Response) {
  reply.status(response.status);
  response.headers.forEach((value, name) => {
    if (name !== "set-cookie") {
      reply.header(name, value);
    }
  });
  // Headers.forEach joins cookies into one line, which browsers can't parse.
  const cookies = response.headers.getSetCookie();
  if (cookies.length > 0) {
    reply.header("set-cookie", cookies);
  }
  return reply.send(await response.text());
}

export function registerAuthRoutes(app: FastifyInstance, auth: Auth) {
  app.route({
    method: ["GET", "POST"],
    url: "/api/auth/*",
    handler: async (request, reply) =>
      sendFetchResponse(reply, await auth.handler(toFetchRequest(request))),
  });
}
