import { STICKY_SIZE, type StickyBoard, type StickySection } from "@devidian/shared";

const GAP = 20;
const EDGE = 24;
// The bar with the name of a section.
const NAME_BAR = 52;
const LOOSE_COLUMNS = 5;

interface Place {
  x: number;
  y: number;
}

const overlaps = (one: Place, other: Place) =>
  Math.abs(one.x - other.x) < STICKY_SIZE && Math.abs(one.y - other.y) < STICKY_SIZE;

function gridOf({ sections }: StickyBoard, section: StickySection | undefined) {
  if (section) {
    const room = section.width - 2 * EDGE + GAP;
    return {
      x: section.x + EDGE,
      y: section.y + NAME_BAR + EDGE,
      columns: Math.max(1, Math.floor(room / (STICKY_SIZE + GAP))),
    };
  }
  // Notes without a section go below all of them.
  return {
    x: Math.min(...sections.map(({ x }) => x), Infinity),
    y: Math.max(...sections.map(({ y, height }) => y + height + 2 * EDGE), -Infinity),
    columns: LOOSE_COLUMNS,
  };
}

// Places in rows where nothing lies yet.
export function freePlaces(
  board: StickyBoard,
  section: StickySection | undefined,
  count: number,
): Place[] {
  const grid = gridOf(board, section);
  if (!Number.isFinite(grid.x)) {
    grid.x = 0;
    grid.y = 0;
  }
  const step = STICKY_SIZE + GAP;
  const places: Place[] = [];
  for (let index = 0; places.length < count; index += 1) {
    const place = {
      x: grid.x + (index % grid.columns) * step,
      y: grid.y + Math.floor(index / grid.columns) * step,
    };
    if (!board.notes.some((note) => overlaps(note, place))) {
      places.push(place);
    }
  }
  return places;
}

// How high a section has to be for these notes; undefined when they fit.
export function heightFor(section: StickySection, places: Place[]) {
  const bottom = Math.max(...places.map(({ y }) => y + STICKY_SIZE + EDGE));
  if (bottom <= section.y + section.height) {
    return undefined;
  }
  return bottom - section.y;
}
