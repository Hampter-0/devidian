const BUSY = 3000;
const INPUTS = ["pointerdown", "keydown", "wheel"] as const;

let started = false;
let lastInput = 0;
let followed: string | undefined;
const listeners = new Set<() => void>();

function setFollowed(id: string | undefined) {
  if (followed === id) {
    return;
  }
  followed = id;
  for (const listener of listeners) {
    listener();
  }
}

function start() {
  if (started) {
    return;
  }
  started = true;
  for (const input of INPUTS) {
    window.addEventListener(
      input,
      () => {
        lastInput = Date.now();
        setFollowed(undefined);
      },
      { capture: true, passive: true },
    );
  }
}

// Whether you are doing something yourself, so the page shouldn't move under your hands.
export const isBusy = () => Date.now() - lastInput < BUSY;

// Goes along with an assistant until you do something yourself.
export function follow(id: string) {
  start();
  setFollowed(id);
}

export const followedNow = () => followed;

export function onFollowed(listener: () => void) {
  start();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
