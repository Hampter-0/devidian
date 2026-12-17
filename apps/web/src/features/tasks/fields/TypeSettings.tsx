import type { Field, FieldConfig } from "@devidian/shared";
import { CircleAlert } from "lucide-react";
import { Input } from "../../../components/ui/Input.js";
import { Label } from "../../../components/ui/Label.js";
import { Select } from "../../../components/ui/Select.js";
import type { FieldDraft, OptionDraft } from "./field-draft.js";
import { FormulaSettings } from "./FormulaSettings.js";
import { lookupTargets } from "./lookup-targets.js";
import { NumberFormatSettings } from "./NumberFormatSettings.js";
import { OptionsEditor } from "./OptionsEditor.js";

interface TypeSettingsProps {
  draft: FieldDraft;
  fields: Field[];
  editing?: Field;
  onConfig: (changes: Partial<FieldConfig>) => void;
  onOptions: (options: OptionDraft[]) => void;
}

const SOURCES = [
  { value: "tasks", label: "Tasks" },
  { value: "projects", label: "Projects" },
  { value: "teams", label: "Teams" },
];

const TIMER_FORMATS = [
  { value: "hm", label: "00h 00m" },
  { value: "hms", label: "00:00:00" },
];

// What a field of the draft's type needs set up besides its name.
export function TypeSettings({ draft, fields, editing, onConfig, onOptions }: TypeSettingsProps) {
  const { type, config } = draft;
  if (type === "single_select" || type === "multi_select") {
    return <OptionsEditor options={draft.options} onChange={onOptions} />;
  }
  if (type === "number") {
    return (
      <NumberFormatSettings
        format={config.number}
        onChange={(number) => {
          onConfig({ number });
        }}
      />
    );
  }
  if (type === "formula") {
    return (
      <FormulaSettings config={config} fields={fields} editing={editing} onChange={onConfig} />
    );
  }
  if (type === "reference") {
    return (
      <Select
        label="Source"
        options={SOURCES}
        value={config.source ?? "tasks"}
        disabled={editing !== undefined}
        onChange={(event) => {
          onConfig({ source: event.target.value as FieldConfig["source"] });
        }}
      />
    );
  }
  if (type === "lookup") {
    return <LookupSettings config={config} fields={fields} onConfig={onConfig} />;
  }
  if (type === "id") {
    return <IdSettings prefix={config.prefix ?? ""} onConfig={onConfig} />;
  }
  if (type === "timer") {
    return (
      <Select
        label="Format"
        options={TIMER_FORMATS}
        value={config.timerFormat ?? "hm"}
        onChange={(event) => {
          onConfig({ timerFormat: event.target.value as FieldConfig["timerFormat"] });
        }}
      />
    );
  }
  return null;
}

interface LookupSettingsProps {
  config: FieldConfig;
  fields: Field[];
  onConfig: (changes: Partial<FieldConfig>) => void;
}

function LookupSettings({ config, fields, onConfig }: LookupSettingsProps) {
  const references = fields.filter((field) => field.type === "reference");
  if (references.length === 0) {
    return (
      <p className="flex gap-2 text-sm text-danger">
        <CircleAlert className="size-4 shrink-0" />
        There are no reference fields to use yet; create one first.
      </p>
    );
  }
  const reference = references.find((field) => field.id === config.referenceFieldId);
  const options = [{ value: "", label: "Select field" }].concat(
    references.map((field) => ({ value: field.id, label: field.name })),
  );
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Select
        label="Reference field"
        options={options}
        value={config.referenceFieldId ?? ""}
        onChange={(event) => {
          const referenceFieldId = event.target.value;
          if (referenceFieldId) {
            onConfig({ referenceFieldId, target: "title" });
          }
        }}
      />
      <Select
        label="Show"
        options={lookupTargets(reference, fields)}
        value={config.target ?? "title"}
        onChange={(event) => {
          onConfig({ target: event.target.value });
        }}
      />
    </div>
  );
}

function IdSettings({
  prefix,
  onConfig,
}: {
  prefix: string;
  onConfig: TypeSettingsProps["onConfig"];
}) {
  let preview = "—";
  if (prefix) {
    preview = `${prefix.toUpperCase()}-1`;
  }
  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <Label htmlFor="field-prefix">
          Prefix <span className="text-danger">*</span>
        </Label>
        <Input
          id="field-prefix"
          value={prefix}
          maxLength={10}
          placeholder="MRKT, ENG, IT"
          className="max-w-48"
          onChange={(event) => {
            onConfig({ prefix: event.target.value.replace(/[^A-Za-z0-9]/g, "").toUpperCase() });
          }}
        />
      </div>
      <p className="text-sm text-text-muted">
        Preview: <span className="text-text">{preview}</span>
      </p>
    </div>
  );
}
