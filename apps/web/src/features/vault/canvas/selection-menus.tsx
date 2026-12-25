import {
  CANVAS_ENDS,
  CANVAS_LANGUAGES,
  CANVAS_SHAPES,
  type CanvasEdge,
  type CanvasNode,
} from "@devidian/shared";
import type { DropdownMenuItem } from "../../../components/ui/DropdownMenu.js";
import { END_NAMES, LANGUAGE_NAMES, SHAPE_NAMES } from "./canvas-names.js";
import { ShapePreview } from "./ShapePreview.js";

type ChangeNode = (change: (item: CanvasNode) => CanvasNode) => void;
type ChangeEdge = (changes: Partial<CanvasEdge>) => void;

function choices<T extends string>(
  names: Record<T, string>,
  order: readonly T[],
  current: T | undefined,
  onPick: (value: T) => void,
): DropdownMenuItem[] {
  return order.map((value) => ({
    id: value,
    label: names[value],
    checked: value === current,
    onSelect: () => {
      onPick(value);
    },
  }));
}

export function shapeItems(item: CanvasNode | undefined, change: ChangeNode) {
  let current: (typeof CANVAS_SHAPES)[number] | undefined;
  if (item?.kind === "shape") {
    current = item.shape;
  }
  return choices(SHAPE_NAMES, CANVAS_SHAPES, current, (shape) => {
    change((before) => {
      if (before.kind !== "shape") {
        return before;
      }
      return { ...before, shape };
    });
  }).map((choice) => ({
    ...choice,
    icon: <ShapePreview shape={choice.id as (typeof CANVAS_SHAPES)[number]} />,
  }));
}

const SIZE_NAMES = { small: "Small", medium: "Medium", large: "Large" };

export function sizeItems(item: CanvasNode | undefined, change: ChangeNode) {
  let current: keyof typeof SIZE_NAMES | undefined;
  if (item && "textSize" in item) {
    current = item.textSize;
  }
  return choices(SIZE_NAMES, ["small", "medium", "large"], current, (textSize) => {
    change((before) => {
      if (!("textSize" in before)) {
        return before;
      }
      return { ...before, textSize };
    });
  });
}

export function languageItems(item: CanvasNode | undefined, change: ChangeNode) {
  let current: (typeof CANVAS_LANGUAGES)[number] | undefined;
  if (item?.kind === "code") {
    current = item.language;
  }
  return choices(LANGUAGE_NAMES, CANVAS_LANGUAGES, current, (language) => {
    change((before) => {
      if (before.kind !== "code") {
        return before;
      }
      return { ...before, language };
    });
  });
}

const LINE_NAMES = { solid: "Solid", dashed: "Dashed", dotted: "Dotted" };
const ROUTE_NAMES = { steps: "With corners", curve: "Curved", straight: "Straight" };

export function lineItems(item: CanvasEdge | undefined, change: ChangeEdge): DropdownMenuItem[] {
  return [
    {
      label: "Route",
      items: choices(ROUTE_NAMES, ["steps", "curve", "straight"], item?.route, (route) => {
        change({ route });
      }),
    },
    {
      label: "Stroke",
      items: choices(LINE_NAMES, ["solid", "dashed", "dotted"], item?.line, (line) => {
        change({ line });
      }),
    },
    {
      label: "Start",
      separated: true,
      items: choices(END_NAMES, CANVAS_ENDS, item?.start, (start) => {
        change({ start });
      }),
    },
    {
      label: "End",
      items: choices(END_NAMES, CANVAS_ENDS, item?.end, (end) => {
        change({ end });
      }),
    },
  ];
}
