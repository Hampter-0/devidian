import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow } from "../../testing/fake-api.js";

const device = {
  endpoint: "https://fcm.googleapis.com/fcm/send/hampter",
  keys: { p256dh: "BKey", auth: "secret" },
};

function installBrowser(permission: NotificationPermission, answer = permission) {
  const subscription = {
    options: { applicationServerKey: null },
    toJSON: () => device,
    unsubscribe: vi.fn(() => Promise.resolve(true)),
  };
  let current: typeof subscription | null = null;
  const pushManager = {
    getSubscription: () => Promise.resolve(current),
    subscribe: vi.fn(() => {
      current = subscription;
      return Promise.resolve(subscription);
    }),
  };
  const shown = { close: vi.fn() };
  const registration = { pushManager, getNotifications: () => Promise.resolve([shown]) };
  const workers = Object.assign(new EventTarget(), {
    ready: Promise.resolve(registration),
    getRegistration: () => Promise.resolve(registration),
  });
  const notification = {
    permission,
    requestPermission: () => {
      notification.permission = answer;
      return Promise.resolve(answer);
    },
  };
  vi.stubGlobal("Notification", notification);
  vi.stubGlobal("PushManager", vi.fn());
  Object.defineProperty(navigator, "serviceWorker", { value: workers, configurable: true });
  return { workers, pushManager, subscription, shown };
}

const pushSwitch = () => screen.findByRole("switch", { name: /Push notifications/ }, slow);

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, "serviceWorker");
});

describe("push on this device", () => {
  it("turns on, sends a test and turns off", async () => {
    const { pushManager, subscription } = installBrowser("default", "granted");
    const api = installFakeApi();
    renderApp("/settings/notifications");
    fireEvent.click(await pushSwitch());
    fireEvent.click(await screen.findByRole("button", { name: "Send a test notification" }));
    expect(pushManager.subscribe).toHaveBeenCalledWith({
      userVisibleOnly: true,
      applicationServerKey: "BPublicKey",
    });
    expect(api.pushDevice).toEqual(device);
    await waitFor(() => {
      expect(api.requests.at(-1)?.url).toBe("/api/push/test");
    });

    fireEvent.click(await pushSwitch());
    await waitFor(() => {
      expect(screen.queryByRole("button", { name: "Send a test notification" })).toBeNull();
    });
    expect(api.pushDevice).toBeNull();
    expect(subscription.unsubscribe).toHaveBeenCalled();
  });

  it("says why it can't", async () => {
    installFakeApi();
    renderApp("/settings/notifications");
    expect(await pushSwitch()).toHaveProperty("disabled", true);
    expect(screen.getByText(/can't show push notifications/)).toBeDefined();
    cleanup();

    installBrowser("default", "denied");
    renderApp("/settings/notifications");
    fireEvent.click(await pushSwitch());
    expect(await screen.findByText(/Your browser blocks notifications/)).toBeDefined();
  });

  it("comes back after signing in again, only for the same person", async () => {
    const browser = installBrowser("default", "granted");
    installFakeApi();
    renderApp("/settings/notifications");
    fireEvent.click(await pushSwitch());
    await screen.findByRole("button", { name: "Send a test notification" });
    cleanup();

    const next = installFakeApi();
    renderApp("/settings/notifications");
    await pushSwitch();
    await waitFor(() => {
      expect(next.pushDevice).toEqual(device);
    });
    cleanup();

    localStorage.setItem("devidian-push", "someone-else");
    browser.pushManager.subscribe.mockClear();
    const other = installFakeApi();
    renderApp("/settings/notifications");
    await pushSwitch();
    expect(other.pushDevice).toBeNull();
    expect(browser.pushManager.subscribe).not.toHaveBeenCalled();
  });

  it("opens what you click on and clears the rest", async () => {
    const { workers, shown } = installBrowser("default");
    installFakeApi();
    const router = renderApp("/settings/notifications");
    await pushSwitch();
    await waitFor(() => {
      expect(shown.close).toHaveBeenCalled();
    });
    act(() => {
      const event = (path: string) => new MessageEvent("message", { data: { type: "open", path } });
      workers.dispatchEvent(event("https://example.com"));
      workers.dispatchEvent(event("/inbox/activity"));
    });
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/inbox/activity");
    });
  });

  it("names the other devices and has a switch per kind", async () => {
    const phone = { id: "phone", device: "Chrome on Android", mobile: true, current: false };
    const api = installFakeApi({ otherPushDevices: [phone] });
    renderApp("/settings/notifications");
    const section = within(await screen.findByRole("region", { name: "On this device" }, slow));
    expect(section.getByText(/Chrome on Android/)).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Push on your devices for Comments" }));
    await waitFor(() => {
      expect(api.notificationChanges.own.channels?.commented).toEqual({
        app: true,
        email: true,
        push: false,
      });
    });
  });
});
