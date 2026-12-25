import { CANVAS_ICONS, CANVAS_SHAPES } from "@devidian/shared";
import {
  Code,
  Hand,
  MousePointer2,
  Shapes,
  SquareDashed,
  Table2,
  Type,
  Workflow,
} from "lucide-react";
import type { ReactNode } from "react";
import { CanvasButton } from "./CanvasButton.js";
import { ICONS } from "./canvas-icons.js";
import { SHAPE_NAMES } from "./canvas-names.js";
import { NEW_CODE, NEW_GROUP, NEW_TEXT, newShape, newTable, type NewNode } from "./new-items.js";
import { PalettePopover } from "./PalettePopover.js";
import { ShapePreview } from "./ShapePreview.js";

export type CanvasMode = "select" | "move";

interface CanvasToolbarProps {
  mode: CanvasMode;
  onMode: (mode: CanvasMode) => void;
  // Puts it in the middle; dragging puts it where you let go.
  onAdd: (item: NewNode) => void;
  onDrag: (item: NewNode) => void;
}

export function CanvasToolbar({ mode, onMode, onAdd, onDrag }: CanvasToolbarProps) {
  const choice = (item: NewNode) => ({
    onPick: () => {
      onAdd(item);
    },
    onDragStart: () => {
      onDrag(item);
    },
  });
  const tools: { label: string; icon: ReactNode; make: () => NewNode }[] = [
    { label: "Text", icon: <Type />, make: () => NEW_TEXT },
    { label: "Group", icon: <SquareDashed />, make: () => NEW_GROUP },
    { label: "Table", icon: <Table2 />, make: newTable },
    { label: "Code", icon: <Code />, make: () => NEW_CODE },
  ];
  return (
    <div
      role="toolbar"
      aria-label="Draw"
      className="flex max-w-full items-center gap-0.5 overflow-x-auto rounded-xl border border-border bg-panel p-1 shadow-lg shadow-black/30"
    >
      <CanvasButton
        label="Select"
        aria-pressed={mode === "select"}
        onClick={() => {
          onMode("select");
        }}
      >
        <MousePointer2 />
      </CanvasButton>
      <CanvasButton
        label="Move around"
        aria-pressed={mode === "move"}
        onClick={() => {
          onMode("move");
        }}
      >
        <Hand />
      </CanvasButton>
      <span aria-hidden className="mx-1 h-5 w-px shrink-0 bg-border" />
      <PalettePopover
        label="Shapes"
        side="top"
        icon={<Shapes />}
        choices={CANVAS_SHAPES.map((shape) => ({
          id: shape,
          label: SHAPE_NAMES[shape],
          icon: <ShapePreview shape={shape} />,
          ...choice(newShape({ shape })),
        }))}
      />
      <PalettePopover
        label="Icons"
        side="top"
        icon={<Workflow />}
        choices={CANVAS_ICONS.map((icon) => {
          const { name, icon: Icon } = ICONS[icon];
          return {
            id: icon,
            label: name,
            icon: <Icon />,
            ...choice(newShape({ icon, text: name })),
          };
        })}
      />
      {tools.map(({ label, icon, make }) => (
        <CanvasButton
          key={label}
          label={label}
          draggable
          onDragStart={() => {
            onDrag(make());
          }}
          onClick={() => {
            onAdd(make());
          }}
        >
          {icon}
        </CanvasButton>
      ))}
    </div>
  );
}
