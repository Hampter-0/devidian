import { FilePlus2, FolderPlus, UserPlus } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "../../../components/ui/Button.js";
import { Tooltip } from "../../../components/ui/Tooltip.js";
import { canFill, canShare } from "../rights.js";
import { useVaultContext } from "../vault-context.js";

interface ActionProps {
  label: string;
  onClick: () => void;
  children: ReactNode;
}

function Action({ label, onClick, children }: ActionProps) {
  return (
    <Tooltip content={label}>
      <Button variant="ghost" size="icon" aria-label={label} className="size-8" onClick={onClick}>
        {children}
      </Button>
    </Tooltip>
  );
}

// What you can do with the vault itself.
export function VaultActions() {
  const { vault, addNote, addFolder, setSharing } = useVaultContext();
  return (
    <>
      {canFill(vault, null) && (
        <>
          <Action label="New note" onClick={() => void addNote(null)}>
            <FilePlus2 />
          </Action>
          <Action label="New folder" onClick={() => void addFolder(null)}>
            <FolderPlus />
          </Action>
        </>
      )}
      {canShare(vault) && (
        <Action
          label="Share this vault"
          onClick={() => {
            setSharing({ name: "this vault" });
          }}
        >
          <UserPlus />
        </Action>
      )}
    </>
  );
}
