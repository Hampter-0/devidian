import { taskFilterSchema } from "@devidian/shared";
import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import { z } from "zod";
import { TaskList } from "../../features/tasks/components/TaskList.js";
import { listTasks } from "../../features/tasks/tasks.api.js";

export const Route = createFileRoute("/_app/projects/$key/list")({
  staticData: { title: "List" },
  validateSearch: z.object({ show: taskFilterSchema.default("all") }),
  search: { middlewares: [stripSearchParams({ show: "all" })] },
  loaderDeps: ({ search }) => ({ show: search.show }),
  loader: async ({ params, deps }) => ({ tasks: await listTasks(params.key, deps.show) }),
  component: ProjectList,
});

function ProjectList() {
  const { key } = Route.useParams();
  const { show } = Route.useSearch();
  const { tasks } = Route.useLoaderData();
  const navigate = Route.useNavigate();

  return (
    <TaskList
      key={`${key}-${show}`}
      projectKey={key.toUpperCase()}
      filter={show}
      initialTasks={tasks}
      onFilterChange={(filter) => void navigate({ search: { show: filter } })}
    />
  );
}
