import {
  Circle,
  Hand,
  MessageCircle,
  MousePointer2,
  MoveUpRight,
  Pencil,
  Plus,
  Shapes,
  Slash,
  Square,
  SquareDashed,
  Type,
  X,
} from "lucide-react";
import type { ReactNode } from "react";
import { ToolButton } from "./ToolButton.js";
import type { Tool } from "./tools.js";

const TOOLS: { tool: Tool; label: string; shortcut: string; icon: ReactNode; touch?: boolean }[] = [
  { tool: "select", label: "Select", shortcut: "V", icon: <MousePointer2 /> },
  { tool: "hand", label: "Move around", shortcut: "H", icon: <Hand />, touch: true },
  { tool: "rectangle", label: "Rectangle", shortcut: "R", icon: <Square /> },
  { tool: "ellipse", label: "Ellipse", shortcut: "O", icon: <Circle /> },
  { tool: "arrow", label: "Arrow", shortcut: "A", icon: <MoveUpRight /> },
  { tool: "line", label: "Line", shortcut: "L", icon: <Slash /> },
  { tool: "draw", label: "Draw", shortcut: "D", icon: <Pencil /> },
  { tool: "text", label: "Text", shortcut: "T", icon: <Type /> },
];

const BLOCK =
  "flex flex-col rounded-lg border border-border bg-panel p-0.5 shadow-lg shadow-black/30";

export type InsertPlace = "all" | "icons";

interface CanvasToolbarProps {
  tool: Tool;
  onTool: (tool: Tool) => void;
  inserting: InsertPlace | undefined;
  onInsert: (place: InsertPlace | undefined) => void;
  // Whether someone may say something about it.
  comments: boolean;
}

export function CanvasToolbar(props: CanvasToolbarProps) {
  const { tool, onTool, inserting, onInsert, comments } = props;
  const toggle = (place: InsertPlace) => () => {
    if (inserting === place) {
      onInsert(undefined);
      return;
    }
    onInsert(place);
  };
  const button = ({ tool: each, label, shortcut, icon, touch }: (typeof TOOLS)[number]) => {
    let className: string | undefined;
    if (touch) {
      // With a mouse, Space does this.
      className = "hidden pointer-coarse:inline-flex";
    }
    return (
      <ToolButton
        key={each}
        label={label}
        shortcut={shortcut}
        aria-pressed={tool === each && !inserting}
        className={className}
        onClick={() => {
          onTool(each);
        }}
      >
        {icon}
      </ToolButton>
    );
  };
  return (
    <div
      role="toolbar"
      aria-label="Draw"
      aria-orientation="vertical"
      className="flex max-h-full flex-col gap-2 overflow-y-auto [scrollbar-width:none]"
    >
      <div className={BLOCK}>
        <ToolButton
          label="Insert"
          shortcut="/"
          aria-expanded={inserting === "all"}
          onClick={toggle("all")}
        >
          {inserting && <X />}
          {!inserting && <Plus />}
        </ToolButton>
      </div>
      <div className={BLOCK}>
        {TOOLS.map(button)}
        <ToolButton
          label="Icon"
          shortcut="I"
          aria-expanded={inserting === "icons"}
          onClick={toggle("icons")}
        >
          <Shapes />
        </ToolButton>
      </div>
      <div className={BLOCK}>
        {button({ tool: "figure", label: "Figure", shortcut: "F", icon: <SquareDashed /> })}
        {comments &&
          button({ tool: "comment", label: "Comment", shortcut: "C", icon: <MessageCircle /> })}
      </div>
    </div>
  );
}
