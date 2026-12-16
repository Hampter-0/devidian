import { useNewTaskInput } from "../use-new-task-input.js";

interface AddTaskCardProps {
  onAdd: (title: string) => Promise<void>;
  onDone: () => void;
}

export function AddTaskCard({ onAdd, onDone }: AddTaskCardProps) {
  const input = useNewTaskInput(onAdd, onDone);
  return (
    <li className="rounded-lg border border-obsidian-500 bg-panel-raised p-3">
      <textarea
        {...input}
        rows={2}
        className="w-full resize-none bg-transparent text-sm outline-none placeholder:text-text-muted"
      />
    </li>
  );
}
