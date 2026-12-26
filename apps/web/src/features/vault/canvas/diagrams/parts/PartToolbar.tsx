import { X } from "lucide-react";
import { IconPicker } from "../../IconPicker.js";
import { ToolButton } from "../../ToolButton.js";
import { PART_TOOLS, type PartTool } from "./part-tools.js";
import type { PartsState } from "./use-parts.js";

const BLOCK =
  "flex flex-col rounded-lg border border-border bg-panel p-0.5 shadow-lg shadow-black/30";

interface PartToolbarProps {
  parts: PartsState;
  onTool: (tool: PartTool) => void;
  onClose: () => void;
}

// Takes the place of the other tools while a diagram is selected.
export function PartToolbar({ parts, onTool, onClose }: PartToolbarProps) {
  const { active, tool, toolIcon } = parts;
  const tools = (active && PART_TOOLS[active.diagram]) ?? [];
  const inPool = parts.pool !== undefined;
  const choosing = tool === "icon" && !toolIcon;
  return (
    <>
      <div
        role="toolbar"
        aria-label="Add to the diagram"
        aria-orientation="vertical"
        className="flex max-h-full flex-col gap-2 overflow-y-auto [scrollbar-width:none]"
      >
        <div className={BLOCK}>
          <ToolButton label="Leave the diagram" shortcut="Esc" onClick={onClose}>
            <X />
          </ToolButton>
        </div>
        <div className={BLOCK}>
          {tools.map((each) => (
            <ToolButton
              key={each.id}
              label={each.label}
              shortcut={each.shortcut}
              aria-pressed={tool === each.id}
              disabled={each.id === "lane" && !inPool}
              onClick={() => {
                onTool(each);
              }}
            >
              {each.icon}
            </ToolButton>
          ))}
        </div>
      </div>
      {choosing && (
        <section
          aria-label="Pick an icon"
          className="rounded-lg border border-border bg-panel p-2 shadow-xl shadow-black/40"
          onKeyDown={(event) => {
            if (event.key !== "Escape") {
              event.stopPropagation();
            }
          }}
        >
          <IconPicker
            icon={null}
            onPick={(icon) => {
              if (icon) {
                parts.chooseTool("icon", icon);
              }
            }}
          />
        </section>
      )}
    </>
  );
}
