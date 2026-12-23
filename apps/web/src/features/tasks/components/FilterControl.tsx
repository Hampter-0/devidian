import { TASK_PRIORITIES, type Label, type Person, type TaskSprint } from "@devidian/shared";
import {
  COMPLETION_CHOICES,
  DAY_CHOICES,
  DUE_CHOICES,
  SPRINT_CHOICES,
  START_CHOICES,
} from "../filter-choices.js";
import type { FilterField } from "../filter-fields.js";
import { PRIORITY_LABELS } from "../priority-labels.js";
import type { ProjectInfo } from "../task-list-context.js";
import { TASK_TYPE_LABELS } from "../task-types.js";
import type { ViewChanges, ViewSettings } from "../view-settings.js";
import { FieldFilterControl } from "../fields/FieldFilterControl.js";
import { FilterChoice, FilterList, personOptions } from "./FilterControls.js";
import { PriorityIcon } from "./PriorityIcon.js";

export interface FilterOptions {
  people: Person[];
  labels: Label[];
  projects: ProjectInfo[];
  sprints: TaskSprint[];
}

export interface FilterControlProps {
  field: FilterField;
  settings: ViewSettings;
  options: FilterOptions;
  onChange: (changes: ViewChanges) => void;
}

function swatch(color: string) {
  return <span className="size-3 rounded-[3px]" style={{ backgroundColor: color }} />;
}

// What a filter is set to: one choice or a list to tick.
export function FilterControl({ field, settings, options, onChange }: FilterControlProps) {
  const label = `${field.label} filter`;
  const shared = { label, onChange };
  if (field.custom) {
    return (
      <FieldFilterControl
        field={field.custom}
        settings={settings}
        people={options.people}
        onChange={onChange}
      />
    );
  }
  if (field.id === "completion") {
    const toChanges = (show: ViewSettings["show"]) => ({ show });
    return (
      <FilterChoice
        {...shared}
        choices={COMPLETION_CHOICES}
        value={settings.show}
        toChanges={toChanges}
      />
    );
  }
  if (field.id === "start") {
    return (
      <FilterChoice
        {...shared}
        choices={START_CHOICES}
        value={settings.start}
        toChanges={(start) => ({ start })}
      />
    );
  }
  if (field.id === "due") {
    return (
      <FilterChoice
        {...shared}
        choices={DUE_CHOICES}
        value={settings.due}
        toChanges={(due) => ({ due })}
      />
    );
  }
  if (field.id === "created") {
    return (
      <FilterChoice
        {...shared}
        choices={DAY_CHOICES}
        value={settings.created}
        toChanges={(created) => ({ created })}
      />
    );
  }
  if (field.id === "changed") {
    return (
      <FilterChoice
        {...shared}
        choices={DAY_CHOICES}
        value={settings.changed}
        toChanges={(changed) => ({ changed })}
      />
    );
  }
  if (field.id === "done") {
    const toChanges = (done: ViewSettings["done"]) => ({ show: "completed" as const, done });
    return (
      <FilterChoice {...shared} choices={DAY_CHOICES} value={settings.done} toChanges={toChanges} />
    );
  }
  if (field.id === "assignees") {
    const people = personOptions(options.people, "No assignee");
    return (
      <FilterList
        {...shared}
        options={people}
        picked={settings.assignees}
        toChanges={(assignees) => ({ assignees })}
      />
    );
  }
  if (field.id === "creators") {
    const people = personOptions(options.people, "Someone who left");
    return (
      <FilterList
        {...shared}
        options={people}
        picked={settings.creators}
        toChanges={(creators) => ({ creators })}
      />
    );
  }
  if (field.id === "priorities") {
    const priorities = [...TASK_PRIORITIES].reverse().map((priority) => ({
      value: priority,
      label: PRIORITY_LABELS[priority],
      icon: <PriorityIcon priority={priority} />,
    }));
    const toChanges = (picked: string[]) => ({
      priorities: TASK_PRIORITIES.filter((priority) => picked.includes(priority)),
    });
    return (
      <FilterList
        {...shared}
        options={priorities}
        picked={settings.priorities}
        toChanges={toChanges}
      />
    );
  }
  if (field.id === "types") {
    const types = TASK_TYPE_LABELS.map(([value, label]) => ({ value, label }));
    const toChanges = (picked: string[]) => ({
      types: TASK_TYPE_LABELS.map(([type]) => type).filter((type) => picked.includes(type)),
    });
    return <FilterList {...shared} options={types} picked={settings.types} toChanges={toChanges} />;
  }
  if (field.id === "sprint") {
    const sprints = options.sprints.map(({ id, name }) => ({ value: id, label: name }));
    return (
      <FilterChoice
        {...shared}
        choices={[...SPRINT_CHOICES, ...sprints]}
        value={settings.sprint}
        toChanges={(sprint) => ({ sprint })}
      />
    );
  }
  if (field.id === "labels") {
    const labels = options.labels.map((item) => ({
      value: item.id,
      label: item.name,
      icon: swatch(item.color),
    }));
    return (
      <FilterList
        {...shared}
        options={labels}
        picked={settings.labels}
        toChanges={(ids) => ({ labels: ids })}
      />
    );
  }
  const projects = options.projects.map((item) => ({
    value: item.key,
    label: item.name,
    icon: swatch(item.color),
  }));
  return (
    <FilterList
      {...shared}
      options={projects}
      picked={settings.projects}
      toChanges={(keys) => ({ projects: keys })}
    />
  );
}
