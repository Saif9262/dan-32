import type { DealerDrawEntry, PlayedCardEntry, PlayerSlot, SeatIndex } from '../types/game.ts';

export function resolveDealerDraw(
  entries: DealerDrawEntry[],
): { winnerSeat: SeatIndex | null; tiedSeats: SeatIndex[] } {
  let maxCard = -1;
  for (const entry of entries) {
    if (entry.card !== null && entry.card > maxCard) {
      maxCard = entry.card;
    }
  }
  const topSeats = entries.filter((e) => e.card === maxCard).map((e) => e.seat);
  if (topSeats.length === 1) {
    return { winnerSeat: topSeats[0], tiedSeats: [] };
  }
  return { winnerSeat: null, tiedSeats: topSeats };
}

export function hasNoCardAbove20(hand: number[]): boolean {
  return hand.length === 8 && hand.every((card) => card <= 20);
}

export function isValidBid(bid: number): boolean {
  return Number.isInteger(bid) && bid >= 1 && bid <= 8;
}

export function isLowBidRoundCanceled(bids: Array<number | null>): {
  canceled: boolean;
  totalBids: number;
} {
  const totalBids = bids.reduce<number>((sum, b) => sum + (b ?? 0), 0);
  return {
    canceled: totalBids < 7,
    totalBids,
  };
}

export function resolveTrickWinner(trick: PlayedCardEntry[]): SeatIndex {
  if (trick.length === 0) {
    throw new Error('Cannot resolve empty trick');
  }
  let best = trick[0];
  for (let i = 1; i < trick.length; i++) {
    if (trick[i].card > best.card) {
      best = trick[i];
    }
  }
  return best.seat;
}

export function calculateRoundScoreDeltas(
  players: PlayerSlot[],
  canceled: boolean,
  cancelReason: 'low_bids' | 'no_high_card' | null,
  canceledLowBidAffectsScore: boolean,
): Record<number, number> {
  const deltas: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };

  if (canceled) {
    if (cancelReason === 'low_bids' && canceledLowBidAffectsScore) {
      for (const p of players) {
        const bid = p.bid ?? 0;
        deltas[p.seat] = -bid;
      }
    }
    return deltas;
  }

  for (const p of players) {
    if (p.bid === null) {
      deltas[p.seat] = p.tricksWon;
      continue;
    }
    const bid = p.bid;
    if (p.tricksWon >= bid) {
      deltas[p.seat] = bid;
    } else {
      deltas[p.seat] = -bid;
    }
  }
  return deltas;
}

/**
 * Target score rule:
 * Game ends only when at least one player reaches/exceeds targetScore AND
 * occupies 1st place uniquely (no tie at the top).
 */
export function checkMatchWinner(players: PlayerSlot[], targetScore: number): SeatIndex | null {
  let maxScore = -Infinity;
  for (const p of players) {
    if (p.score > maxScore) {
      maxScore = p.score;
    }
  }
  if (maxScore < targetScore) {
    return null;
  }
  const topPlayers = players.filter((p) => p.score === maxScore);
  if (topPlayers.length === 1) {
    return topPlayers[0].seat;
  }
  return null;
}
