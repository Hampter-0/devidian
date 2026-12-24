import type { OpenNote, Person, Vault } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { FilePlus2 } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { EmptyState } from "../../../components/ui/EmptyState.js";
import { VaultIcon } from "../../../components/ui/VaultIcon.js";
import { cn } from "../../../lib/cn.js";
import { canFill } from "../rights.js";
import { useTagFilter } from "../use-tag-filter.js";
import { useTreeDrag } from "../use-tree-drag.js";
import { useVault } from "../use-vault.js";
import { getNote } from "../vault.api.js";
import { VaultContext } from "../vault-context.js";
import { DeleteItemDialog } from "./DeleteItemDialog.js";
import { NotePane } from "./NotePane.js";
import { FromTemplateDialog } from "./FromTemplateDialog.js";
import { RenameTagDialog } from "./RenameTagDialog.js";
import { ShareDialog } from "./ShareDialog.js";
import { VaultSettingsDialog } from "./VaultSettingsDialog.js";
import { VaultSidebar } from "./VaultSidebar.js";

interface VaultPageProps {
  base: string;
  vault: Vault;
  note: OpenNote | undefined;
  // The address names a note that isn't there.
  missing: boolean;
  people: Person[];
  onOpen: (id: string | undefined) => Promise<void>;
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

function newest(note: OpenNote, reloaded: OpenNote | undefined) {
  if (reloaded?.id === note.id && reloaded.version > note.version) {
    return reloaded;
  }
  return note;
}

function paneKey(note: OpenNote, reloaded: OpenNote | undefined) {
  if (reloaded?.id === note.id) {
    return `${note.id}-${String(reloaded.version)}`;
  }
  return note.id;
}

// The tree of notes with the open one next to it; phones show one of the two.
export function VaultPage(props: VaultPageProps) {
  const { base, vault, note, missing, people, onOpen, className } = props;
  const router = useRouter();
  const state = useVault({ base, vault, openId: note?.id, onOpen });
  const drag = useTreeDrag(vault, (item, folderId) => void state.move(item, folderId));
  const filter = useTagFilter();
  const open = (id: string) => {
    filter.showNote();
    return state.open(id);
  };
  const canAdd = canFill(vault, null);
  // The note as it was fetched again; an open note keeps its own text until this changes.
  const [reloaded, setReloaded] = useState<OpenNote>();

  async function reload(id: string) {
    setReloaded(await getNote(base, id));
    await router.invalidate();
  }

  return (
    <VaultContext.Provider value={{ ...state, open, drag, filter }}>
      <div data-fill-page className={cn("flex min-h-0 flex-1 border-border", className)}>
        <VaultSidebar className={cn("flex", note && !filter.listFirst && "hidden md:flex")} />
        {note && (
          <NotePane
            key={paneKey(note, reloaded)}
            note={newest(note, reloaded)}
            people={people}
            className={cn(filter.listFirst && "hidden md:flex")}
            onClose={() => void onOpen(undefined)}
            onReload={() => reload(note.id)}
          />
        )}
        {!note && (
          <div className={cn("min-w-0 flex-1 pt-10", !missing && "hidden md:block")}>
            <EmptyState
              icon={<VaultIcon />}
              title={emptyTitle(missing)}
              description={emptyDescription(canAdd)}
              action={
                canAdd && (
                  <Button size="sm" onClick={() => void state.addNote(null)}>
                    <FilePlus2 />
                    New note
                  </Button>
                )
              }
            />
          </div>
        )}
      </div>
      {state.configuring && vault.settings && <VaultSettingsDialog settings={vault.settings} />}
      {state.picked && <FromTemplateDialog picked={state.picked} />}
      {state.renamingTag && <RenameTagDialog tag={state.renamingTag} />}
      {state.sharing && <ShareDialog subject={state.sharing} />}
      {state.deleting && <DeleteItemDialog item={state.deleting} />}
    </VaultContext.Provider>
  );
}
