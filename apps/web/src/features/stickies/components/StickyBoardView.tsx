import type { Person, StickyBoard } from "@devidian/shared";
import {
  Background,
  ReactFlow,
  ReactFlowProvider,
  SelectionMode,
  useReactFlow,
} from "@xyflow/react";
import "@xyflow/react/dist/base.css";
import { useMemo, useRef, useState } from "react";
import { LivePointers } from "../../../components/ui/LivePointers.js";
import { useTellPointer } from "../../../lib/live/use-pointers.js";
import { showProblem } from "../../../components/ui/toasts.js";
import { BoardContext, type BoardContextValue } from "../board/board-context.js";
import { handleBoardKey } from "../board/board-keys.js";
import { nodesOf, type BoardNode } from "../board/board-nodes.js";
import { isInside } from "../board/note-places.js";
import { useBoard } from "../board/use-board.js";
import { useBoardActions } from "../board/use-board-actions.js";
import { useBoardCamera } from "../board/use-board-camera.js";
import { useMoving } from "../board/use-moving.js";
import { useTypists } from "../../../lib/live/use-typists.js";
import type { SprintPlaces } from "../sprint-places.js";
import { updateBoard } from "../stickies.api.js";
import { AddBar, type BoardMode } from "./AddBar.js";
import { BoardDialogs, type OpenDialog } from "./BoardDialogs.js";
import { NoteCard } from "./NoteCard.js";
import { SectionFrame } from "./SectionFrame.js";
import { SelectedBar } from "./SelectedBar.js";
import { ViewBar } from "./ViewBar.js";

const NODE_TYPES = { note: NoteCard, section: SectionFrame };

export interface StickyBoardViewProps {
  projectKey: string;
  initial: StickyBoard;
  me: Person;
  sprints: SprintPlaces;
  // The note to look at first.
  noteId?: string;
}

function startMode(): BoardMode {
  if (window.matchMedia("(pointer: coarse)").matches) {
    return "move";
  }
  return "select";
}

function Board({ projectKey, initial, me, sprints, noteId }: StickyBoardViewProps) {
  const root = useRef<HTMLDivElement>(null);
  const dragged = useRef<string>(undefined);
  const flow = useReactFlow<BoardNode>();
  const view = useBoardCamera(flow);
  const state = useBoard(projectKey, initial, me);
  const moving = useMoving(state);
  const place = `board:${projectKey}:${initial.id}`;
  const tellPointer = useTellPointer(place);
  const [mode, setMode] = useState(startMode);
  const [editing, setEditing] = useState<string>();
  const [open, setOpen] = useState<OpenDialog>();
  const actions = useBoardActions({ state, moving, onEdit: setEditing, onLook: view.lookAt });
  const { board } = state;
  const nodes = useMemo(
    () =>
      nodesOf({
        board,
        moving: moving.moving,
        selected: moving.selected,
        notesIn: (section) => board.notes.filter((note) => isInside(note, section)),
      }),
    [board, moving.moving, moving.selected],
  );

  const typing = useTypists(place, editing);

  const context: BoardContextValue = {
    projectKey,
    board,
    typing,
    editing,
    onText: actions.typed,
    onTextDone: actions.typedAll,
    onRename: (id, name) => {
      state.change({ sections: [{ id, name }] });
    },
    onResize: moving.onResize,
    onResizeEnd: moving.onResizeEnd,
    onMakeTasks: (noteIds, isAction) => {
      setOpen({ kind: "tasks", noteIds, actions: isAction });
    },
  };

  function middle() {
    const box = root.current?.getBoundingClientRect();
    return flow.screenToFlowPosition({
      x: (box?.left ?? 0) + (box?.width ?? 0) / 2,
      y: (box?.top ?? 0) + (box?.height ?? 0) / 2,
    });
  }

  function pickSection({ id, type }: BoardNode) {
    if (type === "section" && !moving.selected.has(id)) {
      moving.select([id]);
    }
  }

  async function setHandwriting(handwriting: boolean) {
    try {
      state.show(await updateBoard(projectKey, board.id, { handwriting }));
    } catch {
      showProblem("Something went wrong. Try again.");
    }
  }

  if (state.gone) {
    return <p className="p-10 text-center text-text-muted">This board was deleted.</p>;
  }
  return (
    <BoardContext.Provider value={context}>
      <div
        ref={root}
        role="group"
        aria-label={`Notes of ${board.name}`}
        tabIndex={-1}
        className="relative size-full overflow-hidden outline-none"
        onKeyDown={(event) => {
          handleBoardKey(event, state, actions);
        }}
        onPointerDown={({ target }) => {
          // So the keys work after a click, but not away from what is being typed.
          if (target instanceof Element && !target.closest("textarea, input, button, a")) {
            root.current?.focus({ preventScroll: true });
          }
        }}
        onPointerMove={({ clientX: x, clientY: y, pointerType }) => {
          if (pointerType === "mouse") {
            tellPointer(flow.screenToFlowPosition({ x, y }));
          }
        }}
        onPointerLeave={() => {
          tellPointer(null);
        }}
        onDoubleClick={({ target, clientX, clientY }) => {
          const [first] = board.colors;
          if (first && target instanceof Element && target.matches(".react-flow__pane")) {
            actions.addNote(first.id, flow.screenToFlowPosition({ x: clientX, y: clientY }));
          }
        }}
        onDragOver={(event) => {
          if (dragged.current) {
            event.preventDefault();
          }
        }}
        onDrop={(event) => {
          const color = dragged.current;
          dragged.current = undefined;
          if (color) {
            event.preventDefault();
            const { clientX: x, clientY: y } = event;
            actions.addNote(color, flow.screenToFlowPosition({ x, y }));
          }
        }}
      >
        <ReactFlow<BoardNode>
          nodes={nodes}
          nodeTypes={NODE_TYPES}
          onNodesChange={moving.onNodesChange}
          onNodeClick={(_event, node) => {
            pickSection(node);
          }}
          onNodeDragStart={(_event, node) => {
            pickSection(node);
          }}
          onNodeDoubleClick={(_event, node) => {
            if (node.type === "note") {
              actions.edit(node.id);
            }
          }}
          nodesConnectable={false}
          deleteKeyCode={null}
          elevateNodesOnSelect={false}
          selectionOnDrag={mode === "select"}
          selectionMode={SelectionMode.Partial}
          panOnDrag={mode === "move" || [1, 2]}
          panOnScroll
          zoomOnDoubleClick={false}
          onInit={() => {
            view.start(board, noteId);
          }}
          minZoom={0.1}
          maxZoom={2}
          className="bg-bg [--xy-background-color:transparent]"
        >
          <Background gap={24} color="#333333" />
          <LivePointers place={place} />
        </ReactFlow>
        {nodes.length === 0 && (
          <p className="pointer-events-none absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-text-muted">
            Double-click anywhere for a note, or pick a colour below.
          </p>
        )}
        <div className="absolute top-3 right-3">
          <ViewBar state={state} />
        </div>
        <div className="pointer-events-none absolute top-3 right-16 left-3 flex justify-center *:pointer-events-auto">
          {moving.selected.size > 0 && !editing && (
            <SelectedBar
              notes={actions.chosen}
              colors={board.colors}
              onColor={actions.color}
              onDuplicate={actions.duplicate}
              onRemove={actions.remove}
              onMakeTasks={(noteIds) => {
                setOpen({ kind: "tasks", noteIds, actions: false });
              }}
            />
          )}
        </div>
        <div className="pointer-events-none absolute right-3 bottom-3 left-3 max-md:bottom-7 flex justify-center *:pointer-events-auto">
          <AddBar
            mode={mode}
            colors={board.colors}
            handwriting={board.handwriting}
            onMode={setMode}
            onAddNote={(color) => {
              actions.addNote(color, middle());
            }}
            onDragNote={(color) => {
              dragged.current = color;
            }}
            onAddSection={() => {
              actions.addSection(middle());
            }}
            onHandwriting={(on) => void setHandwriting(on)}
            onEditColors={() => {
              setOpen({ kind: "colors" });
            }}
          />
        </div>
      </div>
      <BoardDialogs
        projectKey={projectKey}
        sprints={sprints}
        state={state}
        open={open}
        onClose={() => {
          setOpen(undefined);
        }}
      />
    </BoardContext.Provider>
  );
}

export function StickyBoardView(props: StickyBoardViewProps) {
  return (
    <ReactFlowProvider>
      <Board {...props} />
    </ReactFlowProvider>
  );
}
