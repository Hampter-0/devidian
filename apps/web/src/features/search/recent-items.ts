import { z } from "zod";
import type { SearchItem } from "./search-items.js";

const RECENT_MAX = 6;

const recentSchema = z.array(
  z.object({
    id: z.string(),
    kind: z.enum(["project", "task", "note"]),
    label: z.string(),
    target: z.object({ href: z.string().startsWith("/") }),
    reference: z.string().optional(),
    detail: z.string().optional(),
    color: z.string().optional(),
  }),
);

// Someone else may use the same browser.
const keyFor = (userId: string) => `recent-searches-${userId}`;

export function recentItems(userId: string): SearchItem[] {
  try {
    return recentSchema.parse(JSON.parse(localStorage.getItem(keyFor(userId)) ?? "[]"));
  } catch {
    return [];
  }
}

// Remembers what someone opened, the last one first.
export function rememberItem(userId: string, item: SearchItem) {
  const parsed = recentSchema.safeParse([item]);
  if (!parsed.success) {
    return;
  }
  const others = recentItems(userId).filter(({ id }) => id !== item.id);
  const next = [...parsed.data, ...others].slice(0, RECENT_MAX);
  localStorage.setItem(keyFor(userId), JSON.stringify(next));
}
