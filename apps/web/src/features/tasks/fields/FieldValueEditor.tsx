import { taskRef, type Field, type FieldValue, type Task } from "@devidian/shared";
import { useTaskListContext } from "../task-list-context.js";
import { DateValue } from "./DateValue.js";
import { fieldText, isTimer } from "./field-format.js";
import { InlineValue } from "./InlineValue.js";
import { MultiSelectValue } from "./MultiSelectValue.js";
import { PeopleValue } from "./PeopleValue.js";
import { ReferenceValue } from "./ReferenceValue.js";
import { SelectValue } from "./SelectValue.js";
import { TimerValue } from "./TimerValue.js";

interface FieldValueEditorProps {
  task: Task;
  field: Field;
}

function textOf(value: FieldValue | undefined) {
  if (typeof value === "string") {
    return value;
  }
  return undefined;
}

function listOf(value: FieldValue | undefined) {
  if (Array.isArray(value)) {
    return value;
  }
  return [];
}

function numberInput(value: FieldValue | undefined) {
  if (typeof value === "number") {
    return String(value);
  }
  return "";
}

function timerOf(value: FieldValue | undefined) {
  if (isTimer(value)) {
    return value;
  }
  return undefined;
}

function emptyAsNull(text: string) {
  if (text === "") {
    return null;
  }
  return text;
}

function parsedNumber(text: string) {
  const number = Number(text.replace(/,/g, "").trim());
  if (text.trim() === "" || !Number.isFinite(number)) {
    return null;
  }
  return number;
}

// The value of one custom field on a task, to show and change in place.
export function FieldValueEditor({ task, field }: FieldValueEditorProps) {
  const { actions, peopleFor, labelsOf } = useTaskListContext();
  const value = task.fields[field.id];
  const label = `${field.name} of ${taskRef(task.projectKey, task.number)}`;
  function save(next: FieldValue) {
    void actions.setField(task, field.id, next);
  }
  const shared = { field, label };
  if (field.type === "single_select") {
    return <SelectValue {...shared} value={textOf(value)} onChange={save} />;
  }
  if (field.type === "multi_select") {
    return <MultiSelectValue {...shared} value={listOf(value)} onChange={save} />;
  }
  if (field.type === "people") {
    const people = peopleFor(task.projectKey);
    return <PeopleValue people={people} label={label} value={listOf(value)} onChange={save} />;
  }
  if (field.type === "date") {
    return <DateValue label={label} value={textOf(value)} onChange={save} />;
  }
  if (field.type === "reference") {
    const labels = labelsOf(task);
    return <ReferenceValue {...shared} labels={labels} value={listOf(value)} onChange={save} />;
  }
  if (field.type === "timer") {
    return <TimerValue {...shared} value={timerOf(value)} onChange={save} />;
  }
  if (field.type === "text") {
    const text = textOf(value) ?? "";
    return (
      <InlineValue
        label={label}
        shown={text}
        initial={text}
        onSave={(next) => {
          save(emptyAsNull(next.trim()));
        }}
      />
    );
  }
  if (field.type === "number") {
    return (
      <InlineValue
        numeric
        label={label}
        shown={fieldText(field, value, {})}
        initial={numberInput(value)}
        onSave={(next) => {
          save(parsedNumber(next));
        }}
      />
    );
  }
  return (
    <span aria-label={label} className="block truncate px-1.5 text-sm text-text-muted">
      {fieldText(field, value, labelsOf(task))}
    </span>
  );
}
