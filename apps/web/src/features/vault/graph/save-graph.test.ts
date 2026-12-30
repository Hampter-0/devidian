import { afterEach, describe, expect, it, vi } from "vitest";
import { saveElement } from "../../../lib/pictures/save-element.js";
import { saveGraph } from "./save-graph.js";

vi.mock("../../../lib/pictures/save-element.js", () => ({ saveElement: vi.fn() }));

afterEach(() => {
  vi.mocked(saveElement).mockReset();
  document.body.replaceChildren();
});

function graph() {
  document.body.innerHTML =
    '<svg data-far=""><g data-world transform="translate(5,5) scale(0.1)"><text>Food</text></g></svg>';
  Object.assign(SVGElement.prototype, {
    getBBox: () => ({ x: -100, y: -50, width: 300, height: 200 }),
  });
  const svg = document.querySelector("svg");
  if (!svg) {
    throw new Error("There is no graph");
  }
  return svg;
}

describe("saving the graph", () => {
  it("draws all of it at its own size, and leaves the screen alone", async () => {
    const svg = graph();
    vi.mocked(saveElement).mockImplementation((holder) => {
      const copy = holder.querySelector("svg");
      expect(copy?.style.width).toBe("380px");
      expect(copy?.style.height).toBe("280px");
      expect(copy?.hasAttribute("data-far")).toBe(false);
      expect(copy?.firstElementChild?.getAttribute("transform")).toBe("translate(140,90)");
      return Promise.resolve();
    });
    await saveGraph(svg, "Graph", "png");
    expect(saveElement).toHaveBeenCalledWith(expect.anything(), "Graph", "png");
    expect(svg.hasAttribute("data-far")).toBe(true);
    expect(document.querySelectorAll("svg")).toHaveLength(1);
  });

  it("cleans up when it fails", async () => {
    const svg = graph();
    vi.mocked(saveElement).mockRejectedValue(new Error("Too big"));
    await expect(saveGraph(svg, "Graph", "png")).rejects.toThrow("Too big");
    expect(document.querySelectorAll("svg")).toHaveLength(1);
  });
});
