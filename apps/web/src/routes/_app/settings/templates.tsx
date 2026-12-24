import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { listTemplates } from "../../../features/projects/templates/templates.api.js";
import { TemplatesSettings } from "../../../features/projects/templates/TemplatesSettings.js";

const app = getRouteApi("/_app");

export const Route = createFileRoute("/_app/settings/templates")({
  staticData: { title: "Templates - Settings" },
  loader: () => listTemplates(),
  component: TemplatesTab,
});

function TemplatesTab() {
  const { user } = Route.useRouteContext();
  const { teams, members } = app.useLoaderData();
  const people = members.filter(({ id }) => id !== user.id);
  return <TemplatesSettings templates={Route.useLoaderData()} teams={teams} people={people} />;
}
