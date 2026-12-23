import { notificationKindSchema } from "@devidian/shared";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { Unsubscribe } from "./unsubscribe.service.js";

const querySchema = z.object({
  token: z.string().max(200),
  kind: notificationKindSchema.optional(),
});

// Only a POST changes something: mail scanners open every link in an email.
export function registerUnsubscribeRoutes(app: FastifyInstance, unsubscribe: Unsubscribe) {
  void app.register((scope, _options, done) => {
    // What a mail client sends for its own unsubscribe button; the link already says it all.
    scope.addContentTypeParser(
      ["application/x-www-form-urlencoded", "multipart/form-data"],
      { parseAs: "string", bodyLimit: 1024 },
      (_request, _body, parsed) => {
        parsed(null, undefined);
      },
    );
    scope.post("/api/unsubscribe", async (request, reply) => {
      const query = querySchema.safeParse(request.query);
      if (!query.success || !(await unsubscribe.stop(query.data.token, query.data.kind))) {
        return reply.code(400).send({ message: "This link isn't valid" });
      }
      return reply.code(204).send();
    });
    done();
  });
}
