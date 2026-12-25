import { PROJECT_COLORS } from "@devidian/shared";

// The same person has the same colour on everyone's screen.
export function personColor(userId: string) {
  let sum = 0;
  for (const letter of userId) {
    sum = (sum * 31 + letter.charCodeAt(0)) % 9973;
  }
  return PROJECT_COLORS[sum % PROJECT_COLORS.length] ?? "#7c5cff";
}
