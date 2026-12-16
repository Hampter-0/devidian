import { createFileRoute } from "@tanstack/react-router";
import { EmptyState } from "../../components/ui/EmptyState.js";
import { PageHeader } from "../../components/ui/PageHeader.js";
import { VaultIcon } from "../../components/ui/VaultIcon.js";

export const Route = createFileRoute("/_app/vault")({
  staticData: { title: "My vault" },
  component: VaultPage,
});

function VaultPage() {
  return (
    <>
      <PageHeader title="My vault" />
      <EmptyState
        icon={<VaultIcon />}
        title="Coming soon"
        description="Private notes only you can see."
      />
    </>
  );
}
