import {
  CalendarDays,
  Download,
  FilePlus2,
  FolderPlus,
  MoreHorizontal,
  PenTool,
  SlidersHorizontal,
  Upload,
  UserPlus,
  Waypoints,
} from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "../../../components/ui/Button.js";
import { DropdownMenu, type DropdownMenuItem } from "../../../components/ui/DropdownMenu.js";
import { Tooltip } from "../../../components/ui/Tooltip.js";
import { download } from "../../../lib/download.js";
import { todayIsoDate } from "../../../lib/iso-date.js";
import { canFill, canShare } from "../rights.js";
import { templateItems } from "../template-menu.js";
import { vaultExportUrl } from "../vault.api.js";
import { WHOLE_VAULT } from "../vault-route.js";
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
  const { vault } = context;
  const items: DropdownMenuItem[] = [
    {
      label: "Open graph",
      icon: <Waypoints />,
      onSelect: () => void context.showGraph(WHOLE_VAULT),
    },
    ...templateItems(context, null),
  ];
  if (canFill(vault, null)) {
    items.push({
      label: "Import notes",
      icon: <Upload />,
      separated: true,
      onSelect: () => {
        context.setImporting({ folderId: null, name: "this vault" });
      },
    });
  }
  items.push({
    label: "Export as a zip",
    icon: <Download />,
    onSelect: () => {
      download(vaultExportUrl(context.base));
    },
  });
  if (canShare(vault)) {
    items.push({
      label: "Share this vault",
      icon: <UserPlus />,
      onSelect: () => {
        context.setSharing({ name: "this vault" });
      },
    });
  }
  if (vault.full) {
    items.push({
      label: "Daily notes and templates",
      icon: <SlidersHorizontal />,
      onSelect: () => {
        context.setConfiguring(true);
      },
    });
  }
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
  const { vault, addNote, addCanvas, addFolder, openDay } = useVaultContext();
  return (
    <>
      {canFill(vault, null) && (
        <>
          <Action label="New note" onClick={() => void addNote(null)}>
            <FilePlus2 />
          </Action>
          <Action label="New canvas" onClick={() => void addCanvas(null)}>
            <PenTool />
          </Action>
          <Action label="New folder" onClick={() => void addFolder(null)}>
            <FolderPlus />
          </Action>
        </>
      )}
      {vault.full && (
        <Action label="Today's note" onClick={() => void openDay(todayIsoDate())}>
          <CalendarDays />
        </Action>
      )}
      <MoreActions />
    </>
  );
}
