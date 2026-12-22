import type { Person } from "@devidian/shared";
import { lazy, Suspense } from "react";

const RichText = lazy(() =>
  import("../../../components/ui/rich-text/RichText.js").then((module) => ({
    default: module.RichText,
  })),
);

// The first lines of a comment; the rest is in the task.
export function CommentExcerpt({ text, people }: { text: string; people: Person[] }) {
  return (
    <div className="mt-1 line-clamp-3 text-sm/5.5 text-text">
      <Suspense fallback={text}>
        <RichText text={text} people={people} />
      </Suspense>
    </div>
  );
}
