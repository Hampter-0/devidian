import { createFileRoute } from "@tanstack/react-router";
import { SharedVaults } from "../../features/vault/components/SharedVaults.js";
import { listSharedWithMe } from "../../features/vault/share.api.js";

export const Route = createFileRoute("/_app/vault/shared/")({
  staticData: { title: "Shared with me" },
  loader: () => listSharedWithMe(),
  component: SharedWithMe,
});

function SharedWithMe() {
  return <SharedVaults vaults={Route.useLoaderData()} />;
}
