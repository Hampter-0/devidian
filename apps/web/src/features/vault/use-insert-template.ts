import { fillTemplate, joinProperties, type Note, type NoteProperty } from "@devidian/shared";
import { showProblem } from "../../components/ui/toasts.js";
import type { RichTextState } from "../../components/ui/rich-text/use-rich-text.js";
import { localMoment } from "../../lib/local-moment.js";
import { getNote } from "./vault.api.js";

interface OpenText {
  base: string;
  note: Pick<Note, "title">;
  text: RichTextState;
  properties: NoteProperty[];
  onProperties: (properties: NoteProperty[]) => void;
}

// Puts a template at the cursor of the open note, with the properties it doesn't have yet.
export function useInsertTemplate({ base, note, text, properties, onProperties }: OpenText) {
  return async (templateId: string) => {
    const template = await getNote(base, templateId).catch(() => undefined);
    if (!template) {
      showProblem("Could not open the template. Try again.");
      return;
    }
    const filled = fillTemplate(template, { ...localMoment(), title: note.title });
    text.insert(filled.content);
    if (filled.properties.length > 0) {
      onProperties(joinProperties(properties, filled.properties));
    }
  };
}
