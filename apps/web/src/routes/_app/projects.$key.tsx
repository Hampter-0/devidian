import { createFileRoute, notFound, Outlet } from "@tanstack/react-router";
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
  const params = { key: project.key };
  const tabs: TabLink[] = [
    { to: "/projects/$key/$tab", params: { ...params, tab: "board" }, label: "Board" },
    { to: "/projects/$key/$tab", params: { ...params, tab: "list" }, label: "List" },
    { to: "/projects/$key/$tab", params: { ...params, tab: "vault" }, label: "Vault" },
    { to: "/projects/$key/$tab", params: { ...params, tab: "planning" }, label: "Planning" },
    { to: "/projects/$key/settings", params, label: "Settings" },
  ];

  return (
    <>
      <ProjectHeader project={project} />
      <TabLinks label="Project" tabs={tabs} />
      <div className="py-8">
        <Outlet />
      </div>
    </>
  );
}
