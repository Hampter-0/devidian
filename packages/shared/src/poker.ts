import { z } from "zod";
import { personSchema } from "./people.js";

export const POKER_DECKS = ["points", "shirts"] as const;
export const pokerDeckSchema = z.enum(POKER_DECKS);

export const UNSURE = "?";
export const BREAK = "break";

// Every card with the points it stands for; the last two of a deck stand for none.
const CARDS: Record<PokerDeck, [string, number | null][]> = {
  points: [0, 1, 2, 3, 5, 8, 13, 21].map((points) => [String(points), points]),
  shirts: [
    ["XS", 1],
    ["S", 2],
    ["M", 3],
    ["L", 5],
    ["XL", 8],
    ["XXL", 13],
  ],
};

export function cardsOf(deck: PokerDeck) {
  return [...CARDS[deck].map(([card]) => card), UNSURE, BREAK];
}

export function pointsOfCard(deck: PokerDeck, card: string) {
  return CARDS[deck].find(([name]) => name === card)?.[1] ?? null;
}

export const pokerSeatSchema = z.object({
  person: personSchema,
  voted: z.boolean(),
  // Null until everyone's cards are turned; your own you always see.
  card: z.string().nullable(),
});

// The table of a project, where one task is estimated at a time.
export const pokerSchema = z.object({
  taskId: z.string().nullable(),
  deck: pokerDeckSchema,
  revealed: z.boolean(),
  // Who is there now, and who left after picking a card.
  seats: z.array(pokerSeatSchema),
});

export const playCardSchema = z.object({ card: z.string().max(10).nullable() });

// Another task, or the same one again; either way the cards are taken back.
export const dealSchema = z.object({ taskId: z.uuid().nullable(), deck: pokerDeckSchema });

export type PokerDeck = z.infer<typeof pokerDeckSchema>;
export type PokerSeat = z.infer<typeof pokerSeatSchema>;
export type Poker = z.infer<typeof pokerSchema>;
export type DealInput = z.infer<typeof dealSchema>;
