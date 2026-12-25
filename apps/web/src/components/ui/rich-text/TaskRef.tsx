import { Link } from "@tanstack/react-router";

// A task named in a text, such as DEV-42.
export function TaskRef({ name }: { name: string }) {
  return (
    <Link to="/tasks/$ref" params={{ ref: name }} data-task-ref>
      {name}
    </Link>
  );
}
