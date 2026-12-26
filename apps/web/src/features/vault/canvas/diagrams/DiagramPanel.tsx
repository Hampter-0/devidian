import type { CanvasDiagram } from "@devidian/shared";
import { Download, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { CanvasButton } from "../CanvasButton.js";
import type { DrawingState } from "../use-drawing.js";
import { CodeField } from "./CodeField.js";
import { DiagramHelp } from "./DiagramHelp.js";
import { readDiagram } from "./draw-diagram.js";
import { DIAGRAM_NAMES } from "./names.js";
import { useInSight } from "./use-in-sight.js";
import { withCode } from "./with-code.js";

const PAUSE = 400;

interface PanelProps {
  id: string;
  size: { width?: number; height?: number } | undefined;
  diagram: CanvasDiagram;
  code: string;
  line: number | undefined;
  onChange: (code: string) => void;
  onClose: () => void;
}

function saveCode(name: string, code: string) {
  const address = URL.createObjectURL(new Blob([code], { type: "text/plain" }));
  const link = document.createElement("a");
  link.href = address;
  link.download = `${name}.txt`;
  link.click();
  URL.revokeObjectURL(address);
}

function Panel({ id, size, diagram, code, line, onChange, onClose }: PanelProps) {
  useInSight({ id, width: size?.width, height: size?.height, code });
  const [draft, setDraft] = useState(code);
  const [known, setKnown] = useState(code);
  // It changed somewhere else, by undoing or from the bar.
  if (code !== known) {
    setKnown(code);
    setDraft(code);
  }
  const { problems, settings } = useMemo(() => readDiagram(diagram, draft), [diagram, draft]);

  function send() {
    if (draft !== known) {
      setKnown(draft);
      onChange(draft);
    }
  }

  // A pause in typing is one step to undo.
  useEffect(() => {
    if (draft === known) {
      return undefined;
    }
    const timer = setTimeout(() => {
      setKnown(draft);
      onChange(draft);
    }, PAUSE);
    return () => {
      clearTimeout(timer);
    };
  }, [draft, known, onChange]);

  const name = DIAGRAM_NAMES[diagram];
  return (
    <section
      aria-label={`Code of the ${name.toLowerCase()}`}
      className="absolute inset-x-0 bottom-0 z-2 flex h-1/2 flex-col overflow-hidden border border-border bg-panel shadow-xl shadow-black/40 sm:inset-x-auto sm:top-3 sm:right-3 sm:bottom-3 sm:h-auto sm:w-[min(26rem,50%)] sm:rounded-lg"
    >
      <header className="flex items-center gap-1 border-b border-border py-1 pr-1 pl-4">
        <h2 className="flex-1 truncate text-sm font-medium">{name}</h2>
        <DiagramHelp diagram={diagram} />
        <CanvasButton
          label="Download the code"
          onClick={() => {
            saveCode(settings.title || name, draft);
          }}
        >
          <Download />
        </CanvasButton>
        <CanvasButton
          label="Close the code"
          onClick={() => {
            send();
            onClose();
          }}
        >
          <X />
        </CanvasButton>
      </header>
      <div data-scroller className="min-h-0 flex-1 overflow-auto">
        <CodeField
          value={draft}
          marked={line}
          wrong={new Set(problems.map(({ line }) => line))}
          onChange={setDraft}
          onLeave={() => {
            send();
            onClose();
          }}
        />
      </div>
      {problems.length > 0 && (
        <ul
          role="status"
          className="max-h-28 overflow-y-auto border-t border-border px-4 py-2 text-xs text-danger"
        >
          {problems.map(({ line, text }, index) => (
            <li key={index}>
              Line {line}: {text}
            </li>
          ))}
        </ul>
      )}
      <p className="border-t border-border px-4 py-2 font-mono text-xs text-text-muted">
        {HINTS[diagram]}
      </p>
    </section>
  );
}

const HINTS: Record<CanvasDiagram, string> = {
  flow: "> arrow   { } group   [ ] icon, shape, colour",
  architecture: "> arrow   { } group   [ ] icon, colour",
  entities: "a.b > c.d relation   { } table   [ ] icon",
  sequence: "A > B: message   alt { }   [ ] icon",
  process: "{ } pool and lane   [type: event]   > arrow",
};

interface DiagramPanelProps {
  state: DrawingState;
  // What is being changed, which may be something else than a diagram.
  id: string | undefined;
  // Where the code says what is selected on the canvas.
  line: number | undefined;
  onClose: () => void;
}

export function DiagramPanel({ state, id, line, onClose }: DiagramPanelProps) {
  const node = state.drawing.nodes.find((other) => other.id === id);
  const item = node?.data.item;
  if (item?.kind !== "diagram") {
    return null;
  }
  return (
    <Panel
      key={item.id}
      id={item.id}
      size={node?.measured}
      diagram={item.diagram}
      code={item.text}
      line={line}
      onClose={onClose}
      onChange={(text) => {
        state.changeNodes([item.id], (before) => withCode(before, text));
      }}
    />
  );
}
