import { createEvent, fireEvent } from "@testing-library/react";

const ROW_HEIGHT = 36;
const SPOTS = { top: 2, upperMiddle: 14, middle: ROW_HEIGHT / 2, bottom: ROW_HEIGHT - 2 };

// The test DOM has no layout and no real drag events, so the target gets a row's size and the event
// its pointer height, to tell the top of a row from its middle.
export function dragOverAt(target: HTMLElement, dataTransfer: object, spot: keyof typeof SPOTS) {
  target.getBoundingClientRect = () => new DOMRect(0, 0, 300, ROW_HEIGHT);
  const event = createEvent.dragOver(target, { dataTransfer });
  Object.defineProperty(event, "clientY", { value: SPOTS[spot] });
  fireEvent(target, event);
}
