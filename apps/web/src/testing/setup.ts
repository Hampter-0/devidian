// jsdom doesn't lay anything out, so there is never a size to observe.
class StillResizeObserver implements ResizeObserver {
  observe() {
    return undefined;
  }
  unobserve() {
    return undefined;
  }
  disconnect() {
    return undefined;
  }
}

// Nothing is on the other side in tests; one that needs a line brings its own.
class SilentWebSocket extends EventTarget {
  static CLOSED = 3;
  readyState = 3;
  close() {
    return undefined;
  }
}

globalThis.WebSocket = SilentWebSocket as unknown as typeof WebSocket;
globalThis.ResizeObserver = StillResizeObserver;
Element.prototype.scrollIntoView = () => undefined;

// jsdom has no media queries or captured pointers. Without motion a graph is placed at once.
window.matchMedia = (media) =>
  Object.assign(new EventTarget(), {
    media,
    matches: media.includes("reduced-motion"),
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
  });
Element.prototype.setPointerCapture = () => undefined;

// Nothing has a place on the page here.
document.elementFromPoint = () => null;
document.elementsFromPoint = () => [];
