import { useState, type DragEvent } from "react";

function hasFiles({ dataTransfer }: DragEvent) {
  return dataTransfer.types.includes("Files");
}

// Whether something inside the box takes files itself.
function isInnerPlace({ target, currentTarget }: DragEvent) {
  const place = (target as Element).closest("[data-takes-files]");
  return place !== null && place !== currentTarget && currentTarget.contains(place);
}

// Takes files dropped on a box, unless something inside it took them already.
export function useFileDrop(onDrop: (files: File[]) => void) {
  const [over, setOver] = useState(false);
  return {
    // Whether files hang over the box itself.
    over,
    handlers: {
      onDragOver: (event: DragEvent) => {
        if (hasFiles(event)) {
          event.preventDefault();
          setOver(!isInnerPlace(event));
        }
      },
      onDragLeave: (event: DragEvent) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setOver(false);
        }
      },
      onDrop: (event: DragEvent) => {
        setOver(false);
        if (hasFiles(event) && !event.defaultPrevented) {
          event.preventDefault();
          onDrop([...event.dataTransfer.files]);
        }
      },
    },
  };
}
