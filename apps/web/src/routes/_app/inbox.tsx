import { createFileRoute } from "@tanstack/react-router";
import { Inbox } from "lucide-react";
import { EmptyState } from "../../components/ui/EmptyState.js";
import { PageHeader } from "../../components/ui/PageHeader.js";

export const Route = createFileRoute("/_app/inbox")({
  staticData: { title: "Inbox" },
  component: InboxPage,
});

function InboxPage() {
  return (
    <>
      <PageHeader title="Inbox" />
      <EmptyState
        icon={<Inbox />}
        title="Coming soon"
        description="Mentions, assignments and replies will show up here."
      />
    </>
  );
}
