import type { Vault } from "@devidian/shared";
import { useEffect, useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { Select } from "../../../components/ui/Select.js";
import { canFill } from "../rights.js";
import { useVaultPlaces } from "../use-vault-places.js";
import { useVaultContext } from "../vault-context.js";
import { getVault } from "../vault.api.js";
import { pathName, type TreeItem } from "../vault-tree.js";

const TOP = "";

function folderOptions(vault: Vault) {
  const folders = vault.folders
    .filter(({ id }) => canFill(vault, id))
    .map(({ id }) => ({ value: id, label: pathName(vault.folders, id) }))
    .sort((a, b) => a.label.localeCompare(b.label));
  if (!canFill(vault, null)) {
    return folders;
  }
  return [{ value: TOP, label: "Top of the vault" }, ...folders];
}

function description(kind: TreeItem["kind"]) {
  if (kind === "folder") {
    return "Everything in the folder goes along, with its files.";
  }
  return "The files in it go along.";
}

export function TransferDialog({ item }: { item: TreeItem }) {
  const { vault, setTransferring, transfer } = useVaultContext();
  const places = useVaultPlaces(vault);
  const [chosen, setChosen] = useState<string>();
  const [folder, setFolder] = useState<string>();
  const [target, setTarget] = useState<Vault>();
  const [failed, setFailed] = useState(false);
  const place = places?.find(({ base }) => base === chosen) ?? places?.[0];
  const base = place?.base;

  useEffect(() => {
    if (!base) {
      return undefined;
    }
    let current = true;
    getVault(base).then(
      (found) => {
        if (current) {
          setTarget(found);
        }
      },
      () => {
        if (current) {
          setFailed(true);
        }
      },
    );
    return () => {
      current = false;
    };
  }, [base]);

  function choose(next: string) {
    setChosen(next);
    setFolder(undefined);
    setTarget(undefined);
    setFailed(false);
  }

  const options = (target && folderOptions(target)) ?? [];
  const folderId = folder ?? options[0]?.value;
  const canMove = canFill(vault, item.parentId);
  const readOnly = target !== undefined && options.length === 0;

  function send(copy: boolean) {
    if (!target || !place || folderId === undefined) {
      return;
    }
    const to = { vaultId: target.id, folderId: folderId || null, label: place.label };
    void transfer(item, to, copy);
  }

  return (
    <Dialog
      open
      title={`Take ${item.name} to another vault`}
      description={description(item.kind)}
      onOpenChange={() => {
        setTransferring(undefined);
      }}
      footer={
        <>
          <Button
            variant="secondary"
            disabled={folderId === undefined}
            onClick={() => {
              send(true);
            }}
          >
            Copy
          </Button>
          {canMove && (
            <Button
              disabled={folderId === undefined}
              onClick={() => {
                send(false);
              }}
            >
              Move
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-4">
        {places && (
          <Select
            label="Vault"
            value={base}
            options={places.map((option) => ({ value: option.base, label: option.label }))}
            onChange={(event) => {
              choose(event.target.value);
            }}
          />
        )}
        {options.length > 0 && (
          <Select
            label="Folder"
            value={folderId}
            options={options}
            onChange={(event) => {
              setFolder(event.target.value);
            }}
          />
        )}
        {readOnly && <Alert>You can only read this vault. Pick another one.</Alert>}
        {failed && <Alert>Could not open this vault. Try again.</Alert>}
        <p className="text-sm text-text-muted">
          {canMove &&
            "Moving keeps the comments, but not the history or who it was shared with here. "}
          Links to and from notes that stay behind stop working.
        </p>
      </div>
    </Dialog>
  );
}
