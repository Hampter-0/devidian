import { LayoutTemplate } from "lucide-react";
import type { DropdownMenuItem } from "../../components/ui/DropdownMenu.js";
import { templatesOf } from "./templates.js";
import type { VaultState } from "./use-vault.js";

// The templates to make a note in this folder from; nothing when there are none.
export function templateItems(state: VaultState, folderId: string | null): DropdownMenuItem[] {
  const templates = templatesOf(state.vault);
  if (templates.length === 0) {
    return [];
  }
  const items = templates.map(({ id, title }) => ({
    id,
    label: title,
    onSelect: () => {
      state.setPicked({ id, title, folderId });
    },
  }));
  return [{ label: "New from template", icon: <LayoutTemplate />, items }];
}

// The templates to add to the open note.
export function insertItems(
  state: VaultState,
  openId: string,
  onInsert: (templateId: string) => void,
): DropdownMenuItem[] {
  const templates = templatesOf(state.vault, openId);
  if (templates.length === 0) {
    return [];
  }
  const items = templates.map(({ id, title }) => ({
    id,
    label: title,
    onSelect: () => {
      onInsert(id);
    },
  }));
  return [{ label: "Insert template", icon: <LayoutTemplate />, items }];
}
