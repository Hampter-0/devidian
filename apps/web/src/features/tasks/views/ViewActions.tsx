import type { SavedView } from "@devidian/shared";
import { Ellipsis, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { showToast } from "../../../components/ui/toasts.js";
import { DeleteViewDialog } from "./DeleteViewDialog.js";
import { savedLook, sameLook, type ShownView } from "./shown-view.js";
import { ViewDialog, type ViewDetails } from "./ViewDialog.js";
import { createView, deleteView, updateView } from "./views.api.js";

interface ViewActionsProps {
  // The saved view that is open, if it is one.
  view?: SavedView;
  shown: ShownView;
  // Opens a view as it was saved; without an id the one of all tasks.
  onGoTo: (id?: string) => Promise<void>;
}

export function ViewActions({ view, shown, onGoTo }: ViewActionsProps) {
  const [dialog, setDialog] = useState<"new" | "edit" | "delete">();
  const changed = !sameLook(shown, savedLook(view));

  async function saveNew(details: ViewDetails) {
    const made = await createView({ ...details, ...shown });
    await onGoTo(made.id);
  }

  async function saveChanges(id: string) {
    try {
      await updateView(id, shown);
    } catch {
      showToast("Could not save the view. Try again.");
      return;
    }
    await onGoTo(id);
    showToast("View saved");
  }

  function close() {
    setDialog(undefined);
  }

  return (
    <>
      {view && changed && (
        <Button variant="ghost" size="sm" onClick={() => void onGoTo(view.id)}>
          Reset
        </Button>
      )}
      {view?.canManage && changed && (
        <Button size="sm" onClick={() => void saveChanges(view.id)}>
          Save changes
        </Button>
      )}
      <Button
        variant="secondary"
        size="sm"
        onClick={() => {
          setDialog("new");
        }}
      >
        Save as new view
      </Button>
      {view?.canManage && (
        <DropdownMenu
          align="end"
          trigger={
            <Button variant="ghost" size="icon" aria-label={`Actions for ${view.name}`}>
              <Ellipsis />
            </Button>
          }
          items={[
            {
              label: "Rename or share",
              icon: <Pencil />,
              onSelect: () => {
                setDialog("edit");
              },
            },
            {
              label: "Delete view",
              icon: <Trash2 />,
              danger: true,
              onSelect: () => {
                setDialog("delete");
              },
            },
          ]}
        />
      )}
      {dialog === "new" && <ViewDialog onSave={saveNew} onClose={close} />}
      {view && dialog === "edit" && (
        <ViewDialog
          view={view}
          onSave={async (details) => {
            await updateView(view.id, details);
            await onGoTo(view.id);
          }}
          onClose={close}
        />
      )}
      {view && dialog === "delete" && (
        <DeleteViewDialog
          view={view}
          onDelete={async () => {
            await deleteView(view.id);
            await onGoTo();
          }}
          onClose={close}
        />
      )}
    </>
  );
}
