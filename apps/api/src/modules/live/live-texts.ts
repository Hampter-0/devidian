import { randomUUID } from "node:crypto";
import * as Y from "yjs";
import type { LiveConnection } from "./live-hub.js";

interface Member {
  connection: LiveConnection;
  mayWrite: boolean;
}

interface Room {
  // Named after whoever put the saved text in; two texts put in apart would show it twice.
  origin: string;
  // Undefined until that is done.
  doc: Y.Doc | undefined;
  starter: LiveConnection | undefined;
  members: Member[];
}

export interface JoinInput {
  place: string;
  mayWrite: boolean;
  origin: string | null;
  update: string | null;
}

const toBytes = (text: string) => new Uint8Array(Buffer.from(text, "base64"));
const toText = (bytes: Uint8Array) => Buffer.from(bytes).toString("base64");

// The texts people have open, to write in them together. What is saved stays the note itself,
// so a text is forgotten once nobody has it open.
export function createLiveTexts() {
  const rooms = new Map<string, Room>();

  const memberOf = (room: Room | undefined, connection: LiveConnection) =>
    room?.members.find((member) => member.connection === connection);

  function tellAll(place: string, room: Room) {
    if (!room.doc) {
      return;
    }
    const update = toText(Y.encodeStateAsUpdate(room.doc));
    for (const { connection } of room.members) {
      connection.send({ type: "joined", place, origin: room.origin, update });
    }
  }

  // Asks the first who may write to put the saved text in.
  function findStarter(place: string, room: Room) {
    const starter = room.members.find(({ mayWrite }) => mayWrite)?.connection;
    room.starter = starter;
    starter?.send({ type: "joined", place, origin: room.origin, update: null });
  }

  // With only readers left, the next one who may write starts again from what is saved then.
  function dropUnwritten(room: Room) {
    if (!room.doc || room.members.some(({ mayWrite }) => mayWrite)) {
      return;
    }
    room.doc.destroy();
    room.doc = undefined;
    room.starter = undefined;
    room.origin = randomUUID();
  }

  function leave(connection: LiveConnection, place: string) {
    const room = rooms.get(place);
    if (!room) {
      return;
    }
    room.members = room.members.filter((member) => member.connection !== connection);
    if (room.members.length === 0) {
      room.doc?.destroy();
      rooms.delete(place);
      return;
    }
    dropUnwritten(room);
    if (!room.doc && room.starter === connection) {
      findStarter(place, room);
    }
  }

  return {
    join: (connection: LiveConnection, { place, mayWrite, origin, update }: JoinInput) => {
      const room = rooms.get(place) ?? {
        origin: randomUUID(),
        doc: undefined,
        starter: undefined,
        members: [],
      };
      rooms.set(place, room);
      room.members = room.members.filter((member) => member.connection !== connection);
      room.members.push({ connection, mayWrite });

      const brings = mayWrite && origin !== null && update !== null;
      if (brings && !room.doc) {
        // After the server started again, the page still has the text everyone was in.
        room.origin = origin;
        room.doc = new Y.Doc();
        Y.applyUpdate(room.doc, toBytes(update));
        tellAll(place, room);
        return;
      }
      if (!room.doc) {
        if (!room.starter) {
          findStarter(place, room);
        }
        if (room.starter !== connection) {
          connection.send({ type: "joined", place, origin: null, update: null });
        }
        return;
      }
      if (brings && origin === room.origin) {
        // What was written while the line was down.
        Y.applyUpdate(room.doc, toBytes(update));
        tellAll(place, room);
        return;
      }
      const all = toText(Y.encodeStateAsUpdate(room.doc));
      connection.send({ type: "joined", place, origin: room.origin, update: all });
    },
    write: (connection: LiveConnection, place: string, update: string) => {
      const room = rooms.get(place);
      if (!room || !memberOf(room, connection)?.mayWrite) {
        return;
      }
      if (!room.doc) {
        if (room.starter === connection) {
          room.doc = new Y.Doc();
          Y.applyUpdate(room.doc, toBytes(update));
          tellAll(place, room);
        }
        return;
      }
      Y.applyUpdate(room.doc, toBytes(update));
      for (const member of room.members) {
        if (member.connection !== connection) {
          member.connection.send({ type: "write", place, update });
        }
      }
    },
    caret: (connection: LiveConnection, place: string, update: string) => {
      const room = rooms.get(place);
      if (!room || !memberOf(room, connection)?.mayWrite) {
        return;
      }
      for (const member of room.members) {
        if (member.connection !== connection) {
          member.connection.send({ type: "caret", place, update });
        }
      }
    },
    leave,
    // The texts this page has open.
    placesOf: (connection: LiveConnection) =>
      [...rooms].filter(([, room]) => memberOf(room, connection)).map(([place]) => place),
    // Someone's rights can change while they have a text open.
    setRight: (connection: LiveConnection, place: string, mayWrite: boolean | undefined) => {
      const room = rooms.get(place);
      const member = memberOf(room, connection);
      if (mayWrite === undefined) {
        leave(connection, place);
        return;
      }
      if (room && member && member.mayWrite !== mayWrite) {
        member.mayWrite = mayWrite;
        dropUnwritten(room);
      }
    },
  };
}

export type LiveTexts = ReturnType<typeof createLiveTexts>;
