import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import type { Plugin } from "vite";
import { z } from "zod";

const NAMES = "virtual:logos";
const LARGEST = 100_000;
const LIGHT = "#f5f5f5";

const setSchema = z.object({
  width: z.number(),
  height: z.number(),
  icons: z.record(
    z.string(),
    z.object({ body: z.string(), width: z.number().optional(), height: z.number().optional() }),
  ),
});

function isDark(color: string) {
  let hex = color.slice(1);
  if (hex.length < 6) {
    hex = hex.replace(/./g, "$&$&");
  }
  const [red = 0, green = 0, blue = 0] = [0, 2, 4].map((at) => parseInt(hex.slice(at, at + 2), 16));
  return red * 0.3 + green * 0.59 + blue * 0.11 < 60;
}

const colorsIn = (body: string) => body.match(/#[0-9a-f]{3,8}\b/gi) ?? [];
const isPlain = (body: string) => colorsIn(body).every(isDark);

// A logo that is only black can't be seen on a dark canvas, so it becomes light.
function visible(body: string) {
  const colors = colorsIn(body);
  const own = body.replaceAll("currentColor", LIGHT);
  if (!isPlain(body)) {
    return own;
  }
  const light = colors.reduce((text, color) => text.replaceAll(color, LIGHT), own);
  return `<g fill="${LIGHT}">${light}</g>`;
}

function readLogos() {
  const path = createRequire(import.meta.url).resolve("@iconify-json/logos/icons.json");
  const { icons, width, height } = setSchema.parse(JSON.parse(readFileSync(path, "utf8")));
  const logos = new Map<string, { source: string; plain: boolean }>();
  for (const [name, icon] of Object.entries(icons)) {
    const short = name.replace(/-icon$/, "");
    // The picture says enough without the name that is written in the other one.
    if ((name === short && `${name}-icon` in icons) || icon.body.length > LARGEST) {
      continue;
    }
    const box = `0 0 ${String(icon.width ?? width)} ${String(icon.height ?? height)}`;
    const source = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${box}">${visible(icon.body)}</svg>`;
    logos.set(short, { source, plain: isPlain(icon.body) });
  }
  return logos;
}

// Puts every logo in a file of its own, so that only the ones on screen are loaded.
export function logos(): Plugin {
  let known: ReturnType<typeof readLogos> | undefined;
  const all = () => {
    known ??= readLogos();
    return known;
  };
  return {
    name: "logos",
    resolveId: (id) => {
      if (id === NAMES) {
        return `\0${NAMES}`;
      }
      return undefined;
    },
    load: (id) => {
      if (id === `\0${NAMES}`) {
        const names = [...all().keys()].sort();
        const plain = names.filter((name) => all().get(name)?.plain);
        return `export const names = ${JSON.stringify(names)};\nexport const plain = ${JSON.stringify(plain)};`;
      }
      return undefined;
    },
    generateBundle() {
      all().forEach(({ source }, name) => {
        this.emitFile({ type: "asset", fileName: `logos/${name}.svg`, source });
      });
    },
    configureServer(server) {
      server.middlewares.use("/logos", (request, response, next) => {
        const logo = all().get(request.url?.replace(/^\/|\.svg.*$/g, "") ?? "");
        if (!logo) {
          next();
          return;
        }
        response.setHeader("Content-Type", "image/svg+xml");
        response.end(logo.source);
      });
    },
  };
}
