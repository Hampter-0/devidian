import { select } from "d3-selection";
import { zoom, zoomIdentity, zoomTransform, type D3ZoomEvent } from "d3-zoom";
import { useLayoutEffect, useRef, type RefObject } from "react";
import type { Graph } from "./graph-model.js";
import { fitTo, startSimulation, type GraphSimulation, type Place } from "./simulation.js";

// Names get in each other's way below this.
const FAR = 0.65;
const NAME_SIZE = 11;
// Moves of the first frame, so a graph doesn't start as a knot.
const HEAD_START = 120;

const isNode = (target: EventTarget | null) =>
  target instanceof Element && target.closest("[data-node]") !== null;

function sizeOf(svg: SVGSVGElement) {
  return { width: svg.clientWidth || 800, height: svg.clientHeight || 600 };
}

function createZoom(svg: SVGSVGElement, onUser: () => void) {
  const behaviour = zoom<SVGSVGElement, unknown>()
    .extent(() => {
      const { width, height } = sizeOf(svg);
      return [
        [0, 0],
        [width, height],
      ];
    })
    .scaleExtent([0.05, 4])
    // A node that is dragged moves by itself.
    .filter(
      (event: MouseEvent) => event.type === "wheel" || (!event.button && !isNode(event.target)),
    )
    .on("zoom", ({ transform, sourceEvent }: D3ZoomEvent<SVGSVGElement, unknown>) => {
      svg.querySelector("[data-world]")?.setAttribute("transform", transform.toString());
      svg.toggleAttribute("data-far", transform.k < FAR);
      // Zooming out leaves names as big as they were.
      svg.style.fontSize = `${String(NAME_SIZE / Math.min(transform.k, 1))}px`;
      if (sourceEvent) {
        onUser();
      }
    });
  select(svg).call(behaviour).on("dblclick.zoom", null);
  return behaviour;
}

function createDrawing(svg: SVGSVGElement, simulation: GraphSimulation) {
  const byId = new Map(simulation.nodes().map((node) => [node.id, node]));
  const circles = [...svg.querySelectorAll<SVGGElement>("[data-node]")];
  const lines = [...svg.querySelectorAll<SVGLineElement>("[data-from]")];
  return () => {
    for (const circle of circles) {
      const { x = 0, y = 0 } = byId.get(circle.dataset.node ?? "") ?? {};
      circle.setAttribute("transform", `translate(${String(x)},${String(y)})`);
    }
    for (const line of lines) {
      const from = byId.get(line.dataset.from ?? "");
      const to = byId.get(line.dataset.to ?? "");
      line.setAttribute("x1", String(from?.x ?? 0));
      line.setAttribute("y1", String(from?.y ?? 0));
      line.setAttribute("x2", String(to?.x ?? 0));
      line.setAttribute("y2", String(to?.y ?? 0));
    }
  };
}

interface Layout {
  zoomer: ReturnType<typeof createZoom> | undefined;
  simulation: GraphSimulation | undefined;
  places: Map<string, Place>;
  // Off once someone zooms or moves the graph themselves.
  fits: boolean;
}

// Places the nodes of a graph, outside of React as they move many times a second.
export function useGraphLayout(ref: RefObject<SVGSVGElement | null>, graph: Graph) {
  const layout = useRef<Layout>({
    zoomer: undefined,
    simulation: undefined,
    places: new Map(),
    fits: true,
  });

  function fit() {
    const { zoomer, simulation } = layout.current;
    if (!ref.current || !zoomer || !simulation) {
      return;
    }
    const { width, height } = sizeOf(ref.current);
    const { x, y, scale } = fitTo(simulation.nodes(), width, height);
    zoomer.transform(select(ref.current), zoomIdentity.translate(x, y).scale(scale));
  }

  useLayoutEffect(() => {
    const svg = ref.current;
    if (!svg) {
      return;
    }
    const { current } = layout;
    current.zoomer = createZoom(svg, () => {
      current.fits = false;
    });
    const watcher = new ResizeObserver(() => {
      if (current.fits) {
        fit();
      }
    });
    watcher.observe(svg);
    return () => {
      watcher.disconnect();
      select(svg).on(".zoom", null);
    };
    // The svg stays the same while the graph in it changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref]);

  useLayoutEffect(() => {
    const svg = ref.current;
    if (!svg) {
      return;
    }
    const { current } = layout;
    const simulation = startSimulation(graph, current.places);
    current.simulation = simulation;
    const draw = createDrawing(svg, simulation);
    const show = () => {
      for (const { id, x, y } of simulation.nodes()) {
        current.places.set(id, { x, y });
      }
      draw();
      if (current.fits) {
        fit();
      }
    };
    simulation.on("tick", show);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const until = performance.now() + HEAD_START;
    while (simulation.alpha() > simulation.alphaMin() && (still || performance.now() < until)) {
      simulation.tick();
    }
    show();
    simulation.restart();
    return () => {
      simulation.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, graph]);

  return {
    fit: () => {
      layout.current.fits = true;
      fit();
    },
    zoomBy: (factor: number) => {
      const { current } = layout;
      if (ref.current) {
        current.fits = false;
        current.zoomer?.scaleBy(select(ref.current), factor);
      }
    },
    // Moves a node to where the pointer is.
    drag: (id: string, clientX: number, clientY: number) => {
      const { simulation } = layout.current;
      const node = simulation?.nodes().find((other) => other.id === id);
      if (!ref.current || !node) {
        return;
      }
      const { left, top } = ref.current.getBoundingClientRect();
      const [x, y] = zoomTransform(ref.current).invert([clientX - left, clientY - top]);
      layout.current.fits = false;
      Object.assign(node, { fx: x, fy: y });
      simulation?.alphaTarget(0.3).restart();
    },
    drop: (id: string) => {
      const { simulation } = layout.current;
      const node = simulation?.nodes().find((other) => other.id === id);
      Object.assign(node ?? {}, { fx: null, fy: null });
      simulation?.alphaTarget(0);
    },
  };
}

export type GraphLayout = ReturnType<typeof useGraphLayout>;
