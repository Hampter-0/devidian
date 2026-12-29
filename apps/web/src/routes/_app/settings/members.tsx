import { createFileRoute } from "@tanstack/react-router";
import { isAdmin } from "../../../features/auth/roles.js";
import { MembersSettings } from "../../../features/members/components/MembersSettings.js";
import { listInvites, listMembers } from "../../../features/members/members.api.js";
import { getRegistration } from "../../../lib/registration.api.js";
import { listTeams } from "../../../features/teams/teams.api.js";

export const Route = createFileRoute("/_app/settings/members")({
  staticData: { title: "Members - Settings" },
  loader: async ({ context }) => {
    const members = await listMembers();
    if (!isAdmin(context.user)) {
      return { members, invites: [], teams: [], registration: undefined };
    }
    const [invites, teams, registration] = await Promise.all([
      listInvites(),
      listTeams(),
      getRegistration(),
    ]);
    return { members, invites, teams, registration };
  },
  component: MembersTab,
});

function MembersTab() {
  const { user } = Route.useRouteContext();
  const { members, invites, teams, registration } = Route.useLoaderData();
  return (
    <MembersSettings
      actor={user}
      members={members}
      invites={invites}
      teams={teams}
      registration={registration}
    />
  );
}
