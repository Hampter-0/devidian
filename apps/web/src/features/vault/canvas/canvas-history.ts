const STEPS = 100;

export interface HistoryState {
  canUndo: boolean;
  canRedo: boolean;
}

// The canvas as it was after every change, as text, to go back and forth in.
export function createHistory(first: string) {
  let past: string[] = [];
  let future: string[] = [];
  let now = first;
  let state: HistoryState = { canUndo: false, canRedo: false };
  const listeners = new Set<() => void>();

  function changed() {
    state = { canUndo: past.length > 0, canRedo: future.length > 0 };
    for (const listener of listeners) {
      listener();
    }
  }

  return {
    getState: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    // False when nothing changed.
    record: (next: string) => {
      if (next === now) {
        return false;
      }
      past = [...past, now].slice(-STEPS);
      future = [];
      now = next;
      changed();
      return true;
    },
    undo: () => {
      const before = past.at(-1);
      if (before === undefined) {
        return undefined;
      }
      past = past.slice(0, -1);
      future = [now, ...future];
      now = before;
      changed();
      return now;
    },
    redo: () => {
      const [after, ...later] = future;
      if (after === undefined) {
        return undefined;
      }
      past = [...past, now];
      future = later;
      now = after;
      changed();
      return now;
    },
  };
}
