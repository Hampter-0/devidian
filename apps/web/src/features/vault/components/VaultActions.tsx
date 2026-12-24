import {
  CalendarDays,
  FilePlus2,
  FolderPlus,
  MoreHorizontal,
  SlidersHorizontal,
  UserPlus,
} from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "../../../components/ui/Button.js";
import { DropdownMenu, type DropdownMenuItem } from "../../../components/ui/DropdownMenu.js";
import { Tooltip } from "../../../components/ui/Tooltip.js";
import { todayIsoDate } from "../../../lib/iso-date.js";
import { canFill, canShare } from "../rights.js";
import { templateItems } from "../template-menu.js";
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

function MoreActions() {
  const context = useVaultContext();
  const items: DropdownMenuItem[] = templateItems(context, null);
  if (canShare(context.vault)) {
    items.push({
      label: "Share this vault",
      icon: <UserPlus />,
      onSelect: () => {
        context.setSharing({ name: "this vault" });
      },
    });
  }
  items.push({
    label: "Daily notes and templates",
    icon: <SlidersHorizontal />,
    onSelect: () => {
      context.setConfiguring(true);
    },
  });
  return (
    <DropdownMenu
      align="end"
      items={items}
      trigger={
        <Button variant="ghost" size="icon" className="size-8" aria-label="Vault actions">
          <MoreHorizontal />
        </Button>
      }
    />
  );
}

// What you can do with the vault itself.
export function VaultActions() {
  const { vault, addNote, addFolder, openDay } = useVaultContext();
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
      {vault.full && (
        <>
          <Action label="Today's note" onClick={() => void openDay(todayIsoDate())}>
            <CalendarDays />
          </Action>
          <MoreActions />
        </>
      )}
    </>
  );
}
