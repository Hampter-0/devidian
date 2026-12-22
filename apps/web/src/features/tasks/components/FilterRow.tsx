import { X } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { FilterControl, type FilterControlProps } from "./FilterControl.js";

export type { FilterOptions } from "./FilterControl.js";

// One filter in the panel: what it filters on, its value and a button to remove it.
export function FilterRow(props: FilterControlProps & { onRemove: () => void }) {
  const { field } = props;
  return (
    <div className="flex items-center gap-2">
      <span className="flex w-40 shrink-0 items-center gap-2 text-sm text-text-muted [&_svg]:size-4">
        {field.icon}
        {field.label}
      </span>
      <FilterControl {...props} />
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Remove ${field.label} filter`}
        className="ml-auto size-8"
        onClick={props.onRemove}
      >
        <X />
      </Button>
    </div>
  );
}
