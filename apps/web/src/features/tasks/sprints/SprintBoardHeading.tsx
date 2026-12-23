import type { Sprint } from "@devidian/shared";
import { Button } from "../../../components/ui/Button.js";
import { todayIsoDate } from "../../../lib/iso-date.js";
import { daysLabel, timeLeft } from "./sprint-days.js";
import type { Totals } from "./sprint-groups.js";
import type { SprintDialogKind } from "./SprintDialogs.js";
import { SprintMenu } from "./SprintMenu.js";
import { SprintProgress } from "./SprintProgress.js";

interface SprintBoardHeadingProps {
  sprint: Sprint;
  totals: Totals;
  onDialog: (kind: SprintDialogKind) => void;
}

// Above the board of the running sprint: how long it takes, how far it is and its goal.
export function SprintBoardHeading({ sprint, totals, onDialog }: SprintBoardHeadingProps) {
  const today = todayIsoDate();
  return (
    <section aria-label="Current sprint" className="px-6 pb-4 md:px-10">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-text-muted">
        <h2 className="text-base font-semibold text-text">{sprint.name}</h2>
        <span>{daysLabel(sprint, today)}</span>
        <span>{timeLeft(sprint, today)}</span>
        <SprintProgress totals={totals} />
        <div className="flex items-center gap-1">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              onDialog("complete");
            }}
          >
            Complete sprint
          </Button>
          <SprintMenu name={sprint.name} onDialog={onDialog} />
        </div>
      </div>
      {sprint.goal && <p className="text-sm text-text-muted">{sprint.goal}</p>}
    </section>
  );
}
