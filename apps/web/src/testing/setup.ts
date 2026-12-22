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

globalThis.ResizeObserver = StillResizeObserver;
Element.prototype.scrollIntoView = () => undefined;
