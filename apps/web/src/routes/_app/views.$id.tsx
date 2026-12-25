import { taskRef, VIEW_LAYOUTS } from "@devidian/shared";
import { createFileRoute, stripSearchParams, useRouter } from "@tanstack/react-router";
import { Users } from "lucide-react";
import { PageHeader } from "../../components/ui/PageHeader.js";
import { Segments } from "../../components/ui/Segments.js";
import { TabLinks } from "../../components/ui/TabLinks.js";
import { listProjects } from "../../features/projects/projects.api.js";
import { ALL_TASKS, shownView, viewsSearch } from "../../features/tasks/views/shown-view.js";
import { ViewActions } from "../../features/tasks/views/ViewActions.js";
import { loadViews } from "../../features/tasks/views/views-route.js";
import { ViewTasks } from "../../features/tasks/views/ViewTasks.js";
import { withChanges } from "../../features/tasks/view-settings.js";

export const Route = createFileRoute("/_app/views/$id")({
  staticData: { title: "Views" },
  validateSearch: viewsSearch,
  search: { middlewares: [stripSearchParams({ show: "all" })] },
  loaderDeps: ({ search }) => ({ layout: search.layout, show: search.show }),
  // The view keeps its own copy of the tasks, so coming back loads them fresh.
  gcTime: 0,
  loader: async ({ params, deps }) => loadViews(params.id, deps, await listProjects()),
  component: ViewsPage,
});

// What belongs to one project has no place in a view of all of them.
const NOTHING: never[] = [];

const LAYOUT_LABELS = { list: "List", board: "Board", calendar: "Calendar" };

function ViewsPage() {
  const router = useRouter();
  const search = Route.useSearch();
  const { id } = Route.useParams();
  const { user, workspace } = Route.useRouteContext();
  const { views, view, show, personalKey, tasks, others } = Route.useLoaderData();
  const navigate = Route.useNavigate();
  const shown = shownView(view, search);

  async function goTo(next = ALL_TASKS) {
    await navigate({ to: "/views/$id", params: { id: next }, search: {} });
    await router.invalidate();
  }

  return (
    <>
      <PageHeader
        title="Views"
        description="Tasks from all your projects."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Segments
              label="Layout"
              value={shown.layout}
              options={VIEW_LAYOUTS.map((value) => ({ value, label: LAYOUT_LABELS[value] }))}
              onChange={(layout) =>
                void navigate({ search: { ...shown.settings, layout, task: search.task } })
              }
            />
            <ViewActions key={id} view={view} shown={shown} onGoTo={goTo} />
          </div>
        }
      />
      <TabLinks
        label="Views"
        tabs={[
          { to: "/views/$id", params: { id: ALL_TASKS }, label: "All tasks" },
          ...views.map((one) => ({
            id: one.id,
            to: "/views/$id" as const,
            params: { id: one.id },
            label: one.name,
            icon: one.shared && (
              <Users aria-label="Shared" className="ml-1.5 inline size-3.5 text-text-muted" />
            ),
          })),
        ]}
      />
      <div className="py-8 has-data-fill-page:flex has-data-fill-page:min-h-0 has-data-fill-page:flex-1 has-data-fill-page:flex-col has-data-fill-page:pb-0">
        <ViewTasks
          key={`${id}:${show}:${shown.layout}`}
          look={shown.layout}
          projectKey={personalKey}
          settings={shown.settings}
          userId={user.id}
          initialTasks={tasks}
          initialSections={NOTHING}
          initialLabels={NOTHING}
          initialFields={NOTHING}
          people={[]}
          others={others}
          workspaceName={workspace.name}
          isOpen={(task) => taskRef(task.projectKey, task.number) === search.task}
          onSettingsChange={(changes) =>
            void navigate({
              search: {
                ...withChanges(shown.settings, changes),
                layout: shown.layout,
                task: search.task,
              },
            })
          }
          onOpen={(task) => {
            const ref = task && taskRef(task.projectKey, task.number);
            void navigate({ search: (prev) => ({ ...prev, task: ref }) });
          }}
        />
      </div>
    </>
  );
}
