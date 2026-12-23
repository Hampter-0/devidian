import { Maximize, Minus, Plus } from "lucide-react";
import { Button } from "../Button.js";
import type { Zoom } from "./use-zoom.js";

export function ZoomControls({ zoom }: { zoom: Zoom }) {
  return (
    <div className="hidden items-center gap-0.5 sm:flex">
      <Button variant="ghost" size="icon" aria-label="Zoom out" onClick={zoom.zoomOut}>
        <Minus />
      </Button>
      <span className="w-12 text-center text-sm tabular-nums">{zoom.percent}%</span>
      <Button variant="ghost" size="icon" aria-label="Zoom in" onClick={zoom.zoomIn}>
        <Plus />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Fit to screen"
        title="Fit to screen"
        disabled={zoom.fits}
        onClick={zoom.reset}
      >
        <Maximize />
      </Button>
    </div>
  );
}
