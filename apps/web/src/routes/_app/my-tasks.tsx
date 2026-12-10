import { createFileRoute } from "@tanstack/react-router";
import { CheckSquare } from "lucide-react";
import { EmptyState } from "../../components/ui/EmptyState.js";
import { PageHeader } from "../../components/ui/PageHeader.js";

export const Route = createFileRoute("/_app/my-tasks")({
  staticData: { title: "My tasks" },
  component: MyTasksPage,
});

function MyTasksPage() {
  return (
    <>
      <PageHeader title="My tasks" />
      <EmptyState
        icon={<CheckSquare />}
        title="Coming soon"
        description="Tasks assigned to you across every project."
      />
    </>
  );
}
