import type { FieldOption } from "@devidian/shared";
import { ColorChip } from "../../../components/ui/ColorChip.js";

export function OptionChip({ option, className }: { option: FieldOption; className?: string }) {
  return <ColorChip name={option.name} color={option.color} className={className} />;
}
