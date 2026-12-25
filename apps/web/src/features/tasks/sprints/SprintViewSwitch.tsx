import { Segments } from "../../../components/ui/Segments.js";
import type { SprintView } from "./sprint-view.js";

interface SprintViewSwitchProps {
  view: SprintView;
  onChange: (view: SprintView) => void;
}

export function SprintViewSwitch({ view, onChange }: SprintViewSwitchProps) {
  return (
    <Segments
      label="Sprint view"
      value={view}
      options={[
        { value: "board", label: "Board" },
        { value: "planning", label: "Planning" },
        { value: "poker", label: "Poker" },
        { value: "report", label: "Report" },
      ]}
      onChange={onChange}
    />
  );
}
