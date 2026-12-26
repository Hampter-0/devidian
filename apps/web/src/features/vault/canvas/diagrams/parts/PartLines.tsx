import { ArrowLeft, ArrowRight } from "lucide-react";
import { BarPopover } from "../../BarPopover.js";
import { CanvasButton } from "../../CanvasButton.js";
import { ChoiceRow } from "../../ChoiceRow.js";
import { ColorDot } from "../../ColorDot.js";
import { ColorSwatches } from "../../ColorSwatches.js";
import { RoutePreview } from "../../RoutePreview.js";
import { StrokePreview } from "../../StrokePreview.js";
import type { LineChanges } from "../edit/edit-lines.js";
import type { GraphLine } from "../graph.js";
import type { Settings } from "../settings.js";
import { colorWord, SIZES, type PartSize } from "./part-names.js";
import { PartField } from "./PartField.js";
import { PartSizes } from "./PartSizes.js";

const ROUTES = { elbow: "Elbow", straight: "Straight", arc: "Arc" };
const ROUTE_KINDS = { elbow: "steps", straight: "straight", arc: "curve" } as const;
const PIXELS: Record<PartSize, number> = { small: 13, medium: 17, large: 22 };

interface PartLinesProps {
  lines: GraphLine[];
  settings: Pick<Settings, "textSize">;
  // Whether each line can go its own way.
  routes: boolean;
  onChange: (changes: LineChanges) => void;
}

export function PartLines({ lines, settings, routes, onChange }: PartLinesProps) {
  const [line] = lines;
  if (!line) {
    return null;
  }
  const { start, end, dashed } = line.connector;
  const known = Object.keys(SIZES) as PartSize[];
  const size = known.find((name) => PIXELS[name] === line.pixels) ?? settings.textSize;
  return (
    <>
      {lines.length === 1 && (
        <PartField
          key={line.id}
          label="Label of the line"
          placeholder="Connection label"
          value={line.label.replaceAll("\n", "\\n")}
          onSave={(label) => {
            onChange({ label });
          }}
        />
      )}
      {routes && (
        <BarPopover
          label="Line style"
          icon={<RoutePreview route={ROUTE_KINDS[line.style]} />}
          className="w-56"
        >
          <ChoiceRow
            label="Line style"
            names={ROUTES}
            value={line.style}
            onPick={(style) => {
              onChange({ props: { connectorStyle: style } });
            }}
          />
        </BarPopover>
      )}
      <BarPopover label="Colour" icon={<ColorDot color={line.color ?? "default"} />}>
        <ColorSwatches
          label="Colours"
          color={line.color ?? "default"}
          onPick={(color) => {
            onChange({ props: { color: colorWord(color) } });
          }}
        />
      </BarPopover>
      <PartSizes
        size={size}
        onPick={(textSize) => {
          onChange({ props: { textSize } });
        }}
      />
      <CanvasButton
        label="Arrow at the start"
        aria-pressed={start}
        onClick={() => {
          onChange({ connector: { start: !start } });
        }}
      >
        <ArrowLeft />
      </CanvasButton>
      <CanvasButton
        label="Arrow at the end"
        aria-pressed={end}
        onClick={() => {
          onChange({ connector: { end: !end } });
        }}
      >
        <ArrowRight />
      </CanvasButton>
      <CanvasButton
        label="Dashed"
        aria-pressed={dashed}
        onClick={() => {
          onChange({ connector: { dashed: !dashed } });
        }}
      >
        <StrokePreview width="m" dashed />
      </CanvasButton>
    </>
  );
}
