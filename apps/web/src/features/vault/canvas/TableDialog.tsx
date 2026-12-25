import { CANVAS_COLUMNS_MAX, type CanvasColumn } from "@devidian/shared";
import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import { useState, type SubmitEvent } from "react";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { Input } from "../../../components/ui/Input.js";
import { Label } from "../../../components/ui/Label.js";
import { CanvasButton } from "./CanvasButton.js";

interface TableDialogProps {
  name: string;
  columns: CanvasColumn[];
  onSave: (name: string, columns: CanvasColumn[]) => void;
  onClose: () => void;
}

const KEYS: Record<CanvasColumn["key"], string> = {
  none: "–",
  primary: "Primary",
  foreign: "Foreign",
  unique: "Unique",
};
const TYPES = [
  "bigint",
  "boolean",
  "date",
  "integer",
  "jsonb",
  "numeric",
  "text",
  "timestamp",
  "uuid",
  "varchar(255)",
];

function emptyColumn(): CanvasColumn {
  return { id: crypto.randomUUID(), text: "", type: "text", key: "none" };
}

export function TableDialog({ name, columns, onSave, onClose }: TableDialogProps) {
  const [title, setTitle] = useState(name);
  const [rows, setRows] = useState(columns);

  function change(id: string, changes: Partial<CanvasColumn>) {
    setRows(
      rows.map((row) => {
        if (row.id !== id) {
          return row;
        }
        return { ...row, ...changes };
      }),
    );
  }

  function move(index: number, to: number) {
    const next = [...rows];
    next.splice(to, 0, ...next.splice(index, 1));
    setRows(next);
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    onSave(
      title.trim(),
      rows.filter(({ text }) => text.trim() !== ""),
    );
  }

  return (
    <Dialog open title="Edit table" onOpenChange={onClose} className="max-w-2xl">
      <form className="space-y-4" onSubmit={handleSubmit}>
        <div className="space-y-2">
          <Label htmlFor="table-name">Name</Label>
          <Input
            id="table-name"
            value={title}
            maxLength={200}
            onChange={(event) => {
              setTitle(event.target.value);
            }}
          />
        </div>
        <datalist id="column-types">
          {TYPES.map((type) => (
            <option key={type} value={type} />
          ))}
        </datalist>
        <ul aria-label="Columns" className="space-y-2">
          {rows.map((row, index) => {
            const label = `column ${String(index + 1)}`;
            return (
              <li key={row.id} className="flex flex-wrap items-center gap-1.5 sm:flex-nowrap">
                <Input
                  aria-label={`Name of ${label}`}
                  placeholder="Name"
                  value={row.text}
                  maxLength={200}
                  autoFocus={row.text === ""}
                  className="h-9 min-w-32 flex-1"
                  onChange={(event) => {
                    change(row.id, { text: event.target.value });
                  }}
                />
                <Input
                  aria-label={`Type of ${label}`}
                  placeholder="Type"
                  list="column-types"
                  value={row.type}
                  maxLength={200}
                  className="h-9 w-32 font-mono text-xs"
                  onChange={(event) => {
                    change(row.id, { type: event.target.value });
                  }}
                />
                <select
                  aria-label={`Key of ${label}`}
                  value={row.key}
                  className="h-9 cursor-pointer rounded-lg border border-border bg-panel-raised px-2 text-sm"
                  onChange={(event) => {
                    change(row.id, { key: event.target.value as CanvasColumn["key"] });
                  }}
                >
                  {Object.entries(KEYS).map(([key, words]) => (
                    <option key={key} value={key}>
                      {words}
                    </option>
                  ))}
                </select>
                <CanvasButton
                  type="button"
                  label={`Move ${label} up`}
                  disabled={index === 0}
                  onClick={() => {
                    move(index, index - 1);
                  }}
                >
                  <ArrowUp />
                </CanvasButton>
                <CanvasButton
                  type="button"
                  label={`Move ${label} down`}
                  disabled={index === rows.length - 1}
                  onClick={() => {
                    move(index, index + 1);
                  }}
                >
                  <ArrowDown />
                </CanvasButton>
                <CanvasButton
                  type="button"
                  label={`Remove ${label}`}
                  onClick={() => {
                    setRows(rows.filter(({ id }) => id !== row.id));
                  }}
                >
                  <X />
                </CanvasButton>
              </li>
            );
          })}
        </ul>
        <div className="flex justify-between gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={rows.length >= CANVAS_COLUMNS_MAX}
            onClick={() => {
              setRows([...rows, emptyColumn()]);
            }}
          >
            <Plus />
            Add column
          </Button>
          <Button type="submit">Save table</Button>
        </div>
      </form>
    </Dialog>
  );
}
