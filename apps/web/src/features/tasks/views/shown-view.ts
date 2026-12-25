import { viewLayoutSchema, type SavedView, type ViewLayout } from "@devidian/shared";
import type { z } from "zod";
import { myTasksSearch } from "../my-tasks-route.js";
import { settingsOf } from "../task-route.js";
import { viewSettingsSchema, withChanges, type ViewSettings } from "../view-settings.js";

// The address says how the tasks show once you change something; until then the saved view does.
export const viewsSearch = myTasksSearch.extend({
  layout: viewLayoutSchema.optional().catch(undefined),
});
export type ViewsSearch = z.infer<typeof viewsSearch>;

// The view of all tasks that is always there.
export const ALL_TASKS = "all";

export interface ShownView {
  layout: ViewLayout;
  settings: ViewSettings;
}

// Without sections in common, tasks show by project unless they are grouped by something else.
function grouped(settings: ViewSettings): ViewSettings {
  return withChanges({ ...settings, group: settings.group ?? "project" }, {});
}

export function savedLook(view: SavedView | undefined): ShownView {
  return {
    layout: view?.layout ?? "list",
    settings: grouped(viewSettingsSchema.parse(view?.settings ?? {})),
  };
}

export function shownView(view: SavedView | undefined, search: ViewsSearch): ShownView {
  const { layout, ...rest } = search;
  if (!layout) {
    return savedLook(view);
  }
  return { layout, settings: grouped(settingsOf(rest)) };
}

function comparable({ layout, settings }: ShownView) {
  // What isn't set falls out of the JSON.
  const set = Object.entries(settings).sort(([a], [b]) => a.localeCompare(b));
  return JSON.stringify([layout, Object.fromEntries(set)]);
}

export function sameLook(one: ShownView, other: ShownView) {
  return comparable(one) === comparable(other);
}
