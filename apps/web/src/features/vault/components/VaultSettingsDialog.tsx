import type { VaultSettings } from "@devidian/shared";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { Select } from "../../../components/ui/Select.js";
import { templatesOf } from "../templates.js";
import { useVaultContext } from "../vault-context.js";
import { pathName } from "../vault-tree.js";

const NONE = "";

export function VaultSettingsDialog({ settings }: { settings: VaultSettings }) {
  const { vault, setConfiguring, configure } = useVaultContext();
  const [chosen, setChosen] = useState(settings);
  const folders = vault.folders
    .map(({ id }) => ({ value: id, label: pathName(vault.folders, id) }))
    .sort((a, b) => a.label.localeCompare(b.label));
  const templates = templatesOf({ ...vault, settings: chosen }).map(({ id, title }) => ({
    value: id,
    label: title,
  }));
  // One that is no longer in the templates folder still counts, so it has to show.
  const current = vault.notes.find(({ id }) => id === chosen.dailyTemplateId);
  if (current && !templates.some(({ value }) => value === current.id)) {
    templates.push({ value: current.id, label: current.title });
  }

  function choose(key: keyof VaultSettings, value: string) {
    setChosen({ ...chosen, [key]: value || null });
  }

  function close() {
    setConfiguring(false);
  }

  return (
    <Dialog
      open
      title="Daily notes and templates"
      description="For everyone in this vault."
      onOpenChange={close}
      footer={
        <>
          <Button variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button onClick={() => void configure(chosen)}>Save</Button>
        </>
      }
    >
      <div className="space-y-5">
        <Select
          label="Templates folder"
          hint="Every note in it is a template. {{title}}, {{date}} and {{time}} are filled in, and {{date:D MMMM YYYY}} writes the date your way."
          value={chosen.templatesFolderId ?? NONE}
          options={[{ value: NONE, label: "None" }, ...folders]}
          onChange={(event) => {
            choose("templatesFolderId", event.target.value);
          }}
        />
        <Select
          label="Folder for daily notes"
          value={chosen.dailyFolderId ?? NONE}
          options={[{ value: NONE, label: "Top of the vault" }, ...folders]}
          onChange={(event) => {
            choose("dailyFolderId", event.target.value);
          }}
        />
        <Select
          label="Template for daily notes"
          value={chosen.dailyTemplateId ?? NONE}
          options={[{ value: NONE, label: "None" }, ...templates]}
          onChange={(event) => {
            choose("dailyTemplateId", event.target.value);
          }}
        />
      </div>
    </Dialog>
  );
}
