// How to write a shortcut such as "K" on this computer.
export function shortcutLabel(key: string) {
  if (/Mac|iPhone|iPad/.test(navigator.userAgent)) {
    return `⌘${key}`;
  }
  return `Ctrl ${key}`;
}
