import { createFileRoute } from "@tanstack/react-router";
import { listMembers } from "../../../features/members/members.api.js";
import { TeamsSettings } from "../../../features/teams/components/TeamsSettings.js";
import { listTeams } from "../../../features/teams/teams.api.js";

export const Route = createFileRoute("/_app/settings/teams")({
  staticData: { title: "Teams - Settings" },
  loader: async () => {
    const [teams, members] = await Promise.all([listTeams(), listMembers()]);
    return { teams, members };
  },
  component: TeamsTab,
});

function TeamsTab() {
  const { user } = Route.useRouteContext();
  const { teams, members } = Route.useLoaderData();
  return <TeamsSettings actor={user} teams={teams} members={members} />;
}
