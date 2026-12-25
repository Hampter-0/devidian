import { cardsOf, taskRef, type Poker, type PokerDeck, type Task } from "@devidian/shared";
import { Spade } from "lucide-react";
import { useEffect, useRef } from "react";
import { Alert } from "../../../../components/ui/Alert.js";
import { Button } from "../../../../components/ui/Button.js";
import { EmptyState } from "../../../../components/ui/EmptyState.js";
import { RichText } from "../../../../components/ui/rich-text/RichText.js";
import { Segments } from "../../../../components/ui/Segments.js";
import { SaveFailed } from "../../components/SaveFailed.js";
import { TaskViewFrame } from "../../components/TaskViewFrame.js";
import { byPosition } from "../../task-order.js";
import { useTaskView, type TaskViewProps } from "../../use-task-view.js";
import { plannable } from "../sprint-groups.js";
import type { SprintView } from "../sprint-view.js";
import { SprintViewSwitch } from "../SprintViewSwitch.js";
import { PokerCard } from "./PokerCard.js";
import { PokerOutcome } from "./PokerOutcome.js";
import { PokerQueue } from "./PokerQueue.js";
import { PokerSeats } from "./PokerSeats.js";
import { usePoker } from "./use-poker.js";

const DECKS: { value: PokerDeck; label: string }[] = [
  { value: "points", label: "Points" },
  { value: "shirts", label: "T-shirts" },
];

// Tasks of a sprint before the ones of the backlog.
function toEstimate(tasks: Task[], projectKey: string) {
  const open = plannable(tasks, projectKey).filter(({ completed }) => !completed);
  const inSprint = (task: Task) => Number(task.sprint === null);
  return open.sort((a, b) => inSprint(a) - inSprint(b) || byPosition(a, b));
}

function readyLabel({ seats }: Poker) {
  const ready = seats.filter(({ voted }) => voted).length;
  return `${String(ready)} of ${String(seats.length)} ready`;
}

interface PlanningPokerProps extends TaskViewProps {
  onView: (view: SprintView) => void;
}

// Estimating tasks together: everyone picks a card, and they are turned at the same time.
export function PlanningPoker({ onView, ...props }: PlanningPokerProps) {
  const { projectKey, userId, people } = props;
  const view = useTaskView({ ...props, layout: "sprints" });
  const { actions } = view.list;
  const { refresh } = view.list;
  const { poker, failed, play, reveal, deal } = usePoker(projectKey);
  const queue = toEstimate(view.tasks, projectKey);
  const taskId = poker?.taskId ?? null;
  const task = view.tasks.find(({ id }) => id === taskId);
  const deck = poker?.deck ?? "points";
  const own = poker?.seats.find(({ person }) => person.id === userId)?.card ?? null;

  // Someone else can have saved an estimate or added a task since.
  const latest = useRef(refresh);
  useEffect(() => {
    latest.current = refresh;
  });
  useEffect(() => {
    if (taskId) {
      void latest.current();
    }
  }, [taskId]);

  async function save(done: Task, points: number) {
    await actions.update(done, { estimate: points });
    const next = queue.find(({ id, estimate }) => id !== done.id && estimate === null);
    await deal(next?.id ?? null, deck);
  }

  return (
    <TaskViewFrame view={view} fill className="-mt-4">
      <div className="flex flex-wrap items-center gap-2 px-6 pb-3 md:px-10">
        <SprintViewSwitch view="poker" onChange={onView} />
        <div className="ml-auto">
          <Segments
            label="Cards"
            value={deck}
            options={DECKS}
            onChange={(next) => void deal(taskId, next)}
          />
        </div>
      </div>
      {view.failed && <SaveFailed />}
      <div className="flex min-h-0 flex-1 flex-col border-t border-border md:flex-row">
        <PokerQueue
          tasks={queue}
          currentId={taskId}
          onPick={(picked) => void deal(picked.id, deck)}
        />
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
          <div className="mx-auto max-w-3xl space-y-8">
            {failed && <Alert>Could not reach the table. Trying again…</Alert>}
            {poker && !task && (
              <EmptyState
                icon={<Spade />}
                title="Pick a task to estimate"
                description="It comes on the table for everyone who has this page open. They each pick a card, and the cards are turned at the same time."
              />
            )}
            {poker && task && (
              <>
                <header className="space-y-2">
                  <p className="text-sm text-text-muted">{taskRef(task.projectKey, task.number)}</p>
                  <h2 className="text-xl font-semibold">
                    <button
                      type="button"
                      className="cursor-pointer text-left hover:underline"
                      onClick={() => {
                        props.onOpen(task);
                      }}
                    >
                      {task.title}
                    </button>
                  </h2>
                  {task.description && (
                    <div className="max-h-60 overflow-y-auto text-sm">
                      <RichText text={task.description} people={people} />
                    </div>
                  )}
                </header>
                <PokerSeats poker={poker} />
                {poker.revealed && (
                  <PokerOutcome
                    poker={poker}
                    onSave={(points) => void save(task, points)}
                    onAgain={() => void deal(task.id, deck)}
                  />
                )}
                {!poker.revealed && (
                  <>
                    <div className="flex flex-col items-center gap-2">
                      <Button
                        disabled={poker.seats.every(({ voted }) => !voted)}
                        onClick={() => void reveal()}
                      >
                        Turn the cards
                      </Button>
                      <p role="status" className="text-xs text-text-muted">
                        {readyLabel(poker)}
                      </p>
                    </div>
                    <div
                      role="group"
                      aria-label="Your cards"
                      className="flex flex-wrap justify-center gap-2"
                    >
                      {cardsOf(deck).map((card) => (
                        <PokerCard
                          key={card}
                          card={card}
                          picked={card === own}
                          onPick={() => {
                            // Picking the same card again takes it back.
                            if (card === own) {
                              void play(null);
                              return;
                            }
                            void play(card);
                          }}
                        />
                      ))}
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </TaskViewFrame>
  );
}
