import { withChanges } from "../../features/tasks/view-settings.js";
import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import { TaskBoard } from "../../features/tasks/components/TaskBoard.js";
import { loadTaskView, settingsOf, taskViewSearch } from "../../features/tasks/task-route.js";

export const Route = createFileRoute("/_app/projects/$key/board")({
  staticData: { title: "Board" },
  validateSearch: taskViewSearch,
  search: { middlewares: [stripSearchParams({ show: "all" })] },
  loaderDeps: ({ search }) => ({ show: search.show }),
  // The view keeps its own copy of the tasks, so switching between list and board loads them fresh.
  gcTime: 0,
  loader: ({ params, deps }) => loadTaskView(params.key, deps.show),
  component: ProjectBoard,
});

function ProjectBoard() {
  const { key } = Route.useParams();
  const search = Route.useSearch();
  const { show, task } = search;
  const { user } = Route.useRouteContext();
  const { tasks, sections, labels, people, fields } = Route.useLoaderData();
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
      isOpen={(item) => item.number === task}
      onSettingsChange={(changes) =>
        void navigate({ search: (prev) => withChanges(prev, changes) })
      }
      onOpen={(item) => void navigate({ search: (prev) => ({ ...prev, task: item?.number }) })}
    />
  );
}
