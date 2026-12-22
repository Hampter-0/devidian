import type { ReactNode } from "react";
import { cn } from "../../lib/cn.js";

export const CHIP =
  "flex h-8 cursor-pointer items-center gap-1.5 border border-border px-2.5 text-sm text-text hover:bg-border/70 [&_svg]:size-4 [&_svg]:text-text-muted";
export const CHIP_ACTIVE = "border-obsidian-500 bg-obsidian-500/15";

interface ToggleChipProps {
  active: boolean;
  icon: ReactNode;
  label: string;
  className?: string;
  onClick: () => void;
}

export function ToggleChip({ active, icon, label, className, onClick }: ToggleChipProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(CHIP, "rounded-md", active && CHIP_ACTIVE, className)}
    >
      {icon}
      {label}
    </button>
  );
}
