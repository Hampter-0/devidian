import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { getProjectCode } from "../../components/ui/code/code.api.js";
import { getGithubApp } from "../../features/code/repositories.api.js";
import { RepositoryList } from "../../features/code/RepositoryList.js";
import { listSections } from "../../features/tasks/sections.api.js";
import { isAdmin } from "../../features/auth/roles.js";
import { listProjectPeople, listRoles } from "../../features/projects/roles/roles.api.js";
import { WebhookList } from "../../features/webhooks/WebhookList.js";
import { listWebhooks } from "../../features/webhooks/webhooks.api.js";
import { ProjectSettings } from "../../features/projects/components/ProjectSettings.js";

const app = getRouteApi("/_app");
const projectRoute = getRouteApi("/_app/projects/$key");

export const Route = createFileRoute("/_app/projects/$key/settings")({
  loader: async ({ params }) => {
    const [roles, people, webhooks, code, sections, app] = await Promise.all([
      listRoles(),
      listProjectPeople(params.key),
      listWebhooks(params.key),
      getProjectCode(params.key),
      listSections(params.key),
      getGithubApp(),
    ]);
    return { roles, people, webhooks, repositories: code.repositories, sections, app };
  },
  component: ProjectSettingsPage,
});

function ProjectSettingsPage() {
  const { user } = Route.useRouteContext();
  const { teams, members } = app.useLoaderData();
  const { project } = projectRoute.useLoaderData();
  const { roles, people, webhooks, repositories, sections, app: github } = Route.useLoaderData();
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
      code={
        <RepositoryList
          projectKey={project.key}
          repositories={repositories}
          sections={sections}
          app={github}
          isAdmin={isAdmin(user)}
        />
      }
      webhooks={<WebhookList webhooks={webhooks} projectKey={project.key} />}
    />
  );
}
