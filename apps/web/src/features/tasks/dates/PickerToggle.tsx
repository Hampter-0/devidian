import type { LucideIcon } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { Tooltip } from "../../../components/ui/Tooltip.js";
import { cn } from "../../../lib/cn.js";

interface PickerToggleProps {
  label: string;
  icon: LucideIcon;
  on: boolean;
  onToggle: () => void;
}

export function PickerToggle({ label, icon: Icon, on, onToggle }: PickerToggleProps) {
  return (
    <Tooltip content={label}>
      <Button
        variant="ghost"
        size="icon"
        aria-label={label}
        aria-pressed={on}
        onClick={onToggle}
        className={cn(on && "bg-obsidian-900 text-obsidian-300 hover:bg-obsidian-900")}
      >
        <Icon />
      </Button>
    </Tooltip>
  );
}
