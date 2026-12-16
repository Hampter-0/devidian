import { taskFilterSchema } from "@devidian/shared";
import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import { z } from "zod";
import { TaskList } from "../../features/tasks/components/TaskList.js";
import { listSections } from "../../features/tasks/sections.api.js";
import { listAssignees, listTasks } from "../../features/tasks/tasks.api.js";

export const Route = createFileRoute("/_app/projects/$key/list")({
  staticData: { title: "List" },
  validateSearch: z.object({
    show: taskFilterSchema.default("all"),
    task: z.coerce.number().int().positive().optional().catch(undefined),
  }),
  search: { middlewares: [stripSearchParams({ show: "all" })] },
  loaderDeps: ({ search }) => ({ show: search.show }),
  loader: async ({ params, deps }) => {
    const [tasks, sections, people] = await Promise.all([
      listTasks(params.key, deps.show),
      listSections(params.key),
      listAssignees(params.key),
    ]);
    return { tasks, sections, people };
  },
  component: ProjectList,
});

function ProjectList() {
  const { key } = Route.useParams();
  const { show, task } = Route.useSearch();
  const { tasks, sections, people } = Route.useLoaderData();
  const navigate = Route.useNavigate();

  return (
    <TaskList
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
