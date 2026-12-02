import type { SeatIndex } from '../types/game.ts';

export function createDeck32(): number[] {
  const deck: number[] = [];
  for (let i = 1; i <= 32; i++) {
    deck.push(i);
  }
  return deck;
}

function getRandomInt(maxExclusive: number): number {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    const buf = new Uint32Array(1);
    const limit = Math.floor(0xffffffff / maxExclusive) * maxExclusive;
    let rand = 0;
    do {
      globalThis.crypto.getRandomValues(buf);
      rand = buf[0];
    } while (rand >= limit);
    return rand % maxExclusive;
  }
  return Math.floor(Math.random() * maxExclusive);
}

export function shuffleDeck(deck: number[]): number[] {
  const copy = [...deck];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = getRandomInt(i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

/**
 * Cuts the deck into two portions at `cutIndex` (defaults to near middle 10..22)
 * and places the lower portion on top of the upper portion.
 */
export function cutDeck(deck: number[], cutIndex?: number): number[] {
  const idx =
    typeof cutIndex === 'number' && cutIndex >= 4 && cutIndex <= deck.length - 4
      ? cutIndex
      : 10 + getRandomInt(deck.length - 20);
  const upper = deck.slice(0, idx);
  const lower = deck.slice(idx);
  return [...lower, ...upper];
}

export function nextSeatRight(seat: SeatIndex): SeatIndex {
  return ((seat + 1) % 4) as SeatIndex;
}

/**
 * Deals 32 cards one by one starting from the seat on the dealer's right.
 * Returns sorted hands (ascending or descending for easy mobile scanning).
 */
export function dealHands(deck: number[], dealerSeat: SeatIndex): Record<SeatIndex, number[]> {
  const hands: Record<SeatIndex, number[]> = {
    0: [],
    1: [],
    2: [],
    3: [],
  };

  let targetSeat = nextSeatRight(dealerSeat);
  for (let i = 0; i < deck.length; i++) {
    hands[targetSeat].push(deck[i]);
    targetSeat = nextSeatRight(targetSeat);
  }

  for (const s of [0, 1, 2, 3] as SeatIndex[]) {
    hands[s].sort((a, b) => a - b);
  }

  return hands;
}
