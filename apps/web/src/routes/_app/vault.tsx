import { createFileRoute, Outlet, useChildMatches } from "@tanstack/react-router";
import { PageHeader } from "../../components/ui/PageHeader.js";
import { TabLinks, type TabLink } from "../../components/ui/TabLinks.js";
import { listTeams } from "../../features/teams/teams.api.js";

export const Route = createFileRoute("/_app/vault")({
  staticData: { title: "Vaults" },
  loader: () => listTeams(),
  component: VaultsLayout,
});

function whoSees(routeId: string | undefined) {
  if (routeId === "/_app/vault/company") {
    return "Notes everyone in the workspace can see and change.";
  }
  if (routeId === "/_app/vault/teams/$id") {
    return "Notes everyone in this team can see and change.";
  }
  return "Notes only you can see.";
}

function VaultsLayout() {
  const { user, workspace } = Route.useRouteContext();
  const teams = Route.useLoaderData();
  // Changes along with the page, where the address is ahead of it.
  const [page] = useChildMatches();
  const tabs: TabLink[] = [
    { to: "/vault", label: "My vault", exact: true },
    { to: "/vault/company", label: workspace.name },
    ...teams
      .filter(({ memberIds }) => memberIds.includes(user.id))
      .map(({ id, name }) => ({ to: "/vault/teams/$id" as const, params: { id }, label: name })),
  ];
  return (
    <>
      <PageHeader title="Vaults" description={whoSees(page?.routeId)} />
      <TabLinks label="Vaults" tabs={tabs} />
      <Outlet />
    </>
  );
}
