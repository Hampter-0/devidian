import { createVerify } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { serviceAccountSchema } from "../../config/firebase-env.js";
import { firebaseKey, serviceAccountFile } from "../../testing/firebase-files.js";
import { createSendToApp } from "./firebase-sender.js";

const device = { token: "hampter-token-of-the-phone" };
const message = { title: "Feed the hampter", body: "Today", path: "/tasks/DEV-1", tag: "one" };
const google = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();
const tokenAnswer = () => Response.json({ access_token: "secret", expires_in: 3600 });
const failure = (status: number, errorCode: string) =>
  Response.json({ error: { status: "X", details: [{ errorCode }] } }, { status });

const send = () => createSendToApp(serviceAccountSchema.parse(JSON.stringify(serviceAccountFile)));

beforeEach(() => {
  google.mockReset();
  vi.stubGlobal("fetch", google);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("messages through Firebase", () => {
  it("are signed with the service account", async () => {
    google.mockResolvedValueOnce(tokenAnswer()).mockResolvedValueOnce(Response.json({}));
    expect(await send()(device, message)).toBe("sent");

    const [tokenUrl, asked] = google.mock.calls[0] ?? [];
    expect(tokenUrl).toBe("https://oauth2.googleapis.com/token");
    const assertion = (asked?.body as URLSearchParams).get("assertion") ?? "";
    const [header, claims, signature] = assertion.split(".");
    const check = createVerify("RSA-SHA256").update(`${header ?? ""}.${claims ?? ""}`);
    expect(check.verify(firebaseKey, signature ?? "", "base64url")).toBe(true);

    const [url, sent] = google.mock.calls[1] ?? [];
    expect(url).toBe("https://fcm.googleapis.com/v1/projects/hampter-app/messages:send");
    expect(sent?.headers).toMatchObject({ authorization: "Bearer secret" });
    expect(JSON.parse(sent?.body as string)).toEqual({
      message: {
        token: device.token,
        notification: { title: "Feed the hampter", body: "Today" },
        data: { path: "/tasks/DEV-1", tag: "one" },
        android: { priority: "HIGH", ttl: "86400s", notification: { tag: "one" } },
      },
    });
  });

  it("ask Google for a token once an hour, also when many go at once", async () => {
    vi.useFakeTimers();
    google.mockImplementation((url) => {
      if (url.includes("oauth2")) {
        return Promise.resolve(tokenAnswer());
      }
      return Promise.resolve(Response.json({}));
    });
    const asked = () => google.mock.calls.filter(([url]) => url.includes("oauth2")).length;
    const toApp = send();
    await Promise.all([toApp(device, message), toApp(device, message)]);
    expect(asked()).toBe(1);
    vi.advanceTimersByTime(56 * 60 * 1000);
    await toApp(device, message);
    expect(asked()).toBe(2);
  });

  it("tell when the app is gone, and fail on the rest", async () => {
    const toApp = send();
    google.mockResolvedValueOnce(new Response("no", { status: 401 }));
    await expect(toApp(device, message)).rejects.toThrow(/refused the Firebase service account/);
    google.mockResolvedValueOnce(tokenAnswer());
    google.mockResolvedValueOnce(failure(404, "UNREGISTERED"));
    expect(await toApp(device, message)).toBe("gone");
    google.mockResolvedValueOnce(failure(403, "SENDER_ID_MISMATCH"));
    expect(await toApp(device, message)).toBe("gone");
    google.mockResolvedValueOnce(failure(503, "UNAVAILABLE"));
    await expect(toApp(device, message)).rejects.toThrow("Firebase answered with 503");
    google.mockResolvedValueOnce(new Response("not json", { status: 500 }));
    await expect(toApp(device, message)).rejects.toThrow("Firebase answered with 500");
  });
});
