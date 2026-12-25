interface Point {
  x: number;
  y: number;
}

const OUT = 8;

// From the end of one task to the start of the next, around both when there is no room between.
export function dependencyPath(from: Point, to: Point, rowHeight: number) {
  const parts = [`M${String(from.x)} ${String(from.y)}`, `H${String(from.x + OUT)}`];
  if (to.x < from.x + 2 * OUT) {
    let halfway = from.y + rowHeight / 2;
    if (to.y < from.y) {
      halfway = from.y - rowHeight / 2;
    }
    parts.push(`V${String(halfway)}`, `H${String(to.x - OUT)}`);
  }
  parts.push(`V${String(to.y)}`, `H${String(to.x)}`);
  return parts.join("");
}
