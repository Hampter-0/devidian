import type { AssistantWork, LiveVisitor } from "@devidian/shared";

// An assistant asks one thing at a time and thinks in between.
const STAYS = 30_000;

interface AtWork {
  visitor: LiveVisitor;
  timer: ReturnType<typeof setTimeout>;
}

// Whether it only looks again at the note or board it was on.
function looksAgain(work: AssistantWork, last: AssistantWork | undefined) {
  if (last && "note" in work && "note" in last) {
    return !work.view && last.note === work.note;
  }
  if (last && "board" in work && "board" in last) {
    return !work.sticky && last.board === work.board;
  }
  return false;
}

// Without new work it stays where it was, and looking again changes nothing either.
function placed(assistant: LiveVisitor, before: LiveVisitor | undefined): LiveVisitor {
  const { work, at } = assistant;
  const last = before?.work;
  if (work && !looksAgain(work, last)) {
    return { ...assistant, at, work };
  }
  return { ...assistant, at: before?.at, work: last };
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
    work: (assistant: LiveVisitor, place: string) => {
      const there = working.get(place) ?? new Map<string, AtWork>();
      const before = there.get(assistant.id);
      const visitor = placed(assistant, before?.visitor);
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
