import type { Task } from "@devidian/shared";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { useTaskListContext } from "../task-list-context.js";

interface CardImageDialogProps {
  task: Task;
  mode: "latest" | "hidden";
  onClose: () => void;
}

const TITLES = {
  latest: "Show the most recent image",
  hidden: "Hide the card image",
};

// Asks whether a choice about card images is for this card or for the whole board.
export function CardImageDialog({ task, mode, onClose }: CardImageDialogProps) {
  const { actions, cardImages } = useTaskListContext();
  function choose(everywhere: boolean) {
    onClose();
    if (!everywhere) {
      void actions.update(task, { cardImage: mode });
      return;
    }
    void cardImages.setAll?.(mode === "latest");
    if (task.cardImage !== "board") {
      void actions.update(task, { cardImage: "board" });
    }
  }
  return (
    <Dialog
      open
      title={TITLES[mode]}
      description="Only on this card, or on all cards of this board? Cards with a choice of their own keep it."
      onOpenChange={onClose}
      footer={
        <>
          <Button
            variant="secondary"
            onClick={() => {
              choose(true);
            }}
          >
            All cards
          </Button>
          <Button
            onClick={() => {
              choose(false);
            }}
          >
            This card
          </Button>
        </>
      }
    />
  );
}
