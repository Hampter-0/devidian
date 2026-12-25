import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { FIRST_DAYS, PlanningPage } from "../../features/planning/components/PlanningPage.js";
import { browserTimezone } from "../../features/planning/meeting-times.js";
import { getPlanning } from "../../features/planning/planning.api.js";
import { listAssignees } from "../../features/tasks/tasks.api.js";
import { listTeams } from "../../features/teams/teams.api.js";
import { addDays, todayIsoDate } from "../../lib/iso-date.js";

export const Route = createFileRoute("/_app/projects/$key/planning")({
  staticData: { title: "Planning" },
  // The page keeps its own copy, so coming back loads it fresh.
  gcTime: 0,
  loader: async ({ params }) => {
    const from = todayIsoDate();
    const [planning, people, teams] = await Promise.all([
      getPlanning(params.key, from, addDays(from, FIRST_DAYS)),
      listAssignees(params.key),
      listTeams(),
    ]);
    return { from, planning, people, teams };
  },
  component: ProjectPlanning,
});

const layout = getRouteApi("/_app/projects/$key");

function ProjectPlanning() {
  const { key } = Route.useParams();
  const { user } = Route.useRouteContext();
  const { from, planning, people, teams } = Route.useLoaderData();
  const { project } = layout.useLoaderData();
  return (
    <PlanningPage
      key={key}
      projectKey={key.toUpperCase()}
      from={from}
      initial={planning}
      people={people}
      teams={teams.filter(({ id }) => project.teamIds.includes(id))}
      timezone={user.timezone ?? browserTimezone()}
    />
  );
}
