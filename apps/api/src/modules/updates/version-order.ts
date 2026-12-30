const partsOf = (version: string) => version.replace(/^v/, "").split(".").map(Number);

export function compareVersions(a: string, b: string) {
  const [ours, theirs] = [partsOf(a), partsOf(b)];
  for (const index of [0, 1, 2]) {
    const difference = (ours[index] ?? 0) - (theirs[index] ?? 0);
    if (difference !== 0) {
      return difference;
    }
  }
  return 0;
}
