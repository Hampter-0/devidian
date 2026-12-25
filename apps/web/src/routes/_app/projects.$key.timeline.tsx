import { withChanges } from "../../features/tasks/view-settings.js";
import { listProjects } from "../../features/projects/projects.api.js";
import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import { TaskTimeline } from "../../features/tasks/timeline/TaskTimeline.js";
import {
  loadTaskView,
  settingsOf,
  taskParam,
  taskViewSearch,
} from "../../features/tasks/task-route.js";

export const Route = createFileRoute("/_app/projects/$key/timeline")({
  staticData: { title: "Timeline" },
  validateSearch: taskViewSearch,
  search: { middlewares: [stripSearchParams({ show: "all" })] },
  loaderDeps: ({ search }) => ({ show: search.show }),
  // The view keeps its own copy of the tasks, so switching between views loads them fresh.
  gcTime: 0,
  loader: async ({ params, deps }) => loadTaskView(params.key, deps.show, await listProjects()),
  component: ProjectTimeline,
});

function ProjectTimeline() {
  const { key } = Route.useParams();
  const search = Route.useSearch();
  const { show, task } = search;
  const { user, workspace } = Route.useRouteContext();
  const { tasks, sections, labels, people, fields, others } = Route.useLoaderData();
  const navigate = Route.useNavigate();

  return (
    <TaskTimeline
      key={`${key}-${show}`}
      projectKey={key.toUpperCase()}
      settings={settingsOf(search)}
      userId={user.id}
      initialTasks={tasks}
      initialSections={sections}
      initialLabels={labels}
      initialFields={fields}
      people={people}
      others={others}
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
