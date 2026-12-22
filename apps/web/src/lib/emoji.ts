export interface Emoji {
  unicode: string;
  label: string;
  tags?: string[];
  group?: number;
}

// The groups people pick from, with the emoji on their tab and their number in the data.
export const EMOJI_GROUPS = [
  { id: 0, name: "Smileys", icon: "😀" },
  { id: 1, name: "People", icon: "👋" },
  { id: 3, name: "Animals and nature", icon: "🐻" },
  { id: 4, name: "Food and drink", icon: "🍔" },
  { id: 5, name: "Travel and places", icon: "🚗" },
  { id: 6, name: "Activities", icon: "⚽" },
  { id: 7, name: "Objects", icon: "💡" },
  { id: 8, name: "Symbols", icon: "🔣" },
  { id: 9, name: "Flags", icon: "🏁" },
];

// Loaded only when someone opens the picker, as the list is large.
export async function loadEmoji(): Promise<Emoji[]> {
  const { default: list } = await import("emojibase-data/en/compact.json");
  return list;
}

export function searchEmoji(list: Emoji[], query: string) {
  const needle = query.trim().toLowerCase();
  const groups = new Set<number | undefined>(EMOJI_GROUPS.map(({ id }) => id));
  return list.filter(
    ({ label, tags = [], group }) =>
      groups.has(group) && [label, ...tags].some((word) => word.toLowerCase().includes(needle)),
  );
}
