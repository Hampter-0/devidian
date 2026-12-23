import { REMINDER_AMOUNT_MAX, type ReminderMoment } from "@devidian/shared";
import { useState } from "react";
import { cn } from "../../lib/cn.js";
import { reminderLabel } from "../../lib/reminder-label.js";
import { Button } from "./Button.js";

export type NewMoment = Pick<ReminderMoment, "amount" | "unit" | "after">;

interface ReminderMomentFormProps {
  isTaken: (moment: NewMoment) => boolean;
  onAdd: (moment: NewMoment) => void;
  onCancel: () => void;
}

const FIELD =
  "h-9 rounded-md border border-border bg-panel-raised px-2 text-sm text-text focus-visible:border-obsidian-500 focus-visible:ring-3 focus-visible:ring-obsidian-500/20 focus-visible:outline-none";

const UNITS = ["hours", "days", "weeks"] as const;

export function ReminderMomentForm({ isTaken, onAdd, onCancel }: ReminderMomentFormProps) {
  const [amount, setAmount] = useState("2");
  const [unit, setUnit] = useState<ReminderMoment["unit"]>("days");
  const [after, setAfter] = useState(false);
  const moment = { amount: Number(amount), unit, after };
  const valid = /^\d+$/.test(amount) && moment.amount >= 1 && moment.amount <= REMINDER_AMOUNT_MAX;

  return (
    <div role="group" aria-label="Custom reminder" className="space-y-2 py-2">
      <div className="flex flex-wrap items-center gap-2">
        <input
          autoFocus
          aria-label="How many"
          inputMode="numeric"
          value={amount}
          onChange={(event) => {
            setAmount(event.target.value.trim());
          }}
          className={cn(FIELD, "w-14")}
        />
        <select
          aria-label="Unit"
          value={unit}
          onChange={(event) => {
            setUnit(UNITS.find((name) => name === event.target.value) ?? "days");
          }}
          className={cn(FIELD, "cursor-pointer")}
        >
          {UNITS.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        <select
          aria-label="Before or after"
          value={String(after)}
          onChange={(event) => {
            setAfter(event.target.value === "true");
          }}
          className={cn(FIELD, "cursor-pointer")}
        >
          <option value="false">before</option>
          <option value="true">overdue</option>
        </select>
      </div>
      {unit === "hours" && (
        <p className="text-xs text-text-muted">Only for tasks that have a time.</p>
      )}
      {valid && isTaken(moment) && (
        <p className="text-xs text-danger">{reminderLabel(moment)} is in the list already.</p>
      )}
      <div className="flex gap-2">
        <Button
          size="sm"
          disabled={!valid || isTaken(moment)}
          onClick={() => {
            onAdd(moment);
          }}
        >
          Add
        </Button>
        <Button variant="ghost" size="sm" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
