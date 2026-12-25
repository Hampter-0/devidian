import { ESTIMATE_POINTS, pointsOfCard, type Poker } from "@devidian/shared";

// What the turned cards say; undefined when nobody gave points.
export function resultOf({ deck, seats }: Pick<Poker, "deck" | "seats">) {
  const points = seats
    .flatMap(({ card }) => (card && pointsOfCard(deck, card)) ?? [])
    .filter((value) => typeof value === "number")
    .sort((a, b) => a - b);
  const [lowest] = points;
  const highest = points.at(-1);
  if (lowest === undefined || highest === undefined) {
    return undefined;
  }
  const average = points.reduce((sum, value) => sum + value, 0) / points.length;
  // The card at or just above the average, as work is seldom less than it looks.
  const suggested = [0, ...ESTIMATE_POINTS].find((value) => value >= average) ?? highest;
  return { lowest, highest, average, suggested, agreed: lowest === highest };
}
