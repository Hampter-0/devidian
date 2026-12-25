import { isPlainLogo } from "./logos.js";

const LIGHT = {
  "--color-bg": "#ffffff",
  "--color-panel": "#f7f7f7",
  "--color-panel-raised": "#ededed",
  "--color-border": "#d4d4d4",
  "--color-text": "#1c1c1c",
  "--color-text-muted": "#666666",
};

// The colours that are drawn as they are, and what they are on white.
const SWAPS = new Map([
  ["#ededed", "#1c1c1c"],
  ["#1c1c1c", "#ffffff"],
  ["#262626", "#f3f3f3"],
  ["rgb(237, 237, 237)", "rgb(28, 28, 28)"],
  ["rgb(28, 28, 28)", "rgb(255, 255, 255)"],
  ["rgb(38, 38, 38)", "rgb(243, 243, 243)"],
]);
const DRAWN = /#(?:ededed|1c1c1c|262626)\b|rgb\((?:237, 237, 237|28, 28, 28|38, 38, 38)\)/gi;

function lighten(element: Element) {
  for (const name of ["style", "fill", "stroke"]) {
    const value = element.getAttribute(name);
    const light = value?.replace(DRAWN, (color) => SWAPS.get(color.toLowerCase()) ?? color);
    if (light && light !== value) {
      element.setAttribute(name, light);
    }
  }
}

// Arrowheads are found by their id, which would lead to the ones of the drawing itself.
function rename(copy: HTMLElement) {
  copy.querySelectorAll("marker").forEach((marker) => {
    const { id } = marker;
    const own = `${id}-light`;
    for (const name of ["marker-start", "marker-end"]) {
      copy.querySelectorAll(`[${name}="url(#${CSS.escape(id)})"]`).forEach((line) => {
        line.setAttribute(name, `url(#${own})`);
      });
    }
    marker.id = own;
  });
}

function setAll(element: HTMLElement, colors: Record<string, string>) {
  for (const [name, color] of Object.entries(colors)) {
    element.style.setProperty(name, color);
  }
}

// Runs something with a copy of the drawing on white, which nobody gets to see.
export async function withLight<T>(viewport: HTMLElement, make: (copy: HTMLElement) => Promise<T>) {
  const dark = getComputedStyle(viewport);
  const own = Object.fromEntries(
    Object.keys(LIGHT).map((name) => [name, dark.getPropertyValue(name)]),
  );
  const copy = viewport.cloneNode(true) as HTMLElement;
  copy.querySelectorAll("*").forEach(lighten);
  rename(copy);
  // The colours of code are made for a dark background.
  copy.querySelectorAll<HTMLElement>(".react-flow__node-code").forEach((code) => {
    setAll(code, { ...own, color: own["--color-text"] ?? "" });
  });
  copy.querySelectorAll<HTMLImageElement>("img").forEach((image) => {
    if (isPlainLogo(image.getAttribute("src") ?? "")) {
      image.style.filter = "invert(0.9)";
    }
  });
  const holder = document.createElement("div");
  holder.className = "pointer-events-none absolute inset-0 -z-1 opacity-0";
  setAll(holder, { ...LIGHT, color: LIGHT["--color-text"] });
  holder.append(copy);
  viewport.parentElement?.append(holder);
  try {
    return await make(copy);
  } finally {
    holder.remove();
  }
}
