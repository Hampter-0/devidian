import type { FieldChoice, ReferenceSource } from "@devidian/shared";
import { useEffect, useState } from "react";
import { listChoices } from "./fields.api.js";

// Tasks, projects or teams matching what is typed, fetched while the picker is open.
export function useChoices(source: ReferenceSource, query: string, open: boolean) {
  const [choices, setChoices] = useState<FieldChoice[]>([]);
  useEffect(() => {
    if (!open) {
      return undefined;
    }
    let current = true;
    const timer = setTimeout(() => {
      void listChoices(source, query)
        .then((found) => {
          if (current) {
            setChoices(found);
          }
        })
        .catch(() => {
          if (current) {
            setChoices([]);
          }
        });
    }, 150);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [source, query, open]);
  return choices;
}
