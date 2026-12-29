import { Link } from "@tanstack/react-router";

export function TaskRefs({ refs }: { refs: string[] }) {
  return (
    <>
      {refs.map((ref) => (
        <Link
          key={ref}
          to="/tasks/$ref"
          params={{ ref }}
          className="shrink-0 rounded-md border border-border bg-panel-raised px-1.5 text-xs/5 font-medium text-text-muted hover:text-text"
        >
          {ref}
        </Link>
      ))}
    </>
  );
}
