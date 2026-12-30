import { Maximize, Minus, Plus } from "lucide-react";
import { useMemo, useState, type RefObject } from "react";
import { Button } from "../../../components/ui/Button.js";
import { cn } from "../../../lib/cn.js";
import { neighboursIn, type Graph, type GraphKind, type GraphNode } from "./graph-model.js";
import { radiusOf } from "./simulation.js";
import { useGraphLayout } from "./use-graph-layout.js";
import { useNodeDrag } from "./use-node-drag.js";

interface GraphCanvasProps {
  graph: Graph;
  // The node a graph is around.
  center?: string;
  // Lights up the nodes with these words in their name.
  words: string;
  onPick: (node: GraphNode) => void;
  ref: RefObject<SVGSVGElement | null>;
}

const CIRCLE: Record<GraphKind, string> = {
  note: "fill-obsidian-500",
  missing: "fill-bg stroke-text-muted stroke-[1.5] [stroke-dasharray:3_2]",
  tag: "fill-success",
};

function labelOf({ kind, label }: GraphNode) {
  if (kind === "missing") {
    return `${label}, not made yet`;
  }
  return label;
}

export function GraphCanvas({ graph, center, words, onPick, ref }: GraphCanvasProps) {
  const layout = useGraphLayout(ref, graph);
  const [near, setNear] = useState<string>();
  const neighbours = useMemo(() => neighboursIn(graph), [graph]);
  const needle = words.trim().toLowerCase();
  const pick = (id: string) => {
    const node = graph.nodes.find((other) => other.id === id);
    if (node) {
      onPick(node);
    }
  };
  const dragProps = useNodeDrag(layout, pick);

  function isLit({ id, label }: GraphNode) {
    if (near) {
      return id === near || neighbours.get(near)?.has(id) === true;
    }
    return needle !== "" && label.toLowerCase().includes(needle);
  }

  const dims = near !== undefined || needle !== "";
  return (
    <div className="relative min-h-0 flex-1 overflow-hidden">
      <svg
        ref={ref}
        role="group"
        aria-label="Graph of notes"
        className="group/graph absolute inset-0 size-full cursor-grab touch-none select-none active:cursor-grabbing"
      >
        <g data-world>
          {graph.edges.map(({ id, source, target }) => (
            <line
              key={id}
              data-from={source}
              data-to={target}
              className={cn(
                "stroke-text-muted/40 transition-opacity",
                dims && "opacity-20",
                (source === near || target === near) && "stroke-obsidian-500 opacity-100",
              )}
            />
          ))}
          {graph.nodes.map((node) => {
            const lit = isLit(node);
            return (
              <g
                key={node.id}
                data-node={node.id}
                data-kind={node.kind}
                role="button"
                tabIndex={0}
                aria-label={labelOf(node)}
                className={cn(
                  "group/node cursor-pointer outline-none transition-opacity",
                  dims && !lit && "opacity-20",
                )}
                {...dragProps(node.id)}
                onPointerEnter={() => {
                  setNear(node.id);
                }}
                onPointerLeave={() => {
                  setNear(undefined);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    pick(node.id);
                  }
                }}
              >
                {node.id === center && (
                  <circle
                    r={radiusOf(node) + 4}
                    className="fill-none stroke-obsidian-300 stroke-2"
                  />
                )}
                <circle
                  r={radiusOf(node)}
                  className={cn(
                    CIRCLE[node.kind],
                    "group-focus-visible/node:stroke-text group-focus-visible/node:stroke-2",
                  )}
                />
                <text
                  y={radiusOf(node) + 4}
                  dominantBaseline="hanging"
                  textAnchor="middle"
                  className={cn(
                    "pointer-events-none fill-text stroke-bg stroke-[0.25em] [paint-order:stroke] group-data-far/graph:hidden",
                    node.kind === "missing" && "fill-text-muted",
                    (lit || node.id === center) && "group-data-far/graph:block",
                  )}
                >
                  {shortened(node.label)}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
      <div className="absolute right-3 bottom-3 flex flex-col rounded-lg border border-border bg-panel">
        <Button
          variant="ghost"
          size="icon"
          className="size-9"
          aria-label="Zoom in"
          title="Zoom in"
          onClick={() => {
            layout.zoomBy(1.4);
          }}
        >
          <Plus />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="size-9"
          aria-label="Zoom out"
          title="Zoom out"
          onClick={() => {
            layout.zoomBy(1 / 1.4);
          }}
        >
          <Minus />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="size-9"
          aria-label="Show everything"
          title="Show everything"
          onClick={layout.fit}
        >
          <Maximize />
        </Button>
      </div>
    </div>
  );
}

function shortened(label: string) {
  if (label.length <= 28) {
    return label;
  }
  return `${label.slice(0, 27)}…`;
}
