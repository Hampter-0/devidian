import { importPlaceSchema } from "@devidian/shared";
import type { FastifyInstance, FastifyRequest } from "fastify";
import type { Readable } from "node:stream";
import { FileTooLargeError } from "../../uploads/file-storage.js";
import type { Auth } from "../auth/auth.js";
import { requireRole } from "../auth/require-role.js";
import { parsed, send, type scopeReader, type VaultParams } from "../vault/vault-requests.js";
import type { VaultZipService } from "./vault-zip.service.js";

const ZIP = "application/zip";

export function registerVaultZip(
  app: FastifyInstance,
  base: string,
  scopeOf: ReturnType<typeof scopeReader>,
  { vaultZip, auth }: { vaultZip: VaultZipService; auth: Auth },
) {
  const options = { preHandler: requireRole(auth, ["owner", "admin", "member"]) };

  app.get<VaultParams>(`${base}/export`, options, async (request, reply) => {
    const zip = await vaultZip.export(scopeOf(request));
    if (!zip) {
      return send(reply, "not-found");
    }
    const name = encodeURIComponent(zip.name).replace(/['()*]/g, "_");
    return reply
      .header("content-type", ZIP)
      .header("content-disposition", `attachment; filename*=UTF-8''${name}`)
      .header("cache-control", "no-store")
      .send(zip.content);
  });

  // A scope of its own, as only this takes a zip.
  app.register((uploads, _options, done) => {
    uploads.addContentTypeParser(ZIP, (_request, payload, ready) => {
      ready(null, payload);
    });
    uploads.post(`${base}/import`, options, async (request, reply) => {
      const place = parsed(importPlaceSchema, request.query, reply);
      if (!place) {
        return reply;
      }
      if (request.headers["content-type"] !== ZIP) {
        return reply.code(400).send({ message: "Send a zip" });
      }
      const scope = scopeOf(request as FastifyRequest<VaultParams>);
      try {
        const result = await vaultZip.import(scope, place.folderId, request.body as Readable);
        if (result === "not-a-zip") {
          return await reply.code(400).send({ message: "This file isn't a zip that can be read" });
        }
        return await send(reply, result, 201);
      } catch (error) {
        if (error instanceof FileTooLargeError) {
          return reply.code(413).send({ message: "This zip is too big" });
        }
        throw error;
      }
    });
    done();
  });
}
