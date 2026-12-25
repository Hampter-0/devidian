import type { StickyBoardInfo, StickyColor } from "@devidian/shared";
import { Link } from "@tanstack/react-router";
import { MoreHorizontal, Pencil, Plus, StickyNote, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { EmptyState } from "../../../components/ui/EmptyState.js";
import { showProblem } from "../../../components/ui/toasts.js";
import { timeAgo } from "../../../lib/time-ago.js";
import { layoutLabel } from "../layouts.js";
import { createBoard, deleteBoard, updateBoard } from "../stickies.api.js";
import { BoardNameDialog } from "./BoardNameDialog.js";
import { Paper } from "./Paper.js";

interface BoardsPageProps {
  projectKey: string;
  boards: StickyBoardInfo[];
  colors: StickyColor[];
  onOpen: (id: string) => void;
  onChanged: () => Promise<void>;
}

type Open = { kind: "new" } | { kind: "rename" | "delete"; board: StickyBoardInfo };

function countLabel(count: number) {
  if (count === 1) {
    return "1 note";
  }
  return `${String(count)} notes`;
}

// Every board of a project.
export function BoardsPage({ projectKey, boards, colors, onOpen, onChanged }: BoardsPageProps) {
  const [open, setOpen] = useState<Open>();

  function close() {
    setOpen(undefined);
  }

  async function remove(id: string) {
    close();
    try {
      await deleteBoard(projectKey, id);
      await onChanged();
    } catch {
      showProblem("Something went wrong. Try again.");
    }
  }

  const newButton = (
    <Button
      size="sm"
      onClick={() => {
        setOpen({ kind: "new" });
      }}
    >
      <Plus />
      New board
    </Button>
  );

  return (
    <div className="px-6 md:px-10">
      {boards.length === 0 && (
        <EmptyState
          icon={<StickyNote />}
          title="No boards yet"
          description="Brainstorm, look back on a sprint or plan ahead with sticky notes, together on one board."
          action={newButton}
        />
      )}
      {boards.length > 0 && <div className="flex justify-end pb-6">{newButton}</div>}
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {boards.map((board, index) => (
          <li
            key={board.id}
            className="relative rounded-xl border border-border bg-panel p-5 hover:border-text-muted/40"
          >
            <span aria-hidden className="relative mb-4 block size-12 -rotate-3">
              <Paper color={colors[index % colors.length]?.color ?? "#ffe27a"} />
            </span>
            <Link
              to="/projects/$key/stickies"
              params={{ key: projectKey }}
              search={{ board: board.id }}
              className="block truncate font-medium after:absolute after:inset-0"
            >
              {board.name}
            </Link>
            <p className="text-sm text-text-muted">
              {layoutLabel(board.layout)} · {countLabel(board.noteCount)} ·{" "}
              {timeAgo(board.updatedAt)}
            </p>
            <DropdownMenu
              align="end"
              items={[
                {
                  label: "Rename",
                  icon: <Pencil />,
                  onSelect: () => {
                    setOpen({ kind: "rename", board });
                  },
                },
                {
                  label: "Delete board",
                  icon: <Trash2 />,
                  danger: true,
                  onSelect: () => {
                    setOpen({ kind: "delete", board });
                  },
                },
              ]}
              trigger={
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute top-3 right-3 z-10 size-8"
                  aria-label={`Actions for ${board.name}`}
                >
                  <MoreHorizontal />
                </Button>
              }
            />
          </li>
        ))}
      </ul>
      {open?.kind === "new" && (
        <BoardNameDialog
          onClose={close}
          onSave={async (name, layout) => {
            onOpen((await createBoard(projectKey, { name, layout })).id);
          }}
        />
      )}
      {open?.kind === "rename" && (
        <BoardNameDialog
          name={open.board.name}
          onClose={close}
          onSave={async (name) => {
            await updateBoard(projectKey, open.board.id, { name });
            await onChanged();
          }}
        />
      )}
      {open?.kind === "delete" && (
        <Dialog
          open
          title={`Delete ${open.board.name}?`}
          description="Its notes go too, for everyone. Tasks that were made from them stay."
          onOpenChange={close}
          footer={
            <>
              <Button variant="ghost" onClick={close}>
                Keep it
              </Button>
              <Button variant="danger" onClick={() => void remove(open.board.id)}>
                Delete board
              </Button>
            </>
          }
        />
      )}
    </div>
  );
}
