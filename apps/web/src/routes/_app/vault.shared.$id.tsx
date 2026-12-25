import type { VaultHome } from "@devidian/shared";
import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { listMembers } from "../../features/members/members.api.js";
import { VaultPage } from "../../features/vault/components/VaultPage.js";
import { peopleOf } from "../../features/vault/vault-people.js";
import {
  loadVault,
  vaultDeps,
  vaultSearch,
  type VaultSearch,
} from "../../features/vault/vault-route.js";
import { vaultById } from "../../features/vault/vault.api.js";
import { ApiError } from "../../lib/api.js";

export const Route = createFileRoute("/_app/vault/shared/$id")({
  staticData: { title: "Shared vault" },
  validateSearch: vaultSearch,
  loaderDeps: vaultDeps,
  // An open note keeps its own text, so coming back loads it fresh.
  gcTime: 0,
  loader: async ({ params, deps, location }) => {
    const [data, members] = await Promise.all([
      loadVault(vaultById(params.id), deps).catch(orNotFound),
      listMembers(),
    ]);
    if (data.vault.full) {
      throw toOwnPage(data.vault.home, deps, location.hash);
    }
    return { ...data, people: peopleOf(members) };
  },
  component: SharedVault,
});

function orNotFound(error: unknown): never {
  if (error instanceof ApiError && error.status === 404) {
    throw notFound();
  }
  throw error;
}

function toOwnPage({ kind, id }: VaultHome, search: VaultSearch, hash: string) {
  if (kind === "project") {
    return redirect({ to: "/projects/$key/vault", params: { key: id ?? "" }, search, hash });
  }
  if (kind === "team") {
    return redirect({ to: "/vault/teams/$id", params: { id: id ?? "" }, search, hash });
  }
  if (kind === "company") {
    return redirect({ to: "/vault/company", search, hash });
  }
  return redirect({ to: "/vault", search, hash });
}

function SharedVault() {
  const { id } = Route.useParams();
  const data = Route.useLoaderData();
  const navigate = Route.useNavigate();
  return (
    <VaultPage
      {...data}
      key={id}
      base={vaultById(id)}
      onOpen={(note) => navigate({ search: { note } })}
      onGraph={(graph) => navigate({ search: { graph } })}
    />
  );
}
