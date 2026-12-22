import type { ListOptionsState } from "./use-list-options.js";

// The id the tasks without a section fold under.
export const LOOSE_ID = "loose";

// Which sections or groups of the view are folded; `ids` are the ones it has now.
export function foldingOf(options: ListOptionsState, ids: string[]) {
  const { folded, hideEmpty, setFolded, setHideEmpty } = options;
  function open(id: string) {
    setFolded(folded.filter((item) => item !== id));
  }
  return {
    isFolded: (id: string) => folded.includes(id),
    open,
    toggle: (id: string) => {
      if (folded.includes(id)) {
        open(id);
        return;
      }
      setFolded([...folded, id]);
    },
    foldAll: () => {
      setFolded(ids);
    },
    openAll: () => {
      setFolded([]);
    },
    hideEmpty,
    setHideEmpty,
  };
}

export type Folding = ReturnType<typeof foldingOf>;
