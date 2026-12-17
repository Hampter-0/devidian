import { CURRENCIES, numberFormatSchema, type NumberFormat } from "@devidian/shared";
import { Input } from "../../../components/ui/Input.js";
import { Label } from "../../../components/ui/Label.js";
import { Select } from "../../../components/ui/Select.js";
import { formatNumber } from "./field-format.js";

const FORMATS = [
  { value: "number", label: "Number (1,000.0)" },
  { value: "percent", label: "Percent (100%)" },
  { value: "currency", label: "Currency (€100)" },
  { value: "custom", label: "Custom label (1,000 lbs)" },
  { value: "none", label: "None (1000)" },
];

const DECIMALS = [0, 1, 2, 3, 4].map((value) => ({ value: String(value), label: String(value) }));

interface NumberFormatSettingsProps {
  format: NumberFormat | undefined;
  onChange: (format: NumberFormat) => void;
}

export function NumberFormatSettings({ format, onChange }: NumberFormatSettingsProps) {
  const current = format ?? numberFormatSchema.parse({});
  function change(changes: Partial<NumberFormat>) {
    onChange({ ...current, ...changes });
  }
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Select
          label="Format"
          options={FORMATS}
          value={current.format}
          onChange={(event) => {
            change({ format: event.target.value as NumberFormat["format"] });
          }}
        />
        <Select
          label="Decimal places"
          options={DECIMALS}
          value={String(current.decimals)}
          onChange={(event) => {
            change({ decimals: Number(event.target.value) });
          }}
        />
      </div>
      {current.format === "currency" && (
        <Select
          label="Currency"
          options={CURRENCIES.map((currency) => ({ value: currency, label: currency }))}
          value={current.currency}
          onChange={(event) => {
            change({ currency: event.target.value as NumberFormat["currency"] });
          }}
        />
      )}
      {current.format === "custom" && <CustomLabel format={current} onChange={change} />}
      <p className="text-sm text-text-muted">
        Preview: <span className="text-text">{formatNumber(1000, current)}</span>
      </p>
    </div>
  );
}

interface CustomLabelProps {
  format: NumberFormat;
  onChange: (changes: Partial<NumberFormat>) => void;
}

function CustomLabel({ format, onChange }: CustomLabelProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-2">
        <Label htmlFor="field-unit">Label</Label>
        <Input
          id="field-unit"
          value={format.label}
          maxLength={12}
          placeholder="lbs, ft, gal…"
          onChange={(event) => {
            onChange({ label: event.target.value });
          }}
        />
      </div>
      <Select
        label="Position"
        options={[
          { value: "right", label: "Right" },
          { value: "left", label: "Left" },
        ]}
        value={format.labelPosition}
        onChange={(event) => {
          onChange({ labelPosition: event.target.value as NumberFormat["labelPosition"] });
        }}
      />
    </div>
  );
}
