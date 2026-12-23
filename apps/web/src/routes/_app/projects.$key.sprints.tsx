import { withChanges } from "../../features/tasks/view-settings.js";
import { listProjects } from "../../features/projects/projects.api.js";
import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import { listSprints } from "../../features/tasks/sprints/sprints.api.js";
import { SprintPlanning } from "../../features/tasks/sprints/SprintPlanning.js";
import {
  loadTaskView,
  settingsOf,
  taskParam,
  taskViewSearch,
} from "../../features/tasks/task-route.js";

export const Route = createFileRoute("/_app/projects/$key/sprints")({
  staticData: { title: "Sprints" },
  validateSearch: taskViewSearch,
  search: { middlewares: [stripSearchParams({ show: "all" })] },
  // The view keeps its own copy of the tasks, so switching between views loads them fresh.
  gcTime: 0,
  // Every task, as a sprint counts the completed ones too.
  loader: async ({ params }) => {
    const [view, sprints] = await Promise.all([
      listProjects().then((projects) => loadTaskView(params.key, "all", projects)),
      listSprints(params.key),
    ]);
    return { ...view, sprints };
  },
  component: ProjectSprints,
});

function ProjectSprints() {
  const { key } = Route.useParams();
  const search = Route.useSearch();
  const { task } = search;
  const { user, workspace } = Route.useRouteContext();
  const { tasks, sections, labels, people, fields, others, sprints } = Route.useLoaderData();
  const navigate = Route.useNavigate();

  return (
    <SprintPlanning
      key={key}
      projectKey={key.toUpperCase()}
      settings={settingsOf(search)}
      userId={user.id}
      initialTasks={tasks}
      initialSections={sections}
      initialLabels={labels}
      initialFields={fields}
      people={people}
      others={others}
      initialSprints={sprints}
      workspaceName={workspace.name}
      isOpen={(item) => task !== undefined && taskParam(item, key.toUpperCase()) === task}
      onSettingsChange={(changes) =>
        void navigate({ search: (prev) => withChanges(prev, changes) })
      }
      onOpen={(item) =>
        void navigate({
          search: (prev) => ({ ...prev, task: taskParam(item, key.toUpperCase()) }),
        })
      }
    />
  );
}
