import { createFileRoute, notFound } from "@tanstack/react-router";
import { CalendarClock } from "lucide-react";
import type { ReactNode } from "react";
import { EmptyState } from "../../components/ui/EmptyState.js";
import { VaultIcon } from "../../components/ui/VaultIcon.js";

interface Placeholder {
  icon: ReactNode;
  description: string;
}

const PLACEHOLDERS: Record<string, Placeholder | undefined> = {
  vault: { icon: <VaultIcon />, description: "Linked markdown notes for this project." },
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
