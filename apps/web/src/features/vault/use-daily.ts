import type { VaultSettings } from "@devidian/shared";
import { useState } from "react";
import { openDaily, saveVaultSettings } from "./daily.api.js";
import { localMoment } from "../../lib/local-moment.js";
import { createNote } from "./vault.api.js";

// The template a new note is being made from, and where it goes.
export interface PickedTemplate {
  id: string;
  title: string;
  folderId: string | null;
}

interface DailyInput {
  base: string;
  attempt: (action: () => Promise<void>) => Promise<void>;
  onMade: (note: { id: string; folderId: string | null }) => Promise<void>;
}

// Daily notes, and notes made from a template.
export function useDaily({ base, attempt, onMade }: DailyInput) {
  const [configuring, setConfiguring] = useState(false);
  const [picked, setPicked] = useState<PickedTemplate>();
  return {
    configuring,
    setConfiguring,
    picked,
    setPicked,
    configure: (settings: VaultSettings) => {
      setConfiguring(false);
      return attempt(() => saveVaultSettings(base, settings));
    },
    openDay: (day: string) =>
      attempt(async () => {
        await onMade(await openDaily(base, { ...localMoment(), day }));
      }),
    // Fails for the dialog that asks for the name.
    addFromTemplate: async ({ id, folderId }: PickedTemplate, title: string) => {
      const template = { id, ...localMoment() };
      const made = await createNote(base, { title, folderId, template });
      setPicked(undefined);
      await attempt(() => onMade(made));
    },
  };
}
