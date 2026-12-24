interface HighlightedTextProps {
  text: string;
  words: string[];
}

// Text with the words it was found by standing out.
export function HighlightedText({ text, words }: HighlightedTextProps) {
  if (words.length === 0) {
    return text;
  }
  const escaped = words.map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const parts = text.split(new RegExp(`(${escaped.join("|")})`, "gi"));
  // Splitting puts the found words at the odd places.
  return parts.map((part, index) => {
    if (index % 2 === 0) {
      return part;
    }
    return (
      <mark key={index} className="bg-transparent font-semibold text-obsidian-300">
        {part}
      </mark>
    );
  });
}
