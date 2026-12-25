import { names, plain } from "virtual:logos";

// In front of the name, as some logos are called the same as an icon.
const PREFIX = "logo-";

// What people call them in the code of a diagram.
const OTHER_NAMES: Record<string, string> = {
  golang: "go",
  js: "javascript",
  k8s: "kubernetes",
  linux: "linux-tux",
  mongo: "mongodb",
  node: "nodejs",
  postgres: "postgresql",
  py: "python",
  ts: "typescript",
};

const ALL = new Set(names);

// The ones a drawing of an app needs most, shown before anything is typed.
const COMMON = [
  "docker",
  "kubernetes",
  "aws",
  "google-cloud",
  "azure",
  "cloudflare",
  "linux-tux",
  "nginx",
  "git",
  "github",
  "gitlab",
  "postgresql",
  "mysql",
  "mongodb",
  "redis",
  "elasticsearch",
  "kafka",
  "rabbitmq",
  "graphql",
  "terraform",
  "javascript",
  "typescript",
  "nodejs",
  "python",
  "java",
  "go",
  "rust",
  "php",
  "ruby",
  "c-sharp",
  "react",
  "vue",
  "angular",
  "svelte",
  "nextjs",
  "tailwindcss",
  "android",
  "swift",
  "grafana",
  "prometheus",
].filter((name) => ALL.has(name));

export const LOGO_NAMES = [...new Set([...COMMON, ...names])].map((name) => `${PREFIX}${name}`);

export const withoutPrefix = (name: string) => name.replace(PREFIX, "");

const PLAIN = new Set(plain.map((name) => `/logos/${name}.svg`));

// Whether a logo only has the colour that shows on a dark canvas.
export const isPlainLogo = (address: string) => PLAIN.has(address);

export function logoAddress(name: string): string | undefined {
  const short = withoutPrefix(name);
  const known = [short, OTHER_NAMES[short]].find((one) => one !== undefined && ALL.has(one));
  if (!known) {
    return undefined;
  }
  return `/logos/${known}.svg`;
}
