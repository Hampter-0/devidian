import { daysBetween, SPRINT_GOAL_MAX, SPRINT_NAME_MAX, type Sprint } from "@devidian/shared";
import { useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { ChoiceMenu } from "../../../components/ui/ChoiceMenu.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { FormField } from "../../../components/ui/FormField.js";
import { addDays, todayIsoDate } from "../../../lib/iso-date.js";
import { endAfter, suggestedDays, WEEK_CHOICES, weeksOf } from "./sprint-days.js";
import { SprintDateField } from "./SprintDateField.js";
import { useDialogAction } from "./use-dialog-action.js";
import type { SprintActions } from "./use-sprints.js";

const TEXTS = {
  create: { title: "New sprint", button: "Create sprint" },
  edit: { title: "Edit sprint", button: "Save" },
  start: { title: "Start sprint", button: "Start sprint" },
};

interface SprintFormDialogProps {
  mode: keyof typeof TEXTS;
  // Missing for a new one.
  sprint?: Sprint;
  sprints: SprintActions;
  onClose: () => void;
}

// The name, goal and days of a sprint.
export function SprintFormDialog({ mode, sprint, sprints, onClose }: SprintFormDialogProps) {
  const [name, setName] = useState(sprint?.name ?? `Sprint ${String(sprints.list.length + 1)}`);
  const [goal, setGoal] = useState(sprint?.goal ?? "");
  const [days, setDays] = useState(() => {
    const suggested = suggestedDays(sprints.list, todayIsoDate());
    return {
      startDate: sprint?.startDate ?? suggested.startDate,
      endDate: sprint?.endDate ?? suggested.endDate,
    };
  });
  const { pending, failure, run } = useDialogAction(onClose);
  const { title, button } = TEXTS[mode];
  const weeks = weeksOf(days);
  const wrong = days.endDate < days.startDate;

  function save() {
    const input = { name, goal, ...days };
    if (!sprint) {
      return sprints.create(input);
    }
    if (mode === "start") {
      return sprints.start(sprint, input, days);
    }
    return sprints.update(sprint, input);
  }

  return (
    <Dialog
      open
      title={title}
      onOpenChange={onClose}
      footer={
        <Button type="submit" form="sprint-form" disabled={pending || wrong || !name.trim()}>
          {button}
        </Button>
      }
    >
      <form
        id="sprint-form"
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          void run(save);
        }}
      >
        <FormField
          label="Name"
          maxLength={SPRINT_NAME_MAX}
          value={name}
          onChange={(event) => {
            setName(event.target.value);
          }}
        />
        <FormField
          label="Goal"
          placeholder="What should be done at the end?"
          maxLength={SPRINT_GOAL_MAX}
          value={goal}
          onChange={(event) => {
            setGoal(event.target.value);
          }}
        />
        <div className="flex gap-4">
          <SprintDateField
            label="First day"
            value={days.startDate}
            onChange={(startDate) => {
              // It keeps its length.
              const length = daysBetween(days.startDate, days.endDate);
              setDays({ startDate, endDate: addDays(startDate, Math.max(0, length)) });
            }}
          />
          <SprintDateField
            label="Last day"
            value={days.endDate}
            from={days.startDate}
            onChange={(endDate) => {
              setDays({ ...days, endDate });
            }}
          />
        </div>
        <div className="flex items-center gap-1 text-sm text-text-muted">
          Takes
          <ChoiceMenu
            label="Length"
            align="start"
            value={weeks}
            choices={[...WEEK_CHOICES, ...customLength(weeks)]}
            onChange={(next) => {
              if (next > 0) {
                setDays({ ...days, endDate: endAfter(days.startDate, next) });
              }
            }}
          />
        </div>
        {wrong && <Alert>The last day is before the first.</Alert>}
        {failure && <Alert>{failure}</Alert>}
      </form>
    </Dialog>
  );
}

function customLength(weeks: number) {
  if (WEEK_CHOICES.some(({ value }) => value === weeks)) {
    return [];
  }
  return [{ value: weeks, label: "Another length" }];
}
