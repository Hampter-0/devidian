import { TEMPLATE_PARTS, type TemplatePart } from "@devidian/shared";
import { cn } from "../../../lib/cn.js";

const PARTS: Record<TemplatePart, { label: string; description: string }> = {
  sections: { label: "Sections", description: "The columns of the board" },
  labels: { label: "Labels", description: "Without them a new project gets the usual ones" },
  fields: { label: "Custom fields", description: "And their values, together with the tasks" },
  tasks: { label: "Tasks", description: "With subtasks and files; finished ones are open again" },
  dates: { label: "Dates", description: "" },
  assignees: { label: "Assignees", description: "For who can see the new project" },
  notes: { label: "Vault", description: "Notes, folders and the files in them" },
  meetings: { label: "Recurring meetings", description: "They start again in the new project" },
};
// These say something about tasks.
const WITH_TASKS: TemplatePart[] = ["dates", "assignees"];

interface TemplatePartsFieldProps {
  parts: TemplatePart[];
  // What happens to the dates.
  datesHint: string;
  onChange: (parts: TemplatePart[]) => void;
}

export function chosenParts(parts: TemplatePart[]) {
  return parts.filter((part) => parts.includes("tasks") || !WITH_TASKS.includes(part));
}

export function TemplatePartsField({ parts, datesHint, onChange }: TemplatePartsFieldProps) {
  const described = { ...PARTS, dates: { ...PARTS.dates, description: datesHint } };
  const chosen = chosenParts(parts);

  function toggle(part: TemplatePart) {
    if (parts.includes(part)) {
      onChange(parts.filter((other) => other !== part));
      return;
    }
    onChange([...parts, part]);
  }

  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">Take along</legend>
      <div className="space-y-1 rounded-lg border border-border bg-panel-raised p-1.5">
        {TEMPLATE_PARTS.map((part) => {
          const nested = WITH_TASKS.includes(part);
          const disabled = nested && !parts.includes("tasks");
          return (
            <label
              key={part}
              className={cn(
                "flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-sm hover:bg-white/5",
                nested && "ml-6",
                disabled && "cursor-not-allowed opacity-50",
              )}
            >
              <input
                type="checkbox"
                aria-label={described[part].label}
                checked={chosen.includes(part)}
                disabled={disabled}
                onChange={() => {
                  toggle(part);
                }}
                className="size-4 shrink-0 cursor-pointer accent-obsidian-500 disabled:cursor-not-allowed"
              />
              <span className="min-w-0">
                <span className="block">{described[part].label}</span>
                <span className="block text-xs text-text-muted">{described[part].description}</span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
