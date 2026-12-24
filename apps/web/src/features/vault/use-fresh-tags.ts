import { tagsOf, type NoteProperty } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { useVaultContext } from "./vault-context.js";

interface OpenText {
  noteId: string;
  text: string;
  properties: NoteProperty[];
  saved: boolean;
}

// Reads the vault again once a saved text has other tags than the list says.
export function useFreshTags({ noteId, text, properties, saved }: OpenText) {
  const router = useRouter();
  const { vault } = useVaultContext();
  const listed = vault.notes.find(({ id }) => id === noteId)?.tags.join(" ");
  const now = tagsOf(text, properties).join(" ");
  useEffect(() => {
    if (saved && now !== listed) {
      void router.invalidate();
    }
  }, [router, saved, now, listed]);
}
