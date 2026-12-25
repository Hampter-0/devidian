import {
  liveEventSchema,
  type LiveEvent,
  type LiveMessage,
  type LivePointer,
  type LiveVisitor,
} from "@devidian/shared";

const FIRST_RETRY = 1000;
const LAST_RETRY = 30_000;

export interface LiveListener {
  // Something was saved there by someone else, or may have been while the line was down.
  onChanged?: (taskIds: string[] | undefined) => void;
  onVisitors?: (visitors: LiveVisitor[]) => void;
  onText?: (event: Extract<LiveEvent, { type: "joined" | "write" | "caret" }>) => void;
  onPointer?: (id: string, pointer: LivePointer) => void;
}

let socket: WebSocket | undefined;
let id: string | undefined;
let started = false;
let missed = false;
let retryIn = FIRST_RETRY;
let retry: ReturnType<typeof setTimeout> | undefined;
let telling = false;

const places = new Map<string, Set<LiveListener>>();
const visitors = new Map<string, LiveVisitor[]>();
const inbox = new Set<() => void>();
const chats = new Set<(roomId: string | undefined) => void>();
const states = new Set<() => void>();

// Goes along with every change this page saves; undefined while there is no line.
export const liveId = () => id;

// Before the first try there is no telling yet.
export const isLineDown = () => socket?.readyState === WebSocket.CLOSED;

export function sendLive(message: LiveMessage) {
  if (id && socket?.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(message));
  }
}

function setId(next: string | undefined) {
  if (next === id) {
    return;
  }
  id = next;
  for (const listener of states) {
    listener();
  }
}

// Once for everything that mounts and unmounts at the same moment.
function tellPlaces() {
  if (telling) {
    return;
  }
  telling = true;
  queueMicrotask(() => {
    telling = false;
    sendLive({ type: "watch", places: [...places.keys()] });
  });
}

function catchUp() {
  for (const listeners of places.values()) {
    for (const listener of listeners) {
      listener.onChanged?.(undefined);
    }
  }
  for (const listener of inbox) {
    listener();
  }
  for (const listener of chats) {
    listener(undefined);
  }
}

function setVisitors(place: string, list: LiveVisitor[]) {
  visitors.set(place, list);
  for (const listener of places.get(place) ?? []) {
    listener.onVisitors?.(list);
  }
}

function handle(event: LiveEvent) {
  if (event.type === "ready") {
    retryIn = FIRST_RETRY;
    setId(event.id);
    tellPlaces();
    if (missed) {
      missed = false;
      catchUp();
    }
    return;
  }
  if (event.type === "inbox") {
    for (const listener of inbox) {
      listener();
    }
    return;
  }
  if (event.type === "chat") {
    for (const listener of chats) {
      listener(event.roomId);
    }
    return;
  }
  if (event.type === "visitors") {
    setVisitors(event.place, event.visitors);
    return;
  }
  for (const listener of places.get(event.place) ?? []) {
    if (event.type === "changed") {
      listener.onChanged?.(event.taskIds);
    } else if (event.type === "pointer") {
      listener.onPointer?.(event.id, event.pointer);
    } else {
      listener.onText?.(event);
    }
  }
}

function connect() {
  const opened = new WebSocket(`${window.location.origin.replace(/^http/, "ws")}/api/live`);
  socket = opened;
  opened.onmessage = ({ data }) => {
    const event = liveEventSchema.safeParse(JSON.parse(String(data)));
    if (event.success && socket === opened) {
      handle(event.data);
    }
  };
  opened.onclose = () => {
    if (socket !== opened) {
      return;
    }
    if (id) {
      missed = true;
    }
    setId(undefined);
    for (const place of visitors.keys()) {
      setVisitors(place, []);
    }
    retry = setTimeout(connect, retryIn);
    retryIn = Math.min(retryIn * 2, LAST_RETRY);
  };
}

// Keeps a line to the server for as long as the app is open.
export function startLive() {
  if (started) {
    return;
  }
  started = true;
  connect();
}

export function stopLive() {
  started = false;
  clearTimeout(retry);
  const last = socket;
  socket = undefined;
  last?.close();
  setId(undefined);
  visitors.clear();
}

export function watchPlace(place: string, listener: LiveListener) {
  const listeners = places.get(place) ?? new Set();
  listeners.add(listener);
  places.set(place, listeners);
  if (listeners.size === 1) {
    tellPlaces();
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && places.get(place) === listeners) {
      places.delete(place);
      visitors.delete(place);
      tellPlaces();
    }
  };
}

export const visitorsOf = (place: string) => visitors.get(place);

export function watchInbox(listener: () => void) {
  inbox.add(listener);
  return () => {
    inbox.delete(listener);
  };
}

// For what this page changed in a chat itself.
export function changedHere(roomId: string) {
  for (const listener of chats) {
    listener(roomId);
  }
}

// Gives the chat something happened in; undefined when anything may have happened.
export function watchChats(listener: (roomId: string | undefined) => void) {
  chats.add(listener);
  return () => {
    chats.delete(listener);
  };
}

export function onLiveState(listener: () => void) {
  states.add(listener);
  return () => {
    states.delete(listener);
  };
}

export function sendPointer(place: string, pointer: LivePointer) {
  sendLive({ type: "pointer", place, pointer });
}

// Which note on a board, or thread in a chat, you are typing in.
export function tellTyping(place: string, on: string | null) {
  sendLive({ type: "typing", place, on });
}
