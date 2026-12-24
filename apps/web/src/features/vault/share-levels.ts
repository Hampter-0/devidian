import type { Share, ShareLevel } from "@devidian/shared";
import type { Choice } from "../../components/ui/ChoiceMenu.js";

export const LEVEL_NAMES: Record<ShareLevel, string> = {
  viewer: "Viewer",
  commenter: "Commenter",
  editor: "Editor",
};

export const LEVEL_CHOICES: Choice<ShareLevel>[] = [
  { value: "viewer", label: LEVEL_NAMES.viewer },
  { value: "commenter", label: LEVEL_NAMES.commenter },
  { value: "editor", label: LEVEL_NAMES.editor },
];

export function nameOf({ person, team }: Share) {
  return person?.name ?? team?.name ?? "";
}
