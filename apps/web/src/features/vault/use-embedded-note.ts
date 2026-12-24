import type { OpenNote, Vault } from "@devidian/shared";
import { useEffect, useState } from "react";
import { getNote } from "./vault.api.js";

// The text of a note that shows in another one; fetched again whenever the vault is.
export function useEmbeddedNote(base: string, id: string | undefined, vault: Vault) {
  const [note, setNote] = useState<OpenNote>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!id) {
      return;
    }
    let current = true;
    getNote(base, id).then(
      (found) => {
        if (current) {
          setNote(found);
          setFailed(!found);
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
  }, [base, id, vault]);

  if (note?.id !== id) {
    return { note: undefined, failed };
  }
  return { note, failed };
}
