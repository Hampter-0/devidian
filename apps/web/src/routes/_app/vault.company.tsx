import { createFileRoute } from "@tanstack/react-router";
import { listMembers } from "../../features/members/members.api.js";
import { VaultPage } from "../../features/vault/components/VaultPage.js";
import { peopleOf } from "../../features/vault/vault-people.js";
import { loadVault, vaultSearch } from "../../features/vault/vault-route.js";
import { COMPANY_VAULT } from "../../features/vault/vault.api.js";

export const Route = createFileRoute("/_app/vault/company")({
  staticData: { title: "Workspace vault" },
  validateSearch: vaultSearch,
  loaderDeps: ({ search }) => search,
  // An open note keeps its own text, so coming back loads it fresh.
  gcTime: 0,
  loader: async ({ deps }) => {
    const [data, members] = await Promise.all([loadVault(COMPANY_VAULT, deps), listMembers()]);
    return { ...data, people: peopleOf(members) };
  },
  component: CompanyVault,
});

function CompanyVault() {
  const data = Route.useLoaderData();
  const navigate = Route.useNavigate();
  return (
    <VaultPage
      {...data}
      base={COMPANY_VAULT}
      onOpen={(note) => navigate({ search: { note } })}
      onGraph={(graph) => navigate({ search: { graph } })}
    />
  );
}
