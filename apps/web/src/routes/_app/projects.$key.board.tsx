import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import { TaskBoard } from "../../features/tasks/components/TaskBoard.js";
import { loadTaskView, taskViewSearch } from "../../features/tasks/task-route.js";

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
  const { show, task } = Route.useSearch();
  const { tasks, sections, people } = Route.useLoaderData();
  const navigate = Route.useNavigate();

  return (
    <TaskBoard
      key={`${key}-${show}`}
      projectKey={key.toUpperCase()}
      filter={show}
      initialTasks={tasks}
      initialSections={sections}
      people={people}
      openNumber={task}
      onFilterChange={(filter) => void navigate({ search: { show: filter } })}
      onOpen={(number) => void navigate({ search: (prev) => ({ ...prev, task: number }) })}
    />
  );
}
