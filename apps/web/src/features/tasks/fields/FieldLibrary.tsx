import type { Field } from "@devidian/shared";
import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Input } from "../../../components/ui/Input.js";
import { listLibrary } from "./fields.api.js";
import { FieldTypeIcon } from "./field-types.js";

interface FieldLibraryProps {
  // Fields the project has already; they don't show.
  added: Field[];
  onPick: (field: Field) => void;
}

function useLibrary(query: string) {
  const [fields, setFields] = useState<Field[] | undefined>(undefined);
  useEffect(() => {
    let current = true;
    const timer = setTimeout(() => {
      void listLibrary(query)
        .then((found) => {
          if (current) {
            setFields(found);
          }
        })
        .catch(() => {
          if (current) {
            setFields([]);
          }
        });
    }, 150);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [query]);
  return fields;
}

export function FieldLibrary({ added, onPick }: FieldLibraryProps) {
  const [query, setQuery] = useState("");
  const found = useLibrary(query);
  const fields = (found ?? []).filter((field) => !added.some(({ id }) => id === field.id));
  return (
    <div className="flex min-h-64 flex-col gap-3">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-muted" />
        <Input
          aria-label="Search the field library"
          autoFocus
          value={query}
          placeholder="Search fields in your workspace"
          className="pl-9"
          onChange={(event) => {
            setQuery(event.target.value);
          }}
        />
      </div>
      {found && fields.length === 0 && (
        <p className="py-6 text-center text-sm text-text-muted">
          No fields to add. Tick “Add to the workspace field library” when you create one.
        </p>
      )}
      <ul aria-label="Library fields" className="-mx-2 flex flex-col">
        {fields.map((field) => (
          <li key={field.id}>
            <LibraryField
              field={field}
              onPick={() => {
                onPick(field);
              }}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

function LibraryField({ field, onPick }: { field: Field; onPick: () => void }) {
  const shown = field.options.slice(0, 2);
  const more = field.options.length - shown.length;
  return (
    <button
      type="button"
      onClick={onPick}
      className="flex w-full cursor-pointer gap-3 rounded-lg px-2 py-2.5 text-left hover:bg-panel-raised"
    >
      <FieldTypeIcon type={field.type} className="mt-0.5 size-4 shrink-0 text-text-muted" />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{field.name}</span>
        {shown.length > 0 && (
          <span className="flex items-center gap-2 text-xs text-text-muted">
            {shown.map((option) => (
              <span key={option.id} className="flex items-center gap-1">
                <span className="size-2 rounded-full" style={{ backgroundColor: option.color }} />
                {option.name}
              </span>
            ))}
            {more > 0 && <span>+{more}</span>}
          </span>
        )}
        {field.description && (
          <span className="block truncate text-xs text-text-muted">{field.description}</span>
        )}
      </span>
    </button>
  );
}
