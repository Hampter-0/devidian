import type { DealInput, Person, Poker, PokerSeat } from "@devidian/shared";

export function fakeSeat(
  { id, name }: Pick<Person, "id" | "name">,
  card: string | null = null,
): PokerSeat {
  return { person: { id, name, image: null }, voted: card !== null, card };
}

// The first seat is the one of whoever is signed in.
export function pokerResponse(poker: Poker, url: string, body: unknown) {
  const [own] = poker.seats;
  if (url.endsWith("/card") && own) {
    own.card = (body as { card: string | null }).card;
    own.voted = own.card !== null;
  }
  if (url.endsWith("/reveal")) {
    poker.revealed = true;
  }
  if (url.endsWith("/task")) {
    Object.assign(poker, body as DealInput, { revealed: false });
    poker.seats.forEach((seat) => Object.assign(seat, { voted: false, card: null }));
  }
  const seats = poker.seats.map((seat) => {
    if (poker.revealed || seat === own) {
      return seat;
    }
    return { ...seat, card: null };
  });
  return Response.json({ ...poker, seats });
}
