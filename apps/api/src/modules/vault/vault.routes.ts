import {
  createFolderSchema,
  createNoteSchema,
  saveNoteSchema,
  searchNotesSchema,
  updateFolderSchema,
  updateNoteSchema,
  uploadNameSchema,
} from "@devidian/shared";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { registerUpload } from "../../uploads/receive-file.js";
import type { StoredFiles } from "../../uploads/stored-files.js";
import type { Auth } from "../auth/auth.js";
import { requireRole, signedInUser } from "../auth/require-role.js";
import type { VaultFilesService } from "./vault-files.service.js";
import type { VaultPlace } from "./vault-home.js";
import type { VaultProblem, VaultService } from "./vault.service.js";

interface VaultParams {
  Params: { key?: string; teamId?: string };
}

interface ItemParams {
  Params: { key?: string; teamId?: string; id: string };
}

const uuid = z.uuid();

const PROBLEMS: Record<VaultProblem, { code: number; message: string }> = {
  "not-found": { code: 404, message: "Not found" },
  "title-taken": { code: 409, message: "There is already a note with this name" },
  changed: { code: 409, message: "This note was changed somewhere else" },
  "invalid-folder": { code: 400, message: "It can't go in that folder" },
};

function send(reply: FastifyReply, result: object | VaultProblem, successCode = 200) {
  if (typeof result !== "string") {
    return reply.code(successCode).send(result);
  }
  const { code, message } = PROBLEMS[result];
  return reply.code(code).send({ message });
}

function sendRemoved(reply: FastifyReply, removed: boolean) {
  if (!removed) {
    return send(reply, "not-found");
  }
  return reply.code(204).send();
}

async function idIsValid(request: FastifyRequest, reply: FastifyReply) {
  if (!uuid.safeParse((request.params as { id: string }).id).success) {
    await send(reply, "not-found");
  }
}

interface VaultRoutesParts {
  vault: VaultService;
  vaultFiles: VaultFilesService;
  files: StoredFiles;
  auth: Auth;
}

type PlaceOf = (params: VaultParams["Params"]) => VaultPlace;

// The same routes for every kind of vault.
function registerVault(
  app: FastifyInstance,
  base: string,
  placeOf: PlaceOf,
  parts: VaultRoutesParts,
) {
  const { vault, vaultFiles, files, auth } = parts;
  const signedIn = requireRole(auth, ["owner", "admin", "member"]);
  const options = { preHandler: signedIn };
  const onItem = { preHandler: [signedIn, idIsValid] };

  function scopeOf(request: FastifyRequest<VaultParams>) {
    return { actor: signedInUser(request), place: placeOf(request.params) };
  }

  function parsed<T extends z.ZodType>(schema: T, value: unknown, reply: FastifyReply) {
    const result = schema.safeParse(value);
    if (!result.success) {
      void reply.code(400).send({ message: z.prettifyError(result.error) });
      return undefined;
    }
    return result.data;
  }

  app.get<VaultParams>(base, options, async (request, reply) =>
    send(reply, await vault.list(scopeOf(request))),
  );

  app.get<VaultParams>(`${base}/search`, options, async (request, reply) => {
    const query = parsed(searchNotesSchema, request.query, reply);
    if (!query) {
      return reply;
    }
    return send(reply, await vault.search(scopeOf(request), query.q));
  });

  app.post<VaultParams>(`${base}/notes`, options, async (request, reply) => {
    const body = parsed(createNoteSchema, request.body, reply);
    if (!body) {
      return reply;
    }
    return send(reply, await vault.create(scopeOf(request), body), 201);
  });

  app.get<ItemParams>(`${base}/notes/:id`, onItem, async (request, reply) =>
    send(reply, await vault.open(scopeOf(request), request.params.id)),
  );

  app.patch<ItemParams>(`${base}/notes/:id`, onItem, async (request, reply) => {
    const body = parsed(updateNoteSchema, request.body, reply);
    if (!body) {
      return reply;
    }
    return send(reply, await vault.update(scopeOf(request), request.params.id, body));
  });

  app.put<ItemParams>(`${base}/notes/:id/content`, onItem, async (request, reply) => {
    const body = parsed(saveNoteSchema, request.body, reply);
    if (!body) {
      return reply;
    }
    return send(reply, await vault.save(scopeOf(request), request.params.id, body));
  });

  app.post<ItemParams>(`${base}/notes/:id/duplicate`, onItem, async (request, reply) =>
    send(reply, await vault.duplicate(scopeOf(request), request.params.id), 201),
  );

  app.delete<ItemParams>(`${base}/notes/:id`, onItem, async (request, reply) =>
    sendRemoved(reply, await vault.remove(scopeOf(request), request.params.id)),
  );

  registerUpload(app, {
    url: `${base}/files`,
    preHandler: [signedIn],
    maxBytes: files.maxBytes,
    query: uploadNameSchema,
    notFound: "Not found",
    receive: (request, { name }, content) =>
      vaultFiles.upload(scopeOf(request as FastifyRequest<VaultParams>), name, content),
  });

  app.post<VaultParams>(`${base}/folders`, options, async (request, reply) => {
    const body = parsed(createFolderSchema, request.body, reply);
    if (!body) {
      return reply;
    }
    return send(reply, await vault.createFolder(scopeOf(request), body), 201);
  });

  app.patch<ItemParams>(`${base}/folders/:id`, onItem, async (request, reply) => {
    const body = parsed(updateFolderSchema, request.body, reply);
    if (!body) {
      return reply;
    }
    return send(reply, await vault.updateFolder(scopeOf(request), request.params.id, body));
  });

  app.delete<ItemParams>(`${base}/folders/:id`, onItem, async (request, reply) =>
    sendRemoved(reply, await vault.removeFolder(scopeOf(request), request.params.id)),
  );
}

export function registerVaultRoutes(app: FastifyInstance, parts: VaultRoutesParts) {
  registerVault(app, "/api/vault", () => ({ kind: "own" }), parts);
  registerVault(app, "/api/company/vault", () => ({ kind: "company" }), parts);
  registerVault(
    app,
    "/api/projects/:key/vault",
    ({ key = "" }) => ({ kind: "project", key }),
    parts,
  );
  registerVault(
    app,
    "/api/teams/:teamId/vault",
    ({ teamId = "" }) => ({ kind: "team", id: teamId }),
    parts,
  );
}
