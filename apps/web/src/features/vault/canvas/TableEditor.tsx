import { TableDialog } from "./TableDialog.js";
import type { DrawingState } from "./use-drawing.js";

interface TableEditorProps {
  state: DrawingState;
  // What is being changed, which may be something else than a table.
  id: string | undefined;
  onClose: (id: undefined) => void;
}

export function TableEditor({ state, id, onClose }: TableEditorProps) {
  const table = state.drawing.nodes.find((node) => node.id === id)?.data.item;
  if (table?.kind !== "table") {
    return null;
  }
  return (
    <TableDialog
      name={table.text}
      columns={table.columns}
      onClose={() => {
        onClose(undefined);
      }}
      onSave={(text, columns) => {
        onClose(undefined);
        state.changeNodes([table.id], (before) => {
          if (before.kind !== "table") {
            return before;
          }
          return { ...before, text, columns };
        });
        state.keepSides(
          table.id,
          columns.map((column) => column.id),
        );
      }}
    />
  );
}
