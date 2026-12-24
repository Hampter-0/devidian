import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { showToast } from "../../components/ui/toasts.js";
import { transferItem } from "./vault.api.js";
import type { TreeItem } from "./vault-tree.js";

export interface TransferTarget {
  vaultId: string;
  folderId: string | null;
  // What the vault is called.
  label: string;
}

interface TransferParts {
  base: string;
  attempt: (action: () => Promise<void>) => Promise<void>;
  // Leaves the open note when it goes along, which saves it first.
  leave: (item: TreeItem) => Promise<void>;
}

// Taking a note or folder to another vault.
export function useTransfer({ base, attempt, leave }: TransferParts) {
  const navigate = useNavigate();
  const [transferring, setTransferring] = useState<TreeItem>();

  function transfer(item: TreeItem, { vaultId, folderId, label }: TransferTarget, copy: boolean) {
    return attempt(async () => {
      setTransferring(undefined);
      let done = "Copied";
      if (!copy) {
        done = "Moved";
        await leave(item);
      }
      const made = await transferItem(base, item, { vaultId, folderId, copy });
      let note: string | undefined;
      if (item.kind === "note") {
        note = made.id;
      }
      showToast(`${done} ${item.name} to ${label}`, {
        label: "Open",
        onSelect: () => {
          void navigate({ to: "/vault/shared/$id", params: { id: vaultId }, search: { note } });
        },
      });
    });
  }

  return { transferring, setTransferring, transfer };
}
