const URLS = /(https?:\/\/[^\s<>"]+)/g;

// Text with its web addresses as links.
export function LinkedText({ text }: { text: string }) {
  return text.split(URLS).map((part, index) => {
    // Splitting on a group puts every address at an odd place.
    if (index % 2 === 0) {
      return part;
    }
    return (
      <a
        key={index}
        href={part}
        target="_blank"
        rel="noreferrer"
        className="text-obsidian-300 hover:underline"
      >
        {part}
      </a>
    );
  });
}
