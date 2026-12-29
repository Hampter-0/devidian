import { act, cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow } from "../../testing/fake-api.js";

type Listener = (event: object) => void;

const phone = vi.hoisted(() => ({
  allowed: "granted",
  listeners: new Map<string, (event: object) => void>(),
  devidian: {
    useFirebase: vi.fn(() => Promise.resolve()),
    showNotification: vi.fn(() => Promise.resolve()),
    leaveServer: vi.fn(() => Promise.resolve()),
  },
  unregister: vi.fn(() => Promise.resolve()),
  removeShown: vi.fn(() => Promise.resolve()),
}));

vi.mock("../../lib/android-bridge.js", () => ({ devidian: phone.devidian }));
vi.mock("@capacitor/push-notifications", () => ({
  PushNotifications: {
    requestPermissions: () => Promise.resolve({ receive: phone.allowed }),
    checkPermissions: () => Promise.resolve({ receive: phone.allowed }),
    addListener: (name: string, listener: Listener) => {
      phone.listeners.set(name, listener);
      return Promise.resolve({ remove: () => Promise.resolve() });
    },
    register: () => {
      phone.listeners.get("registration")?.({ value: "hampter-token-of-the-phone" });
      return Promise.resolve();
    },
    unregister: phone.unregister,
    removeAllDeliveredNotifications: phone.removeShown,
  },
}));

const firebase = { projectId: "hampter-app", senderId: "1", appId: "1:1:android:a", apiKey: "key" };
const pushSwitch = () => screen.findByRole("switch", { name: /Push notifications/ }, slow);

beforeEach(() => {
  localStorage.clear();
  phone.allowed = "granted";
  phone.listeners.clear();
  vi.stubGlobal("androidBridge", {});
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

describe("push in the Android app", () => {
  it("turns on with the Firebase project of the server, and off", async () => {
    const api = installFakeApi({ firebase });
    renderApp("/settings/notifications");
    fireEvent.click(await pushSwitch());
    await screen.findByRole("button", { name: "Send a test notification" });
    expect(phone.devidian.useFirebase).toHaveBeenCalledWith(firebase);
    expect(api.pushDevice).toEqual({ token: "hampter-token-of-the-phone" });

    fireEvent.click(await pushSwitch());
    await waitFor(() => {
      expect(phone.unregister).toHaveBeenCalled();
    });
    expect(api.pushDevice).toBeNull();
  });

  it("says why it can't", async () => {
    installFakeApi();
    renderApp("/settings/notifications");
    expect(await pushSwitch()).toHaveProperty("disabled", true);
    expect(screen.getByText(/isn't set up for push in the Android app/)).toBeDefined();
    cleanup();

    phone.allowed = "denied";
    const api = installFakeApi({ firebase });
    renderApp("/settings/notifications");
    fireEvent.click(await pushSwitch());
    expect(await screen.findByText(/in the settings of your phone/)).toBeDefined();
    expect(api.pushDevice).toBeNull();
  });

  it("opens what you tap on, and shows only a test while you look", async () => {
    installFakeApi({ firebase });
    const router = renderApp("/settings/notifications");
    await pushSwitch();
    await waitFor(() => {
      expect(phone.listeners.has("pushNotificationReceived")).toBe(true);
    });
    expect(phone.removeShown).toHaveBeenCalled();
    const received = (tag: string) => {
      const data = { path: "/inbox", tag };
      phone.listeners.get("pushNotificationReceived")?.({ title: tag, body: "Hi", data });
    };
    received("one");
    received("test");
    expect(phone.devidian.showNotification.mock.calls).toEqual([[{ title: "test", body: "Hi" }]]);

    act(() => {
      const data = { path: "/inbox/activity", tag: "one" };
      phone.listeners.get("pushNotificationActionPerformed")?.({ notification: { data } });
    });
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/inbox/activity");
    });
  });

  it("can go to another server, and signs out first", async () => {
    const api = installFakeApi({ firebase });
    renderApp("/settings/notifications");
    fireEvent.click(await screen.findByRole("button", { name: "Sign out and change" }, slow));
    await waitFor(() => {
      expect(phone.devidian.leaveServer).toHaveBeenCalled();
    });
    expect(api.requests.some(({ url }) => url === "/api/auth/sign-out")).toBe(true);
  });
});
