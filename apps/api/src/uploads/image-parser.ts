import { LOGO_MAX_BYTES, LOGO_TYPES } from "@devidian/shared";
import type { FastifyInstance } from "fastify";

// Image uploads arrive as the raw request body; shared by the logo and avatar routes.
export function registerImageParser(app: FastifyInstance) {
  app.addContentTypeParser(
    [...LOGO_TYPES],
    { parseAs: "buffer", bodyLimit: LOGO_MAX_BYTES },
    (_request, body, done) => {
      done(null, body);
    },
  );
}
