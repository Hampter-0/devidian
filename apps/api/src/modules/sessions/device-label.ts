// Checked in order: the first three also say "Chrome", Chrome also says "Safari".
const browsers: [RegExp, string][] = [
  [/DevidianApp\//, "Devidian app"],
  [/Edg\//, "Edge"],
  [/OPR\//, "Opera"],
  [/Firefox\/|FxiOS\//, "Firefox"],
  [/Chrome\/|CriOS\//, "Chrome"],
  [/Safari\//, "Safari"],
];

const systems: [RegExp, string][] = [
  [/iPhone|iPad/, "iOS"],
  [/Android/, "Android"],
  [/Windows/, "Windows"],
  [/Mac OS X|Macintosh/, "macOS"],
  [/CrOS/, "ChromeOS"],
  [/Linux/, "Linux"],
];

function firstMatch(userAgent: string, patterns: [RegExp, string][]) {
  return patterns.find(([pattern]) => pattern.test(userAgent))?.[1];
}

export function describeDevice(userAgent: string | null | undefined) {
  const agent = userAgent ?? "";
  const browser = firstMatch(agent, browsers) ?? "Unknown browser";
  const system = firstMatch(agent, systems);
  const mobile = /Mobile|iPhone|Android/.test(agent);
  if (!system) {
    return { label: browser, mobile };
  }
  return { label: `${browser} on ${system}`, mobile };
}
