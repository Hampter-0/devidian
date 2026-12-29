import { createFileRoute, getRouteApi, useRouter } from "@tanstack/react-router";
import { Scale } from "lucide-react";
import { z } from "zod";
import { EmptyState } from "../../components/ui/EmptyState.js";
import { listDecisions } from "../../components/ui/polls/polls.api.js";
import { DecisionPage } from "../../features/decisions/components/DecisionPage.js";
import { DecisionsPage } from "../../features/decisions/components/DecisionsPage.js";
import { useLiveChanges } from "../../lib/live/use-live-changes.js";

export const Route = createFileRoute("/_app/projects/$key/decisions")({
  staticData: { title: "Decisions" },
  validateSearch: z.object({ decision: z.uuid().optional().catch(undefined) }),
  loader: ({ params }) => listDecisions(params.key),
  component: ProjectDecisions,
});

const app = getRouteApi("/_app");

function ProjectDecisions() {
  const { key } = Route.useParams();
  const { decision: id } = Route.useSearch();
  const { user } = Route.useRouteContext();
  const { members } = app.useLoaderData();
  const decisions = Route.useLoaderData();
  const navigate = Route.useNavigate();
  const router = useRouter();
  const projectKey = key.toUpperCase();
  useLiveChanges(`project:${projectKey}`, () => void router.invalidate());

  async function open(decision?: string) {
    await router.invalidate();
    await navigate({ search: { decision } });
  }

  if (!id) {
    return (
      <DecisionsPage
        projectKey={projectKey}
        decisions={decisions}
        people={members}
        onOpen={(made) => void open(made)}
      />
    );
  }
  const decision = decisions.find((one) => one.id === id);
  if (!decision) {
    return (
      <EmptyState
        icon={<Scale />}
        title="This decision isn't here"
        description="It was deleted, or it is in another project."
      />
    );
  }
  return (
    <DecisionPage
      key={decision.id}
      projectKey={projectKey}
      decision={decision}
      people={members}
      userId={user.id}
      onChanged={() => router.invalidate()}
      onDeleted={() => open()}
    />
  );
}
