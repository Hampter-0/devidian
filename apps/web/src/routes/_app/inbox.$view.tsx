import {
  inboxViewSchema,
  taskRef,
  type InboxNotification,
  type InboxVaultItem,
} from "@devidian/shared";
import { createFileRoute, getRouteApi, notFound } from "@tanstack/react-router";
import { InboxPage } from "../../features/inbox/components/InboxPage.js";
import { inboxFilterSchema, inboxSearchSchema } from "../../features/inbox/inbox-search.js";
import { listProjects } from "../../features/projects/projects.api.js";
import { commentAnchor } from "../../lib/comment-anchor.js";
import { OpenTask } from "../../features/tasks/components/OpenTask.js";
import { loadTaskPage, reloadTaskPage } from "../../features/tasks/task-page-route.js";
import { updateTask } from "../../features/tasks/tasks.api.js";

export const Route = createFileRoute("/_app/inbox/$view")({
  staticData: { title: "Inbox" },
  params: {
    parse: ({ view }) => {
      const parsed = inboxViewSchema.safeParse(view);
      if (!parsed.success) {
        throw notFound();
      }
      return { view: parsed.data };
    },
  },
  validateSearch: inboxSearchSchema,
  loaderDeps: ({ search }) => ({ task: search.task }),
  gcTime: 0,
  loader: async ({ deps }) => {
    if (!deps.task) {
      return undefined;
    }
    return { ref: deps.task, ...(await loadTaskPage(deps.task, await listProjects())) };
  },
  component: Inbox,
});

const app = getRouteApi("/_app");

function Inbox() {
  const { view } = Route.useParams();
  const search = Route.useSearch();
  const loaded = Route.useLoaderData();
  const { user, workspace } = Route.useRouteContext();
  const { members } = app.useLoaderData();
  const navigate = Route.useNavigate();

  function openTask(ref: string | undefined, item: string | undefined, hash = "") {
    void navigate({ search: (prev) => ({ ...prev, task: ref, item }), hash });
  }

  // Who belongs to the vault is sent on to its own page.
  function openVaultItem({ noteCommentId }: InboxNotification, vaultItem: InboxVaultItem) {
    let note: string | undefined;
    if (vaultItem.kind === "note") {
      note = vaultItem.id;
    }
    void navigate({
      to: "/vault/shared/$id",
      params: { id: vaultItem.vaultId },
      search: { note },
      hash: (noteCommentId && commentAnchor(noteCommentId)) ?? "",
    });
  }

  return (
    <>
      <InboxPage
        key={view}
        view={view}
        filters={inboxFilterSchema.parse(search)}
        people={members}
        selectedId={search.item}
        besideTask={loaded !== undefined}
        onFiltersChange={(changes) =>
          void navigate({ search: (prev) => ({ ...prev, ...changes }) })
        }
        onOpen={(item, task) => {
          const hash = item.storyId && commentAnchor(item.storyId);
          openTask(taskRef(task.projectKey, task.number), item.id, hash ?? "");
        }}
        onOpenVaultItem={openVaultItem}
        onOpenMeeting={({ projectKey }) =>
          void navigate({ to: "/projects/$key/planning", params: { key: projectKey } })
        }
        onOpenChat={({ roomId, messageId, threadId }) =>
          void navigate({
            to: "/chat/$roomId",
            params: { roomId },
            search: { message: messageId, thread: threadId ?? undefined },
          })
        }
        onOpenDecision={({ id, projectKey }) =>
          void navigate({
            to: "/projects/$key/decisions",
            params: { key: projectKey },
            search: { decision: id },
          })
        }
        onOpenSprint={({ projectKey }) =>
          void navigate({ to: "/projects/$key/sprints", params: { key: projectKey } })
        }
        onCloseTask={() => {
          openTask(undefined, undefined);
        }}
        onCompleteTask={(task, completed) =>
          updateTask(task.projectKey, task.number, { completed })
        }
      />
      {loaded && (
        <OpenTask
          key={`${loaded.task.id} ${search.item ?? ""}`}
          projectKey={loaded.task.projectKey}
          settings={{ show: "all" }}
          userId={user.id}
          initialTasks={loaded.tasks}
          initialSections={loaded.sections}
          initialLabels={loaded.labels}
          initialFields={loaded.fields}
          people={loaded.people}
          others={loaded.others}
          workspaceName={workspace.name}
          reload={reloadTaskPage(loaded.ref)}
          isOpen={({ id }) => id === loaded.task.id}
          onSettingsChange={() => undefined}
          onOpen={(task) => {
            if (!task) {
              openTask(undefined, undefined);
              return;
            }
            openTask(taskRef(task.projectKey, task.number), search.item);
          }}
        />
      )}
    </>
  );
}
