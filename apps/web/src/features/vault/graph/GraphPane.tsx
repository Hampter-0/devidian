import type { VaultLinks } from "@devidian/shared";
import { ArrowLeft, Search, Waypoints, X } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { DownloadPictureMenu } from "../../../components/ui/DownloadPictureMenu.js";
import { EmptyState } from "../../../components/ui/EmptyState.js";
import { Segments } from "../../../components/ui/Segments.js";
import { cn } from "../../../lib/cn.js";
import type { PictureType } from "../../../lib/pictures/picture-file.js";
import { useVaultContext } from "../vault-context.js";
import { WHOLE_VAULT } from "../vault-route.js";
import { GraphCanvas } from "./GraphCanvas.js";
import { GraphSettings } from "./GraphSettings.js";
import { buildGraph, graphAround, noteNode, type GraphNode } from "./graph-model.js";
import { saveGraph } from "./save-graph.js";
import { useGraphOptions } from "./use-graph-options.js";

interface GraphPaneProps {
  links: VaultLinks;
  // The note it is around, or the whole vault.
  around: string;
  className?: string;
  onClose: () => void;
}

const STEPS = ["1", "2", "3"] as const;

type Steps = (typeof STEPS)[number];

// The notes of a vault as dots, with lines for the links between them.
export function GraphPane({ links, around, className, onClose }: GraphPaneProps) {
  const { vault, filter, open, openTitle, showGraph } = useVaultContext();
  const { options, change } = useGraphOptions();
  const drawing = useRef<SVGSVGElement>(null);
  const [words, setWords] = useState("");
  const [steps, setSteps] = useState<Steps>("1");
  const center = vault.notes.find(({ id }) => id === around);
  const centerId = center && noteNode(center.id);
  const graph = useMemo(() => {
    if (!centerId) {
      return buildGraph(vault, links, options);
    }
    const whole = buildGraph(vault, links, { ...options, loose: true });
    return graphAround(whole, centerId, Number(steps));
  }, [vault, links, options, centerId, steps]);

  let title = "Graph";
  if (center) {
    title = `Around ${center.title}`;
  }

  async function save(type: PictureType) {
    if (drawing.current) {
      await saveGraph(drawing.current, title, type);
    }
  }

  function pick({ kind, target }: GraphNode) {
    if (kind === "tag") {
      filter.showTag(target);
      return;
    }
    if (kind === "missing") {
      void openTitle(target);
      return;
    }
    void open(target);
  }

  return (
    <section aria-label="Graph" className={cn("flex min-h-0 min-w-0 flex-1 flex-col", className)}>
      <div className="flex min-h-12 flex-wrap items-center gap-2 border-b border-border px-3 py-1.5">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Back to the notes"
          className="size-8 md:hidden"
          onClick={onClose}
        >
          <ArrowLeft />
        </Button>
        <h2 className="min-w-0 truncate px-1 text-sm font-medium">{title}</h2>
        {center && (
          <>
            <Segments
              label="Steps away"
              value={steps}
              options={STEPS.map((value) => ({ value, label: value }))}
              onChange={setSteps}
            />
            <Button variant="ghost" size="sm" onClick={() => void showGraph(WHOLE_VAULT)}>
              Whole vault
            </Button>
          </>
        )}
        <div className="ml-auto flex items-center gap-1">
          <div className="flex h-8 w-36 items-center gap-1.5 rounded-lg border border-border px-2 focus-within:border-obsidian-500 sm:w-48">
            <Search className="size-4 shrink-0 text-text-muted" />
            <input
              aria-label="Find in the graph"
              placeholder="Find"
              value={words}
              onChange={(event) => {
                setWords(event.target.value);
              }}
              className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-text-muted"
            />
          </div>
          <GraphSettings options={options} around={center !== undefined} onChange={change} />
          {graph.nodes.length > 0 && (
            <DownloadPictureMenu label="Download the graph" onSave={save} />
          )}
          <Button
            variant="ghost"
            size="icon"
            className="hidden size-8 md:inline-flex"
            aria-label="Close the graph"
            title="Close the graph"
            onClick={onClose}
          >
            <X />
          </Button>
        </div>
      </div>
      {graph.nodes.length === 0 && (
        <div className="pt-10">
          <EmptyState
            icon={<Waypoints />}
            title="Nothing to show yet"
            description="Link notes with [[ and their name to see how they connect."
          />
        </div>
      )}
      {graph.nodes.length > 0 && (
        <GraphCanvas
          key={around}
          ref={drawing}
          graph={graph}
          center={centerId}
          words={words}
          onPick={pick}
        />
      )}
    </section>
  );
}
