import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "../Button.js";
import { FilePreview } from "./FilePreview.js";
import { useZoom } from "./use-zoom.js";
import type { ViewerFile } from "./viewer-file.js";
import { ViewerBar } from "./ViewerBar.js";

interface ViewerPageProps {
  file: ViewerFile;
  // Goes to the file before or after this one; left out when there is only one.
  onStep?: (by: number) => void;
  onDelete?: () => void;
}

const ARROW = "absolute top-1/2 z-10 -translate-y-1/2 rounded-full bg-panel-raised/90";

export function ViewerPage({ file, onStep, onDelete }: ViewerPageProps) {
  const zoom = useZoom();
  return (
    <>
      <ViewerBar file={file} zoom={zoom} onDelete={onDelete} />
      <div className="relative min-h-0 flex-1">
        <div className="flex size-full overflow-auto p-4 md:px-16">
          <FilePreview file={file} zoom={zoom} />
        </div>
        {onStep && (
          <>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Previous file"
              className={`${ARROW} left-3`}
              onClick={() => {
                onStep(-1);
              }}
            >
              <ChevronLeft />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Next file"
              className={`${ARROW} right-3`}
              onClick={() => {
                onStep(1);
              }}
            >
              <ChevronRight />
            </Button>
          </>
        )}
      </div>
    </>
  );
}
