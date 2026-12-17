import type { Field, FieldConfig, FieldType } from "@devidian/shared";
import { useState } from "react";
import { configFor, draftOf, draftProblem, emptyDraft, type FieldDraft } from "./field-draft.js";
import { FIELD_TYPE_INFO } from "./field-types.js";

function shownProblem(tried: boolean, draft: FieldDraft) {
  if (!tried) {
    return undefined;
  }
  return draftProblem(draft);
}

// The form behind Add field and Edit field.
export function useFieldDraft(editing: Field | undefined) {
  const [draft, setDraft] = useState<FieldDraft>(() => {
    if (editing) {
      return draftOf(editing);
    }
    return emptyDraft();
  });
  const [tried, setTried] = useState(false);

  function change(changes: Partial<FieldDraft>) {
    setDraft((current) => ({ ...current, ...changes }));
  }

  return {
    draft,
    change,
    changeConfig: (changes: Partial<FieldConfig>) => {
      setDraft((current) => ({ ...current, config: { ...current.config, ...changes } }));
    },
    changeType: (type: FieldType) => {
      setDraft((current) => ({
        ...current,
        type,
        config: configFor(type),
        notify: current.notify && FIELD_TYPE_INFO[type].notifies,
      }));
    },
    // Shown once saving was tried, so an empty form doesn't start out red.
    problem: shownProblem(tried, draft),
    tryToSave: () => {
      setTried(true);
      return draftProblem(draft) === undefined;
    },
  };
}
