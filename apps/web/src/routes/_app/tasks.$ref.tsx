import { taskRef } from "@devidian/shared";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { listProjects } from "../../features/projects/projects.api.js";
import { TaskPage } from "../../features/tasks/components/TaskPage.js";
import { loadTaskPage, reloadTaskPage } from "../../features/tasks/task-page-route.js";

export const Route = createFileRoute("/_app/tasks/$ref")({
  staticData: { title: "Task" },
  gcTime: 0,
  loader: async ({ params }) => loadTaskPage(params.ref, await listProjects()),
  component: OneTask,
});

function OneTask() {
  const { ref } = Route.useParams();
  const { user, workspace } = Route.useRouteContext();
  const { task, tasks, sections, labels, people, fields, others } = Route.useLoaderData();
  const navigate = Route.useNavigate();
  const router = useRouter();

  return (
    <TaskPage
      key={task.id}
      projectKey={task.projectKey}
      settings={{ show: "all" }}
      userId={user.id}
      initialTasks={tasks}
      initialSections={sections}
      initialLabels={labels}
      initialFields={fields}
      people={people}
      others={others}
      workspaceName={workspace.name}
      reload={reloadTaskPage(ref)}
      isOpen={(item) => item.id === task.id}
      onSettingsChange={() => undefined}
      onOpen={(item) => {
        if (item) {
          const next = taskRef(item.projectKey, item.number);
          void navigate({ to: "/tasks/$ref", params: { ref: next } });
          return;
        }
        router.history.back();
      }}
    />
  );
}
