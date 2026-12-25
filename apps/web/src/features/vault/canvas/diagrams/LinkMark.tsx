import { ExternalLink } from "lucide-react";

// Opens the page that a part of a diagram is about.
export function LinkMark({ link }: { link: string | undefined }) {
  if (!link) {
    return null;
  }
  return (
    <a
      href={link}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Open ${link}`}
      title={link}
      className="nodrag nopan pointer-events-auto ml-1 inline-block align-[-0.1em]"
      onPointerDown={(event) => {
        event.stopPropagation();
      }}
    >
      <ExternalLink className="size-[0.9em]" />
    </a>
  );
}
