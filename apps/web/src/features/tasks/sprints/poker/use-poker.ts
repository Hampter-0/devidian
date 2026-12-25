import type { Poker, PokerDeck } from "@devidian/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import { showProblem } from "../../../../components/ui/toasts.js";
import { ApiError } from "../../../../lib/api.js";
import { watchPlace } from "../../../../lib/live/live-connection.js";
import { useLiveLine } from "../../../../lib/live/use-live-line.js";
import { dealTask, playCard, revealCards, takeSeat } from "./poker.api.js";

const EVERY = 2000;
// With a line to the server only to say that you are still there.
const EVERY_LIVE = 5000;

// The poker table of a project, asked for again and again while the page is on the screen.
export function usePoker(projectKey: string) {
  const [poker, setPoker] = useState<Poker>();
  const [failed, setFailed] = useState(false);
  const turn = useRef(0);
  const line = useLiveLine();

  // Answers can pass each other; only the one to the last question counts.
  const ask = useCallback(async (question: () => Promise<Poker>) => {
    turn.current += 1;
    const mine = turn.current;
    const answer = await question();
    if (mine === turn.current) {
      setPoker(answer);
      setFailed(false);
    }
  }, []);

  useEffect(() => {
    function look() {
      if (document.visibilityState === "visible") {
        ask(() => takeSeat(projectKey)).catch(() => {
          setFailed(true);
        });
      }
    }
    look();
    let every = EVERY;
    if (line) {
      every = EVERY_LIVE;
    }
    const timer = setInterval(look, every);
    const stop = watchPlace(`poker:${projectKey}`, { onChanged: look, onVisitors: look });
    return () => {
      clearInterval(timer);
      stop();
    };
  }, [projectKey, ask, line]);

  async function change(action: () => Promise<Poker>) {
    try {
      await ask(action);
    } catch (error) {
      // Someone turned the cards at the same moment, which the next look shows.
      if (!(error instanceof ApiError && error.status === 409)) {
        showProblem("Something went wrong. Try again.");
      }
    }
  }

  return {
    poker,
    failed,
    play: (card: string | null) => change(() => playCard(projectKey, card)),
    reveal: () => change(() => revealCards(projectKey)),
    deal: (taskId: string | null, deck: PokerDeck) =>
      change(() => dealTask(projectKey, { taskId, deck })),
  };
}
