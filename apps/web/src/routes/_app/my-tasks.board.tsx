import { taskRef } from "@devidian/shared";
import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import { TaskBoard } from "../../features/tasks/components/TaskBoard.js";
import { loadMyTasks, myTasksSearch, myTaskUrl } from "../../features/tasks/my-tasks-route.js";
import { labelSearch } from "../../features/tasks/task-route.js";

export const Route = createFileRoute("/_app/my-tasks/board")({
  staticData: { title: "Board" },
  validateSearch: myTasksSearch,
  search: { middlewares: [stripSearchParams({ show: "all" })] },
  loaderDeps: ({ search }) => ({ show: search.show }),
  // The view keeps its own copy of the tasks, so coming back loads them fresh.
  gcTime: 0,
  loader: ({ deps }) => loadMyTasks(deps.show),
  component: MyTasksBoard,
});

function MyTasksBoard() {
  const { show, task, labels: labelFilter = [] } = Route.useSearch();
  const data = Route.useLoaderData();
  const { workspace } = Route.useRouteContext();
  const navigate = Route.useNavigate();

  return (
    <TaskBoard
      key={show}
      projectKey={data.personalKey}
      filter={show}
      initialTasks={data.tasks}
      initialSections={data.sections}
      initialLabels={data.labels}
      labelFilter={labelFilter}
      people={data.people}
      others={data.others}
      workspaceName={workspace.name}
      isOpen={(item) => taskRef(item.projectKey, item.number) === task}
      urlOf={(item) => myTaskUrl(item)}
      onFilterChange={(filter) =>
        void navigate({ search: (prev) => ({ show: filter, labels: prev.labels }) })
      }
      onLabelFilterChange={(ids) =>
        void navigate({ search: (prev) => ({ ...prev, labels: labelSearch(ids) }) })
      }
      onOpen={(item) => {
        const ref = item && taskRef(item.projectKey, item.number);
        void navigate({ search: (prev) => ({ ...prev, task: ref }) });
      }}
    />
  );
}
