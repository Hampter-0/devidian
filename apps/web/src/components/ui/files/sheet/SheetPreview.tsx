import { fileType } from "@devidian/shared";
import { useMemo, useState } from "react";
import { cn } from "../../../../lib/cn.js";
import { NoPreview } from "../NoPreview.js";
import { openCsv } from "./csv.js";
import { SheetTable } from "./SheetTable.js";
import { openXlsx } from "./xlsx.js";

interface SheetPreviewProps {
  id: string;
  name: string;
  bytes: Uint8Array;
}

function open(name: string, bytes: Uint8Array) {
  if (fileType(name).mimeType === "text/plain") {
    return openCsv(bytes);
  }
  return openXlsx(bytes);
}

function attempt<T>(action: () => T) {
  try {
    return action();
  } catch {
    return undefined;
  }
}

// A spreadsheet to look at, with a tab for each of its sheets.
export function SheetPreview({ id, name, bytes }: SheetPreviewProps) {
  const [active, setActive] = useState(0);
  const workbook = useMemo(() => attempt(() => open(name, bytes)), [name, bytes]);
  const sheet = useMemo(() => attempt(() => workbook?.read(active)), [workbook, active]);
  if (!workbook || !sheet) {
    return <NoPreview id={id} name={name} reason="This file could not be opened" />;
  }
  return (
    <div className="flex size-full min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-bg">
      <SheetTable key={active} sheet={sheet} label={workbook.names[active] ?? name} />
      {workbook.names.length > 1 && (
        <div
          role="group"
          aria-label="Sheets"
          className="flex shrink-0 gap-1 overflow-x-auto border-t border-border bg-panel p-1"
        >
          {workbook.names.map((title, index) => (
            <button
              key={title}
              type="button"
              aria-pressed={index === active}
              onClick={() => {
                setActive(index);
              }}
              className={cn(
                "shrink-0 cursor-pointer rounded-md px-3 py-1.5 text-sm whitespace-nowrap text-text-muted hover:text-text",
                index === active && "bg-panel-raised font-medium text-text",
              )}
            >
              {title}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
