import { attachmentPath, type Task } from "@devidian/shared";
import { useState } from "react";
import { useTaskListContext } from "../task-list-context.js";
import { shownImage } from "./card-image-menu.js";

export function CardImage({ task }: { task: Task }) {
  const { cardImages } = useTaskListContext();
  const image = shownImage(task, cardImages.shown);
  const [broken, setBroken] = useState<string>();
  if (!image || broken === image.id) {
    return null;
  }
  return (
    <img
      src={attachmentPath(image.id)}
      alt={image.name}
      loading="lazy"
      draggable={false}
      className="-mx-4 -mt-4 mb-3 max-h-60 w-[calc(100%+2rem)] max-w-none rounded-t-lg object-cover"
      onError={() => {
        setBroken(image.id);
      }}
    />
  );
}
