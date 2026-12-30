import { createAssistantsAtWork } from "./assistants-at-work.js";
import type { LiveEvent, LivePointer, LiveVisitor } from "@devidian/shared";

export interface LiveConnection extends LiveVisitor {
  send: (event: LiveEvent) => void;
}

// Everyone is on these, so who else is there says nothing.
const WITHOUT_VISITORS = new Set(["workspace", "tasks", "vaults"]);

// Knows which pages are open and what they watch, and tells them what happens there.
export function createLiveHub() {
  const watching = new Map<LiveConnection, Set<string>>();
  const typing = new Map<LiveConnection, { place: string; on: string }>();
  const assistants = createAssistantsAtWork(tellVisitors);

  function on(place: string) {
    return [...watching.keys()].filter((connection) => watching.get(connection)?.has(place));
  }

  function tellVisitors(place: string) {
    if (WITHOUT_VISITORS.has(place)) {
      return;
    }
    const there = on(place);
    const visitors = there.map((connection) => {
      const { id, person } = connection;
      const at = typing.get(connection);
      if (at?.place !== place) {
        return { id, person };
      }
      return { id, person, typing: at.on };
    });
    for (const connection of there) {
      connection.send({
        type: "visitors",
        place,
        visitors: [...visitors, ...assistants.at(place)],
      });
    }
  }

  return {
    join: (connection: LiveConnection) => {
      watching.set(connection, new Set());
    },
    leave: (connection: LiveConnection) => {
      const places = watching.get(connection) ?? [];
      watching.delete(connection);
      typing.delete(connection);
      for (const place of places) {
        tellVisitors(place);
      }
    },
    watched: (connection: LiveConnection) => [...(watching.get(connection) ?? [])],
    watch: (connection: LiveConnection, places: string[]) => {
      const before = watching.get(connection);
      if (!before) {
        return;
      }
      const after = new Set(places);
      watching.set(connection, after);
      for (const place of new Set([...before, ...after])) {
        if (before.has(place) !== after.has(place)) {
          tellVisitors(place);
        }
      }
    },
    work: assistants.work,
    point: (connection: LiveConnection, place: string, pointer: LivePointer) => {
      if (!watching.get(connection)?.has(place)) {
        return;
      }
      for (const other of on(place)) {
        if (other !== connection) {
          other.send({ type: "pointer", place, id: connection.id, pointer });
        }
      }
    },
    type: (connection: LiveConnection, place: string, on: string | null) => {
      if (!watching.get(connection)?.has(place)) {
        return;
      }
      typing.delete(connection);
      if (on) {
        typing.set(connection, { place, on });
      }
      tellVisitors(place);
    },
    // `from` is the page that made the change, which shows it already.
    changed: (places: string[], { from, taskIds = [] }: { from?: string; taskIds?: string[] }) => {
      for (const place of new Set(places)) {
        const others = on(place).filter(({ id }) => id !== from);
        for (const connection of others) {
          connection.send({ type: "changed", place, taskIds });
        }
      }
    },
    talked: (userIds: string[], roomId: string) => {
      for (const connection of watching.keys()) {
        if (userIds.includes(connection.person.id)) {
          connection.send({ type: "chat", roomId });
        }
      }
    },
    notified: (userIds: string[]) => {
      for (const connection of watching.keys()) {
        if (userIds.includes(connection.person.id)) {
          connection.send({ type: "inbox" });
        }
      }
    },
  };
}

export type LiveHub = ReturnType<typeof createLiveHub>;
