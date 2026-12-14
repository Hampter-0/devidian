import { createFileRoute, notFound } from "@tanstack/react-router";
import { CalendarClock, Columns3, List, Vault } from "lucide-react";
import type { ReactNode } from "react";
import { EmptyState } from "../../components/ui/EmptyState.js";

interface Placeholder {
  icon: ReactNode;
  description: string;
}

const PLACEHOLDERS: Record<string, Placeholder | undefined> = {
  board: { icon: <Columns3 />, description: "Tasks in columns, with sprints and drag and drop." },
  list: { icon: <List />, description: "Every task in this project in one sortable list." },
  vault: { icon: <Vault />, description: "Linked markdown notes for this project." },
  planning: { icon: <CalendarClock />, description: "Recurring meetings such as daily standups." },
};

export const Route = createFileRoute("/_app/projects/$key/$tab")({
  loader: ({ params }) => {
    const placeholder = PLACEHOLDERS[params.tab];
    if (!placeholder) {
      throw notFound();
    }
    return placeholder;
  },
  component: ProjectTabPlaceholder,
});

function ProjectTabPlaceholder() {
  const { icon, description } = Route.useLoaderData();
  return <EmptyState icon={icon} title="Coming soon" description={description} />;
}
