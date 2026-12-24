import { createFileRoute, notFound } from "@tanstack/react-router";
import { listMembers } from "../../features/members/members.api.js";
import { listTeams } from "../../features/teams/teams.api.js";
import { VaultPage } from "../../features/vault/components/VaultPage.js";
import { peopleOf } from "../../features/vault/vault-people.js";
import { loadVault, vaultSearch } from "../../features/vault/vault-route.js";
import { teamVault } from "../../features/vault/vault.api.js";

export const Route = createFileRoute("/_app/vault/teams/$id")({
  staticData: { title: "Team vault" },
  validateSearch: vaultSearch,
  loaderDeps: ({ search }) => search,
  // An open note keeps its own text, so coming back loads it fresh.
  gcTime: 0,
  loader: async ({ context, params, deps }) => {
    const team = (await listTeams()).find(({ id }) => id === params.id);
    if (!team?.memberIds.includes(context.user.id)) {
      throw notFound();
    }
    const [data, members] = await Promise.all([loadVault(teamVault(team.id), deps), listMembers()]);
    return { ...data, people: peopleOf(members, team.memberIds) };
  },
  component: TeamVault,
});

function TeamVault() {
  const { id } = Route.useParams();
  const data = Route.useLoaderData();
  const navigate = Route.useNavigate();
  return (
    <VaultPage
      {...data}
      key={id}
      base={teamVault(id)}
      onOpen={(note) => navigate({ search: { note } })}
      onGraph={(graph) => navigate({ search: { graph } })}
    />
  );
}
