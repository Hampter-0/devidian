import type { CanvasShape } from "@devidian/shared";
import { ReactFlowProvider, useReactFlow } from "@xyflow/react";
import { MessageCirclePlus } from "lucide-react";
import { useId, useMemo, useRef, useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { ContextMenu } from "../../../components/ui/ContextMenu.js";
import { LivePointers } from "../../../components/ui/LivePointers.js";
import { cn } from "../../../lib/cn.js";
import { useTellPointer } from "../../../lib/live/use-pointers.js";
import { CanvasContext } from "./canvas-context.js";
import { nextFigureName } from "./canvas-groups.js";
import { canvasMenu } from "./canvas-menu.js";
import { chosenBox, type Box } from "./canvas-moves.js";
import { CanvasControls } from "./CanvasControls.js";
import { CanvasFlow } from "./CanvasFlow.js";
import { CanvasToolbar, type InsertPlace } from "./CanvasToolbar.js";
import { CommentButtons } from "./comments/CommentButtons.js";
import { CommentLayer } from "./comments/CommentLayer.js";
import { CommentList } from "./comments/CommentList.js";
import { CommentPins } from "./comments/CommentPins.js";
import { spotAt } from "./comments/threads.js";
import { useCanvasComments, type CanvasTalk } from "./comments/use-canvas-comments.js";
import { CanvasButton } from "./CanvasButton.js";
import { lineOfPart, partOfTool, placeToComment } from "./diagrams/parts/part-places.js";
import { PartBar } from "./diagrams/parts/PartBar.js";
import { partMenu } from "./diagrams/parts/part-menu.js";
import { PartsContext } from "./diagrams/parts/parts-context.js";
import { PartToolbar } from "./diagrams/parts/PartToolbar.js";
import { PartToolLayer } from "./diagrams/parts/PartToolLayer.js";
import { usePartTool } from "./diagrams/parts/use-part-commands.js";
import { useParts } from "./diagrams/parts/use-parts.js";
import { DiagramPanel } from "./diagrams/DiagramPanel.js";
import { ExportDialog, type ExportPart } from "./ExportDialog.js";
import { InsertMenu } from "./InsertMenu.js";
import { NEW_TEXT, newFigure, newShape } from "./new-items.js";
import { PenBar } from "./PenBar.js";
import { BAR, SelectionBar } from "./SelectionBar.js";
import { SelectionFrame } from "./SelectionFrame.js";
import { ShortcutsDialog } from "./ShortcutsDialog.js";
import type { SharedCanvas } from "./shared-canvas.js";
import { sketchOf, type Place } from "./sketch-path.js";
import { TableEditor } from "./TableEditor.js";
import { ToolLayer, type Pen } from "./ToolLayer.js";
import { TOOL_SHAPES, type Tool } from "./tools.js";
import { useCanvasActions, type UploadImages } from "./use-canvas-actions.js";
import { useCanvasCommands } from "./use-canvas-commands.js";
import { useCanvasKeys } from "./use-canvas-keys.js";
import { useDrawing } from "./use-drawing.js";
import { useDropped } from "./use-dropped.js";
import { useFittedView } from "./use-fitted-view.js";
import { useLinkedPlace } from "./use-linked-place.js";
import { useWatchedDrawing } from "./use-watched-drawing.js";
import { Watercolor } from "./Watercolor.js";

interface CanvasEditorProps {
  canvas: SharedCanvas;
  // Where the others who draw on it are.
  place?: string;
  // Names the pictures you download.
  title: string;
  editable: boolean;
  // Inside the text of a note, where scrolling has to go on.
  embedded?: boolean;
  // What people say about it, where that shows.
  talk?: CanvasTalk;
  onUpload?: UploadImages;
}

function startTool(): Tool {
  if (window.matchMedia("(pointer: coarse)").matches) {
    return "hand";
  }
  return "select";
}

// Without a mouse to scroll with, someone who only looks gets around with one finger.
function restingTool(editable: boolean): Tool {
  if (editable) {
    return "select";
  }
  return startTool();
}

function Editor(props: CanvasEditorProps) {
  const { canvas, title, editable, embedded = false, place, talk, onUpload } = props;
  const root = useRef<HTMLDivElement>(null);
  const state = useDrawing(canvas);
  const { screenToFlowPosition } = useReactFlow();
  const tellPointer = useTellPointer(place);
  const { drawing, changeNodes, changeEdges, shift, drop } = state;
  const [tool, setTool] = useState(startTool);
  const [pen, setPen] = useState<Pen>({ brush: "pen", color: "default", lineWidth: "m" });
  const [inserting, setInserting] = useState<InsertPlace>();
  const [hidden, setHidden] = useState(false);
  const [editing, setEditing] = useState<string>();
  const [helping, setHelping] = useState(false);
  const [exporting, setExporting] = useState<ExportPart>();
  const comments = useCanvasComments(talk, drawing.nodes);
  const markers = useId();
  const box = chosenBox(drawing);
  const several = box !== undefined;
  const context = useMemo(
    () => ({
      editable,
      several,
      editing,
      setEditing,
      changeNodes,
      changeEdges,
      shift,
      drop,
      markers,
    }),
    [editable, several, editing, changeNodes, changeEdges, shift, drop, markers],
  );

  const parts = useParts(state, editable);
  const pickTool = usePartTool(parts);
  const mayComment = talk?.mayWrite ?? false;
  const actions = useCanvasActions({ root, state, title, onEdit: setEditing, onUpload, parts });
  const pick = (next: Tool) => {
    setTool(next);
    setInserting(undefined);
  };
  const toggleBars = () => {
    setHidden((before) => !before);
  };
  // On the upper right corner of what is selected, or where you click when that is nothing.
  const startComment = () => {
    const at = placeToComment(drawing, parts);
    if (at) {
      comments.setDraft(spotAt(at, drawing.nodes));
      return;
    }
    pick("comment");
  };
  let onComment: (() => void) | undefined;
  if (mayComment) {
    onComment = startComment;
  }
  const commentButton = mayComment && (
    <CanvasButton label="Add comment" onClick={startComment}>
      <MessageCirclePlus />
    </CanvasButton>
  );
  const commands = useCanvasCommands({
    state,
    actions,
    editable,
    comments: mayComment,
    parts,
    onTool: pick,
    onInsert: setInserting,
    onEdit: setEditing,
    onHide: toggleBars,
    onExport: setExporting,
    onHelp: () => {
      setHelping(true);
    },
    onComment: startComment,
    onToggleComments: comments.toggle,
  });
  const keys = useCanvasKeys({ state, actions, commands, editable });
  const looksAround = useFittedView({
    root,
    nodes: drawing.nodes,
    changed: state.canUndo,
    embedded,
  });
  useLinkedPlace({
    nodes: drawing.nodes,
    comments,
    embedded,
    onLookAround: looksAround,
    onSelect: state.select,
  });
  useWatchedDrawing({ place, nodes: drawing.nodes, onLookAround: looksAround });
  const { startDrag, handlers } = useDropped({ actions, editable });
  const menu = canvasMenu({ state, actions, onExport: setExporting, onComment });
  const menuOfParts = partMenu({ parts, actions, onComment });
  const anyChosen = [...drawing.nodes, ...drawing.edges].some(({ selected }) => selected);
  let groups = menu.empty;
  if (anyChosen) {
    groups = menu.selection;
  }
  if (parts.any) {
    groups = menuOfParts.selection;
  }
  const [line] = [
    ...parts.parts.map(({ key }) => lineOfPart(parts.active, key)),
    parts.lines[0]?.at,
  ];
  const bars = editable && !hidden;
  // The panel with the code takes the right side.
  const coding = drawing.nodes.some(({ id, type }) => id === editing && type === "diagram");
  const layer = editable && tool !== "select" && tool !== "hand" && tool !== "comment";

  function focus() {
    root.current?.focus({ preventScroll: true });
  }

  function putBox(size: Box | undefined, at: Place) {
    const shape: CanvasShape | undefined = TOOL_SHAPES[tool];
    let item = newShape({ shape });
    if (tool === "figure") {
      item = newFigure(nextFigureName(drawing.nodes));
    }
    if (tool === "text") {
      item = NEW_TEXT;
    }
    setTool("select");
    if (!size && tool !== "text") {
      actions.putAround(item, at);
      return;
    }
    if (tool === "text") {
      actions.put(item, { x: at.x, y: at.y - 14 });
      return;
    }
    actions.put({ ...item, ...size }, size ?? at);
  }

  const content = (
    <div className="size-full">
      <CanvasFlow
        state={state}
        editable={editable}
        selecting={editable && tool !== "hand"}
        embedded={embedded}
        onEdit={setEditing}
        onLookAround={looksAround}
      >
        {place && <LivePointers place={place} />}
        {talk && !hidden && <CommentPins comments={comments} talk={talk} nodes={drawing.nodes} />}
        {tool === "comment" && (
          <CommentLayer
            onPick={(at) => {
              pick(restingTool(editable));
              comments.setDraft(spotAt(at, drawing.nodes));
            }}
          />
        )}
        {parts.active && !hidden && parts.tool !== "select" && (
          <PartToolLayer parts={parts} part={partOfTool(parts)} />
        )}
        {editable && box && <SelectionFrame state={state} box={box} />}
        {layer && (
          <ToolLayer
            tool={tool}
            pen={pen}
            onBox={putBox}
            onLine={(from, to) => {
              let end: "arrow" | "none" = "none";
              if (tool === "arrow") {
                end = "arrow";
              }
              state.addLine(from, to, end);
              setTool("select");
            }}
            onSketch={(points) => {
              const { at, size, points: flat } = sketchOf(points);
              state.add({ kind: "sketch", text: "", ...pen, ...size, points: flat }, at, false);
            }}
          />
        )}
      </CanvasFlow>
    </div>
  );

  return (
    <CanvasContext.Provider value={context}>
      <PartsContext.Provider value={parts}>
        <div
          ref={root}
          data-canvas
          role="group"
          aria-label={`Canvas of ${title}`}
          tabIndex={-1}
          className="group/canvas relative size-full overflow-hidden outline-none"
          {...keys}
          {...handlers}
          onPointerMove={({ clientX: x, clientY: y, pointerType }) => {
            if (pointerType === "mouse") {
              tellPointer(screenToFlowPosition({ x, y }));
            }
          }}
          onPointerLeave={() => {
            tellPointer(null);
          }}
          onPointerDown={({ target }) => {
            // So the keys work after a click, but not away from what is being typed.
            if (target instanceof Element && !target.closest("textarea, input, button")) {
              focus();
            }
          }}
        >
          <Watercolor id={`${markers}-watercolor`} />
          {editable && <ContextMenu groups={groups}>{content}</ContextMenu>}
          {!editable && content}
          {drawing.nodes.length === 0 && (
            <p className="pointer-events-none absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-text-muted">
              {editable && "Pick something from the bar on the left to start drawing."}
              {!editable && "Nothing was drawn here yet."}
            </p>
          )}
          {hidden && (
            <Button
              variant="secondary"
              size="sm"
              className="absolute top-3 right-3"
              onClick={toggleBars}
            >
              Show the bars
            </Button>
          )}
          {!hidden && (
            <div
              className={cn(
                "absolute top-3 right-3",
                // A small canvas in a note needs the room, but a finger can't hover.
                embedded &&
                  "transition-opacity pointer-fine:opacity-0 pointer-fine:group-focus-within/canvas:opacity-100 pointer-fine:group-hover/canvas:opacity-100",
              )}
            >
              <CanvasControls
                state={state}
                actions={actions}
                editable={editable}
                comments={
                  talk && (
                    <CommentButtons
                      comments={comments}
                      addable={mayComment && !bars}
                      placing={tool === "comment"}
                      onPlace={() => {
                        if (tool === "comment") {
                          pick(restingTool(editable));
                          return;
                        }
                        pick("comment");
                      }}
                    />
                  )
                }
                onExport={() => {
                  setExporting("all");
                }}
                onHide={toggleBars}
                onHand={() => {
                  pick("hand");
                }}
              />
            </div>
          )}
          {bars && (
            <>
              <div className="pointer-events-none absolute inset-y-3 left-3 flex items-center gap-2 *:pointer-events-auto">
                {parts.active && !inserting && (
                  <PartToolbar
                    parts={parts}
                    onTool={pickTool}
                    onClose={() => {
                      state.select();
                      focus();
                    }}
                  />
                )}
                {(!parts.active || inserting) && (
                  <CanvasToolbar
                    tool={tool}
                    onTool={pick}
                    inserting={inserting}
                    onInsert={setInserting}
                    comments={mayComment}
                  />
                )}
                {inserting && (
                  <InsertMenu
                    key={inserting}
                    place={inserting}
                    onPick={(item) => {
                      setInserting(undefined);
                      setTool("select");
                      focus();
                      actions.insert(item);
                    }}
                    onDrag={startDrag}
                    onClose={() => {
                      setInserting(undefined);
                      focus();
                    }}
                  />
                )}
              </div>
              <div
                className={cn(
                  "pointer-events-none absolute right-3 bottom-3 left-16 flex justify-center *:pointer-events-auto",
                  !coding && "sm:right-16",
                  coding && "sm:right-[calc(min(26rem,50%)+1.5rem)]",
                )}
              >
                {tool === "draw" && <PenBar pen={pen} onChange={setPen} />}
                {tool !== "draw" && parts.any && (
                  <div role="toolbar" aria-label="Selected parts" className={BAR}>
                    <PartBar parts={parts} more={menuOfParts.more} comment={commentButton} />
                  </div>
                )}
                {tool !== "draw" && !parts.any && (
                  <SelectionBar
                    state={state}
                    menu={menu}
                    comment={commentButton}
                    onEdit={setEditing}
                    onLink={(id) => void actions.copyLink(id)}
                  />
                )}
              </div>
              <div className="absolute right-3 bottom-6">
                <ShortcutsDialog open={helping} onOpenChange={setHelping} />
              </div>
            </>
          )}
          {talk && comments.listing && !coding && !hidden && (
            <CommentList comments={comments} people={talk.people} />
          )}
          <TableEditor state={state} id={editing} onClose={setEditing} />
          {editable && (
            <DiagramPanel
              state={state}
              id={editing}
              line={line}
              onClose={() => {
                setEditing(undefined);
                focus();
              }}
            />
          )}
        </div>
        {exporting && (
          <ExportDialog
            part={exporting}
            chosen={anyChosen}
            onExport={actions.savePicture}
            onClose={() => {
              setExporting(undefined);
            }}
          />
        )}
      </PartsContext.Provider>
    </CanvasContext.Provider>
  );
}

export function CanvasEditor(props: CanvasEditorProps) {
  return (
    <ReactFlowProvider>
      <Editor {...props} />
    </ReactFlowProvider>
  );
}
