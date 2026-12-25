import type { Person, StickyBoard } from "@devidian/shared";
import { useEffect, useMemo, useRef, useState } from "react";
import { showProblem } from "../../../components/ui/toasts.js";
import { ApiError } from "../../../lib/api.js";
import { changeBoard, getBoard } from "../stickies.api.js";
import { inverseOf, withChanges, type BoardChanges } from "./board-changes.js";

const EVERY = 2000;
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
  const line = useRef<Promise<void>>(Promise.resolve());
  const { id } = initial;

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
    const timer = setInterval(() => void look(), EVERY);
    return () => {
      current = false;
      clearInterval(timer);
    };
  }, [projectKey, id]);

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
    line.current = line.current.then(() => save(own));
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
