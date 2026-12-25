// What someone was writing in a chat or thread they left, until the page is closed.
const drafts = new Map<string, string>();

export const draftIn = (place: string) => drafts.get(place) ?? "";

export function keepDraft(place: string, text: string) {
  if (text.trim() === "") {
    drafts.delete(place);
    return;
  }
  drafts.set(place, text);
}
