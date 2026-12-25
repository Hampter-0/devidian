import type { CanvasDiagram } from "@devidian/shared";
import { CircleHelp } from "lucide-react";
import { Popover } from "radix-ui";
import { PopoverPanel } from "../../../../components/ui/PopoverPanel.js";
import { CanvasButton } from "../CanvasButton.js";
import { HELP } from "./help-text.js";

// Everything you can write in the code of a diagram.
export function DiagramHelp({ diagram }: { diagram: CanvasDiagram }) {
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <CanvasButton label="What you can write">
          <CircleHelp />
        </CanvasButton>
      </Popover.Trigger>
      <PopoverPanel
        aria-label="What you can write"
        side="bottom"
        align="end"
        className="max-h-[60vh] w-88 max-w-[calc(100vw-2rem)] overflow-y-auto p-4"
      >
        <dl className="flex flex-col gap-3 text-xs">
          {HELP[diagram].map(({ code, text }) => (
            <div key={code}>
              <dt className="rounded bg-bg px-2 py-1 font-mono whitespace-pre-wrap">{code}</dt>
              <dd className="mt-1 text-text-muted">{text}</dd>
            </div>
          ))}
        </dl>
      </PopoverPanel>
    </Popover.Root>
  );
}
