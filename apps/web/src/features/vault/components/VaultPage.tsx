import type { OpenNote, Person, Vault, VaultLinks } from "@devidian/shared";
import { FilePlus2, PenTool, Waypoints } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { EmptyState } from "../../../components/ui/EmptyState.js";
import { VaultIcon } from "../../../components/ui/VaultIcon.js";
import { cn } from "../../../lib/cn.js";
import { useLiveReload } from "../../../lib/live/use-live-reload.js";
import { GraphPane } from "../graph/GraphPane.js";
import { canFill } from "../rights.js";
import { useTagFilter } from "../use-tag-filter.js";
import { useTreeDrag } from "../use-tree-drag.js";
import { useVault } from "../use-vault.js";
import { WHOLE_VAULT } from "../vault-route.js";
import { VaultContext } from "../vault-context.js";
import { DeleteItemDialog } from "./DeleteItemDialog.js";
import { ImportNotesDialog } from "./ImportNotesDialog.js";
import { OpenNotePane } from "./OpenNotePane.js";
import { FromTemplateDialog } from "./FromTemplateDialog.js";
import { RenameTagDialog } from "./RenameTagDialog.js";
import { ShareDialog } from "./ShareDialog.js";
import { TransferDialog } from "./TransferDialog.js";
import { VaultSettingsDialog } from "./VaultSettingsDialog.js";
import { VaultSidebar } from "./VaultSidebar.js";

interface VaultPageProps {
  base: string;
  vault: Vault;
  note: OpenNote | undefined;
  // The address names a note that isn't there.
  missing: boolean;
  people: Person[];
  // Shown instead of a note.
  graph: { around: string; links: VaultLinks } | undefined;
  onOpen: (id: string | undefined) => Promise<void>;
  onGraph: (around: string) => Promise<void>;
  className?: string;
}

function emptyTitle(missing: boolean) {
  if (missing) {
    return "This note isn't here any more";
  }
  return "No note open";
}

function emptyDescription(canAdd: boolean) {
  if (canAdd) {
    return "Pick a note on the left, or start a new one.";
  }
  return "Pick a note on the left.";
}

// The tree of notes with the open one next to it; phones show one of the two.
export function VaultPage(props: VaultPageProps) {
  const { base, vault, note, missing, people, graph, onOpen, onGraph, className } = props;
  const state = useVault({ base, vault, openId: note?.id, onOpen });
  const drag = useTreeDrag(vault, (item, folderId) => void state.move(item, folderId));
  const filter = useTagFilter();
  const open = (id: string) => {
    filter.showNote();
    return state.open(id);
  };
  const showGraph = (around: string) => {
    filter.showNote();
    return onGraph(around);
  };
  const canAdd = canFill(vault, null);
  useLiveReload("vaults");

  return (
    <VaultContext.Provider value={{ ...state, open, drag, filter, showGraph }}>
      <div data-fill-page className={cn("flex min-h-0 flex-1 border-border", className)}>
        <VaultSidebar
          className={cn("flex", (note ?? graph) && !filter.listFirst && "hidden md:flex")}
        />
        {note && (
          <OpenNotePane
            key={note.id}
            note={note}
            people={people}
            className={cn(filter.listFirst && "hidden md:flex")}
            onClose={() => void onOpen(undefined)}
          />
        )}
        {graph && (
          <GraphPane
            {...graph}
            className={cn(filter.listFirst && "hidden md:flex")}
            onClose={() => void onOpen(undefined)}
          />
        )}
        {!note && !graph && (
          <div className={cn("min-w-0 flex-1 pt-10", !missing && "hidden md:block")}>
            <EmptyState
              icon={<VaultIcon />}
              title={emptyTitle(missing)}
              description={emptyDescription(canAdd)}
              action={
                <div className="flex gap-2">
                  {canAdd && (
                    <>
                      <Button size="sm" onClick={() => void state.addNote(null)}>
                        <FilePlus2 />
                        New note
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => void state.addCanvas(null)}
                      >
                        <PenTool />
                        New canvas
                      </Button>
                    </>
                  )}
                  {vault.notes.length > 0 && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => void showGraph(WHOLE_VAULT)}
                    >
                      <Waypoints />
                      Open graph
                    </Button>
                  )}
                </div>
              }
            />
          </div>
        )}
      </div>
      {state.configuring && vault.settings && <VaultSettingsDialog settings={vault.settings} />}
      {state.picked && <FromTemplateDialog picked={state.picked} />}
      {state.importing && <ImportNotesDialog place={state.importing} />}
      {state.renamingTag && <RenameTagDialog tag={state.renamingTag} />}
      {state.sharing && <ShareDialog subject={state.sharing} />}
      {state.transferring && <TransferDialog item={state.transferring} />}
      {state.deleting && <DeleteItemDialog item={state.deleting} />}
    </VaultContext.Provider>
  );
}
