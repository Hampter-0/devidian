import type { ReactNode } from "react";

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="mx-6 flex flex-col items-center gap-3 rounded-xl border border-dashed border-border px-6 py-16 text-center md:mx-10">
      <div className="flex size-11 items-center justify-center rounded-xl bg-panel-raised text-obsidian-300 [&_svg]:size-5">
        {icon}
      </div>
      <h2 className="font-medium">{title}</h2>
      {description && <p className="max-w-sm text-sm text-text-muted">{description}</p>}
      {action}
    </div>
  );
}
