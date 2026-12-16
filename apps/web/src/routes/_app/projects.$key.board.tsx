import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import { TaskBoard } from "../../features/tasks/components/TaskBoard.js";
import { labelSearch, loadTaskView, taskViewSearch } from "../../features/tasks/task-route.js";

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
  const { show, task, labels: labelFilter = [] } = Route.useSearch();
  const { tasks, sections, labels, people } = Route.useLoaderData();
  const navigate = Route.useNavigate();

  return (
    <TaskBoard
      key={`${key}-${show}`}
      projectKey={key.toUpperCase()}
      filter={show}
      initialTasks={tasks}
      initialSections={sections}
      initialLabels={labels}
      labelFilter={labelFilter}
      people={people}
      isOpen={(item) => item.number === task}
      onFilterChange={(filter) =>
        void navigate({ search: (prev) => ({ show: filter, labels: prev.labels }) })
      }
      onLabelFilterChange={(ids) =>
        void navigate({ search: (prev) => ({ ...prev, labels: labelSearch(ids) }) })
      }
      onOpen={(item) => void navigate({ search: (prev) => ({ ...prev, task: item?.number }) })}
    />
  );
}
