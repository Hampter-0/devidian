// The colour of Devidian itself, for a workspace that didn't pick one.
export const DEFAULT_ACCENT = "#7c5cff";

const WHITE = "#ffffff";
const DARK = "#1c1c1c";
// The lightest background the accent is used on.
const PANEL = "#2a2a2a";

const DEFAULT_TONES = {
  "--color-obsidian-100": "#e6ddff",
  "--color-obsidian-300": "#b9a2ff",
  "--color-obsidian-500": DEFAULT_ACCENT,
  "--color-obsidian-700": "#4c27c4",
  "--color-obsidian-900": "#2a1270",
  "--color-on-accent": WHITE,
};

export type AccentTones = typeof DEFAULT_TONES;

const channels = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));

function mix(from: string, to: string, share: number) {
  const target = channels(to);
  const mixed = channels(from).map((value, index) => {
    const wanted = target[index] ?? value;
    return Math.round(value + (wanted - value) * share)
      .toString(16)
      .padStart(2, "0");
  });
  return `#${mixed.join("")}`;
}

function linear(value: number) {
  const share = value / 255;
  if (share <= 0.04045) {
    return share / 12.92;
  }
  return ((share + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string) {
  const [red = 0, green = 0, blue = 0] = channels(hex).map(linear);
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

// As WCAG counts it: 1 is no difference, 21 is black on white.
export function contrast(one: string, other: string) {
  const lights = [luminance(one), luminance(other)];
  return (Math.max(...lights) + 0.05) / (Math.min(...lights) + 0.05);
}

// The colour itself when it stands out enough, or else the nearest one towards `to` that does.
function readable(color: string, on: string, to: string, wanted: number) {
  for (let share = 0; share < 1; share += 0.04) {
    const next = mix(color, to, share);
    if (contrast(next, on) >= wanted) {
      return next;
    }
  }
  return to;
}

function textOn(color: string) {
  if (contrast(WHITE, color) >= 3) {
    return WHITE;
  }
  return DARK;
}

// Every shade the app uses, made from one colour.
export function accentTones(accent: string | null): AccentTones {
  if (!accent || accent === DEFAULT_ACCENT) {
    return DEFAULT_TONES;
  }
  const main = readable(accent, PANEL, WHITE, 3);
  return {
    "--color-obsidian-100": mix(main, WHITE, 0.8),
    "--color-obsidian-300": readable(mix(main, WHITE, 0.4), PANEL, WHITE, 6),
    "--color-obsidian-500": main,
    "--color-obsidian-700": mix(main, "#000000", 0.35),
    "--color-obsidian-900": mix(main, "#000000", 0.7),
    "--color-on-accent": textOn(main),
  };
}

// For emails, which are white: links in it, and white text on it.
export function accentOnWhite(accent: string | null) {
  return readable(accent ?? DEFAULT_ACCENT, WHITE, "#000000", 4);
}
