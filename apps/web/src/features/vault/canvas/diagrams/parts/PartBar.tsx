import { ArrowDown, ArrowUp, Copy, Link, MoreHorizontal, Scan, Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { DropdownMenu, type DropdownMenuItem } from "../../../../../components/ui/DropdownMenu.js";
import { BarPopover } from "../../BarPopover.js";
import { CanvasButton } from "../../CanvasButton.js";
import { readDiagram } from "../draw-diagram.js";
import { PartField } from "./PartField.js";
import { PartLines } from "./PartLines.js";
import { PartLooks } from "./PartLooks.js";
import type { PartsState } from "./use-parts.js";

interface PartBarProps {
  parts: PartsState;
  more: DropdownMenuItem[];
  comment: ReactNode;
}

// What you can change about the selected parts of a diagram. It is written in the code.
export function PartBar({ parts, more, comment }: PartBarProps) {
  const { active, parts: chosen, lines } = parts;
  if (!active) {
    return null;
  }
  const { settings } = readDiagram(active.diagram, active.text);
  const [part] = chosen;
  const single = chosen.length === 1 && lines.length === 0;
  const process = active.diagram === "process";
  const groups = chosen.some(({ isGroup }) => isGroup);
  const grow = part && active.moved?.[part.key]?.grow;
  return (
    <>
      {part && single && (
        <>
          <PartField
            key={part.key}
            label="Name"
            placeholder="Name"
            value={part.look.label.replaceAll("\n", "\\n")}
            onSave={(name) => {
              if (name) {
                parts.rename(part.key, name.replaceAll("\\n", "\n"));
              }
            }}
          />
          {process && groups && (
            <>
              <CanvasButton
                label="Move up"
                onClick={() => {
                  parts.moveGroup(part.key, -1);
                }}
              >
                <ArrowUp />
              </CanvasButton>
              <CanvasButton
                label="Move down"
                onClick={() => {
                  parts.moveGroup(part.key, 1);
                }}
              >
                <ArrowDown />
              </CanvasButton>
            </>
          )}
          <BarPopover label="Link" icon={<Link />}>
            <PartField
              label="Address"
              placeholder="https://"
              className="w-64"
              value={part.props.link ?? ""}
              onSave={(link) => {
                parts.change({ link: link || undefined });
              }}
            />
          </BarPopover>
        </>
      )}
      {part && (
        <PartLooks
          part={part}
          settings={settings}
          shapes={!process && !groups}
          types={process && !groups}
          onChange={parts.change}
        />
      )}
      {part && single && groups && !process && (
        <CanvasButton
          label="Fit to what is in it"
          aria-pressed={!grow}
          onClick={() => {
            parts.resize(part.key, undefined);
          }}
        >
          <Scan />
        </CanvasButton>
      )}
      {!part && (
        <PartLines
          lines={lines}
          settings={settings}
          routes={!process}
          onChange={parts.changeLines}
        />
      )}
      {comment}
      {part && (
        <CanvasButton label="Duplicate" onClick={parts.duplicate}>
          <Copy />
        </CanvasButton>
      )}
      <CanvasButton label="Delete" onClick={parts.remove}>
        <Trash2 />
      </CanvasButton>
      <DropdownMenu
        side="top"
        align="end"
        items={more}
        trigger={
          <CanvasButton label="More">
            <MoreHorizontal />
          </CanvasButton>
        }
      />
    </>
  );
}
