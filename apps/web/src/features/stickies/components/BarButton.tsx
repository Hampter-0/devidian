import type { ComponentProps } from "react";
import { Button } from "../../../components/ui/Button.js";

type BarButtonProps = Omit<ComponentProps<typeof Button>, "variant" | "size"> & { label: string };

// A button with only an icon, in one of the bars on the board.
export function BarButton({ label, ...props }: BarButtonProps) {
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      className="aria-pressed:bg-border/70 aria-pressed:text-text"
      {...props}
    />
  );
}
