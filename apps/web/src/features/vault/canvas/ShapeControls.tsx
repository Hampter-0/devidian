import type { CanvasNode } from "@devidian/shared";
import { Smile } from "lucide-react";
import { BarPopover } from "./BarPopover.js";
import { withColor, withShape } from "./canvas-changes.js";
import { SHAPE_NAMES, SHAPES } from "./canvas-names.js";
import { CanvasButton } from "./CanvasButton.js";
import { CanvasIconView } from "./canvas-icons.js";
import { ChoiceRow } from "./ChoiceRow.js";
import { ColorDot } from "./ColorDot.js";
import { ColorSwatches } from "./ColorSwatches.js";
import { DashToggle } from "./DashToggle.js";
import { IconPicker } from "./IconPicker.js";
import { ShapePreview } from "./ShapePreview.js";
import { StrokePreview } from "./StrokePreview.js";
import { WidthChoices } from "./WidthChoices.js";

type Shape = Extract<CanvasNode, { kind: "shape" }>;

const FILLS = { pastel: "Pastel", bold: "Bold", outline: "Outline" };
const EFFECTS = { plain: "Plain", shadow: "Shadow", watercolor: "Watercolour" };

interface ShapeControlsProps {
  item: Shape;
  onChange: (change: (item: CanvasNode) => CanvasNode) => void;
}

export function ShapeControls({ item, onChange }: ShapeControlsProps) {
  const set = (changes: Partial<Shape>) => {
    onChange((before) => withShape(before, changes));
  };
  let color: Shape["color"] | null = item.color;
  if (item.empty) {
    color = null;
  }
  return (
    <>
      <BarPopover label="Shape" icon={<ShapePreview shape={item.shape} />}>
        <div className="grid grid-cols-4 gap-1">
          {SHAPES.map((shape) => (
            <CanvasButton
              key={shape}
              label={SHAPE_NAMES[shape]}
              aria-pressed={shape === item.shape}
              onClick={() => {
                set({ shape });
              }}
            >
              <ShapePreview shape={shape} />
            </CanvasButton>
          ))}
        </div>
      </BarPopover>
      <BarPopover label="Colour" icon={<ColorDot color={color} />} className="flex flex-col gap-2">
        <ChoiceRow
          label="Fill"
          names={FILLS}
          value={item.fill ?? "pastel"}
          onPick={(fill) => {
            set({ fill });
          }}
        />
        <ChoiceRow
          label="Effect"
          names={EFFECTS}
          value={item.effect ?? "plain"}
          onPick={(effect) => {
            set({ effect });
          }}
        />
        <ColorSwatches
          label="Colours"
          color={color}
          onPick={(choice) => {
            onChange((before) => withColor(before, choice));
          }}
          onNone={() => {
            onChange((before) => withColor(before, null));
          }}
        />
      </BarPopover>
      <BarPopover
        label="Border"
        icon={<StrokePreview width={item.lineWidth} dashed={item.dashed} />}
        className="flex flex-col gap-2"
      >
        <DashToggle
          dashed={item.dashed ?? false}
          onChange={(dashed) => {
            set({ dashed });
          }}
        />
        <ColorSwatches
          label="Border colours"
          color={item.stroke ?? item.color}
          onPick={(stroke) => {
            set({ stroke });
          }}
        />
        <WidthChoices
          width={item.lineWidth ?? "m"}
          onPick={(lineWidth) => {
            set({ lineWidth });
          }}
        />
      </BarPopover>
      <BarPopover
        label="Icon in the shape"
        icon={
          <>
            {item.icon && <CanvasIconView name={item.icon} />}
            {!item.icon && <Smile />}
          </>
        }
      >
        <IconPicker
          icon={item.icon}
          onPick={(icon) => {
            set({ icon });
          }}
        />
      </BarPopover>
    </>
  );
}
