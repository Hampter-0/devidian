import { X } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import type { ReactNode } from "react";
import { cn } from "../../lib/cn.js";
import { Button } from "./Button.js";

interface DialogProps {
  title: string;
  description?: string;
  trigger?: ReactNode;
  footer?: ReactNode;
  children?: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  // Puts the title in a bar of its own with a line under it.
  titleBar?: boolean;
}

// Radix warns when a dialog has no description unless aria-describedby is explicitly unset.
function descriptionProps(description: string | undefined) {
  if (description) {
    return {};
  }
  return { "aria-describedby": undefined };
}

export function Dialog({
  title,
  description,
  trigger,
  footer,
  children,
  open,
  onOpenChange,
  className,
  titleBar = false,
}: DialogProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      {trigger && <DialogPrimitive.Trigger asChild>{trigger}</DialogPrimitive.Trigger>}
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" />
        <DialogPrimitive.Content
          {...descriptionProps(description)}
          className={cn(
            "fixed top-1/2 left-1/2 z-50 flex max-h-[85dvh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col gap-4 overflow-y-auto rounded-xl border border-border bg-panel p-6 shadow-2xl shadow-black/40",
            className,
          )}
        >
          <div
            className={cn(
              "flex items-start justify-between gap-4",
              titleBar && "-mx-6 -mt-6 h-16 shrink-0 items-center border-b border-border px-6",
            )}
          >
            <div className="flex min-w-0 flex-col gap-1">
              <DialogPrimitive.Title
                className={cn("text-lg font-semibold", titleBar && "truncate text-xl font-medium")}
              >
                {title}
              </DialogPrimitive.Title>
              {description && (
                <DialogPrimitive.Description className="text-sm text-text-muted">
                  {description}
                </DialogPrimitive.Description>
              )}
            </div>
            <DialogPrimitive.Close asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close"
                className={cn("-mt-1 -mr-2", titleBar && "m-0 size-7")}
              >
                <X />
              </Button>
            </DialogPrimitive.Close>
          </div>
          {children}
          {footer && <div className="flex justify-end gap-2">{footer}</div>}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
