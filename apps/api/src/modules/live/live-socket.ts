import type { IncomingMessage } from "node:http";
import type { Duplex } from "node:stream";
import { randomUUID } from "node:crypto";
import {
  LIVE_MESSAGE_MAX,
  liveMessageSchema,
  type LiveEvent,
  type LiveMessage,
  type Role,
} from "@devidian/shared";
import type { FastifyInstance } from "fastify";
import { WebSocketServer, type WebSocket } from "ws";
import type { Auth } from "../auth/auth.js";
import { toFetchHeaders } from "../auth/fetch-headers.js";
import { needsTwoFactor } from "../auth/require-role.js";
import type { LiveAccess } from "./live-access.js";
import type { LiveConnection, LiveHub } from "./live-hub.js";
import type { LiveTexts } from "./live-texts.js";

const PATH = "/api/live";
const CHECK_EVERY = 30_000;
// A page sends its pointer about 20 times a second.
const MESSAGES_PER_CHECK = 60 * 30;

const SIGNED_OUT = 4401;
const TOO_BUSY = 4429;

interface LiveSocketParts {
  hub: LiveHub;
  texts: LiveTexts;
  access: LiveAccess;
  auth: Auth;
  // The addresses the app is opened at.
  origins: string[];
}

function parsedMessage(data: string): LiveMessage | undefined {
  try {
    return liveMessageSchema.safeParse(JSON.parse(data)).data;
  } catch {
    return undefined;
  }
}

export function registerLiveSocket(app: FastifyInstance, parts: LiveSocketParts) {
  const { hub, texts, access, auth, origins } = parts;
  const server = new WebSocketServer({ noServer: true, maxPayload: LIVE_MESSAGE_MAX });

  async function viewerOf(request: IncomingMessage) {
    const session = await auth.api.getSession({ headers: toFetchHeaders(request.headers) });
    if (!session || (await needsTwoFactor(auth, session.user))) {
      return undefined;
    }
    const { id, name, image, role } = session.user;
    return { id, name, image: image ?? null, role: role as Role };
  }

  function open(socket: WebSocket, request: IncomingMessage, person: LiveConnection["person"]) {
    const connection: LiveConnection = {
      id: randomUUID(),
      person,
      send: (event: LiveEvent) => {
        socket.send(JSON.stringify(event));
      },
    };
    let alive = true;
    let received = 0;
    let wanted: string[] = [];

    // Asks again who this is, as they may have signed out or lost a project meanwhile.
    async function watch() {
      const asked = wanted;
      const viewer = await viewerOf(request);
      if (!viewer) {
        socket.close(SIGNED_OUT);
        return;
      }
      const places = await access.allowed(viewer, asked);
      if (asked === wanted) {
        hub.watch(connection, places);
      }
      for (const place of texts.placesOf(connection)) {
        texts.setRight(connection, place, await access.mayWrite(viewer, place));
      }
    }

    async function join(message: Extract<LiveMessage, { type: "join" }>) {
      const viewer = await viewerOf(request);
      const mayWrite = viewer && (await access.mayWrite(viewer, message.place));
      // They may be gone by now.
      if (socket.readyState !== socket.OPEN) {
        return;
      }
      if (mayWrite === undefined) {
        connection.send({ type: "joined", place: message.place, origin: null, update: null });
        return;
      }
      texts.join(connection, { ...message, mayWrite });
    }

    function take(message: LiveMessage) {
      switch (message.type) {
        case "watch":
          wanted = message.places;
          follow(watch());
          break;
        case "pointer":
          hub.point(connection, message.place, message.pointer);
          break;
        case "typing":
          hub.type(connection, message.place, message.on);
          break;
        case "join":
          follow(join(message));
          break;
        case "leave":
          texts.leave(connection, message.place);
          break;
        case "write":
          texts.write(connection, message.place, message.update);
          break;
        case "caret":
          texts.caret(connection, message.place, message.update);
          break;
      }
    }

    function follow(work: Promise<void>) {
      work.catch((error: unknown) => {
        app.log.error(error, "could not follow a live connection");
        socket.terminate();
      });
    }

    const check = setInterval(() => {
      if (!alive) {
        socket.terminate();
        return;
      }
      alive = false;
      received = 0;
      socket.ping();
      follow(watch());
    }, CHECK_EVERY);

    socket.on("pong", () => {
      alive = true;
    });
    socket.on("message", (data) => {
      received += 1;
      if (received > MESSAGES_PER_CHECK) {
        socket.close(TOO_BUSY);
        return;
      }
      const message = parsedMessage((data as Buffer).toString());
      if (!message) {
        return;
      }
      try {
        take(message);
      } catch (error) {
        // Not a text it can read.
        app.log.warn(error, "closed a live connection");
        socket.terminate();
      }
    });
    socket.on("error", () => {
      socket.terminate();
    });
    socket.on("close", () => {
      clearInterval(check);
      hub.leave(connection);
      for (const place of texts.placesOf(connection)) {
        texts.leave(connection, place);
      }
    });
    hub.join(connection);
    connection.send({ type: "ready", id: connection.id });
  }

  async function upgrade(request: IncomingMessage, socket: Duplex, head: Buffer) {
    // Browsers send cookies along from any site, so only the app's own pages may connect.
    if (!origins.includes(request.headers.origin ?? "")) {
      socket.end("HTTP/1.1 403 Forbidden\r\n\r\n");
      return;
    }
    const viewer = await viewerOf(request);
    if (!viewer) {
      socket.end("HTTP/1.1 401 Unauthorized\r\n\r\n");
      return;
    }
    const { id, name, image } = viewer;
    server.handleUpgrade(request, socket, head, (opened) => {
      open(opened, request, { id, name, image });
    });
  }

  app.server.on("upgrade", (request: IncomingMessage, socket: Duplex, head: Buffer) => {
    if (request.url?.split("?")[0] !== PATH) {
      socket.destroy();
      return;
    }
    socket.on("error", () => {
      socket.destroy();
    });
    upgrade(request, socket, head).catch((error: unknown) => {
      app.log.error(error, "could not open a live connection");
      socket.destroy();
    });
  });

  // Open connections would keep the server from stopping.
  app.addHook("preClose", () => {
    for (const client of server.clients) {
      client.terminate();
    }
  });
}
