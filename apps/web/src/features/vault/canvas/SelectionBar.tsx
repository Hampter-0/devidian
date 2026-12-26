import type { CanvasEdge, CanvasNode } from "@devidian/shared";
import {
  Code,
  Copy,
  Link,
  MoreHorizontal,
  Scan,
  SquareDashed,
  Table2,
  Trash2,
  Type,
} from "lucide-react";
import type { ReactNode } from "react";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { BarPopover } from "./BarPopover.js";
import { withColor, withWords } from "./canvas-changes.js";
import { canGroup } from "./canvas-groups.js";
import type { CanvasMenu } from "./canvas-menu.js";
import { CanvasButton } from "./CanvasButton.js";
import { CodeControls } from "./CodeControls.js";
import { ColorDot } from "./ColorDot.js";
import { ColorSwatches } from "./ColorSwatches.js";
import { DiagramControls } from "./diagrams/DiagramControls.js";
import { LineControls } from "./LineControls.js";
import { NEW_CODE, NEW_TEXT } from "./new-items.js";
import { PenControls } from "./PenControls.js";
import { ShapeControls } from "./ShapeControls.js";
import type { DrawingState } from "./use-drawing.js";
import { WordControls } from "./WordControls.js";

export const BAR =
  "flex max-w-full flex-wrap items-center justify-center gap-0.5 rounded-lg border border-border bg-panel p-1 shadow-lg shadow-black/30";

function findKind<K extends CanvasNode["kind"]>(items: CanvasNode[], kind: K) {
  return items.find((item): item is Extract<CanvasNode, { kind: K }> => item.kind === kind);
}

interface SelectionBarProps {
  state: DrawingState;
  menu: CanvasMenu;
  onEdit: (id: string) => void;
  onLink: (id: string) => void;
  comment: ReactNode;
}

// What you can change about what is selected.
export function SelectionBar({ state, menu, onEdit, onLink, comment }: SelectionBarProps) {
  const { drawing } = state;
  const nodes = drawing.nodes.filter(({ selected, type }) => selected && type !== "point");
  const edges = drawing.edges.filter(({ selected }) => selected);
  const ids = [...nodes, ...edges].map(({ id }) => id);
  const items = nodes.map(({ data }) => data.item);
  const [first] = items;
  const line = edges[0]?.data?.item;
  if (!first && !line) {
    return null;
  }
  const single = ids.length === 1;
  const change = (update: (item: CanvasNode) => CanvasNode) => {
    state.changeNodes(ids, update);
  };
  const changeLines = (changes: Partial<CanvasEdge>) => {
    state.changeEdges(ids, (before) => ({ ...before, ...changes }));
  };
  const shape = findKind(items, "shape");
  const text = findKind(items, "text");
  const code = findKind(items, "code");
  const figure = findKind(items, "group");
  const sketch = findKind(items, "sketch");
  const words = shape ?? text ?? findKind(items, "icon") ?? code;
  const allCode = nodes.length > 0 && items.every(({ kind }) => kind === "code");
  const diagram = findKind(items, "diagram");
  const colored = first && !shape && !diagram && first.kind !== "image";

  return (
    <div role="toolbar" aria-label="Selection" className={BAR}>
      {shape && <ShapeControls item={shape} onChange={change} />}
      {colored && (
        <BarPopover label="Colour" icon={<ColorDot color={first.color} />}>
          <ColorSwatches
            label="Colours"
            color={first.color}
            onPick={(color) => {
              change((before) => withColor(before, color));
              changeLines({ color });
            }}
          />
        </BarPopover>
      )}
      {single && (text ?? code) && (
        <div role="group" aria-label="Kind" className="flex">
          <CanvasButton
            label="Text"
            aria-pressed={text !== undefined}
            onClick={() => {
              if (code) {
                state.turnInto(code.id, { ...NEW_TEXT, text: code.text.slice(0, 5000) });
              }
            }}
          >
            <Type />
          </CanvasButton>
          <CanvasButton
            label="Code"
            aria-pressed={code !== undefined}
            onClick={() => {
              if (text) {
                state.turnInto(text.id, { ...NEW_CODE, text: text.text });
              }
            }}
          >
            <Code />
          </CanvasButton>
        </div>
      )}
      {sketch && (
        <PenControls
          pen={{ brush: sketch.brush, lineWidth: sketch.lineWidth ?? "m" }}
          onChange={(changes) => {
            change((before) => {
              if (before.kind !== "sketch") {
                return before;
              }
              return { ...before, ...changes };
            });
          }}
        />
      )}
      {words && (
        <WordControls
          words={words}
          fonts={words.kind !== "code"}
          aligns={words.kind === "shape" || words.kind === "text"}
          onChange={(changes) => {
            change((before) => withWords(before, changes));
          }}
        />
      )}
      {code && allCode && (
        <CodeControls
          item={code}
          onPick={(language) => {
            change((before) => {
              if (before.kind !== "code") {
                return before;
              }
              return { ...before, language };
            });
          }}
        />
      )}
      {line && <LineControls item={line} alone={!first} onChange={changeLines} />}
      {single && diagram && (
        <DiagramControls
          item={diagram}
          onChange={change}
          onCode={() => {
            onEdit(diagram.id);
          }}
        />
      )}
      {single && first?.kind === "table" && (
        <CanvasButton
          label="Edit table"
          onClick={() => {
            onEdit(first.id);
          }}
        >
          <Table2 />
        </CanvasButton>
      )}
      {figure && (
        <CanvasButton label="Fit to what is in it" onClick={state.fit}>
          <Scan />
        </CanvasButton>
      )}
      {single && figure && (
        <CanvasButton
          label="Copy link"
          onClick={() => {
            onLink(figure.id);
          }}
        >
          <Link />
        </CanvasButton>
      )}
      {nodes.length > 1 && canGroup(drawing) && (
        <CanvasButton
          label="Create figure"
          className="w-auto gap-1.5 px-2.5 text-sm"
          onClick={state.group}
        >
          <SquareDashed /> Create figure
        </CanvasButton>
      )}
      {comment}
      <CanvasButton label="Duplicate" onClick={state.duplicate}>
        <Copy />
      </CanvasButton>
      <CanvasButton label="Delete" onClick={state.remove}>
        <Trash2 />
      </CanvasButton>
      <DropdownMenu
        side="top"
        align="end"
        items={menu.more}
        trigger={
          <CanvasButton label="More">
            <MoreHorizontal />
          </CanvasButton>
        }
      />
    </div>
  );
}
