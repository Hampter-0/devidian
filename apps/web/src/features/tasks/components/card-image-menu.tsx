import type { Task } from "@devidian/shared";
import { Image } from "lucide-react";
import type { DropdownMenuItem } from "../../../components/ui/DropdownMenu.js";
import { pickFiles } from "../../../lib/pick-files.js";
import type { TaskListContextValue } from "../task-list-context.js";

// The mode a card is in, with the choice of its board filled in.
function modeOf({ cardImage }: Task, boardShows: boolean) {
  if (cardImage !== "board") {
    return cardImage;
  }
  if (boardShows) {
    return "latest";
  }
  return "hidden";
}

// The image a card shows on top, if any.
export function shownImage(task: Task, boardShows: boolean) {
  const mode = modeOf(task, boardShows);
  if (mode === "latest") {
    return task.images.at(-1);
  }
  return task.images.find(({ id }) => id === mode);
}

export function cardImageItem(task: Task, context: TaskListContextValue): DropdownMenuItem {
  const { actions, cardImages, dialogs } = context;
  const mode = modeOf(task, cardImages.shown);

  function choose(next: "latest" | "hidden") {
    // Only a project's board has something to say about all of its cards.
    if (cardImages.setAll) {
      dialogs.show(`card-image-${next}`, task);
      return;
    }
    void actions.update(task, { cardImage: next });
  }

  return {
    label: "Card image",
    icon: <Image />,
    items: [
      {
        label: "Show most recent image",
        checked: mode === "latest",
        onSelect: () => {
          choose("latest");
        },
      },
      {
        label: "Hide card image",
        checked: mode === "hidden",
        onSelect: () => {
          choose("hidden");
        },
      },
      ...task.images.map(({ id, name }, index) => ({
        id,
        label: name,
        separated: index === 0,
        checked: mode === id,
        onSelect: () => void actions.update(task, { cardImage: id }),
      })),
      {
        label: "Add card image…",
        separated: true,
        onSelect: () => {
          pickFiles(
            ([file]) => {
              if (file) {
                void actions.addCardImage(task, file);
              }
            },
            { imagesOnly: true, multiple: false },
          );
        },
      },
    ],
  };
}
