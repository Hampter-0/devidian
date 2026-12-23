import { InputRule } from "@tiptap/core";
import { TaskItem, TaskList } from "@tiptap/extension-list";

// Typing "- [ ] " starts a bulleted list at the dash, so the box has to turn that into a checklist.
const ChecklistItem = TaskItem.extend({
  addInputRules() {
    const inBullet = new InputRule({
      find: /^\[([ xX]?)\]\s$/,
      handler: ({ state, range, match, chain }) => {
        const { $from } = state.selection;
        if ($from.node(-1).type.name !== "listItem" || $from.index(-1) !== 0) {
          return null;
        }
        const checked = match[1]?.toLowerCase() === "x";
        chain().deleteRange(range).toggleTaskList().updateAttributes("taskItem", { checked }).run();
        return undefined;
      },
    });
    return [inBullet, ...(this.parent?.() ?? [])];
  },
});

export const CHECKLIST = [
  TaskList,
  ChecklistItem.configure({
    nested: true,
    a11y: { checkboxLabel: (item) => item.firstChild?.textContent ?? "" },
  }),
];
