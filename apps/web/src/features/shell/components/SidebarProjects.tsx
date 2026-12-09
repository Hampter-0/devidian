import { Plus } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";

export function SidebarProjects() {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between pl-2">
        <p className="text-xs font-medium text-text-muted">Projects</p>
        <Button variant="ghost" size="icon" aria-label="New project" className="size-6" disabled>
          <Plus />
        </Button>
      </div>
      <p className="px-2 text-sm text-text-muted/60">No projects yet</p>
    </div>
  );
}
