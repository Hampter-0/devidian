import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listenToBackButton } from "./android-bridge.js";
import { saveFile } from "./save-file.js";

const app = vi.hoisted(() => ({
  back: undefined as ((event: { canGoBack: boolean }) => void) | undefined,
  minimizeApp: vi.fn(() => Promise.resolve()),
  saveFile: vi.fn(() => Promise.resolve({ saved: true })),
}));

vi.mock("@capacitor/core", () => ({ registerPlugin: () => ({ saveFile: app.saveFile }) }));
vi.mock("@capacitor/app", () => ({
  App: {
    addListener: (_name: string, listener: typeof app.back) => {
      app.back = listener;
      return Promise.resolve();
    },
    minimizeApp: app.minimizeApp,
  },
}));

beforeEach(() => {
  vi.stubGlobal("androidBridge", {});
});

afterEach(() => {
  document.body.replaceChildren();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("the back button of the phone", () => {
  it("closes what is open, then goes back, then leaves", async () => {
    await listenToBackButton();
    const goBack = vi.spyOn(window.history, "back").mockReturnValue();
    const keys: string[] = [];
    const dialog = document.createElement("div");
    dialog.setAttribute("role", "dialog");
    document.body.append(dialog);
    document.body.addEventListener("keydown", ({ key }) => keys.push(key), { once: true });
    app.back?.({ canGoBack: true });
    expect(keys).toEqual(["Escape"]);
    expect(goBack).not.toHaveBeenCalled();

    dialog.remove();
    app.back?.({ canGoBack: true });
    expect(goBack).toHaveBeenCalledTimes(1);
    app.back?.({ canGoBack: false });
    expect(app.minimizeApp).toHaveBeenCalled();
  });
});

describe("saving a file", () => {
  it("goes through the phone in the app", async () => {
    await saveFile(new Blob(["Feed the hampter €"], { type: "text/plain" }), "todo.txt");
    expect(app.saveFile).toHaveBeenCalledWith({
      name: "todo.txt",
      type: "text/plain",
      data: Buffer.from("Feed the hampter €").toString("base64"),
    });
  });

  it("is a download in a browser", async () => {
    vi.unstubAllGlobals();
    vi.stubGlobal("URL", { createObjectURL: () => "blob:one", revokeObjectURL: vi.fn() });
    const names: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      names.push(this.download);
    });
    await saveFile(new Blob(["x"]), "canvas.png");
    expect(names).toEqual(["canvas.png"]);
  });
});
