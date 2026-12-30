import { createFileRoute, notFound, Outlet } from "@tanstack/react-router";
import { useRef } from "react";
import { TaskPointers } from "../../components/ui/TaskPointers.js";
import { TabLinks, type TabLink } from "../../components/ui/TabLinks.js";
import { ProjectHeader } from "../../features/projects/components/ProjectHeader.js";
import { getProject } from "../../features/projects/projects.api.js";

export const Route = createFileRoute("/_app/projects/$key")({
  loader: async ({ params }) => {
    const project = await getProject(params.key);
    if (!project) {
      throw notFound();
    }
    return { project };
  },
  component: ProjectLayout,
});

function ProjectLayout() {
  const { project } = Route.useLoaderData();
  const area = useRef<HTMLDivElement>(null);
  const params = { key: project.key };
  const tabs: TabLink[] = [
    { to: "/projects/$key/board", params, label: "Board" },
    { to: "/projects/$key/list", params, label: "List" },
    { to: "/projects/$key/calendar", params, label: "Calendar" },
    { to: "/projects/$key/timeline", params, label: "Timeline" },
    { to: "/projects/$key/sprints", params, label: "Sprints" },
    { to: "/projects/$key/stickies", params, label: "Sticky notes" },
    { to: "/projects/$key/decisions", params, label: "Decisions" },
    { to: "/projects/$key/vault", params, label: "Vault" },
    { to: "/projects/$key/chat", params, label: "Chat" },
    { to: "/projects/$key/code", params, label: "Code" },
    { to: "/projects/$key/planning", params, label: "Planning" },
    { to: "/projects/$key/settings", params, label: "Settings" },
  ];

  return (
    <>
      <ProjectHeader project={project} />
      <TabLinks label="Project" tabs={tabs} />
      <div
        ref={area}
        className="py-8 has-data-fill-page:flex has-data-fill-page:min-h-0 has-data-fill-page:flex-1 has-data-fill-page:flex-col has-data-fill-page:pb-0"
      >
        <Outlet />
      </div>
      <TaskPointers place={`project:${project.key}`} area={area} />
    </>
  );
}
