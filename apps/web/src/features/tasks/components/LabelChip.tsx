import type { Label } from "@devidian/shared";
import { ColorChip } from "../../../components/ui/ColorChip.js";

export function LabelChip({ label, className }: { label: Label; className?: string }) {
  return <ColorChip name={label.name} color={label.color} className={className} />;
}
