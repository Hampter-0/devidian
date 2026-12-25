import { createContext } from "react";

// The keys of the projects you can see; what looks like a task of another one stays text.
export const TaskKeysContext = createContext<string[]>([]);

// Text in turns: plain at even places, a task such as DEV-42 at odd ones.
export function splitTaskRefs(text: string, keys: string[]) {
  if (keys.length === 0) {
    return [text];
  }
  return text.split(new RegExp(`(?<![\\w-])((?:${keys.join("|")})-[1-9]\\d{0,8})(?![\\w-])`));
}
