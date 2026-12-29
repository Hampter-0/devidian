// Which tasks of a project a branch or a pull request is about, by their number: "dev-42-login" is
// about DEV-42.
export function taskNumbersIn(key: string, ...texts: string[]) {
  const pattern = new RegExp(`(?<![a-z\\d])${key}-(\\d{1,9})(?![a-z\\d])`, "gi");
  const found = texts.flatMap((text) => [...text.matchAll(pattern)].map(([, digits]) => digits));
  return [...new Set(found.map(Number))];
}
