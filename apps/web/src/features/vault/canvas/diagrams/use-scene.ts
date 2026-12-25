import type { CanvasDiagram } from "@devidian/shared";
import { useEffect, useMemo, useState } from "react";
import { readDiagram } from "./draw-diagram.js";
import type { Scene } from "./scene.js";

async function lettersReady() {
  if ("fonts" in document) {
    await document.fonts.ready;
  }
}

// The code and where everything in it goes. While that is worked out, the one before it stays.
export function useScene(diagram: CanvasDiagram, code: string) {
  const read = useMemo(() => readDiagram(diagram, code), [diagram, code]);
  const [scene, setScene] = useState<Scene>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let current = true;
    // The size of words is only right once their letters are there.
    lettersReady()
      .then(() => read.layout())
      .then(
        (next) => {
          if (current) {
            setScene(next);
            setFailed(false);
          }
        },
        () => {
          if (current) {
            setFailed(true);
          }
        },
      );
    return () => {
      current = false;
    };
  }, [read]);

  return { read, scene, failed };
}
