import type { AIDifficulty, AIPersonality, PlayedCardEntry, PlayerSlot, SeatIndex } from '../types/game.ts';

export interface AIPlayContext {
  mySeat: SeatIndex;
  hand: number[];
  currentTrick: PlayedCardEntry[];
  playedCardsInRound: number[];
  players: PlayerSlot[];
  trickNumber: number;
  difficulty: AIDifficulty;
  personality: AIPersonality;
}

function getPersonalityBidBias(personality: AIPersonality): number {
  switch (personality) {
    case 'confident':
      return 0.35;
    case 'expressive':
      return 0.15;
    case 'calm':
      return 0.0;
    case 'friendly':
      return -0.05;
    case 'thoughtful':
      return -0.15;
  }
}

/**
 * Evaluates whether AI should exercise the private <=20 cancellation option.
 * Uses only the AI's own hand.
 */
export function decideAINoHighCardCancel(
  hand: number[],
  difficulty: AIDifficulty,
  personality: AIPersonality,
): boolean {
  const maxCard = Math.max(...hand);
  const avg = hand.reduce((a, b) => a + b, 0) / hand.length;

  if (difficulty === 'easy') {
    return maxCard <= 16;
  }
  if (personality === 'confident' && maxCard >= 19 && avg >= 11) {
    return false;
  }
  // Strategic players cancel weak <=20 hands since winning even 1-2 tricks is risky
  return maxCard <= 19 || avg < 10.5;
}

/**
 * Estimates expected tricks based solely on the AI's own 8 cards and visible previous bids.
 */
export function decideAIBid(
  hand: number[],
  previousBids: Array<number | null>,
  difficulty: AIDifficulty,
  personality: AIPersonality,
): number {
  const sorted = [...hand].sort((a, b) => b - a);
  let expected = 0;

  for (let i = 0; i < sorted.length; i++) {
    const c = sorted[i];
    if (c >= 30) expected += 0.96;
    else if (c >= 27) expected += 0.85;
    else if (c >= 24) expected += 0.68;
    else if (c >= 21) expected += 0.48;
    else if (c >= 17) expected += 0.25;
    else if (c >= 13) expected += 0.1;
    else expected += 0.02;
  }

  // Synergy bonus for consecutive top-heavy control
  if (sorted[0] >= 29 && sorted[1] >= 25) {
    expected += 0.2;
  }

  // Account for table competition in hard/expert modes
  const existingSum = previousBids.reduce<number>((s, b) => s + (b ?? 0), 0);
  const bidCount = previousBids.filter((b) => b !== null).length;

  if ((difficulty === 'hard' || difficulty === 'expert') && bidCount >= 2) {
    if (existingSum >= 7) {
      expected -= 0.25; // Aggressive table -> harder to steal mid-card tricks
    } else if (existingSum <= 3 && bidCount === 3) {
      expected += 0.15;
    }
  }

  expected += getPersonalityBidBias(personality);

  if (difficulty === 'easy') {
    const noise = (Math.random() - 0.5) * 1.6;
    expected += noise;
  } else if (difficulty === 'normal') {
    const noise = (Math.random() - 0.5) * 0.7;
    expected += noise;
  } else if (difficulty === 'hard') {
    // Slightly conservative to protect bid bonus
    expected -= 0.12;
  } else {
    // Expert protects positive bid EV
    expected -= 0.2;
  }

  const bid = Math.round(expected);
  return Math.max(1, Math.min(8, bid));
}

function getUnseenHigherCount(card: number, hand: number[], playedCardsInRound: number[]): number {
  const seen = new Set<number>([...hand, ...playedCardsInRound]);
  let higher = 0;
  for (let c = card + 1; c <= 32; c++) {
    if (!seen.has(c)) higher++;
  }
  return higher;
}

/**
 * Strategic card selection using only public table state + AI's own hand.
 */
export function decideAICardPlay(ctx: AIPlayContext): number {
  const sortedAsc = [...ctx.hand].sort((a, b) => a - b);
  if (sortedAsc.length === 1) return sortedAsc[0];

  const me = ctx.players.find((p) => p.seat === ctx.mySeat)!;
  const tricksLeft = sortedAsc.length;
  const isFreePlay = me.bid === null;
  const myBid = me.bid ?? tricksLeft;
  const needed = isFreePlay ? tricksLeft : myBid - me.tricksWon;

  // Easy AI: semi-greedy with occasional mistakes
  if (ctx.difficulty === 'easy') {
    if (ctx.currentTrick.length === 0) {
      return Math.random() < 0.5 ? sortedAsc[sortedAsc.length - 1] : sortedAsc[0];
    }
    const highestOnTable = Math.max(...ctx.currentTrick.map((t) => t.card));
    const winners = sortedAsc.filter((c) => c > highestOnTable);
    if (winners.length > 0 && Math.random() < 0.7) {
      return winners[0];
    }
    return sortedAsc[0];
  }

  // Leading a trick
  if (ctx.currentTrick.length === 0) {
    if (needed <= 0) {
      // Already met bid — shed lowest card so we don't accidentally give away control or waste tops
      return sortedAsc[0];
    }

    // Check if our highest card is guaranteed boss (0 unseen higher cards)
    const topCard = sortedAsc[sortedAsc.length - 1];
    const unseenAboveTop = getUnseenHigherCount(topCard, ctx.hand, ctx.playedCardsInRound);

    if (unseenAboveTop === 0 && (needed >= tricksLeft || ctx.difficulty === 'expert')) {
      return topCard;
    }

    // If we still need multiple tricks and have a strong second-highest card, draw out boss cards or lead mid-high
    if (ctx.difficulty === 'hard' || ctx.difficulty === 'expert') {
      if (needed === 1 && unseenAboveTop <= 1) {
        return topCard;
      }
      // Lead a low-mid probe card when we have plenty of tricks left and want opponents to spend high cards
      if (tricksLeft > needed + 1 && sortedAsc.length >= 3) {
        return sortedAsc[1];
      }
    }

    return sortedAsc[sortedAsc.length - 1];
  }

  // Following in a trick
  const highestOnTable = Math.max(...ctx.currentTrick.map((t) => t.card));
  const seatsRemainingAfterMe = 3 - ctx.currentTrick.length;
  const winningCards = sortedAsc.filter((c) => c > highestOnTable);

  if (winningCards.length === 0) {
    // Cannot win this trick -> dump lowest card
    return sortedAsc[0];
  }

  if (needed <= 0) {
    // Bid already fulfilled! Dump a card that stays UNDER highestOnTable if possible, else lowest
    const losingCards = sortedAsc.filter((c) => c < highestOnTable);
    if (losingCards.length > 0) {
      // Dump highest losing card to safely shed mid trash
      return losingCards[losingCards.length - 1];
    }
    return sortedAsc[0];
  }

  // We need tricks and CAN beat the table
  if (seatsRemainingAfterMe === 0) {
    // Last to play: win as cheaply as possible!
    return winningCards[0];
  }

  // Others still to play after me
  const cheapestWinner = winningCards[0];
  const unseenAboveCheapest = getUnseenHigherCount(cheapestWinner, ctx.hand, ctx.playedCardsInRound);

  if (ctx.difficulty === 'normal') {
    return cheapestWinner;
  }

  // Hard / Expert: decide whether to win with cheapestWinner or step up to a safer winner
  if (unseenAboveCheapest === 0) {
    return cheapestWinner;
  }

  // If cheapestWinner is likely to get over-trumped and we have a much safer high card while desperately needing tricks
  const safestWinner = winningCards[winningCards.length - 1];
  const unseenAboveSafest = getUnseenHigherCount(safestWinner, ctx.hand, ctx.playedCardsInRound);

  if (needed >= tricksLeft - 1 && unseenAboveSafest <= 1) {
    return safestWinner;
  }

  // If cheapestWinner is barely higher than highestOnTable (e.g., within 3) and seats remain, consider saving mid-high or committing smartly
  if (winningCards.length >= 2 && unseenAboveCheapest > seatsRemainingAfterMe * 2 && tricksLeft > needed + 1) {
    // Save weak mid-winner or dump lowest if table is already too hot
    if (highestOnTable >= 25 && cheapestWinner <= 27 && sortedAsc[0] <= 12) {
      return sortedAsc[0];
    }
  }

  return cheapestWinner;
}
