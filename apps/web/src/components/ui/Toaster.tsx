import { CircleAlert, CircleCheck, X } from "lucide-react";
import { dismissToast, useToasts } from "./toasts.js";

// Shows the toasts; the root route renders one.
export function Toaster() {
  const toasts = useToasts();
  return (
    <div
      role="status"
      className="pointer-events-none fixed right-4 bottom-4 z-[70] flex flex-col gap-2 print:hidden"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto flex min-w-72 items-center gap-3 rounded-xl border border-border bg-panel-raised py-3 pr-2 pl-4 text-sm font-medium shadow-xl shadow-black/40 transition duration-200 starting:translate-y-3 starting:opacity-0"
        >
          {toast.isProblem && <CircleAlert className="size-5 shrink-0 text-warning" />}
          {!toast.isProblem && <CircleCheck className="size-5 shrink-0 text-success" />}
          <span className="flex-1">{toast.message}</span>
          {toast.action && (
            <button
              type="button"
              onClick={() => {
                toast.action?.onSelect();
                dismissToast(toast.id);
              }}
              className="cursor-pointer rounded-md px-2 py-1 text-obsidian-300 hover:bg-border/70"
            >
              {toast.action.label}
            </button>
          )}
          <button
            type="button"
            aria-label="Dismiss"
            onClick={() => {
              dismissToast(toast.id);
            }}
            className="flex size-7 cursor-pointer items-center justify-center rounded-md text-text-muted hover:bg-border/70 hover:text-text"
          >
            <X className="size-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
