import { createFileRoute, notFound, useRouter } from "@tanstack/react-router";
import { z } from "zod";
import { BoardPage } from "../../features/stickies/components/BoardPage.js";
import { BoardsPage } from "../../features/stickies/components/BoardsPage.js";
import { getBoard, listBoards } from "../../features/stickies/stickies.api.js";
import { createSprint, listSprints } from "../../features/tasks/sprints/sprints.api.js";
import { useLiveChanges } from "../../lib/live/use-live-changes.js";
import { ApiError } from "../../lib/api.js";

const stickiesSearch = z.object({
  board: z.uuid().optional().catch(undefined),
  note: z.uuid().optional().catch(undefined),
});

function boardOrNotFound(key: string, id: string) {
  return getBoard(key, id).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 404) {
      throw notFound();
    }
    throw error;
  });
}

export const Route = createFileRoute("/_app/projects/$key/stickies")({
  staticData: { title: "Sticky notes" },
  validateSearch: stickiesSearch,
  loaderDeps: ({ search }) => ({ id: search.board }),
  // The board keeps its own copy, so opening it again loads it fresh.
  gcTime: 0,
  loader: async ({ params, deps }) => {
    if (!deps.id) {
      return { kind: "all" as const, ...(await listBoards(params.key)) };
    }
    const [board, sprints] = await Promise.all([
      boardOrNotFound(params.key, deps.id),
      listSprints(params.key),
    ]);
    return { kind: "one" as const, board, sprints };
  },
  component: ProjectStickies,
});

function ProjectStickies() {
  const { key } = Route.useParams();
  const { note } = Route.useSearch();
  const { user } = Route.useRouteContext();
  const data = Route.useLoaderData();
  const navigate = Route.useNavigate();
  const router = useRouter();
  const projectKey = key.toUpperCase();
  useLiveChanges(`project:${projectKey}`, () => {
    // An open board follows by itself.
    if (data.kind === "all") {
      void router.invalidate();
    }
  });

  if (data.kind === "all") {
    return (
      <BoardsPage
        projectKey={projectKey}
        boards={data.boards}
        colors={data.colors}
        onOpen={(board) => void navigate({ search: { board } })}
        onChanged={() => router.invalidate()}
      />
    );
  }
  const { board, sprints } = data;
  return (
    <BoardPage
      key={board.id}
      projectKey={projectKey}
      initial={board}
      me={{ id: user.id, name: user.name, image: user.image ?? null }}
      noteId={note}
      sprints={{
        list: sprints,
        create: async () => (await createSprint(projectKey, {})).id,
      }}
    />
  );
}
