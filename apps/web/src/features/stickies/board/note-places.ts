import { STICKY_SIZE, type StickyNote, type StickySection } from "@devidian/shared";

const GAP = 24;

export interface Place {
  x: number;
  y: number;
}

// A note is in the section its middle lies on.
export function isInside({ x, y }: Place, section: Omit<StickySection, "name" | "actions">) {
  const middle = { x: x + STICKY_SIZE / 2, y: y + STICKY_SIZE / 2 };
  return (
    middle.x >= section.x &&
    middle.x <= section.x + section.width &&
    middle.y >= section.y &&
    middle.y <= section.y + section.height
  );
}

export function topOf(notes: StickyNote[]) {
  return notes.reduce((top, { z }) => Math.max(top, z), 0) + 1;
}

// A little further when there is a note right there already.
export function freePlace(notes: Place[], { x, y }: Place): Place {
  const taken = notes.some(
    (note) => Math.abs(note.x - x) < GAP / 2 && Math.abs(note.y - y) < GAP / 2,
  );
  if (taken) {
    return freePlace(notes, { x: x + GAP, y: y + GAP });
  }
  return { x, y };
}

// Every note lies a bit crooked, and always the same way.
export function tiltOf(id: string) {
  const sum = Array.from(id).reduce(
    (total, letter) => (total * 31 + letter.charCodeAt(0)) % 997,
    7,
  );
  return (sum / 997) * 5 - 2.5;
}

// Long texts get smaller letters, so they fit for longer.
export function textSize(text: string, handwriting: boolean) {
  const lines = text.split("\n").reduce((all, line) => all + 1 + Math.floor(line.length / 18), 0);
  let size = 12;
  if (lines <= 6) {
    size = 14;
  }
  if (lines <= 3) {
    size = 18;
  }
  if (handwriting) {
    return size + 6;
  }
  return size;
}
