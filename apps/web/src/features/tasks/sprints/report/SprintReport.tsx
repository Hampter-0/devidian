import type { Sprint } from "@devidian/shared";
import { ChartLine } from "lucide-react";
import { useState } from "react";
import { EmptyState } from "../../../../components/ui/EmptyState.js";
import { Select } from "../../../../components/ui/Select.js";
import { todayIsoDate } from "../../../../lib/iso-date.js";
import { plannable } from "../sprint-groups.js";
import type { SprintView } from "../sprint-view.js";
import { SprintViewSwitch } from "../SprintViewSwitch.js";
import type { TaskViewProps } from "../../use-task-view.js";
import { BurndownChart } from "./BurndownChart.js";
import { ChartCard } from "./ChartCard.js";
import { burndownOf, unitOf, velocityOf } from "./sprint-figures.js";
import { VelocityChart } from "./VelocityChart.js";

interface SprintReportProps extends TaskViewProps {
  initialSprints: Sprint[];
  onView: (view: SprintView) => void;
}

// How the sprints of a project go: the days of one, and one after the other.
export function SprintReport({ initialSprints, onView, ...props }: SprintReportProps) {
  const today = todayIsoDate();
  const tasks = plannable(props.initialTasks, props.projectKey);
  // The active one comes first, then the last completed one.
  const started = initialSprints.filter(({ state }) => state !== "planned");
  const [chosen, setChosen] = useState(started[0]?.id);
  const sprint = started.find(({ id }) => id === chosen);
  const unit = unitOf(tasks, started);
  const burndown = sprint && burndownOf(tasks, sprint, unit, today);
  const results = velocityOf(tasks, initialSprints, unit);
  const hasBurndown = burndown !== undefined && burndown.total > 0;
  const burndownFile = (hasBurndown && `Burndown ${sprint?.name ?? ""}`) || undefined;
  const velocityFile = (results.length > 0 && "Velocity") || undefined;

  return (
    <div className="-mt-4">
      <div className="flex flex-wrap items-center gap-2 px-6 pb-4 md:px-10">
        <SprintViewSwitch view="report" onChange={onView} />
      </div>
      {!sprint && (
        <EmptyState
          icon={<ChartLine />}
          title="Nothing to report yet"
          description="Start a sprint, and its burndown shows up here."
        />
      )}
      {sprint && (
        <div className="max-w-4xl space-y-6 px-6 md:px-10">
          <div className="max-w-xs">
            <Select
              label="Sprint"
              value={sprint.id}
              options={started.map(({ id, name }) => ({ value: id, label: name }))}
              onChange={(event) => {
                setChosen(event.target.value);
              }}
            />
          </div>
          <ChartCard
            title="Burndown"
            fileName={burndownFile}
            description={`How many ${unit} of ${sprint.name} were left at the end of every day.`}
          >
            {burndown && hasBurndown && (
              <BurndownChart key={sprint.id} burndown={burndown} unit={unit} today={today} />
            )}
            {!hasBurndown && (
              <p className="text-sm text-text-muted">There is nothing in this sprint.</p>
            )}
          </ChartCard>
          <ChartCard
            title="Velocity"
            fileName={velocityFile}
            description={`How many ${unit} each completed sprint got done, for planning the next one.`}
          >
            {results.length > 0 && <VelocityChart results={results} unit={unit} />}
            {results.length === 0 && (
              <p className="text-sm text-text-muted">Complete a sprint to see this.</p>
            )}
          </ChartCard>
        </div>
      )}
    </div>
  );
}
