import { useSyncExternalStore } from "react";

export interface Toast {
  id: number;
  message: string;
  action?: ToastAction;
  // Something didn't work, instead of a success.
  isProblem?: boolean;
}

interface ToastAction {
  label: string;
  onSelect: () => void;
}

const SHOWN_FOR = 4000;

let toasts: Toast[] = [];
let lastId = 0;
const listeners = new Set<() => void>();

function set(next: Toast[]) {
  toasts = next;
  for (const listener of listeners) {
    listener();
  }
}

export function dismissToast(id: number) {
  set(toasts.filter((toast) => toast.id !== id));
}

function show(toast: Omit<Toast, "id">) {
  lastId += 1;
  const id = lastId;
  set([...toasts.filter(({ message }) => message !== toast.message), { id, ...toast }]);
  setTimeout(() => {
    dismissToast(id);
  }, SHOWN_FOR);
}

// Tells in the corner of the screen that something worked; saving again replaces the last one.
export function showToast(message: string, action?: ToastAction) {
  show({ message, action });
}

export function showProblem(message: string) {
  show({ message, isProblem: true });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useToasts() {
  return useSyncExternalStore(subscribe, () => toasts);
}
