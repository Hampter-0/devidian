import { FileText } from "lucide-react";
import { sameTitle, type OpenNote } from "@devidian/shared";
import { useMemo } from "react";
import type { EmbedProps } from "../../../components/ui/rich-text/embed-context.js";
import { headingsIn, partOf } from "../../../components/ui/rich-text/note-part.js";
import { figureIn, figuresIn } from "../canvas/figure-part.js";
import { useEmbedTrail } from "../embed-trail.js";
import { canvasPart, hasDrawing } from "../note-view.js";
import { canFill } from "../rights.js";
import { useEmbeddedNote } from "../use-embedded-note.js";
import { useVaultContext } from "../vault-context.js";
import { EmbeddedCanvas } from "./EmbeddedCanvas.js";
import { EmbeddedText } from "./EmbeddedText.js";
import { EmbedMenu } from "./EmbedMenu.js";

// Embeds in embeds stop here.
const DEEPEST = 4;

// A note that only has a canvas shows that.
function canvasIn(note: OpenNote | undefined, part: ReturnType<typeof canvasPart>) {
  if (!note?.canvas || !hasDrawing(note) || (!part && note.content.trim() !== "")) {
    return undefined;
  }
  if (part?.figure) {
    return figureIn(note.canvas, part.figure);
  }
  return note.canvas;
}

function partName(heading: string) {
  const part = canvasPart(heading);
  if (part) {
    return part.figure ?? "Canvas";
  }
  return heading.replaceAll("#", " › ");
}

// A note, or a part of it, inside the text of another.
export function EmbeddedNote({ title, heading, onHeading, onRemove }: EmbedProps) {
  const { base, vault, openTitle } = useVaultContext();
  const { ids } = useEmbedTrail();
  const id = vault.notes.find((note) => sameTitle(note.title, title))?.id;
  const drawn = useMemo(() => canvasPart(heading), [heading]);
  const wantsCanvas = drawn !== undefined;
  // The canvas of a note can show in its own text.
  const repeats = id !== undefined && ids.includes(id) && !wantsCanvas;
  const shown = !repeats && ids.length <= DEEPEST;
  let wanted: string | undefined;
  if (shown) {
    wanted = id;
  }
  const { note, failed } = useEmbeddedNote(base, wanted, vault);
  const content = note?.content;
  const figures = useMemo(() => figuresIn(note?.canvas ?? { nodes: [], edges: [] }), [note]);
  const headings = useMemo(() => headingsIn(content ?? ""), [content]);
  const canvas = useMemo(() => canvasIn(note, drawn), [note, drawn]);
  const text = useMemo(() => {
    if (content === undefined || heading === "" || wantsCanvas) {
      return content;
    }
    return partOf(content, heading);
  }, [content, heading, wantsCanvas]);

  function problem() {
    if (!id && canFill(vault, null)) {
      return "This note isn't made yet. Click its name to make it.";
    }
    if (!id) {
      return "There is no note by this name here that you can open.";
    }
    if (repeats) {
      return "This note is already open around this place.";
    }
    if (!shown) {
      return "Click the name to read on.";
    }
    if (!note && failed) {
      return "Could not open this note.";
    }
    if (!note) {
      return "Loading…";
    }
    if (drawn?.figure && !canvas) {
      return `There is no figure called ${drawn.figure} in this note.`;
    }
    if (wantsCanvas && !canvas) {
      return "Nothing was drawn in this note yet.";
    }
    if (text === undefined) {
      return `There is no part called ${heading} in this note.`;
    }
    return undefined;
  }

  const message = problem();
  return (
    <section
      aria-label={`Embed of ${title}`}
      className="my-1 rounded-lg border border-border border-l-2 border-l-obsidian-500 bg-panel"
    >
      <div className="flex min-h-9 items-center gap-2 px-3 text-sm">
        <FileText className="size-4 shrink-0 text-text-muted" />
        <button
          type="button"
          data-embed-inside
          title="Open this note"
          className="min-w-0 cursor-pointer truncate font-medium hover:underline"
          onClick={() => void openTitle(title)}
        >
          {title}
          {heading && <span className="text-text-muted"> › {partName(heading)}</span>}
        </button>
        {onHeading && (
          <span data-embed-inside className="ml-auto">
            <EmbedMenu
              title={title}
              heading={heading}
              headings={headings}
              drawn={note !== undefined && hasDrawing(note)}
              figures={figures}
              onHeading={onHeading}
              onRemove={onRemove}
            />
          </span>
        )}
      </div>
      <div data-embed-inside className="max-h-128 overflow-y-auto px-3 pb-3">
        {message && <p className="text-sm text-text-muted">{message}</p>}
        {!message && note && canvas && (
          <EmbeddedCanvas
            key={`${String(note.canvasVersion)}-${heading}`}
            canvas={canvas}
            title={title}
          />
        )}
        {!message && note && !canvas && text !== undefined && (
          <EmbeddedText
            key={`${String(note.version)}-${heading}`}
            noteId={note.id}
            title={title}
            text={text}
          />
        )}
      </div>
    </section>
  );
}
