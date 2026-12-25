import { PROJECT_COLORS, type Label, type UpdateLabelInput } from "@devidian/shared";
import { useServerCopy } from "../../lib/live/use-server-copy.js";
import { createLabel, deleteLabel, updateLabel } from "./labels.api.js";

type Attempt = (action: () => Promise<void>) => Promise<void>;

function byName(labels: Label[]) {
  return [...labels].sort((a, b) => a.name.localeCompare(b.name));
}

export function withLabel(labels: Label[], updated: Label) {
  return labels.map((label) => {
    if (label.id === updated.id) {
      return updated;
    }
    return label;
  });
}

// A new label takes the next colour, so labels added one after another look different.
function nextColor(labels: Label[]) {
  return PROJECT_COLORS[labels.length % PROJECT_COLORS.length] ?? "#7c5cff";
}

type ListUpdate = (update: (current: Label[]) => Label[]) => void;
type OnChanged = (label: Label | null, id: string) => void;

function labelActions(
  projectKey: string,
  list: Label[],
  setList: ListUpdate,
  attempt: Attempt,
  onChanged: OnChanged,
) {
  function replace(updated: Label) {
    setList((current) => byName(withLabel(current, updated)));
    onChanged(updated, updated.id);
  }

  return {
    list,
    // Resolves with the new label, or undefined when it couldn't be saved.
    create: async (name: string) => {
      let created: Label | undefined;
      await attempt(async () => {
        created = await createLabel(projectKey, { name, color: nextColor(list) });
        const saved = created;
        setList((current) => byName([...current, saved]));
      });
      return created;
    },
    update: (label: Label, changes: UpdateLabelInput) =>
      attempt(async () => {
        replace({ ...label, ...changes });
        replace(await updateLabel(projectKey, label.id, changes));
      }),
    remove: (label: Label) =>
      attempt(async () => {
        await deleteLabel(projectKey, label.id);
        setList((current) => current.filter((item) => item.id !== label.id));
        onChanged(null, label.id);
      }),
  };
}

export function useLabels(
  projectKey: string,
  initialLabels: Label[],
  attempt: Attempt,
  onChanged: OnChanged,
) {
  const [list, setList] = useServerCopy(initialLabels);
  return labelActions(projectKey, byName(list), setList, attempt, onChanged);
}

// The labels of every other project a view shows tasks from, by project key.
export function useOtherLabels(
  initial: Record<string, Label[]>,
  attempt: Attempt,
  onChanged: OnChanged,
) {
  const [lists, setLists] = useServerCopy(initial);
  return (projectKey: string) => {
    const setList: ListUpdate = (update) => {
      setLists((current) => ({
        ...current,
        [projectKey]: byName(update(current[projectKey] ?? [])),
      }));
    };
    return labelActions(projectKey, lists[projectKey] ?? [], setList, attempt, onChanged);
  };
}

export type LabelActions = ReturnType<typeof useLabels>;
