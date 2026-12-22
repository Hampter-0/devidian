import type { Field } from "@devidian/shared";
import { ArrowUpDown } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { DropdownMenu, type DropdownMenuItem } from "../../../components/ui/DropdownMenu.js";
import { FieldTypeIcon } from "../fields/field-types.js";
import {
  fieldIdOfKey,
  type SortChoice,
  type SortKey,
  type ViewChanges,
  type ViewSettings,
} from "../view-settings.js";

const SORT_LABELS: Record<SortKey, string> = {
  start: "Start date",
  due: "Due date",
  created: "Created on",
  creator: "Created by",
  changed: "Last changed",
  completed: "Completed on",
  priority: "Priority",
  name: "Alphabetical",
  likes: "Likes",
  project: "Project",
};

interface SortMenuProps {
  settings: ViewSettings;
  myTasks: boolean;
  // The view's custom fields, which it can sort on too.
  fields: Field[];
  onChange: (changes: ViewChanges) => void;
}

function buttonLabel(sort: SortChoice | undefined, fields: Field[]) {
  if (!sort) {
    return "Sort";
  }
  const fieldId = fieldIdOfKey(sort);
  if (fieldId) {
    return `Sorted: ${fields.find((field) => field.id === fieldId)?.name ?? "Field"}`;
  }
  return `Sorted: ${SORT_LABELS[sort as SortKey]}`;
}

// Sorting keeps the sections; "None" goes back to the order tasks were dragged into.
export function SortMenu({ settings, myTasks, fields, onChange }: SortMenuProps) {
  const keys = (Object.keys(SORT_LABELS) as SortKey[]).filter(
    (key) => myTasks || key !== "project",
  );
  const items: DropdownMenuItem[] = [
    {
      label: "None",
      checked: !settings.sort,
      onSelect: () => {
        onChange({ sort: undefined, desc: undefined });
      },
    },
    ...keys.map((key) => ({
      label: SORT_LABELS[key],
      checked: settings.sort === key,
      onSelect: () => {
        onChange({ sort: key });
      },
    })),
    ...fields.map((field) => ({
      label: field.name,
      icon: <FieldTypeIcon type={field.type} />,
      checked: settings.sort === `field:${field.id}`,
      onSelect: () => {
        onChange({ sort: `field:${field.id}` });
      },
    })),
  ];
  if (settings.sort) {
    items.push({
      label: "Direction",
      items: [
        {
          label: "Ascending",
          checked: !settings.desc,
          onSelect: () => {
            onChange({ desc: undefined });
          },
        },
        {
          label: "Descending",
          checked: settings.desc === true,
          onSelect: () => {
            onChange({ desc: true });
          },
        },
      ],
    });
  }
  return (
    <DropdownMenu
      align="end"
      trigger={
        <Button variant="ghost" size="sm">
          <ArrowUpDown />
          {buttonLabel(settings.sort, fields)}
        </Button>
      }
      items={items}
    />
  );
}
