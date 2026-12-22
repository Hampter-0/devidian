import type { Section } from "@devidian/shared";
import { Copy, EyeOff, ListTree, Pencil, Rows3, Trash2, UnfoldVertical } from "lucide-react";
import type { DropdownMenuItem } from "../../../components/ui/DropdownMenu.js";
import type { TaskListContextValue } from "../task-list-context.js";

export interface SectionPlace {
  // Empty for the tasks without a section, which can't be renamed or removed.
  section: Section | null;
  index: number;
  board: boolean;
}

function sideLabels(board: boolean) {
  if (board) {
    return ["Add section to the left", "Add section to the right"] as const;
  }
  return ["Add section above", "Add section below"] as const;
}

function addItem({ section, index, board }: SectionPlace, context: TaskListContextValue) {
  const { sections } = context;
  const [before, after] = sideLabels(board);
  const icon = <Rows3 />;
  const addAfter = { label: after, onSelect: () => void sections.add(index + 1) };
  if (!section) {
    return { ...addAfter, icon };
  }
  const addBefore = { label: before, onSelect: () => void sections.add(index) };
  return { label: "Add section", icon, items: [addBefore, addAfter] };
}

function subtaskItem({ subtasks, subtaskRows }: TaskListContextValue): DropdownMenuItem {
  const parents = [...subtasks.keys()];
  return {
    label: "Expand or collapse subtasks",
    icon: <ListTree />,
    separated: true,
    items: [
      {
        label: "Expand all subtasks",
        onSelect: () => {
          subtaskRows.setAll(parents, true);
        },
      },
      {
        label: "Collapse all subtasks",
        onSelect: () => {
          subtaskRows.setAll(parents, false);
        },
      },
    ],
  };
}

function hideLabel(hideEmpty: boolean) {
  if (hideEmpty) {
    return "Show empty sections";
  }
  return "Hide empty sections";
}

// What the "…" of a section or board column offers.
export function sectionMenu(place: SectionPlace, context: TaskListContextValue) {
  const { section, index, board } = place;
  const { sections, folding, myTasks, duplicateSection } = context;
  const items: DropdownMenuItem[] = [addItem(place, context)];
  if (section) {
    items.unshift({
      label: "Rename section",
      icon: <Pencil />,
      onSelect: () => {
        sections.startRename(section);
      },
    });
  }
  if (section && !myTasks) {
    items.push({
      label: "Duplicate section",
      icon: <Copy />,
      onSelect: () => {
        duplicateSection(section, index);
      },
    });
  }
  if (!board) {
    items.push(subtaskItem(context));
  }
  items.push(
    {
      label: "Expand or collapse sections",
      icon: <UnfoldVertical />,
      separated: board,
      items: [
        { label: "Expand all", onSelect: folding.openAll },
        { label: "Collapse all", onSelect: folding.foldAll },
      ],
    },
    {
      label: hideLabel(folding.hideEmpty),
      icon: <EyeOff />,
      onSelect: () => {
        folding.setHideEmpty(!folding.hideEmpty);
      },
    },
  );
  if (section) {
    items.push({
      label: "Delete section",
      icon: <Trash2 />,
      danger: true,
      separated: true,
      onSelect: () => void sections.remove(section),
    });
  }
  return items;
}
