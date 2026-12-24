import { useState, type KeyboardEvent } from "react";
import { cn } from "../../../../lib/cn.js";
import { Button } from "../../Button.js";
import type { Sheet, SheetCell } from "./sheet.js";

const ROWS_AT_ONCE = 200;
const HEAD = "sticky border-r border-b border-border bg-panel-raised font-normal text-text-muted";

function keepArrows(event: KeyboardEvent) {
  // In a sheet they scroll, instead of going to another file.
  if (event.key.startsWith("Arrow")) {
    event.stopPropagation();
  }
}

// Text runs on over empty cells after it, until one that has something in it.
function cellLook({ text, bold, align }: SheetCell) {
  return cn(
    "h-7 border-r border-b border-border/60 px-2 whitespace-nowrap",
    text !== "" && "relative bg-bg",
    bold && "font-semibold",
    align === "center" && "text-center",
    align === "right" && "overflow-hidden text-right text-ellipsis tabular-nums",
  );
}

export function SheetTable({ sheet, label }: { sheet: Sheet; label: string }) {
  const [shown, setShown] = useState(ROWS_AT_ONCE);
  const { columns, rows, cut } = sheet;
  if (rows.length === 0) {
    return <p className="m-auto p-6 text-sm text-text-muted">This sheet is empty</p>;
  }
  const width = columns.reduce((sum, column) => sum + column.width, 48);
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      onKeyDown={keepArrows}
      className="min-h-0 flex-1 overflow-auto outline-none"
    >
      {/* Clipped rather than hidden, which would stop the letters from staying on top. */}
      <div style={{ width }} className="overflow-x-clip">
        <table className="w-full table-fixed border-separate border-spacing-0 text-sm">
          <colgroup>
            <col style={{ width: 48 }} />
            {columns.map((column) => (
              <col key={column.name} style={{ width: column.width }} />
            ))}
          </colgroup>
          <thead>
            <tr>
              <th aria-hidden className={cn(HEAD, "top-0 left-0 z-20 h-7")} />
              {columns.map(({ name }) => (
                <th
                  key={name}
                  scope="col"
                  className={cn(HEAD, "top-0 z-10 h-7 text-center text-xs")}
                >
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, shown).map(({ number, cells }) => (
              <tr key={number}>
                <th scope="row" className={cn(HEAD, "left-0 z-10 text-center text-xs")}>
                  {number}
                </th>
                {cells.map(
                  (cell, index) =>
                    cell && (
                      <td
                        key={columns[index]?.name}
                        colSpan={cell.colSpan}
                        rowSpan={cell.rowSpan}
                        title={cell.text || undefined}
                        className={cellLook(cell)}
                      >
                        {cell.text}
                      </td>
                    ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {shown < rows.length && (
        <div className="sticky left-0 p-3">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setShown(shown + ROWS_AT_ONCE * 5);
            }}
          >
            Show more rows
          </Button>
        </div>
      )}
      {shown >= rows.length && cut && (
        <p className="sticky left-0 p-3 text-sm text-text-muted">
          Only a part of this sheet shows here. Download the file to see all of it.
        </p>
      )}
    </div>
  );
}
