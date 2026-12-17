import { parseFormula, type Field, type FieldConfig } from "@devidian/shared";
import { CircleAlert } from "lucide-react";
import { useState } from "react";
import { Switch } from "../../../components/ui/Switch.js";
import { cn } from "../../../lib/cn.js";
import { AdvancedFormula } from "./AdvancedFormula.js";
import { formulaInputs, simpleOf } from "./formula-inputs.js";
import { NumberFormatSettings } from "./NumberFormatSettings.js";
import { SimpleFormula } from "./SimpleFormula.js";

interface FormulaSettingsProps {
  config: FieldConfig;
  // The project's fields, which a formula can use.
  fields: Field[];
  editing?: Field;
  onChange: (changes: Partial<FieldConfig>) => void;
}

function parses(expression: string) {
  try {
    parseFormula(expression);
    return true;
  } catch {
    return false;
  }
}

// Leaving the advanced editor starts the two-field builder afresh.
function builderFor(advanced: boolean) {
  if (advanced) {
    return undefined;
  }
  return simpleOf("");
}

const TAB = "cursor-pointer rounded-md px-2.5 py-1 text-sm";

export function FormulaSettings({ config, fields, editing, onChange }: FormulaSettingsProps) {
  const expression = config.expression ?? "";
  const [tab, setTab] = useState<"formula" | "format">("formula");
  const [simple, setSimple] = useState(() => simpleOf(expression));
  const inputs = formulaInputs(fields, editing);

  function tabButton(value: typeof tab, label: string) {
    return (
      <button
        type="button"
        aria-pressed={tab === value}
        className={cn(TAB, tab === value && "bg-obsidian-500/20 text-obsidian-300")}
        onClick={() => {
          setTab(value);
        }}
      >
        {label}
      </button>
    );
  }

  return (
    <fieldset className="space-y-3">
      <legend className="mb-2 text-sm font-medium">
        Formula <span className="text-danger">*</span>
      </legend>
      <div className="space-y-3 rounded-lg border border-border p-3">
        <div className="flex gap-1">
          {tabButton("formula", "Formula")}
          {tabButton("format", "Format")}
        </div>
        {tab === "format" && parses(expression) && (
          <NumberFormatSettings
            format={config.number}
            onChange={(number) => {
              onChange({ number });
            }}
          />
        )}
        {tab === "format" && !parses(expression) && (
          <p className="flex gap-2 text-sm text-warning">
            <CircleAlert className="size-4 shrink-0" />
            Check that the formula is complete to set its format.
          </p>
        )}
        {tab === "formula" && simple && (
          <SimpleFormula
            formula={simple}
            inputs={inputs}
            onChange={(next, text) => {
              setSimple(next);
              onChange({ expression: text });
            }}
          />
        )}
        {tab === "formula" && !simple && (
          <AdvancedFormula
            expression={expression}
            inputs={inputs}
            onChange={(text) => {
              onChange({ expression: text });
            }}
          />
        )}
        {tab === "formula" && (
          <label className="flex items-center gap-2 text-sm">
            <Switch
              checked={!simple}
              onCheckedChange={(advanced) => {
                setSimple(builderFor(advanced));
              }}
            />
            Advanced editor
          </label>
        )}
      </div>
    </fieldset>
  );
}
