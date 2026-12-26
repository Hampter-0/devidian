import type { CanvasNode } from "@devidian/shared";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CodeXml,
  Droplet,
  Hash,
  Type,
  Undo2,
} from "lucide-react";
import { useMemo } from "react";
import { BarPopover } from "../BarPopover.js";
import { FONT_NAMES } from "../canvas-text.js";
import { CanvasButton } from "../CanvasButton.js";
import { ChoiceRow } from "../ChoiceRow.js";
import { RoutePreview } from "../RoutePreview.js";
import { readDiagram } from "./draw-diagram.js";
import { PartField } from "./parts/PartField.js";
import { SETTINGS_OF, withSetting, type Setting, type Settings } from "./settings.js";
import { withCode, withoutMoves } from "./with-code.js";

type DiagramItem = Extract<CanvasNode, { kind: "diagram" }>;

const WAYS = { down: "Down", right: "Right", up: "Up", left: "Left" };
const WAY_ICONS = {
  down: <ArrowDown />,
  right: <ArrowRight />,
  up: <ArrowUp />,
  left: <ArrowLeft />,
};
const FILLS = { pastel: "Soft", bold: "Bold", outline: "Outline" };
const EFFECTS = { shadow: "Shadow", plain: "Plain", watercolor: "Watercolour" };
const SIZES = { small: "Small", medium: "Medium", large: "Large" };
const ROUTES = { elbow: "Elbow", straight: "Straight", arc: "Arc" };
const ROUTE_KINDS = { elbow: "steps", straight: "straight", arc: "curve" } as const;
const NOTATIONS = { chen: "1 and N", "crows-foot": "Crow's foot" };
const NUMBERS = { off: "No numbers", on: "1, 2, 3", nested: "1, 1.1, 2" };
const LAYOUTS = { compact: "Compact", sequential: "In step" };

interface DiagramControlsProps {
  item: DiagramItem;
  onChange: (update: (item: CanvasNode) => CanvasNode) => void;
  onCode: () => void;
}

// What the bar changes is written in the code, where it can be changed too.
export function DiagramControls({ item, onChange, onCode }: DiagramControlsProps) {
  const { diagram, text } = item;
  const { settings } = useMemo(() => readDiagram(diagram, text), [diagram, text]);
  const has = (name: Setting) => SETTINGS_OF[diagram].includes(name);
  const set = <K extends keyof Settings>(name: K, value: Settings[K] | undefined) => {
    onChange((before) => withCode(before, withSetting(text, name, value)));
  };
  let ways: (keyof typeof WAYS)[] = ["down", "right", "up", "left"];
  if (diagram === "process") {
    ways = ["right", "down"];
  }

  return (
    <>
      <CanvasButton
        label="Reset layout"
        className="w-auto gap-1.5 px-2.5 text-sm"
        disabled={!item.moved}
        onClick={() => {
          onChange(withoutMoves);
        }}
      >
        <Undo2 /> Reset layout
      </CanvasButton>
      <CanvasButton label="Code" className="w-auto gap-1.5 px-2.5 text-sm" onClick={onCode}>
        <CodeXml /> Code
      </CanvasButton>
      <PartField
        label="Title of the diagram"
        placeholder="Title"
        value={settings.title}
        className="w-32"
        onSave={(title) => {
          set("title", title || undefined);
        }}
      />
      {has("direction") && (
        <div role="group" aria-label="Direction" className="flex">
          {ways.map((way) => (
            <CanvasButton
              key={way}
              label={WAYS[way]}
              aria-pressed={settings.direction === way}
              onClick={() => {
                set("direction", way);
              }}
            >
              {WAY_ICONS[way]}
            </CanvasButton>
          ))}
        </div>
      )}
      {has("connectorStyle") && (
        <BarPopover
          label="Line style"
          icon={<RoutePreview route={ROUTE_KINDS[settings.connectorStyle]} />}
          className="w-56"
        >
          <ChoiceRow
            label="Line style"
            names={ROUTES}
            value={settings.connectorStyle}
            onPick={(style) => {
              set("connectorStyle", style);
            }}
          />
        </BarPopover>
      )}
      {has("notation") && (
        <BarPopover label="Notation" icon={<Hash />} className="w-52">
          <ChoiceRow
            label="Notation"
            names={NOTATIONS}
            value={settings.notation}
            onPick={(notation) => {
              set("notation", notation);
            }}
          />
        </BarPopover>
      )}
      {has("autoNumber") && (
        <BarPopover label="Numbers" icon={<Hash />} className="w-64">
          <ChoiceRow
            label="Numbers"
            names={NUMBERS}
            value={settings.autoNumber}
            onPick={(numbers) => {
              set("autoNumber", numbers);
            }}
          />
        </BarPopover>
      )}
      {has("layout") && (
        <BarPopover label="Layout" icon={<span>{LAYOUTS[settings.layout]}</span>} className="w-52">
          <ChoiceRow
            label="Layout"
            names={LAYOUTS}
            value={settings.layout}
            onPick={(layout) => {
              set("layout", layout);
            }}
          />
        </BarPopover>
      )}
      <BarPopover label="Colours" icon={<Droplet />} className="flex w-64 flex-col gap-2">
        <ChoiceRow
          label="Fill"
          names={FILLS}
          value={settings.colorMode}
          onPick={(mode) => {
            set("colorMode", mode);
          }}
        />
        <ChoiceRow
          label="Effect"
          names={EFFECTS}
          value={settings.styleMode}
          onPick={(mode) => {
            set("styleMode", mode);
          }}
        />
      </BarPopover>
      <BarPopover label="Letters" icon={<Type />} className="flex w-56 flex-col gap-2">
        <ChoiceRow
          label="Letters"
          names={FONT_NAMES}
          value={settings.typeface}
          onPick={(typeface) => {
            set("typeface", typeface);
          }}
        />
        <ChoiceRow
          label="Text size"
          names={SIZES}
          value={settings.textSize}
          onPick={(size) => {
            set("textSize", size);
          }}
        />
      </BarPopover>
    </>
  );
}
