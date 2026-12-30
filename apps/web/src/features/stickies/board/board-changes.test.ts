import { DEFAULT_STICKY_COLORS, isInSection, type StickyBoard } from "@devidian/shared";
import { describe, expect, it } from "vitest";
import {
  fakeStickyBoard,
  fakeStickyNote,
  fakeStickySection,
} from "../../../testing/fake-stickies.js";
import { inverseOf, withChanges, type BoardChanges } from "./board-changes.js";
import { freePlace, textSize, tiltOf } from "./note-places.js";

const jane = { id: "user-1", name: "Jane Doe", image: null };
const wheel = fakeStickyNote("Wheel");
const section = fakeStickySection("Went well");
const board: StickyBoard = {
  ...fakeStickyBoard("Retro", { notes: [wheel], sections: [section] }),
  colors: DEFAULT_STICKY_COLORS,
};

describe("changes to a sticky board", () => {
  it.each<[string, BoardChanges]>([
    ["moving a note", { notes: [{ id: wheel.id, x: 300, y: 200, z: 9 }] }],
    ["removing a note", { notes: [{ id: wheel.id, removed: true }] }],
    ["adding a note", { notes: [{ id: "new", x: 1, y: 2, color: "pink", text: "Hay" }] }],
    ["renaming a section", { sections: [{ id: section.id, name: "Good" }] }],
    ["removing a section", { sections: [{ id: section.id, removed: true }] }],
    ["adding a section", { sections: [{ id: "new", x: 1, y: 2, width: 300, height: 300 }] }],
  ])("undoes %s", (_what, changes) => {
    const after = withChanges(board, changes, jane);
    expect(after).not.toEqual(board);
    expect(withChanges(after, inverseOf(board, changes), jane)).toEqual(board);
  });

  it("only brings back what was changed, so it leaves the work of others alone", () => {
    const inverse = inverseOf(board, { notes: [{ id: wheel.id, color: "blue" }] });
    expect(inverse.notes).toEqual([{ id: wheel.id, color: "yellow" }]);
  });

  it("skips a change to a note that someone else removed", () => {
    const after = withChanges({ ...board, notes: [] }, { notes: [{ id: wheel.id, x: 5 }] }, jane);
    expect(after.notes).toEqual([]);
  });
});

describe("where notes are", () => {
  it("counts a note as inside a section by its middle", () => {
    expect(isInSection({ x: -80, y: 10 }, section)).toBe(true);
    expect(isInSection({ x: -100, y: 10 }, section)).toBe(false);
  });

  it("doesn't put a new note right on top of another", () => {
    expect(freePlace([{ x: 0, y: 0 }], { x: 3, y: 0 })).toEqual({ x: 27, y: 24 });
    expect(freePlace([], { x: 3, y: 0 })).toEqual({ x: 3, y: 0 });
  });

  it("tilts a note a little, and always the same", () => {
    expect(Math.abs(tiltOf(wheel.id))).toBeLessThanOrEqual(2.5);
    expect(tiltOf(wheel.id)).toBe(tiltOf(wheel.id));
  });

  it("writes longer texts smaller", () => {
    expect(textSize("Hay", false)).toBeGreaterThan(textSize("Hay\n".repeat(8), false));
  });
});
