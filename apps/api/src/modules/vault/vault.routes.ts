import {
  createFolderSchema,
  createNoteSchema,
  saveNoteSchema,
  searchNotesSchema,
  updateFolderSchema,
  updateNoteSchema,
  uploadNameSchema,
} from "@devidian/shared";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { registerUpload } from "../../uploads/receive-file.js";
import type { StoredFiles } from "../../uploads/stored-files.js";
import type { Auth } from "../auth/auth.js";
import { requireRole, signedInUser } from "../auth/require-role.js";
import type { VaultFilesService } from "./vault-files.service.js";
import type { NoteCommentsService } from "./note-comments.service.js";
import { registerCanvas } from "./canvas.routes.js";
import type { CanvasService } from "./canvas.service.js";
import { registerDaily } from "./daily.routes.js";
import type { DailyService } from "./daily.service.js";
import { registerLinks } from "./links.routes.js";
import type { LinksService } from "./links.service.js";
import { registerNoteComments } from "./note-comments.routes.js";
import { registerProperties } from "./properties.routes.js";
import type { PropertiesService } from "./properties.service.js";
import { registerSharing } from "./sharing.routes.js";
import type { SharingService } from "./sharing.service.js";
import { registerTransfers } from "./transfers.routes.js";
import type { TransfersService } from "./transfers.service.js";
import {
  idIsValid,
  parsed,
  scopeReader,
  send,
  sendDone,
  type ItemParams,
  type PlaceOf,
  type VaultParams,
} from "./vault-requests.js";
import { registerVaultZip } from "../vault-zip/vault-zip.routes.js";
import type { VaultZipService } from "../vault-zip/vault-zip.service.js";
import { registerVersions } from "./versions.routes.js";
import type { VersionsService } from "./versions.service.js";
import type { VaultService } from "./vault.service.js";

interface VaultRoutesParts {
  vault: VaultService;
  canvas: CanvasService;
  daily: DailyService;
  links: LinksService;
  properties: PropertiesService;
  sharing: SharingService;
  transfers: TransfersService;
  noteComments: NoteCommentsService;
  versions: VersionsService;
  vaultZip: VaultZipService;
  vaultFiles: VaultFilesService;
  files: StoredFiles;
  auth: Auth;
}

// The same routes for every kind of vault.
function registerVault(
  app: FastifyInstance,
  base: string,
  scopeOf: ReturnType<typeof scopeReader>,
  parts: VaultRoutesParts,
) {
  const { vault, vaultFiles, files, auth } = parts;
  const signedIn = requireRole(auth, ["owner", "admin", "member"]);
  const options = { preHandler: signedIn };
  const onItem = { preHandler: [signedIn, idIsValid] };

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
    sendDone(reply, await vault.remove(scopeOf(request), request.params.id)),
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
    sendDone(reply, await vault.removeFolder(scopeOf(request), request.params.id)),
  );
}

export function registerVaultRoutes(app: FastifyInstance, parts: VaultRoutesParts) {
  const places: [string, PlaceOf][] = [
    ["/api/vault", () => ({ kind: "own" })],
    ["/api/company/vault", () => ({ kind: "company" })],
    ["/api/projects/:key/vault", ({ key = "" }) => ({ kind: "project", key })],
    ["/api/teams/:teamId/vault", ({ teamId = "" }) => ({ kind: "team", id: teamId })],
    ["/api/vaults/:vaultId", ({ vaultId = "" }) => ({ kind: "vault", id: vaultId })],
  ];
  for (const [base, placeOf] of places) {
    const scopeOf = scopeReader(placeOf);
    registerVault(app, base, scopeOf, parts);
    registerLinks(app, base, scopeOf, parts);
    registerCanvas(app, base, scopeOf, parts);
    registerVaultZip(app, base, scopeOf, parts);
    registerVersions(app, base, scopeOf, parts);
    registerDaily(app, base, scopeOf, parts);
    registerProperties(app, base, scopeOf, parts);
    registerSharing(app, base, scopeOf, parts);
    registerTransfers(app, base, scopeOf, parts);
    registerNoteComments(app, base, scopeOf, parts);
  }

  app.get(
    "/api/shared-with-me",
    { preHandler: requireRole(parts.auth, ["owner", "admin", "member"]) },
    (request) => parts.sharing.sharedWith(signedInUser(request)),
  );
}
