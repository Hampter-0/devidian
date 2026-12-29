import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";

const source = readFileSync(resolve(import.meta.dirname, "../../../../public/sw.js"), "utf8");
const CHROME = "Mozilla/5.0 (Windows NT 10.0) Chrome/140.0.0.0 Safari/537.36";
const SAFARI = "Mozilla/5.0 (iPhone) Version/18.0 Mobile/15E148 Safari/604.1";
const message = { title: "Feed the hampter", body: "Hi", path: "/tasks/DEV-1", tag: "one" };

type Handler = (event: object) => void;

// Runs the worker with only what it touches.
function startWorker({ userAgent = CHROME, focused }: { userAgent?: string; focused?: boolean }) {
  const handlers: Record<string, Handler> = {};
  const page = { focused, focus: vi.fn(() => Promise.resolve()), postMessage: vi.fn() };
  const pages: (typeof page)[] = [];
  if (focused !== undefined) {
    pages.push(page);
  }
  const showNotification = vi.fn(() => Promise.resolve());
  const openWindow = vi.fn(() => Promise.resolve());
  const self = {
    addEventListener: (name: string, handler: Handler) => {
      handlers[name] = handler;
    },
    clients: { matchAll: () => Promise.resolve(pages), openWindow },
    registration: { showNotification },
  };
  const caches = { match: () => Promise.resolve("the offline page") };
  const fetch = () => Promise.reject(new TypeError("Failed to fetch"));
  // eslint-disable-next-line @typescript-eslint/no-implied-eval, @typescript-eslint/no-unsafe-call
  new Function("self", "caches", "navigator", "fetch", source)(self, caches, { userAgent }, fetch);

  async function send(name: string, event: object) {
    const waits: Promise<unknown>[] = [];
    const wait = (promise: Promise<unknown>) => waits.push(promise);
    handlers[name]?.({ ...event, waitUntil: wait, respondWith: wait });
    return Promise.all(waits);
  }
  const push = (data: object) => send("push", { data: { json: () => data } });
  return { page, showNotification, openWindow, send, push };
}

describe("the service worker", () => {
  it("shows a push message, but not to who is looking at the app", async () => {
    const away = startWorker({ focused: false });
    await away.push(message);
    expect(away.showNotification).toHaveBeenCalledWith(
      message.title,
      expect.objectContaining({ body: "Hi", tag: "one", data: { path: message.path } }),
    );
    const looking = startWorker({ focused: true });
    await looking.push(message);
    expect(looking.showNotification).not.toHaveBeenCalled();
    await looking.push({ ...message, tag: "test" });
    expect(looking.showNotification).toHaveBeenCalledOnce();
    const phone = startWorker({ focused: true, userAgent: SAFARI });
    await phone.push(message);
    expect(phone.showNotification).toHaveBeenCalledOnce();
  });

  it("opens the app where the message is about", async () => {
    const notification = { close: vi.fn(), data: { path: message.path } };
    const closed = startWorker({});
    await closed.send("notificationclick", { notification });
    expect(closed.openWindow).toHaveBeenCalledWith(message.path);
    const open = startWorker({ focused: false });
    await open.send("notificationclick", { notification });
    expect(open.page.focus).toHaveBeenCalled();
    expect(open.page.postMessage).toHaveBeenCalledWith({ type: "open", path: message.path });
    expect(notification.close).toHaveBeenCalledTimes(2);
  });

  it("has a page for when there is no connection, only for the app itself", async () => {
    const { send } = startWorker({});
    const visit = (path: string, mode = "navigate") =>
      send("fetch", { request: { mode, url: `https://devidian.example.com${path}` } });
    expect(await visit("/inbox")).toEqual(["the offline page"]);
    expect(await visit("/api/files/1")).toEqual([]);
    expect(await visit("/assets/app.js", "no-cors")).toEqual([]);
  });
});
