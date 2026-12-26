import type { CanvasDiagram } from "@devidian/shared";
import {
  Circle,
  Columns3,
  Diamond,
  MousePointer2,
  MoveUpRight,
  Rows3,
  Shapes,
  Square,
  SquareDashed,
  RectangleHorizontal,
} from "lucide-react";
import type { ReactNode } from "react";
import type { NewPart } from "../edit/edit-parts.js";

export interface PartTool {
  id: string;
  label: string;
  shortcut: string;
  icon: ReactNode;
  // What a click puts down.
  part?: NewPart;
}

const SELECT: PartTool = { id: "select", label: "Select", shortcut: "V", icon: <MousePointer2 /> };
const ARROW: PartTool = { id: "arrow", label: "Arrow", shortcut: "A", icon: <MoveUpRight /> };
const ICON: PartTool = { id: "icon", label: "Icon", shortcut: "I", icon: <Shapes /> };
const GROUP: PartTool = {
  id: "group",
  label: "Group",
  shortcut: "G",
  icon: <SquareDashed />,
  part: { name: "Group", group: true },
};

export const PART_TOOLS: Partial<Record<CanvasDiagram, PartTool[]>> = {
  flow: [
    SELECT,
    {
      id: "oval",
      label: "Oval",
      shortcut: "O",
      icon: <RectangleHorizontal className="[&_rect]:[rx:6]" />,
      part: { name: "Start", props: { shape: "oval" } },
    },
    {
      id: "rectangle",
      label: "Rectangle",
      shortcut: "R",
      icon: <Square />,
      part: { name: "Process", props: { shape: "rectangle" } },
    },
    {
      id: "diamond",
      label: "Diamond",
      shortcut: "D",
      icon: <Diamond />,
      part: { name: "Decision", props: { shape: "diamond" } },
    },
    ARROW,
    GROUP,
  ],
  architecture: [SELECT, ICON, ARROW, GROUP],
  process: [
    SELECT,
    {
      id: "activity",
      label: "Activity",
      shortcut: "R",
      icon: <Square />,
      part: { name: "Activity", props: { type: "activity" } },
    },
    {
      id: "event",
      label: "Event",
      shortcut: "E",
      icon: <Circle />,
      part: { name: "Event", props: { type: "event" } },
    },
    {
      id: "gateway",
      label: "Gateway",
      shortcut: "G",
      icon: <Diamond />,
      part: { name: "Gateway", props: { type: "gateway" } },
    },
    ARROW,
    {
      id: "pool",
      label: "Add pool",
      shortcut: "P",
      icon: <Rows3 />,
      part: { name: "Pool", group: true },
    },
    {
      id: "lane",
      label: "Add lane",
      shortcut: "L",
      icon: <Columns3 />,
      part: { name: "Lane", group: true },
    },
  ],
};

export const hasParts = (diagram: CanvasDiagram) => PART_TOOLS[diagram] !== undefined;
