import { useState } from "react";

export interface DialogControls {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// For a dialog with a button of its own that something else can open too, such as a menu.
export function useDialogControls(controls?: DialogControls): DialogControls {
  const [open, onOpenChange] = useState(false);
  return controls ?? { open, onOpenChange };
}
