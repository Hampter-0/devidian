import type { Person, StickyBoard } from "@devidian/shared";
import { useEffect, useMemo, useRef, useState } from "react";
import { showProblem } from "../../../components/ui/toasts.js";
import { ApiError } from "../../../lib/api.js";
import { watchPlace } from "../../../lib/live/live-connection.js";
import { useLiveLine } from "../../../lib/live/use-live-line.js";
import { changeBoard, getBoard } from "../stickies.api.js";
import { inverseOf, withChanges, type BoardChanges } from "./board-changes.js";

const EVERY = 2000;
// With a line to the server it hears of changes at once.
const EVERY_LIVE = 30_000;
const STEPS = 100;

interface Waiting {
  id: number;
  changes: BoardChanges;
}

// A board that shows your changes at once and those of others within a few seconds.
export function useBoard(projectKey: string, initial: StickyBoard, me: Person) {
  const [saved, setSaved] = useState(initial);
  const [waiting, setWaiting] = useState<Waiting[]>([]);
  const [past, setPast] = useState<BoardChanges[]>([]);
  const [future, setFuture] = useState<BoardChanges[]>([]);
  const [gone, setGone] = useState(false);
  // Counts what was sent, so an answer from before that isn't shown.
  const sent = useRef(0);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const { id } = initial;
  const line = useLiveLine();

  const board = useMemo(
    () => waiting.reduce((shown, { changes }) => withChanges(shown, changes, me), saved),
    [saved, waiting, me],
  );

  useEffect(() => {
    let current = true;
    async function look() {
      if (document.visibilityState !== "visible") {
        return;
      }
      const before = sent.current;
      try {
        const answer = await getBoard(projectKey, id);
        if (current && before === sent.current) {
          setSaved(answer);
        }
      } catch (error) {
        if (current && error instanceof ApiError && error.status === 404) {
          setGone(true);
        }
      }
    }
    let every = EVERY;
    if (line) {
      every = EVERY_LIVE;
    }
    const timer = setInterval(() => void look(), every);
    const listener = { onChanged: () => void look() };
    const stops = [
      watchPlace(`board:${projectKey}:${id}`, listener),
      // Its colours are of the project, and so are the tasks its notes became.
      watchPlace(`project:${projectKey}`, listener),
    ];
    return () => {
      current = false;
      clearInterval(timer);
      for (const stop of stops) {
        stop();
      }
    };
  }, [projectKey, id, line]);

  async function save(own: Waiting) {
    try {
      setSaved(await changeBoard(projectKey, id, own.changes));
    } catch {
      showProblem("Your last change wasn't saved. Try again.");
    }
    sent.current += 1;
    setWaiting((all) => all.filter((other) => other !== own));
  }

  // One after the other, so a later change never arrives first.
  function send(changes: BoardChanges) {
    sent.current += 1;
    const own = { id: sent.current, changes };
    setWaiting((all) => [...all, own]);
    queue.current = queue.current.then(() => save(own));
  }

  function remember(inverse: BoardChanges) {
    setPast((steps) => [...steps.slice(1 - STEPS), inverse]);
    setFuture([]);
  }

  function step(from: BoardChanges[], setFrom: typeof setPast, setTo: typeof setPast) {
    const changes = from.at(-1);
    if (!changes) {
      return;
    }
    setFrom(from.slice(0, -1));
    setTo((steps) => [...steps, inverseOf(board, changes)]);
    send(changes);
  }

  return {
    board,
    gone,
    // For what the server did besides changes, such as making tasks.
    show: (next: StickyBoard) => {
      sent.current += 1;
      setSaved(next);
    },
    change: (changes: BoardChanges) => {
      remember(inverseOf(board, changes));
      send(changes);
    },
    // Without a step to undo; for while someone types.
    changeQuietly: send,
    remember,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    undo: () => {
      step(past, setPast, setFuture);
    },
    redo: () => {
      step(future, setFuture, setPast);
    },
  };
}

export type BoardState = ReturnType<typeof useBoard>;
