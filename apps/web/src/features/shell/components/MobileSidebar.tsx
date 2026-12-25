import { Dialog as DialogPrimitive } from "radix-ui";
import type { Workspace } from "@devidian/shared";
import type { ReactNode } from "react";
import { Sidebar } from "./Sidebar.js";

interface MobileSidebarProps {
  workspace: Workspace;
  open: boolean;
  unread?: number;
  unreadMessages?: number;
  onOpenChange: (open: boolean) => void;
  userMenu?: ReactNode;
  projects?: (onNavigate?: () => void) => ReactNode;
}

export function MobileSidebar({
  workspace,
  open,
  unread,
  unreadMessages,
  onOpenChange,
  userMenu,
  projects,
}: MobileSidebarProps) {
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
            workspace={workspace}
            collapsed={false}
            unread={unread}
            unreadMessages={unreadMessages}
            onNavigate={close}
            onClose={close}
            userMenu={userMenu}
            projects={projects}
            className="w-72"
          />
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
