import { CANVAS_ENDS, type CanvasEdge, type CanvasEnd } from "@devidian/shared";
import { BarPopover } from "./BarPopover.js";
import { END_NAMES } from "./canvas-names.js";
import { CanvasButton } from "./CanvasButton.js";
import { ChoiceRow } from "./ChoiceRow.js";
import { ColorDot } from "./ColorDot.js";
import { ColorSwatches } from "./ColorSwatches.js";
import { EndPreview } from "./EndPreview.js";
import { RoutePreview } from "./RoutePreview.js";
import { StrokePreview } from "./StrokePreview.js";
import { WidthChoices } from "./WidthChoices.js";
import { WordControls } from "./WordControls.js";

const ROUTES = { steps: "Elbow", straight: "Straight", curve: "Arc" };
const STROKES = { solid: "Solid", dashed: "Dashed", dotted: "Dotted" };

interface EndPopoverProps {
  label: string;
  end: CanvasEnd;
  side: "start" | "end";
  onPick: (end: CanvasEnd) => void;
}

function EndPopover({ label, end, side, onPick }: EndPopoverProps) {
  return (
    <BarPopover label={label} icon={<EndPreview end={end} side={side} />}>
      {CANVAS_ENDS.map((choice) => (
        <button
          key={choice}
          type="button"
          aria-pressed={choice === end}
          className="flex w-44 cursor-pointer items-center gap-3 rounded px-2 py-1.5 text-sm hover:bg-border/70 aria-pressed:bg-obsidian-500 aria-pressed:text-on-accent"
          onClick={() => {
            onPick(choice);
          }}
        >
          <EndPreview end={choice} side={side} />
          {END_NAMES[choice]}
        </button>
      ))}
    </BarPopover>
  );
}

interface LineControlsProps {
  item: CanvasEdge;
  // Off when other things are selected too, which have their own.
  alone: boolean;
  onChange: (changes: Partial<CanvasEdge>) => void;
}

export function LineControls({ item, alone, onChange }: LineControlsProps) {
  return (
    <>
      {alone && (
        <BarPopover label="Colour" icon={<ColorDot color={item.color} />}>
          <ColorSwatches
            label="Colours"
            color={item.color}
            onPick={(color) => {
              onChange({ color });
            }}
          />
        </BarPopover>
      )}
      <div role="group" aria-label="Route" className="flex">
        {(["steps", "straight", "curve"] as const).map((route) => (
          <CanvasButton
            key={route}
            label={ROUTES[route]}
            aria-pressed={route === item.route}
            onClick={() => {
              onChange({ route });
            }}
          >
            <RoutePreview route={route} />
          </CanvasButton>
        ))}
      </div>
      {alone && (
        <>
          <BarPopover
            label="Line"
            icon={<StrokePreview width={item.lineWidth} dashed={item.line !== "solid"} />}
            className="flex flex-col gap-2"
          >
            <ChoiceRow
              label="Stroke"
              names={STROKES}
              value={item.line}
              onPick={(line) => {
                onChange({ line });
              }}
            />

            <WidthChoices
              width={item.lineWidth ?? "m"}
              onPick={(lineWidth) => {
                onChange({ lineWidth });
              }}
            />
          </BarPopover>
          <EndPopover
            label="Start"
            side="start"
            end={item.start}
            onPick={(start) => {
              onChange({ start });
            }}
          />
          <EndPopover
            label="End"
            side="end"
            end={item.end}
            onPick={(end) => {
              onChange({ end });
            }}
          />
        </>
      )}
      {alone && item.text !== "" && (
        <WordControls
          words={{ textSize: item.textSize ?? 12, font: item.font }}
          fonts
          onChange={({ textSize = item.textSize, font = item.font }) => {
            onChange({ textSize, font });
          }}
        />
      )}
    </>
  );
}
