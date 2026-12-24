import type { Vault } from "@devidian/shared";
import { toIsoDate } from "../../lib/iso-date.js";
import { isInside } from "./vault-tree.js";

const byName = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

// The notes in the templates folder, without the one that is open.
export function templatesOf({ settings, folders, notes }: Vault, openId?: string) {
  const folder = settings?.templatesFolderId;
  if (!folder) {
    return [];
  }
  return notes
    .filter(({ id, folderId }) => id !== openId && isInside(folders, folderId, folder))
    .sort((a, b) => byName.compare(a.title, b.title));
}

export function localMoment(now = new Date()) {
  const clock = [now.getHours(), now.getMinutes()].map((part) => String(part).padStart(2, "0"));
  return { day: toIsoDate(now), time: clock.join(":") };
}
