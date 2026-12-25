import type { CanvasDiagram } from "@devidian/shared";

export const DIAGRAM_NAMES: Record<CanvasDiagram, string> = {
  flow: "Flow chart",
  architecture: "Cloud architecture",
  entities: "Entity relationship",
  sequence: "Sequence diagram",
  process: "Process with lanes",
};
