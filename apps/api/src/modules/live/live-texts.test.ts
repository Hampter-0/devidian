import type { LiveEvent } from "@devidian/shared";
import { expect, test } from "vitest";
import * as Y from "yjs";
import { createLiveTexts } from "./live-texts.js";

const place = "note:1";

function page(id: string) {
  const heard: LiveEvent[] = [];
  const connection = {
    id,
    person: { id, name: id, image: null },
    send: (event: LiveEvent) => {
      heard.push(event);
    },
  };
  return { connection, heard, last: () => heard.at(-1) };
}

function state(words: string) {
  const doc = new Y.Doc();
  doc.getText("t").insert(0, words);
  return Buffer.from(Y.encodeStateAsUpdate(doc)).toString("base64");
}

test("asks someone else to start when the first one leaves", () => {
  const texts = createLiveTexts();
  const [one, two] = [page("one"), page("two")];
  const input = { place, mayWrite: true, origin: null, update: null };
  texts.join(one.connection, input);
  texts.join(two.connection, input);
  expect(two.last()).toMatchObject({ origin: null, update: null });
  const { origin } = one.last() as { origin: string };
  texts.leave(one.connection, place);
  expect(two.last()).toMatchObject({ origin, update: null });
});

test("goes on with the text of a page that was there before, but not with another one", () => {
  const texts = createLiveTexts();
  const [one, two] = [page("one"), page("two")];
  const update = state("Hay");
  texts.join(one.connection, { place, mayWrite: true, origin: "first", update });
  expect(one.last()).toMatchObject({ origin: "first", update });
  texts.join(two.connection, { place, mayWrite: true, origin: "other", update: state("Hay") });
  expect(two.last()).toMatchObject({ origin: "first", update });
});

test("forgets a text nobody has open, and stops who lost the right to write", () => {
  const texts = createLiveTexts();
  const [one, two] = [page("one"), page("two")];
  const input = { place, mayWrite: true, origin: "first", update: state("Hay") };
  texts.join(one.connection, input);
  texts.join(two.connection, { ...input, origin: null, update: null });
  texts.setRight(two.connection, place, false);
  texts.write(two.connection, place, state("Straw"));
  expect(one.heard.some(({ type }) => type === "write")).toBe(false);
  texts.leave(one.connection, place);
  texts.setRight(two.connection, place, undefined);
  expect(texts.placesOf(two.connection)).toEqual([]);
  texts.join(one.connection, { ...input, origin: null, update: null });
  expect(one.last()).toMatchObject({ update: null });
});

test("starts again from what is saved once only readers are left", () => {
  const texts = createLiveTexts();
  const [writer, reader, next] = [page("writer"), page("reader"), page("next")];
  const input = { place, mayWrite: true, origin: "first", update: state("Hay") };
  texts.join(writer.connection, input);
  texts.join(reader.connection, { place, mayWrite: false, origin: null, update: null });
  texts.leave(writer.connection, place);
  texts.join(next.connection, { ...input, origin: null, update: null });
  expect(next.last()).toMatchObject({ update: null });
  texts.write(next.connection, place, state("Straw"));
  expect(reader.last()).toMatchObject({ type: "joined", update: expect.any(String) as string });
});
