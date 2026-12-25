export const itemAnchor = (id: string) => `item-${id}`;

// The address of a part of this canvas.
export function itemUrl(id: string) {
  const url = new URL(window.location.href);
  url.searchParams.set("view", "canvas");
  url.hash = itemAnchor(id);
  return url.href;
}
