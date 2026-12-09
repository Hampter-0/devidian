export function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0];
  if (!first) {
    return "?";
  }

  const last = words.at(-1);
  if (words.length === 1 || !last) {
    return first.slice(0, 2).toUpperCase();
  }

  return (first.charAt(0) + last.charAt(0)).toUpperCase();
}
