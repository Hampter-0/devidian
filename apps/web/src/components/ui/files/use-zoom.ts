import { useState } from "react";

const STEP = 1.25;
const MIN = 0.1;
const MAX = 8;

interface ImageSize {
  width: number;
  // How much smaller than its real size it is to fit the window.
  fit: number;
}

// How large an image shows; it fits the window until someone zooms.
export function useZoom() {
  const [size, setSize] = useState<ImageSize>();
  const [chosen, setChosen] = useState<number>();
  const zoom = chosen ?? size?.fit ?? 1;

  function to(next: number) {
    setChosen(Math.min(MAX, Math.max(MIN, next)));
  }

  return {
    percent: Math.round(zoom * 100),
    // Unknown while it fits.
    width: chosen && size && size.width * chosen,
    fits: chosen === undefined,
    measure: (image: HTMLImageElement) => {
      const width = Math.max(image.naturalWidth, 1);
      setSize({ width, fit: image.clientWidth / width });
    },
    zoomIn: () => {
      to(zoom * STEP);
    },
    zoomOut: () => {
      to(zoom / STEP);
    },
    reset: () => {
      setChosen(undefined);
    },
  };
}

export type Zoom = ReturnType<typeof useZoom>;
