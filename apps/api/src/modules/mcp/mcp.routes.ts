import { createMcpHandler } from "@modelcontextprotocol/server";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { MCP_ROUTE } from "../api-tokens/token-rules.js";
import { bearerToken, refuseToken, tokenAccess } from "../api-tokens/token-sign-in.js";
import type { Auth } from "../auth/auth.js";
import { toFetchHeaders } from "../auth/fetch-headers.js";
import { requireRole, signedInUser } from "../auth/require-role.js";
import type { LiveHub } from "../live/live-hub.js";
import { createApiClient } from "./api-client.js";
import { createAssistantNames } from "./assistant-names.js";
import { createMcpServer } from "./mcp-server.js";
import { createWorkPlaces } from "./work-places.js";

interface McpRoutesParts {
  auth: Auth;
  appUrl: string;
  hub: Pick<LiveHub, "work">;
}

export function registerMcpRoutes(app: FastifyInstance, { auth, appUrl, hub }: McpRoutesParts) {
  const names = createAssistantNames();
  const home = new URL(appUrl);
  const asked = new WeakMap<Request, FastifyRequest>();

  function onError(error: unknown) {
    app.log.error(error, "an MCP tool failed");
  }

  const handler = createMcpHandler(
    ({ requestInfo }) => {
      const request = requestInfo && asked.get(requestInfo);
      const token = bearerToken(request?.headers.authorization);
      if (!request || !token) {
        throw new Error("Asked for tools without a token");
      }
      const me = signedInUser(request);
      const { id, assistant } = names.of({
        token,
        body: request.body,
        userAgent: request.headers["user-agent"],
      });
      const person = { id: me.id, name: me.name, image: me.image ?? null };
      const workPlaces = createWorkPlaces();
      return createMcpServer({
        api: createApiClient(app, token, (url, answer, sent) => {
          for (const { place, ...spot } of workPlaces(url, answer, sent)) {
            hub.work({ id, person, assistant, ...spot }, place);
          }
        }),
        me,
        access: tokenAccess(request),
        appUrl,
        onError,
      });
    },
    // The tools stay the same while someone is connected, so there is nothing to wait for.
    { responseMode: "json", maxSubscriptions: 0 },
  );
  app.addHook("onClose", () => handler.close());

  // A cookie isn't enough, and neither is a page of another site.
  async function fromProgram(request: FastifyRequest, reply: FastifyReply) {
    const { origin, authorization } = request.headers;
    if (origin && origin !== home.origin) {
      return reply.code(403).send({ message: "Not from this site" });
    }
    if (!bearerToken(authorization)) {
      return refuseToken(reply, "Send an API token, as Authorization: Bearer dvd_…");
    }
  }

  app.route({
    method: ["GET", "POST", "DELETE"],
    url: MCP_ROUTE,
    preHandler: [fromProgram, requireRole(auth, ["owner", "admin", "member"])],
    handler: async (incoming, reply) => {
      const headers = toFetchHeaders(incoming.headers);
      const request = new Request(new URL(incoming.url, home), {
        method: incoming.method,
        headers,
      });
      asked.set(request, incoming);
      const response = await handler.fetch(request, { parsedBody: incoming.body });
      return reply.send(response);
    },
  });
}
