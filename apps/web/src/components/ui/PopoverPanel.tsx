import { Popover } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "../../lib/cn.js";
import { useFitOnScreen } from "./use-fit-on-screen.js";

type PanelProps = ComponentProps<typeof Popover.Content>;

function placement(beside: boolean, side: PanelProps["side"], align: PanelProps["align"]) {
  if (beside) {
    return { side: "right", align: "center" } as const;
  }
  return { side, align };
}

// What a popover shows, always at its full size and on the screen; it only scrolls when it is
// taller than the window.
export function PopoverPanel({
  className,
  side = "bottom",
  align = "start",
  ...props
}: PanelProps) {
  const { ref, beside } = useFitOnScreen();
  return (
    <Popover.Portal>
      <Popover.Content
        ref={ref}
        sideOffset={6}
        collisionPadding={8}
        {...props}
        {...placement(beside, side, align)}
        className={cn(
          "z-50 max-h-[calc(100dvh-1rem)] overflow-y-auto rounded-xl border border-border bg-panel shadow-xl shadow-black/40",
          className,
        )}
      />
    </Popover.Portal>
  );
}
