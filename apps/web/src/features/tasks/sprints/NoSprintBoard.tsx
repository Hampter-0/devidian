import { Rocket } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { EmptyState } from "../../../components/ui/EmptyState.js";
import type { SprintView } from "./sprint-view.js";
import { SprintViewSwitch } from "./SprintViewSwitch.js";

export function NoSprintBoard({ onView }: { onView: (view: SprintView) => void }) {
  return (
    <div className="-mt-4">
      <div className="flex px-6 pb-3 md:px-10">
        <SprintViewSwitch view="board" onChange={onView} />
      </div>
      <EmptyState
        icon={<Rocket />}
        title="No sprint is running"
        description="Plan a sprint and start it. Its tasks then show here, in the columns of your board."
        action={
          <Button
            size="sm"
            onClick={() => {
              onView("planning");
            }}
          >
            Go to planning
          </Button>
        }
      />
    </div>
  );
}
