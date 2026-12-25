import { Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { lazy, Suspense } from "react";
import { Visitors } from "../../../components/ui/Visitors.js";
import type { StickyBoardViewProps } from "./StickyBoardView.js";

const StickyBoardView = lazy(() =>
  import("./StickyBoardView.js").then((module) => ({ default: module.StickyBoardView })),
);

// One board, as big as the page. What draws it loads when a board first opens.
export function BoardPage(props: StickyBoardViewProps) {
  return (
    <div data-fill-page className="-mt-8 flex min-h-0 flex-1 flex-col">
      <div className="flex h-12 shrink-0 items-center gap-2 border-b border-border px-6 md:px-10">
        <Link
          to="/projects/$key/stickies"
          params={{ key: props.projectKey }}
          search={{}}
          className="flex items-center gap-1 text-sm text-text-muted hover:text-text"
        >
          <ChevronLeft aria-hidden className="size-4" />
          Boards
        </Link>
        <span aria-hidden className="text-text-muted">
          /
        </span>
        <h2 className="truncate text-sm font-medium">{props.initial.name}</h2>
        <div className="ml-auto">
          <Visitors place={`board:${props.projectKey}:${props.initial.id}`} />
        </div>
      </div>
      <div className="min-h-0 flex-1">
        <Suspense fallback={null}>
          <StickyBoardView {...props} />
        </Suspense>
      </div>
    </div>
  );
}
