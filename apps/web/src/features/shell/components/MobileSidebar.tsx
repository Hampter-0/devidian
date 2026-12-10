import { Dialog as DialogPrimitive } from "radix-ui";
import type { ReactNode } from "react";
import { Sidebar } from "./Sidebar.js";

interface MobileSidebarProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userMenu?: ReactNode;
}

export function MobileSidebar({ open, onOpenChange, userMenu }: MobileSidebarProps) {
  function close() {
    onOpenChange(false);
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-black/60 md:hidden" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed inset-y-0 left-0 z-50 shadow-2xl shadow-black/50 md:hidden"
        >
          <DialogPrimitive.Title className="sr-only">Navigation</DialogPrimitive.Title>
          <Sidebar
            collapsed={false}
            onNavigate={close}
            onClose={close}
            userMenu={userMenu}
            className="w-72"
          />
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
