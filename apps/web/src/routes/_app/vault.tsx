import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "../../components/ui/PageHeader.js";
import { VaultPage } from "../../features/vault/components/VaultPage.js";
import { loadVault, vaultSearch } from "../../features/vault/vault-route.js";
import { MY_VAULT } from "../../features/vault/vault.api.js";

export const Route = createFileRoute("/_app/vault")({
  staticData: { title: "My vault" },
  validateSearch: vaultSearch,
  loaderDeps: ({ search }) => ({ note: search.note }),
  // An open note keeps its own text, so coming back loads it fresh.
  gcTime: 0,
  loader: ({ deps }) => loadVault(MY_VAULT, deps.note),
  component: MyVault,
});

function MyVault() {
  const { user } = Route.useRouteContext();
  const data = Route.useLoaderData();
  const navigate = Route.useNavigate();
  return (
    <>
      <PageHeader title="My vault" description="Notes only you can see." />
      <VaultPage
        {...data}
        base={MY_VAULT}
        people={[{ id: user.id, name: user.name, image: user.image ?? null }]}
        onOpen={(note) => navigate({ search: { note } })}
        className="border-t"
      />
    </>
  );
}
