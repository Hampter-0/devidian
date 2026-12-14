import { createFileRoute } from "@tanstack/react-router";
import { Archive } from "lucide-react";
import { EmptyState } from "../../components/ui/EmptyState.js";
import { PageHeader } from "../../components/ui/PageHeader.js";
import { ArchivedProjectsList } from "../../features/projects/components/ArchivedProjectsList.js";
import { listProjects } from "../../features/projects/projects.api.js";

export const Route = createFileRoute("/_app/projects/archived")({
  staticData: { title: "Archived projects" },
  loader: () => listProjects(true),
  component: ArchivedProjectsPage,
});

function ArchivedProjectsPage() {
  const projects = Route.useLoaderData();

  return (
    <>
      <PageHeader
        title="Archived projects"
        description="Restore a project to bring it back to the sidebar."
      />
      {projects.length === 0 && <EmptyState icon={<Archive />} title="No archived projects" />}
      {projects.length > 0 && <ArchivedProjectsList projects={projects} />}
    </>
  );
}
