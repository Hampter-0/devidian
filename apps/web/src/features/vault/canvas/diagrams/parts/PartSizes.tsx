import { BarPopover } from "../../BarPopover.js";
import { ChoiceRow } from "../../ChoiceRow.js";
import { SIZES, type PartSize } from "./part-names.js";

export function PartSizes({ size, onPick }: { size: PartSize; onPick: (size: PartSize) => void }) {
  return (
    <BarPopover label="Text size" icon={<span>{SIZES[size]}</span>} className="w-56">
      <ChoiceRow label="Text size" names={SIZES} value={size} onPick={onPick} />
    </BarPopover>
  );
}
