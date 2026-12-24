import { createFileRoute } from "@tanstack/react-router";
import { listAssignees } from "../../features/tasks/tasks.api.js";
import { VaultPage } from "../../features/vault/components/VaultPage.js";
import { loadVault, vaultSearch } from "../../features/vault/vault-route.js";
import { projectVault } from "../../features/vault/vault.api.js";

export const Route = createFileRoute("/_app/projects/$key/vault")({
  staticData: { title: "Vault" },
  validateSearch: vaultSearch,
  loaderDeps: ({ search }) => search,
  // An open note keeps its own text, so coming back loads it fresh.
  gcTime: 0,
  loader: async ({ params, deps }) => {
    const [data, people] = await Promise.all([
      loadVault(projectVault(params.key), deps),
      listAssignees(params.key),
    ]);
    return { ...data, people };
  },
  component: ProjectVault,
});

function ProjectVault() {
  const { key } = Route.useParams();
  const data = Route.useLoaderData();
  const navigate = Route.useNavigate();
  return (
    <VaultPage
      {...data}
      key={key}
      base={projectVault(key)}
      onOpen={(note) => navigate({ search: { note } })}
      onGraph={(graph) => navigate({ search: { graph } })}
      className="-mt-8"
    />
  );
}
