import type { StickyColor } from "@devidian/shared";
import { Frame, Hand, MousePointer2, Palette, PenLine } from "lucide-react";
import { BarButton } from "./BarButton.js";
import { colorName, ColorSwatch } from "./ColorSwatch.js";

export type BoardMode = "select" | "move";

interface AddBarProps {
  mode: BoardMode;
  colors: StickyColor[];
  handwriting: boolean;
  onMode: (mode: BoardMode) => void;
  onAddNote: (color: string) => void;
  onDragNote: (color: string | undefined) => void;
  onAddSection: () => void;
  onHandwriting: (on: boolean) => void;
  onEditColors: () => void;
}

// Where new notes come from: click a colour, or drag it to its place.
export function AddBar(props: AddBarProps) {
  const { mode, colors, handwriting, onMode } = props;
  return (
    <div
      role="toolbar"
      aria-label="Add to the board"
      className="flex max-w-full items-center gap-1 overflow-x-auto [scrollbar-width:none] rounded-xl border border-border bg-panel p-1.5 shadow-lg shadow-black/30"
    >
      <BarButton
        label="Select"
        aria-pressed={mode === "select"}
        onClick={() => {
          onMode("select");
        }}
      >
        <MousePointer2 />
      </BarButton>
      <BarButton
        label="Move around"
        aria-pressed={mode === "move"}
        onClick={() => {
          onMode("move");
        }}
      >
        <Hand />
      </BarButton>
      <span aria-hidden className="mx-1 h-6 w-px shrink-0 bg-border" />
      <div className="flex gap-2 px-1">
        {colors.map((color) => (
          <ColorSwatch
            key={color.id}
            color={color}
            label={`Add a note: ${colorName(color)}`}
            draggable
            onDragStart={(event) => {
              event.dataTransfer.effectAllowed = "copy";
              event.dataTransfer.setData("text/plain", color.id);
              props.onDragNote(color.id);
            }}
            onDragEnd={() => {
              props.onDragNote(undefined);
            }}
            onClick={() => {
              props.onAddNote(color.id);
            }}
          />
        ))}
      </div>
      <BarButton label="Colours of this project" onClick={props.onEditColors}>
        <Palette />
      </BarButton>
      <span aria-hidden className="mx-1 h-6 w-px shrink-0 bg-border" />
      <BarButton label="Add a section" onClick={props.onAddSection}>
        <Frame />
      </BarButton>
      <BarButton
        label="Handwriting"
        aria-pressed={handwriting}
        onClick={() => {
          props.onHandwriting(!handwriting);
        }}
      >
        <PenLine />
      </BarButton>
    </div>
  );
}
