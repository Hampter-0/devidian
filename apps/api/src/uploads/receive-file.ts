import type { FastifyInstance, FastifyReply, FastifyRequest, preHandlerHookHandler } from "fastify";
import type { Readable } from "node:stream";
import type { z } from "zod";
import { FileTooLargeError } from "./file-storage.js";

const FILE = "application/octet-stream";

interface UploadRoute<Query extends z.ZodType> {
  url: string;
  preHandler: preHandlerHookHandler[];
  maxBytes: number;
  query: Query;
  notFound: string;
  // Gives the id of the new file; undefined when there is nothing here to add it to.
  receive: (
    request: FastifyRequest,
    query: z.infer<Query>,
    content: Readable,
  ) => Promise<string | undefined>;
}

function sendTooLarge(reply: FastifyReply, maxBytes: number) {
  const limit = String(Math.floor(maxBytes / 1024 / 1024));
  return reply.code(413).send({ message: `Files can be up to ${limit} MB` });
}

export function registerUpload<Query extends z.ZodType>(
  app: FastifyInstance,
  { url, preHandler, maxBytes, query, notFound, receive }: UploadRoute<Query>,
) {
  // A scope of its own, as only an upload takes a body it reads itself.
  app.register((uploads, _options, done) => {
    uploads.addContentTypeParser(FILE, (_request, payload, parsed) => {
      parsed(null, payload);
    });
    uploads.post(url, { preHandler }, async (request, reply) => {
      const about = query.safeParse(request.query);
      if (!about.success || request.headers["content-type"] !== FILE) {
        return reply.code(400).send({ message: "Send a file and its name" });
      }
      if (Number(request.headers["content-length"] ?? 0) > maxBytes) {
        return sendTooLarge(reply, maxBytes);
      }
      try {
        const id = await receive(request, about.data, request.body as Readable);
        if (!id) {
          return await reply.code(404).send({ message: notFound });
        }
        return await reply.code(201).send({ id });
      } catch (error) {
        if (error instanceof FileTooLargeError) {
          return sendTooLarge(reply, maxBytes);
        }
        if (request.raw.destroyed && !request.raw.complete) {
          return reply.code(400).send({ message: "The upload was stopped" });
        }
        throw error;
      }
    });
    done();
  });
}
