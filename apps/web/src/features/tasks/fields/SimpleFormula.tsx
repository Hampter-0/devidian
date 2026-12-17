import { Select } from "../../../components/ui/Select.js";
import {
  expressionOf,
  OPERATORS,
  type FormulaInput,
  type SimpleFormula as Simple,
} from "./formula-inputs.js";

interface SimpleFormulaProps {
  formula: Simple;
  inputs: FormulaInput[];
  onChange: (formula: Simple, expression: string) => void;
}

const PICK = { value: "", label: "Select field" };

export function SimpleFormula({ formula, inputs, onChange }: SimpleFormulaProps) {
  const options = [PICK, ...inputs.map(({ ref, label }) => ({ value: ref, label }))];
  function change(changes: Partial<Simple>) {
    const next = { ...formula, ...changes };
    onChange(next, expressionOf(next));
  }
  return (
    <div className="grid grid-cols-[1fr_7rem_1fr] items-end gap-2">
      <Select
        label="First value"
        options={options}
        value={formula.left}
        onChange={(event) => {
          change({ left: event.target.value });
        }}
      />
      <Select
        label="Operator"
        options={OPERATORS}
        value={formula.op}
        onChange={(event) => {
          change({ op: event.target.value });
        }}
      />
      <Select
        label="Second value"
        options={options}
        value={formula.right}
        onChange={(event) => {
          change({ right: event.target.value });
        }}
      />
    </div>
  );
}
