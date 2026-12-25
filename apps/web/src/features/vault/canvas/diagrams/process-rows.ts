import type { Graph, GraphLine, GraphPart } from "./graph.js";

// A row of things: a lane, or what is in a pool or in none without a lane.
export interface Row {
  lane?: GraphPart;
  pool?: GraphPart;
  parts: GraphPart[];
}

export function rowsOf({ parts }: Graph): Row[] {
  const byKey = new Map(parts.map((part) => [part.key, part]));
  // From the outside in: the pool, the lane, and anything deeper.
  function framesOf(part: GraphPart): GraphPart[] {
    const parent = byKey.get(part.parent ?? "");
    if (!parent) {
      return [];
    }
    return [...framesOf(parent), parent];
  }
  const rows = new Map<string, Row>();
  const add = (pool?: GraphPart, lane?: GraphPart) => {
    const key = `${pool?.key ?? ""}\n${lane?.key ?? ""}`;
    const row = rows.get(key) ?? { pool, lane, parts: [] };
    rows.set(key, row);
    return row;
  };
  for (const part of parts) {
    const [pool, lane] = framesOf(part);
    if (!part.isGroup) {
      add(pool, lane).parts.push(part);
    }
    // An empty lane shows too.
    if (part.isGroup && pool && !lane) {
      add(pool, part);
    }
    if (part.isGroup && !pool && !parts.some(({ parent }) => parent === part.key)) {
      add(part);
    }
  }
  const pools = [...new Set([...rows.values()].map(({ pool }) => pool))];
  return pools.flatMap((pool) => [...rows.values()].filter((row) => row.pool === pool));
}

// How many steps come before each thing. A line back to an earlier step doesn't count.
export function ranksOf(lines: Pick<GraphLine, "from" | "to">[]) {
  const ranks = new Map<string, number>();
  const busy = new Set<string>();
  const before = new Map<string, string[]>();
  for (const { from, to } of lines) {
    before.set(to, [...(before.get(to) ?? []), from]);
  }
  function rankOf(key: string): number {
    const known = ranks.get(key);
    if (known !== undefined) {
      return known;
    }
    busy.add(key);
    const earlier = (before.get(key) ?? []).filter((other) => !busy.has(other));
    const rank = Math.max(0, ...earlier.map((other) => rankOf(other) + 1));
    busy.delete(key);
    ranks.set(key, rank);
    return rank;
  }
  // From the first line on, so that a loop starts where it is written first.
  for (const { from, to } of lines) {
    rankOf(from);
    rankOf(to);
  }
  return ranks;
}
