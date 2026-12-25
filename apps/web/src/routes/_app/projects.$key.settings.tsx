import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { isAdmin } from "../../features/auth/roles.js";
import { listProjectPeople, listRoles } from "../../features/projects/roles/roles.api.js";
import { ProjectSettings } from "../../features/projects/components/ProjectSettings.js";

const app = getRouteApi("/_app");
const projectRoute = getRouteApi("/_app/projects/$key");

export const Route = createFileRoute("/_app/projects/$key/settings")({
  loader: async ({ params }) => {
    const [roles, people] = await Promise.all([listRoles(), listProjectPeople(params.key)]);
    return { roles, people };
  },
  component: ProjectSettingsPage,
});

function ProjectSettingsPage() {
  const { user } = Route.useRouteContext();
  const { teams, members } = app.useLoaderData();
  const { project } = projectRoute.useLoaderData();
  const { roles, people } = Route.useLoaderData();
  const canDelete = project.createdById === user.id || isAdmin(user);

  return (
    <ProjectSettings
      project={project}
      teams={teams}
      members={members}
      roles={roles}
      people={people}
      userId={user.id}
      canDelete={canDelete}
    />
  );
}
