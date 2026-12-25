import type { BoardState } from "../board/use-board.js";
import type { SprintPlaces } from "../sprint-places.js";
import { ColorsDialog } from "./ColorsDialog.js";
import { MakeTasksDialog } from "./MakeTasksDialog.js";

export type OpenDialog =
  { kind: "colors" } | { kind: "tasks"; noteIds: string[]; actions: boolean };

interface BoardDialogsProps {
  projectKey: string;
  sprints: SprintPlaces;
  state: BoardState;
  open: OpenDialog | undefined;
  onClose: () => void;
}

export function BoardDialogs({ projectKey, sprints, state, open, onClose }: BoardDialogsProps) {
  const { board, show } = state;
  if (open?.kind === "colors") {
    return (
      <ColorsDialog
        projectKey={projectKey}
        colors={board.colors}
        onSaved={(colors) => {
          show({ ...board, colors });
        }}
        onClose={onClose}
      />
    );
  }
  if (open?.kind === "tasks") {
    return (
      <MakeTasksDialog
        projectKey={projectKey}
        boardId={board.id}
        noteIds={open.noteIds}
        actions={open.actions}
        sprints={sprints}
        onMade={show}
        onClose={onClose}
      />
    );
  }
  return null;
}
