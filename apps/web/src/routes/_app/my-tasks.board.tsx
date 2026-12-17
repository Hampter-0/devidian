import { taskRef } from "@devidian/shared";
import { withChanges } from "../../features/tasks/view-settings.js";
import { listProjects } from "../../features/projects/projects.api.js";
import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import { TaskBoard } from "../../features/tasks/components/TaskBoard.js";
import { loadMyTasks, myTasksSearch, myTaskUrl } from "../../features/tasks/my-tasks-route.js";
import { settingsOf } from "../../features/tasks/task-route.js";

export const Route = createFileRoute("/_app/my-tasks/board")({
  staticData: { title: "Board" },
  validateSearch: myTasksSearch,
  search: { middlewares: [stripSearchParams({ show: "all" })] },
  loaderDeps: ({ search }) => ({ show: search.show }),
  // The view keeps its own copy of the tasks, so coming back loads them fresh.
  gcTime: 0,
  loader: async ({ deps }) => loadMyTasks(deps.show, await listProjects()),
  component: MyTasksBoard,
});

function MyTasksBoard() {
  const search = Route.useSearch();
  const { show, task } = search;
  const { user } = Route.useRouteContext();
  const data = Route.useLoaderData();
  const { workspace } = Route.useRouteContext();
  const navigate = Route.useNavigate();

  return (
    <TaskBoard
      key={show}
      projectKey={data.personalKey}
      settings={settingsOf(search)}
      userId={user.id}
      initialTasks={data.tasks}
      initialSections={data.sections}
      initialLabels={data.labels}
      initialFields={data.fields}
      people={data.people}
      others={data.others}
      workspaceName={workspace.name}
      isOpen={(item) => taskRef(item.projectKey, item.number) === task}
      urlOf={(item) => myTaskUrl(item)}
      onSettingsChange={(changes) =>
        void navigate({ search: (prev) => withChanges(prev, changes) })
      }
      onOpen={(item) => {
        const ref = item && taskRef(item.projectKey, item.number);
        void navigate({ search: (prev) => ({ ...prev, task: ref }) });
      }}
    />
  );
}
