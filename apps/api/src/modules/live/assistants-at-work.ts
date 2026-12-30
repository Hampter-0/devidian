import type { LiveVisitor } from "@devidian/shared";

// An assistant asks one thing at a time and thinks in between.
const STAYS = 30_000;

interface AtWork {
  visitor: LiveVisitor;
  timer: ReturnType<typeof setTimeout>;
}

// Assistants have no page open, so they count as being somewhere for a while after each thing they do.
export function createAssistantsAtWork(onMoved: (place: string) => void) {
  const working = new Map<string, Map<string, AtWork>>();

  function leave(place: string, id: string) {
    working.get(place)?.delete(id);
    if (working.get(place)?.size === 0) {
      working.delete(place);
    }
    onMoved(place);
  }

  return {
    at: (place: string) => [...(working.get(place)?.values() ?? [])].map(({ visitor }) => visitor),
    // Without a new spot it stays where it was.
    work: (assistant: LiveVisitor, place: string) => {
      const there = working.get(place) ?? new Map<string, AtWork>();
      const before = there.get(assistant.id);
      const visitor = { ...assistant, at: assistant.at ?? before?.visitor.at };
      clearTimeout(before?.timer);
      const timer = setTimeout(leave, STAYS, place, visitor.id);
      timer.unref();
      there.set(visitor.id, { visitor, timer });
      working.set(place, there);
      if (JSON.stringify(before?.visitor) !== JSON.stringify(visitor)) {
        onMoved(place);
      }
    },
  };
}
