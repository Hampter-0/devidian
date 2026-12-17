import type { Field } from "@devidian/shared";
import { useState } from "react";

export interface FieldDialogRequest {
  projectKey: string;
  // Set to edit this field instead of adding one.
  editing?: Field;
  // Runs with the new field, such as to fill it in on the card that asked for it.
  onAdded?: (field: Field) => void;
}

// One Add field dialog for the whole view; the header, panel and cards open it.
export function useFieldDialog() {
  const [request, setRequest] = useState<FieldDialogRequest | undefined>(undefined);
  return {
    request,
    open: (next: FieldDialogRequest) => {
      setRequest(next);
    },
    close: () => {
      setRequest(undefined);
    },
  };
}

export type FieldDialog = ReturnType<typeof useFieldDialog>;
