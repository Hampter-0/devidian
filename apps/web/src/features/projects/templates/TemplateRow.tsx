import type { ProjectTemplate } from "@devidian/shared";
import { Badge } from "../../../components/ui/Badge.js";
import { Button } from "../../../components/ui/Button.js";
import { ProjectIcon } from "../../../components/ui/ProjectIcon.js";
import { timeAgo } from "../../../lib/time-ago.js";
import { templateSummary } from "./template-summary.js";
import { TemplateActions } from "./TemplateActions.js";

interface TemplateRowProps {
  template: ProjectTemplate;
  onUse: () => void;
}

export function TemplateRow({ template, onUse }: TemplateRowProps) {
  const { name, description, color, shared, createdBy, updatedAt, canManage } = template;
  let audience = "Only you";
  if (shared) {
    audience = "Everyone";
  }
  const saved = `Saved ${timeAgo(updatedAt).toLowerCase()}`;
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <ProjectIcon project={{ name, color }} size="md" />
      <div className="min-w-0 flex-1 text-sm">
        <div className="flex flex-wrap items-center gap-x-2">
          <p className="max-w-full truncate font-medium">{name}</p>
          <Badge className="shrink-0">{audience}</Badge>
        </div>
        {description && <p className="truncate text-text-muted">{description}</p>}
        <p className="text-text-muted">{templateSummary(template)}</p>
        <p className="text-xs text-text-muted">
          {[createdBy?.name, saved].filter(Boolean).join(" · ")}
        </p>
      </div>
      <Button variant="secondary" aria-label={`Use ${name}`} onClick={onUse}>
        Use
      </Button>
      <div className="w-9">{canManage && <TemplateActions template={template} />}</div>
    </li>
  );
}
