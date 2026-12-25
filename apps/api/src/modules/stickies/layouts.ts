import type { StickyLayout } from "@devidian/shared";

const WIDTH = 640;
const HEIGHT = 720;
const GAP = 40;

const SECTIONS: Record<StickyLayout, { name: string; actions?: boolean }[]> = {
  blank: [],
  retro: [{ name: "Went well" }, { name: "Could be better" }, { name: "Actions", actions: true }],
  planning: [{ name: "Now" }, { name: "Next" }, { name: "Later" }],
};

// The sections a new board starts with, next to each other.
export function sectionsFor(layout: StickyLayout) {
  return SECTIONS[layout].map(({ name, actions = false }, index) => ({
    name,
    actions,
    x: index * (WIDTH + GAP),
    y: 0,
    width: WIDTH,
    height: HEIGHT,
  }));
}
