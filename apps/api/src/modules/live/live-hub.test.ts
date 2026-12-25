import type { LiveEvent } from "@devidian/shared";
import { expect, test } from "vitest";
import { createLiveHub } from "./live-hub.js";

const place = "board:HAM:1";

function page(id: string) {
  const heard: LiveEvent[] = [];
  const connection = {
    id,
    person: { id, name: id, image: null },
    send: (event: LiveEvent) => {
      heard.push(event);
    },
  };
  return { connection, heard };
}

test("says who is typing where, until they stop or leave", () => {
  const hub = createLiveHub();
  const [one, two] = [page("one"), page("two")];
  for (const { connection } of [one, two]) {
    hub.join(connection);
    hub.watch(connection, [place]);
  }
  const typing = () => {
    const last = one.heard.at(-1);
    return last?.type === "visitors" && last.visitors.map((visitor) => visitor.typing);
  };
  hub.type(two.connection, place, "note");
  expect(typing()).toEqual([undefined, "note"]);
  hub.type(two.connection, place, null);
  expect(typing()).toEqual([undefined, undefined]);
  hub.type(two.connection, "board:HAM:2", "note");
  hub.type(two.connection, place, "note");
  hub.leave(two.connection);
  expect(typing()).toEqual([undefined]);
});
