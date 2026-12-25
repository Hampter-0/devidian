import type { Field, FieldType } from "@devidian/shared";
import { Rows3 } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { FieldTypeIcon } from "../fields/field-types.js";
import {
  fieldIdOfKey,
  type GroupChoice,
  type GroupKey,
  type ViewChanges,
  type ViewSettings,
} from "../view-settings.js";

// Fields whose values make sensible groups; numbers and timers would give one group per task.
const GROUPABLE: FieldType[] = ["single_select", "multi_select", "people", "date", "reference"];

const GROUP_LABELS: Record<GroupKey, string> = {
  due: "Due date",
  assignee: "Assignee",
  priority: "Priority",
  creator: "Created by",
  project: "Project",
};

interface GroupMenuProps {
  settings: ViewSettings;
  myTasks: boolean;
  // Tasks of every project, which have no sections in common.
  across: boolean;
  fields: Field[];
  onChange: (changes: ViewChanges) => void;
}

function buttonLabel(group: GroupChoice | undefined, fields: Field[]) {
  if (!group) {
    return "Group";
  }
  const fieldId = fieldIdOfKey(group);
  if (fieldId) {
    return `Grouped: ${fields.find((field) => field.id === fieldId)?.name ?? "Field"}`;
  }
  return `Grouped: ${GROUP_LABELS[group as GroupKey]}`;
}

// Sections by default; any other grouping is only a way of looking, nothing moves.
export function GroupMenu({ settings, myTasks, across, fields, onChange }: GroupMenuProps) {
  const keys = (Object.keys(GROUP_LABELS) as GroupKey[]).filter(
    (key) => myTasks || key !== "project",
  );
  const sections = {
    label: "Sections",
    checked: !settings.group,
    onSelect: () => {
      onChange({ group: undefined });
    },
  };
  const groupable = fields.filter((field) => GROUPABLE.includes(field.type));
  return (
    <DropdownMenu
      align="end"
      trigger={
        <Button variant="ghost" size="sm">
          <Rows3 />
          {buttonLabel(settings.group, fields)}
        </Button>
      }
      items={[
        ...[sections].filter(() => !across),
        ...keys.map((key) => ({
          label: GROUP_LABELS[key],
          checked: settings.group === key,
          onSelect: () => {
            onChange({ group: key });
          },
        })),
        ...groupable.map((field) => ({
          label: field.name,
          icon: <FieldTypeIcon type={field.type} />,
          checked: settings.group === `field:${field.id}`,
          onSelect: () => {
            onChange({ group: `field:${field.id}` as const });
          },
        })),
      ]}
    />
  );
}
