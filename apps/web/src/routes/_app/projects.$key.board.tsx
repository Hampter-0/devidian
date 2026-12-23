import { withChanges } from "../../features/tasks/view-settings.js";
import { listProjects } from "../../features/projects/projects.api.js";
import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import { TaskBoard } from "../../features/tasks/components/TaskBoard.js";
import {
  loadTaskView,
  settingsOf,
  taskParam,
  taskViewSearch,
} from "../../features/tasks/task-route.js";

export const Route = createFileRoute("/_app/projects/$key/board")({
  staticData: { title: "Board" },
  validateSearch: taskViewSearch,
  search: { middlewares: [stripSearchParams({ show: "all" })] },
  loaderDeps: ({ search }) => ({ show: search.show }),
  // The view keeps its own copy of the tasks, so switching between list and board loads them fresh.
  gcTime: 0,
  loader: async ({ params, deps }) => {
    const projects = await listProjects();
    const own = projects.find(({ key }) => key === params.key.toUpperCase());
    const view = await loadTaskView(params.key, deps.show, projects);
    return { ...view, cardImages: own?.cardImages ?? false };
  },
  component: ProjectBoard,
});

function ProjectBoard() {
  const { key } = Route.useParams();
  const search = Route.useSearch();
  const { show, task } = search;
  const { user, workspace } = Route.useRouteContext();
  const { tasks, sections, labels, people, fields, others, cardImages } = Route.useLoaderData();
  const navigate = Route.useNavigate();

  return (
    <TaskBoard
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
      cardImages={cardImages}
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
