import { useState, type KeyboardEvent } from "react";

// Enter saves the task and clears the field for the next one; Escape or leaving an empty field stops.
export function useNewTaskInput(onAdd: (title: string) => Promise<void>, onDone: () => void) {
  const [title, setTitle] = useState("");

  async function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape") {
      onDone();
      return;
    }
    if (event.key !== "Enter" || !title.trim()) {
      return;
    }
    event.preventDefault();
    setTitle("");
    await onAdd(title.trim());
  }

  async function handleBlur() {
    onDone();
    if (title.trim()) {
      await onAdd(title.trim());
    }
  }

  return {
    autoFocus: true,
    "aria-label": "New task name",
    placeholder: "Write a task name",
    value: title,
    onChange: (event: { target: { value: string } }) => {
      setTitle(event.target.value);
    },
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => void handleKeyDown(event),
    onBlur: () => void handleBlur(),
  };
}
