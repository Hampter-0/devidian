import {
  useContext,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
  type SyntheticEvent,
} from "react";
import { MentionsContext } from "./mention-context.js";
import { PersonCardPopover } from "./PersonCardPopover.js";

const OPEN_AFTER = 350;
const CLOSE_AFTER = 200;

interface Shown {
  id: string;
  place: DOMRect;
}

function personAt({ target }: SyntheticEvent): Shown | undefined {
  if (!(target instanceof Element)) {
    return undefined;
  }
  const element = target.closest("[data-person]");
  const id = element?.getAttribute("data-person");
  if (!element || !id) {
    return undefined;
  }
  return { id, place: element.getBoundingClientRect() };
}

// Shows who someone is while the pointer is on their name, which has their id in `data-person`.
export function usePersonCard() {
  const { card } = useContext(MentionsContext);
  const [shown, setShown] = useState<Shown>();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(
    () => () => {
      clearTimeout(timer.current);
    },
    [],
  );

  function later(next: Shown | undefined, wait: number) {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setShown(next);
    }, wait);
  }
  function close() {
    clearTimeout(timer.current);
    setShown(undefined);
  }

  const content = shown && card?.(shown.id);
  return {
    handlers: {
      onPointerOver: (event: PointerEvent) => {
        if (!card || event.pointerType === "touch") {
          return;
        }
        const person = personAt(event);
        if (person) {
          later(person, OPEN_AFTER);
          return;
        }
        later(undefined, CLOSE_AFTER);
      },
      onPointerLeave: () => {
        later(undefined, CLOSE_AFTER);
      },
      // Names in a text you are writing are no links, so there a click shows the card too.
      onClick: (event: MouseEvent) => {
        clearTimeout(timer.current);
        const isLink = event.target instanceof Element && event.target.closest("a") !== null;
        const person = personAt(event);
        if (card && person && !isLink) {
          setShown(person);
        }
      },
    },
    card: shown && content && (
      <PersonCardPopover
        place={shown.place}
        onEnter={() => {
          clearTimeout(timer.current);
        }}
        onLeave={() => {
          later(undefined, CLOSE_AFTER);
        }}
        onClose={close}
      >
        {content}
      </PersonCardPopover>
    ),
  };
}
