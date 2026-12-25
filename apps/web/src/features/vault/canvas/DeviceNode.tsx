import type { CanvasDevice } from "@devidian/shared";
import type { NodeProps } from "@xyflow/react";
import { cn } from "../../../lib/cn.js";
import { hexOf } from "./canvas-colors.js";
import type { FlowNode } from "./canvas-model.js";
import { DEVICE_NAMES } from "./canvas-names.js";
import { NodeHandles } from "./NodeHandles.js";
import { SizeFrame } from "./SizeFrame.js";

const EDGES: Record<CanvasDevice, string> = {
  phone: "rounded-[2.25rem] border-[6px]",
  tablet: "rounded-3xl border-[10px]",
  desktop: "rounded-xl border-2",
  browser: "rounded-xl border-2",
};

function TopBar({ device }: { device: CanvasDevice }) {
  if (device === "phone") {
    return <span className="mx-auto mt-2 block h-5 w-20 rounded-full bg-current opacity-80" />;
  }
  if (device === "tablet") {
    return null;
  }
  return (
    <div className="flex h-9 items-center gap-2 border-b-2 border-current px-3">
      {[1, 2, 3].map((dot) => (
        <span key={dot} className="size-2.5 rounded-full border-2 border-current" />
      ))}
      {device === "browser" && (
        <span className="mx-3 h-5 flex-1 rounded-full border-2 border-current" />
      )}
    </div>
  );
}

// The frame of a screen, to sketch an app in.
export function DeviceNode({ data, selected }: NodeProps<FlowNode>) {
  const { item } = data;
  if (item.kind !== "device") {
    return null;
  }
  return (
    <div
      data-chosen={selected || undefined}
      aria-label={DEVICE_NAMES[item.device]}
      className={cn("group/node relative size-full border-current bg-bg", EDGES[item.device])}
      style={{ color: hexOf(item.color) }}
    >
      <SizeFrame selected={selected} minWidth={80} minHeight={80} />
      <TopBar device={item.device} />
      <NodeHandles />
    </div>
  );
}
