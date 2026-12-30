import { readFileSync } from "node:fs";
import type { Workspace } from "@devidian/shared";
import { describe, expect, it } from "vitest";
import { brandedManifest, brandedPage } from "./branded-page.js";

const html = readFileSync(new URL("../../../web/index.html", import.meta.url), "utf8");
const manifest = readFileSync(
  new URL("../../../../public/site.webmanifest", import.meta.url),
  "utf8",
);
const plain: Workspace = { name: "Hampter Inc", logoUrl: null, iconUrl: null, accent: null };
const page = (changes: Partial<Workspace> = {}) =>
  brandedPage(html, { ...plain, ...changes }, "https://work.example.com");

describe("the page of a workspace", () => {
  it("has its name, icon and colour before the app starts", () => {
    const branded = page({ iconUrl: "/api/workspace/icon/hampter.png", accent: "#e11d48" });

    expect(branded).toContain("<title>Hampter Inc</title>");
    expect(branded).toContain('property="og:title" content="Hampter Inc"');
    expect(branded).toContain("--color-obsidian-500:#e11d48");
    expect(branded.match(/rel="icon"/g)).toHaveLength(1);
    expect(branded).toContain('<link rel="icon" href="/api/workspace/icon/hampter.png" />');
    expect(branded).toContain(
      'property="og:image" content="https://work.example.com/api/workspace/icon/hampter.png"',
    );
  });

  it("can't be broken by the name", () => {
    const branded = page({ name: '</title><script>alert("$&")</script>' });

    expect(branded).not.toContain("<script>alert");
    expect(branded).toContain("$&amp;");
  });

  it("shows its logo in the tab without an icon, and else the one of Devidian", () => {
    expect(page({ logoUrl: "/api/workspace/logo/hampter.svg" })).toContain(
      'rel="icon" href="/api/workspace/logo/hampter.svg"',
    );
    expect(page()).toContain('href="/favicon.svg"');
    expect(page()).toContain('<html lang="en">');
  });

  it("installs under its own name and icon", () => {
    const iconUrl = "/api/workspace/icon/hampter.png";

    expect(brandedManifest(manifest, { ...plain, iconUrl })).toMatchObject({
      name: "Hampter Inc",
      short_name: "Hampter Inc",
      start_url: "/",
      icons: [{ src: iconUrl, sizes: "512x512" }],
    });
    expect(brandedManifest(manifest, plain)).toMatchObject({
      icons: [{ src: "/icon-192.png" }, {}, {}],
    });
  });
});
