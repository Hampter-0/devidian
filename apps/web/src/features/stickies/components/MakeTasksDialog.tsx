import type { StickyBoard } from "@devidian/shared";
import { useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { Select } from "../../../components/ui/Select.js";
import { BACKLOG, NEW_SPRINT, placesFor, type SprintPlaces } from "../sprint-places.js";
import { makeTasks } from "../stickies.api.js";

interface MakeTasksDialogProps {
  projectKey: string;
  boardId: string;
  noteIds: string[];
  // Actions of a retro go to the next sprint, other notes to the backlog.
  actions: boolean;
  sprints: SprintPlaces;
  onMade: (board: StickyBoard) => void;
  onClose: () => void;
}

function titleFor(count: number) {
  if (count === 1) {
    return "Make a task of this note";
  }
  return `Make ${String(count)} tasks`;
}

export function MakeTasksDialog(props: MakeTasksDialogProps) {
  const { projectKey, boardId, noteIds, actions, sprints, onMade, onClose } = props;
  const places = placesFor(sprints.list);
  const [place, setPlace] = useState(() => {
    if (actions) {
      return places[0]?.value ?? BACKLOG;
    }
    return BACKLOG;
  });
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function sprintId() {
    if (place === BACKLOG) {
      return null;
    }
    if (place === NEW_SPRINT) {
      return sprints.create();
    }
    return place;
  }

  async function make() {
    setPending(true);
    setFailed(false);
    try {
      onMade(await makeTasks(projectKey, boardId, { noteIds, sprintId: await sprintId() }));
      onClose();
    } catch {
      setFailed(true);
      setPending(false);
    }
  }

  return (
    <Dialog
      open
      title={titleFor(noteIds.length)}
      description="The first line of a note becomes the name of its task, and the rest its description. They keep a link to each other."
      onOpenChange={onClose}
      footer={
        <Button disabled={pending} onClick={() => void make()}>
          {noteIds.length === 1 && "Make task"}
          {noteIds.length > 1 && "Make tasks"}
        </Button>
      }
    >
      <Select
        label="Into"
        value={place}
        options={places}
        onChange={(event) => {
          setPlace(event.target.value);
        }}
      />
      {failed && <Alert>Something went wrong. Try again.</Alert>}
    </Dialog>
  );
}
