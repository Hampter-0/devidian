import { notFound } from "@tanstack/react-router";
import { loadOtherProjects } from "../other-projects.js";
import type { ProjectInfo } from "../task-list-context.js";
import { ALL_TASKS, shownView, type ViewsSearch } from "./shown-view.js";
import { listAllTasks, listViews } from "./views.api.js";

// `visible` are the projects you can see.
export async function loadViews(id: string, search: ViewsSearch, visible: ProjectInfo[]) {
  const views = await listViews();
  const view = views.find((one) => one.id === id);
  if (!view && id !== ALL_TASKS) {
    throw notFound();
  }
  const { show } = shownView(view, search).settings;
  const { personalKey, tasks } = await listAllTasks(show);
  const others = await loadOtherProjects(visible, personalKey);
  return { views, view, show, personalKey, tasks, others };
}
