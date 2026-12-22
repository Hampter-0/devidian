import { useSyncExternalStore } from "react";

export interface Toast {
  id: number;
  message: string;
  action?: ToastAction;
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

// Tells in the corner of the screen that something worked; saving again replaces the last one.
export function showToast(message: string, action?: ToastAction) {
  lastId += 1;
  const id = lastId;
  set([...toasts.filter((toast) => toast.message !== message), { id, message, action }]);
  setTimeout(() => {
    dismissToast(id);
  }, SHOWN_FOR);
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
