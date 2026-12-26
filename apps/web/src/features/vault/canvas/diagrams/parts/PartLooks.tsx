import { Smile } from "lucide-react";
import { BarPopover } from "../../BarPopover.js";
import { SHAPE_NAMES } from "../../canvas-names.js";
import { CanvasButton } from "../../CanvasButton.js";
import { CanvasIconView } from "../../canvas-icons.js";
import { ChoiceRow } from "../../ChoiceRow.js";
import { ColorDot } from "../../ColorDot.js";
import { ColorSwatches } from "../../ColorSwatches.js";
import { IconPicker } from "../../IconPicker.js";
import { ShapePreview } from "../../ShapePreview.js";
import type { PropChanges } from "../edit/code-words.js";
import type { GraphPart } from "../graph.js";
import type { Settings } from "../settings.js";
import { colorWord, PART_SHAPES, shapeWord, sizeOfProps, TYPES } from "./part-names.js";
import { PartSizes } from "./PartSizes.js";

interface PartLooksProps {
  // The first of what is selected, which shows how it looks now.
  part: GraphPart;
  settings: Pick<Settings, "textSize">;
  shapes: boolean;
  types: boolean;
  onChange: (changes: PropChanges) => void;
}

export function PartLooks({ part, settings, shapes, types, onChange }: PartLooksProps) {
  const { look, props, type } = part;
  const shape = look.shape ?? "rounded";
  const kind = Object.keys(TYPES).find((name) => name === type) ?? "activity";
  return (
    <>
      <BarPopover
        label="Icon"
        icon={
          <>
            {look.icon && <CanvasIconView name={look.icon} />}
            {!look.icon && <Smile />}
          </>
        }
      >
        <IconPicker
          icon={look.icon ?? null}
          onPick={(icon) => {
            onChange({ icon: icon ?? undefined });
          }}
        />
      </BarPopover>
      {shapes && (
        <BarPopover label="Shape" icon={<ShapePreview shape={shape} />}>
          <div className="grid grid-cols-4 gap-1">
            {PART_SHAPES.map((choice) => (
              <CanvasButton
                key={choice}
                label={SHAPE_NAMES[choice]}
                aria-pressed={choice === shape}
                onClick={() => {
                  onChange({ shape: shapeWord(choice) });
                }}
              >
                <ShapePreview shape={choice} />
              </CanvasButton>
            ))}
          </div>
        </BarPopover>
      )}
      {types && (
        <BarPopover label="Type" icon={<span>{TYPES[kind as keyof typeof TYPES]}</span>}>
          <ChoiceRow
            label="Type"
            names={TYPES}
            value={kind as keyof typeof TYPES}
            onPick={(next) => {
              onChange({ type: next });
            }}
          />
        </BarPopover>
      )}
      <BarPopover label="Colour" icon={<ColorDot color={look.color ?? "default"} />}>
        <ColorSwatches
          label="Colours"
          color={look.color ?? "default"}
          onPick={(color) => {
            onChange({ color: colorWord(color) });
          }}
        />
      </BarPopover>
      <PartSizes
        size={sizeOfProps(props.textsize, settings.textSize)}
        onPick={(textSize) => {
          onChange({ textSize });
        }}
      />
    </>
  );
}
