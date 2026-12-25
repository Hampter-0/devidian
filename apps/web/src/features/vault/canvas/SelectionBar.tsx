import { CANVAS_COLORS, CANVAS_ICONS, type CanvasEdge, type CanvasNode } from "@devidian/shared";
import {
  ALargeSmall,
  Braces,
  Copy,
  MoreHorizontal,
  Pencil,
  Shapes,
  Smile,
  Spline,
  Trash2,
} from "lucide-react";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { canGroup } from "./canvas-groups.js";
import { CanvasButton } from "./CanvasButton.js";
import { HEX } from "./canvas-colors.js";
import { ICONS } from "./canvas-icons.js";
import { PalettePopover } from "./PalettePopover.js";
import { languageItems, lineItems, shapeItems, sizeItems } from "./selection-menus.js";
import type { DrawingState } from "./use-drawing.js";

interface SelectionBarProps {
  state: DrawingState;
  onEdit: (id: string) => void;
}

function Dot({ color }: { color: string }) {
  return <span className="size-4 rounded-full" style={{ backgroundColor: color }} />;
}

// What you can change about what is selected.
export function SelectionBar({ state, onEdit }: SelectionBarProps) {
  const { drawing } = state;
  const nodes = drawing.nodes.filter(({ selected }) => selected);
  const edges = drawing.edges.filter(({ selected }) => selected);
  const ids = [...nodes, ...edges].map(({ id }) => id);
  if (ids.length === 0) {
    return null;
  }
  const node = nodes[0]?.data.item;
  const edge = edges[0]?.data?.item;
  const has = (...kinds: CanvasNode["kind"][]) =>
    nodes.some(({ data }) => kinds.includes(data.item.kind));

  const changeNode = (change: (item: CanvasNode) => CanvasNode) => {
    state.changeNodes(ids, change);
  };
  const changeEdge = (changes: Partial<CanvasEdge>) => {
    state.changeEdges(ids, (before) => ({ ...before, ...changes }));
  };
  const color = node?.color ?? edge?.color ?? "gray";
  const more = [
    { label: "Duplicate", icon: <Copy />, shortcut: "Ctrl D", onSelect: state.duplicate },
  ];
  const layers = [
    {
      label: "Bring to front",
      separated: true,
      onSelect: () => {
        state.reorder("front");
      },
    },
    {
      label: "Send to back",
      onSelect: () => {
        state.reorder("back");
      },
    },
  ];
  const groups = [
    { label: "Group", shortcut: "Ctrl G", shown: canGroup(drawing), onSelect: state.group },
    {
      label: "Ungroup",
      shortcut: "Ctrl Shift G",
      shown: has("group"),
      onSelect: state.ungroup,
    },
  ].filter(({ shown }) => shown);

  return (
    <div
      role="toolbar"
      aria-label="Selection"
      className="flex flex-wrap items-center gap-0.5 rounded-xl border border-border bg-panel p-1 shadow-lg shadow-black/30"
    >
      <PalettePopover
        label="Colour"
        side="bottom"
        icon={<Dot color={HEX[color]} />}
        choices={CANVAS_COLORS.map((choice) => ({
          id: choice,
          label: choice,
          icon: <Dot color={HEX[choice]} />,
          checked: choice === color,
          onPick: () => {
            changeNode((before) => ({ ...before, color: choice }));
            changeEdge({ color: choice });
          },
        }))}
      />
      {has("shape") && (
        <>
          <DropdownMenu
            items={shapeItems(node, changeNode)}
            trigger={
              <CanvasButton label="Shape">
                <Shapes />
              </CanvasButton>
            }
          />
          <PalettePopover
            label="Icon"
            side="bottom"
            icon={<Smile />}
            choices={[null, ...CANVAS_ICONS].map((icon) => {
              const Icon = icon && ICONS[icon].icon;
              return {
                id: icon ?? "none",
                label: (icon && ICONS[icon].name) ?? "No icon",
                icon: (Icon && <Icon />) ?? <span className="text-xs">None</span>,
                checked: node?.kind === "shape" && node.icon === icon,
                onPick: () => {
                  changeNode((before) => {
                    if (before.kind !== "shape") {
                      return before;
                    }
                    return { ...before, icon };
                  });
                },
              };
            })}
          />
        </>
      )}
      {has("shape", "text") && (
        <DropdownMenu
          items={sizeItems(node, changeNode)}
          trigger={
            <CanvasButton label="Text size">
              <ALargeSmall />
            </CanvasButton>
          }
        />
      )}
      {has("code") && (
        <DropdownMenu
          items={languageItems(node, changeNode)}
          trigger={
            <CanvasButton label="Language">
              <Braces />
            </CanvasButton>
          }
        />
      )}
      {edges.length > 0 && (
        <DropdownMenu
          items={lineItems(edge, changeEdge)}
          trigger={
            <CanvasButton label="Line">
              <Spline />
            </CanvasButton>
          }
        />
      )}
      {ids.length === 1 && (
        <CanvasButton
          label="Edit"
          onClick={() => {
            ids.forEach(onEdit);
          }}
        >
          <Pencil />
        </CanvasButton>
      )}
      {nodes.length > 0 && (
        <DropdownMenu
          items={[...more, ...groups, ...layers]}
          trigger={
            <CanvasButton label="More">
              <MoreHorizontal />
            </CanvasButton>
          }
        />
      )}
      <CanvasButton label="Delete" onClick={state.remove}>
        <Trash2 />
      </CanvasButton>
    </div>
  );
}
