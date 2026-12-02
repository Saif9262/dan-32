import {
  cutDeck,
  createDeck32,
  dealHands,
  nextSeatRight,
  shuffleDeck,
} from './deck.ts';
import {
  calculateRoundScoreDeltas,
  checkMatchWinner,
  hasNoCardAbove20,
  isLowBidRoundCanceled,
  isValidBid,
  resolveDealerDraw,
  resolveTrickWinner,
} from './rules.ts';
import type {
  DealerDrawEntry,
  GameConfig,
  GamePhase,
  GameStateSnapshot,
  PlayedCardEntry,
  PlayerSlot,
  ReactionExpression,
  RoundSummary,
  SeatIndex,
  TeaSnackItemId,
  TeaSnackTrayState,
} from '../types/game.ts';

export class Dan32Engine {
  public roomCode: string | null;
  public config: GameConfig;
  public phase: GamePhase = 'dealer_draw';
  public roundNumber = 1;
  public dealerSeat: SeatIndex = 0;
  public turnSeat: SeatIndex = 0;
  public leadSeat: SeatIndex = 0;
  public trickNumber = 1;
  public players: PlayerSlot[];

  private hands: Record<SeatIndex, number[]> = { 0: [], 1: [], 2: [], 3: [] };
  private deck: number[] = [];
  private noHighCardEligible: Record<SeatIndex, boolean> = {
    0: false,
    1: false,
    2: false,
    3: false,
  };
  private noHighCardDecided: Record<SeatIndex, boolean> = {
    0: true,
    1: true,
    2: true,
    3: true,
  };

  public dealerDrawCards: DealerDrawEntry[] = [];
  public dealerDrawCandidates: SeatIndex[] = [0, 1, 2, 3];
  public dealerDrawDeckSlots: number[] = Array.from({ length: 12 }, (_, i) => i);
  private dealerDrawPool: number[] = [];

  public cutDone = false;
  public currentTrick: PlayedCardEntry[] = [];
  public playedCardsInRound: number[] = [];
  public lastTrickWinner: SeatIndex | null = null;
  public lastTrickCards: PlayedCardEntry[] = [];
  private wonTricksBySeat: Record<SeatIndex, number[][]> = { 0: [], 1: [], 2: [], 3: [] };
  public roundHistory: RoundSummary[] = [];
  public winnerSeat: SeatIndex | null = null;
  public statusMessageKey = 'gameplay.selectDealerTitle';
  public statusMessageParams: Record<string, string | number> | undefined = undefined;
  public reconnectSecondsLeft: Record<number, number> = {};

  public teaSnackTray: TeaSnackTrayState = {
    active: false,
    orderedBySeat: null,
    servantStage: 'idle',
    items: {
      tea: 0,
      water: 0,
      biscuits: 0,
      singara: 0,
      nimki: 0,
      piyaju: 0,
      beguni: 0,
      sweets: 0,
    },
    lastActionTimestamp: 0,
    lastActorSeat: null,
    orderSeq: 0,
    clearSeq: 0,
    doorAsking: false,
    doorAskSeq: 0,
    doorDismissSeq: 0,
    doorLastActorName: null,
    doorLastAccepted: null,
  };

  constructor(config: GameConfig, players: PlayerSlot[], roomCode: string | null = null) {
    this.config = { ...config };
    this.players = players.map((p) => ({ ...p }));
    this.roomCode = roomCode;
    this.initDealerDraw([0, 1, 2, 3]);
  }

  public initDealerDraw(candidates: SeatIndex[]): void {
    this.phase = 'dealer_draw';
    this.dealerDrawCandidates = [...candidates];
    this.dealerDrawCards = candidates.map((seat) => ({ seat, card: null }));
    this.dealerDrawDeckSlots = Array.from({ length: 12 }, (_, i) => i);
    this.dealerDrawPool = shuffleDeck(createDeck32()).slice(0, 12);
    this.turnSeat = candidates[0];
    this.statusMessageKey =
      candidates.length === 4 ? 'gameplay.selectDealerTitle' : 'gameplay.selectDealerTie';
    this.statusMessageParams = undefined;
  }

  public pickDealerDrawCard(seat: SeatIndex, slotIndex: number): { ok: boolean; revealedAll: boolean } {
    if (this.phase !== 'dealer_draw') return { ok: false, revealedAll: false };
    if (this.turnSeat !== seat) return { ok: false, revealedAll: false };
    if (!this.dealerDrawCandidates.includes(seat)) return { ok: false, revealedAll: false };
    const entry = this.dealerDrawCards.find((e) => e.seat === seat);
    if (!entry || entry.card !== null) return { ok: false, revealedAll: false };
    if (!this.dealerDrawDeckSlots.includes(slotIndex)) return { ok: false, revealedAll: false };

    const chosenCard = this.dealerDrawPool[slotIndex];
    entry.card = chosenCard;
    this.dealerDrawDeckSlots = this.dealerDrawDeckSlots.filter((s) => s !== slotIndex);

    const remaining = this.dealerDrawCards.filter((e) => e.card === null);
    if (remaining.length > 0) {
      this.turnSeat = remaining[0].seat;
      return { ok: true, revealedAll: false };
    }

    return { ok: true, revealedAll: true };
  }

  public finalizeDealerDraw(): { winnerSeat: SeatIndex | null; tiedSeats: SeatIndex[] } {
    const res = resolveDealerDraw(this.dealerDrawCards);
    if (res.winnerSeat !== null) {
      this.dealerSeat = res.winnerSeat;
      this.startRoundShuffle();
    } else {
      this.initDealerDraw(res.tiedSeats);
    }
    return res;
  }

  public startRoundShuffle(): void {
    this.phase = 'shuffling';
    this.cutDone = false;
    this.currentTrick = [];
    this.lastTrickWinner = null;
    this.lastTrickCards = [];
    this.wonTricksBySeat = { 0: [], 1: [], 2: [], 3: [] };
    this.playedCardsInRound = [];
    this.trickNumber = 1;

    for (const p of this.players) {
      p.bid = null;
      p.tricksWon = 0;
      p.handCount = 0;
      p.reaction = 'neutral';
      p.reactionTimestamp = 0;
    }

    this.hands = { 0: [], 1: [], 2: [], 3: [] };
    this.deck = shuffleDeck(createDeck32());
    this.turnSeat = this.dealerSeat;
    this.statusMessageKey = 'gameplay.shuffling';
    this.statusMessageParams = undefined;
  }

  public advanceToCutting(): void {
    if (this.phase !== 'shuffling') return;
    this.phase = 'cutting';
    const cutter = nextSeatRight(this.dealerSeat);
    this.turnSeat = cutter;
    const cutterPlayer = this.players.find((p) => p.seat === cutter)!;
    this.statusMessageKey = 'gameplay.cutWaiting';
    this.statusMessageParams = { name: cutterPlayer.name };
  }

  public performCut(seat: SeatIndex, cutIndex?: number): boolean {
    if (this.phase !== 'cutting' || seat !== this.turnSeat) return false;
    this.deck = cutDeck(this.deck, cutIndex);
    this.cutDone = true;
    this.phase = 'dealing';
    this.turnSeat = this.dealerSeat;
    this.statusMessageKey = 'gameplay.dealing';
    this.statusMessageParams = undefined;
    return true;
  }

  public completeDealing(): void {
    if (this.phase !== 'dealing') return;
    this.hands = dealHands(this.deck, this.dealerSeat);

    if (this.roundNumber === 1) {
      for (const s of [0, 1, 2, 3] as SeatIndex[]) {
        const p = this.players.find((pl) => pl.seat === s)!;
        p.handCount = this.hands[s].length;
        p.bid = null;
        this.noHighCardEligible[s] = false;
        this.noHighCardDecided[s] = true;
      }

      this.phase = 'playing';
      this.trickNumber = 1;
      this.leadSeat = nextSeatRight(this.dealerSeat);
      this.turnSeat = this.leadSeat;
      const leader = this.players.find((p) => p.seat === this.leadSeat)!;
      this.statusMessageKey = 'gameplay.waitingPlay';
      this.statusMessageParams = { name: leader.name };
      return;
    }

    for (const s of [0, 1, 2, 3] as SeatIndex[]) {
      const p = this.players.find((pl) => pl.seat === s)!;
      p.handCount = this.hands[s].length;
      const eligible = hasNoCardAbove20(this.hands[s]);
      this.noHighCardEligible[s] = eligible;
      this.noHighCardDecided[s] = !eligible;
    }

    this.phase = 'bidding';
    const firstBidder = nextSeatRight(this.dealerSeat);
    this.turnSeat = firstBidder;
    this.leadSeat = firstBidder;
    const bidder = this.players.find((p) => p.seat === firstBidder)!;
    this.statusMessageKey = 'gameplay.bidWaiting';
    this.statusMessageParams = { name: bidder.name };
  }

  public setPlayerReaction(seat: SeatIndex, reaction: ReactionExpression): void {
    const p = this.players.find((pl) => pl.seat === seat);
    if (!p) return;
    p.reaction = reaction;
    p.reactionTimestamp = Date.now();
  }

  public decideNoHighCard(seat: SeatIndex, cancelRound: boolean): { ok: boolean; canceled: boolean } {
    if (this.phase !== 'bidding') return { ok: false, canceled: false };
    if (!this.noHighCardEligible[seat] || this.noHighCardDecided[seat]) {
      return { ok: false, canceled: false };
    }

    this.noHighCardDecided[seat] = true;
    if (!cancelRound) {
      return { ok: true, canceled: false };
    }

    // Cancel the round immediately; other players only learn why if canceled
    const player = this.players.find((p) => p.seat === seat)!;
    this.cancelRound('no_high_card', seat, player.name);
    return { ok: true, canceled: true };
  }

  public submitBid(seat: SeatIndex, bid: number): { ok: boolean; roundOutcome: 'continue_bid' | 'start_play' | 'canceled_low_bids' } {
    if (this.phase !== 'bidding') return { ok: false, roundOutcome: 'continue_bid' };
    if (this.turnSeat !== seat) return { ok: false, roundOutcome: 'continue_bid' };
    if (!isValidBid(bid)) return { ok: false, roundOutcome: 'continue_bid' };

    const player = this.players.find((p) => p.seat === seat)!;
    if (player.bid !== null) return { ok: false, roundOutcome: 'continue_bid' };

    // Automatically mark continue for <=20 if they submitted a bid directly
    this.noHighCardDecided[seat] = true;
    player.bid = bid;
    player.reaction = 'nod';

    const allBid = this.players.every((p) => p.bid !== null);
    if (!allBid) {
      this.turnSeat = nextSeatRight(seat);
      const nextP = this.players.find((p) => p.seat === this.turnSeat)!;
      this.statusMessageKey = 'gameplay.bidWaiting';
      this.statusMessageParams = { name: nextP.name };
      return { ok: true, roundOutcome: 'continue_bid' };
    }

    // Check < 7 cancellation rule
    const { canceled, totalBids } = isLowBidRoundCanceled(this.players.map((p) => p.bid));
    if (canceled) {
      this.cancelRound('low_bids', null, String(totalBids));
      return { ok: true, roundOutcome: 'canceled_low_bids' };
    }

    // Start trick 1 with player on dealer's right
    this.phase = 'playing';
    this.trickNumber = 1;
    this.leadSeat = nextSeatRight(this.dealerSeat);
    this.turnSeat = this.leadSeat;
    const leader = this.players.find((p) => p.seat === this.leadSeat)!;
    this.statusMessageKey = 'gameplay.waitingPlay';
    this.statusMessageParams = { name: leader.name };
    return { ok: true, roundOutcome: 'start_play' };
  }

  private cancelRound(
    reason: 'low_bids' | 'no_high_card',
    canceledBySeat: SeatIndex | null,
    paramVal: string,
  ): void {
    const deltas = calculateRoundScoreDeltas(
      this.players,
      true,
      reason,
      this.config.canceledLowBidAffectsScore,
    );

    const bids: Record<number, number | null> = {};
    const tricksWon: Record<number, number> = {};
    const scoresAfter: Record<number, number> = {};

    for (const p of this.players) {
      p.score += deltas[p.seat];
      bids[p.seat] = p.bid;
      tricksWon[p.seat] = 0;
      scoresAfter[p.seat] = p.score;
    }

    this.roundHistory.push({
      roundNumber: this.roundNumber,
      dealerSeat: this.dealerSeat,
      canceled: true,
      cancelReason: reason,
      canceledBySeat,
      bids,
      tricksWon,
      scoreDeltas: deltas,
      scoresAfter,
    });

    this.phase = 'round_canceled';
    if (reason === 'low_bids') {
      this.statusMessageKey = 'gameplay.roundCanceledLow';
      this.statusMessageParams = { total: paramVal };
    } else {
      this.statusMessageKey = 'gameplay.roundCanceledHigh';
      this.statusMessageParams = { name: paramVal };
    }
  }

  public playCard(
    seat: SeatIndex,
    card: number,
  ): { ok: boolean; trickCompleted: boolean; trickWinner?: SeatIndex } {
    if (this.phase !== 'playing') return { ok: false, trickCompleted: false };
    if (this.turnSeat !== seat) return { ok: false, trickCompleted: false };

    const hand = this.hands[seat];
    const idx = hand.indexOf(card);
    if (idx === -1) return { ok: false, trickCompleted: false };

    // Remove card permanently
    hand.splice(idx, 1);
    const player = this.players.find((p) => p.seat === seat)!;
    player.handCount = hand.length;

    this.currentTrick.push({ seat, card });
    this.playedCardsInRound.push(card);

    if (this.currentTrick.length < 4) {
      this.turnSeat = nextSeatRight(seat);
      const nextP = this.players.find((p) => p.seat === this.turnSeat)!;
      this.statusMessageKey = 'gameplay.waitingPlay';
      this.statusMessageParams = { name: nextP.name };
      return { ok: true, trickCompleted: false };
    }

    // Resolve trick
    const winnerSeat = resolveTrickWinner(this.currentTrick);
    const winner = this.players.find((p) => p.seat === winnerSeat)!;
    winner.tricksWon += 1;

    const sortedCards = [...this.currentTrick].sort((a, b) => b.card - a.card);
    const winningCard = sortedCards[0]?.card ?? 0;
    const secondCard = sortedCards[1]?.card ?? 0;
    const closeMargin = winningCard - secondCard <= 3 && secondCard >= 15;
    const midCardSteal = winningCard <= 24 && winningCard >= 14;
    const winnerPlayOrder = this.currentTrick.findIndex((e) => e.seat === winnerSeat);
    const earlyRiskyWin = winnerPlayOrder < 2 && winningCard <= 27;
    const clutchBidWin =
      winner.bid !== null && winner.tricksWon === winner.bid && this.trickNumber >= 5;
    const isRiskyWin = closeMargin || midCardSteal || earlyRiskyWin || clutchBidWin;
    const nowTs = Date.now();

    for (const p of this.players) {
      if (p.seat === winnerSeat) {
        p.reaction = isRiskyWin && Math.random() < 0.72 ? 'happy' : 'smile';
        p.reactionTimestamp = nowTs + p.seat;
      } else if (p.bid !== null && p.bid - p.tricksWon > 8 - this.trickNumber) {
        p.reaction = Math.random() < 0.52 ? 'crying' : 'angry';
        p.reactionTimestamp = nowTs + p.seat;
      } else {
        p.reaction = 'neutral';
      }
    }

    this.lastTrickWinner = winnerSeat;
    this.lastTrickCards = [...this.currentTrick];
    this.wonTricksBySeat[winnerSeat].push(this.currentTrick.map((e) => e.card));
    this.phase = 'trick_end';
    this.statusMessageKey = 'gameplay.trickWon';
    this.statusMessageParams = { name: winner.name, t: this.trickNumber };

    return { ok: true, trickCompleted: true, trickWinner: winnerSeat };
  }

  public advanceAfterTrick(): { roundEnded: boolean; gameEnded: boolean } {
    if (this.phase !== 'trick_end') return { roundEnded: false, gameEnded: false };

    this.currentTrick = [];

    if (this.trickNumber < 8) {
      this.trickNumber += 1;
      this.leadSeat = this.lastTrickWinner ?? nextSeatRight(this.dealerSeat);
      this.turnSeat = this.leadSeat;
      this.phase = 'playing';
      const leader = this.players.find((p) => p.seat === this.turnSeat)!;
      this.statusMessageKey = 'gameplay.waitingPlay';
      this.statusMessageParams = { name: leader.name };
      return { roundEnded: false, gameEnded: false };
    }

    // End of 8th trick -> Score round
    const deltas = calculateRoundScoreDeltas(
      this.players,
      false,
      null,
      this.config.canceledLowBidAffectsScore,
    );

    const bids: Record<number, number | null> = {};
    const tricksWon: Record<number, number> = {};
    const scoresAfter: Record<number, number> = {};

    const roundEndTs = Date.now();
    for (const p of this.players) {
      p.score += deltas[p.seat];
      bids[p.seat] = p.bid;
      tricksWon[p.seat] = p.tricksWon;
      scoresAfter[p.seat] = p.score;
      if (p.bid !== null && p.tricksWon < p.bid) {
        p.reaction = Math.random() < 0.55 ? 'crying' : 'angry';
        p.reactionTimestamp = roundEndTs + p.seat;
      } else if (p.bid !== null && p.tricksWon >= p.bid) {
        p.reaction = 'happy';
        p.reactionTimestamp = roundEndTs + p.seat;
      } else if (p.bid === null) {
        p.reaction = p.tricksWon >= 3 ? 'happy' : p.tricksWon >= 1 ? 'smile' : 'mild_disappointment';
        p.reactionTimestamp = roundEndTs + p.seat;
      }
    }

    this.roundHistory.push({
      roundNumber: this.roundNumber,
      dealerSeat: this.dealerSeat,
      canceled: false,
      cancelReason: null,
      canceledBySeat: null,
      bids,
      tricksWon,
      scoreDeltas: deltas,
      scoresAfter,
    });

    const winner = checkMatchWinner(this.players, this.config.targetScore);
    if (winner !== null) {
      this.winnerSeat = winner;
      this.phase = 'game_over';
      const winP = this.players.find((p) => p.seat === winner)!;
      this.statusMessageKey = 'gameplay.gameOverTitle';
      this.statusMessageParams = { name: winP.name };
      return { roundEnded: true, gameEnded: true };
    }

    this.phase = 'round_end';
    this.statusMessageKey = 'gameplay.roundEndTitle';
    this.statusMessageParams = { r: this.roundNumber };
    return { roundEnded: true, gameEnded: false };
  }

  public startNextRound(): void {
    if (this.phase !== 'round_end' && this.phase !== 'round_canceled') return;
    this.roundNumber += 1;
    // Dealer always moves one seat to the right
    this.dealerSeat = nextSeatRight(this.dealerSeat);
    this.startRoundShuffle();
  }

  public getPrivateHand(seat: SeatIndex): number[] {
    return [...this.hands[seat]];
  }

  public orderTeaSnacks(seat: SeatIndex, items: Partial<Record<TeaSnackItemId, number>>): void {
    const clean: Record<TeaSnackItemId, number> = {
      tea: Math.max(0, Math.min(8, items.tea ?? 0)),
      water: Math.max(0, Math.min(8, items.water ?? 0)),
      biscuits: Math.max(0, Math.min(12, items.biscuits ?? 0)),
      singara: Math.max(0, Math.min(8, items.singara ?? 0)),
      nimki: Math.max(0, Math.min(12, items.nimki ?? 0)),
      piyaju: Math.max(0, Math.min(8, items.piyaju ?? 0)),
      beguni: Math.max(0, Math.min(8, items.beguni ?? 0)),
      sweets: Math.max(0, Math.min(8, items.sweets ?? 0)),
    };
    const total = Object.values(clean).reduce((a, b) => a + b, 0);
    if (total === 0) return;

    const nextSeq = (this.teaSnackTray.orderSeq ?? 0) + 1;
    const prevAskSeq = this.teaSnackTray.doorAskSeq ?? 0;
    const wasDoorAsking = Boolean(this.teaSnackTray.doorAsking);
    const nextDismissSeq = (this.teaSnackTray.doorDismissSeq ?? 0) + (wasDoorAsking ? 1 : 0);
    const actor = this.players.find((p) => p.seat === seat);
    this.teaSnackTray = {
      active: true,
      orderedBySeat: seat,
      servantStage: 'entering',
      items: clean,
      lastActionTimestamp: Date.now(),
      lastActorSeat: seat,
      orderSeq: nextSeq,
      clearSeq: this.teaSnackTray.clearSeq ?? 0,
      doorAsking: false,
      doorAskSeq: prevAskSeq,
      doorDismissSeq: nextDismissSeq,
      doorLastActorName: wasDoorAsking ? actor?.name ?? null : this.teaSnackTray.doorLastActorName ?? null,
      doorLastAccepted: wasDoorAsking ? true : this.teaSnackTray.doorLastAccepted ?? null,
    };
  }

  public triggerDoorAsk(): boolean {
    if (this.teaSnackTray.active || this.teaSnackTray.doorAsking || this.phase === 'game_over') {
      return false;
    }
    this.teaSnackTray = {
      ...this.teaSnackTray,
      items: { ...this.teaSnackTray.items },
      doorAsking: true,
      doorAskSeq: (this.teaSnackTray.doorAskSeq ?? 0) + 1,
      doorLastActorName: null,
      doorLastAccepted: null,
      lastActionTimestamp: Date.now(),
    };
    return true;
  }

  public respondToDoorAsk(
    seat: SeatIndex,
    accept: boolean,
    items?: Partial<Record<TeaSnackItemId, number>>,
  ): { ok: boolean; actorName: string; accepted: boolean } {
    const actor = this.players.find((p) => p.seat === seat);
    const actorName = actor?.name ?? 'Player';
    if (accept && items) {
      this.orderTeaSnacks(seat, items);
      return { ok: true, actorName, accepted: true };
    }
    if (!this.teaSnackTray.doorAsking) {
      return { ok: false, actorName, accepted: false };
    }
    this.teaSnackTray = {
      ...this.teaSnackTray,
      items: { ...this.teaSnackTray.items },
      doorAsking: false,
      doorDismissSeq: (this.teaSnackTray.doorDismissSeq ?? 0) + 1,
      doorLastActorName: actorName,
      doorLastAccepted: false,
      lastActionTimestamp: Date.now(),
    };
    return { ok: true, actorName, accepted: false };
  }

  public consumeTeaSnack(seat: SeatIndex, item: TeaSnackItemId): boolean {
    if (!this.teaSnackTray.active) return false;
    if (this.teaSnackTray.items[item] <= 0) return false;
    this.teaSnackTray.items[item] -= 1;
    this.teaSnackTray.servantStage = 'idle';
    this.teaSnackTray.lastActionTimestamp = Date.now();
    this.teaSnackTray.lastActorSeat = seat;
    for (const p of this.players) {
      if (p.seat === seat) {
        p.reaction = item === 'tea' || item === 'water' ? 'sip_tea' : 'eat_snack';
      } else if (p.reaction === 'sip_tea' || p.reaction === 'eat_snack') {
        p.reaction = 'neutral';
      }
    }
    return true;
  }

  public clearTeaTray(): boolean {
    if (!this.teaSnackTray.active) return false;
    const nextClearSeq = (this.teaSnackTray.clearSeq ?? 0) + 1;
    this.teaSnackTray = {
      active: false,
      orderedBySeat: null,
      servantStage: 'idle',
      items: {
        tea: 0,
        water: 0,
        biscuits: 0,
        singara: 0,
        nimki: 0,
        piyaju: 0,
        beguni: 0,
        sweets: 0,
      },
      lastActionTimestamp: Date.now(),
      lastActorSeat: null,
      orderSeq: this.teaSnackTray.orderSeq ?? 0,
      clearSeq: nextClearSeq,
      doorAsking: false,
      doorAskSeq: this.teaSnackTray.doorAskSeq ?? 0,
      doorDismissSeq: this.teaSnackTray.doorDismissSeq ?? 0,
      doorLastActorName: this.teaSnackTray.doorLastActorName ?? null,
      doorLastAccepted: this.teaSnackTray.doorLastAccepted ?? null,
    };
    return true;
  }

  /**
   * Produces a strictly scoped snapshot for `viewerSeat`.
   * Opponents' hands and secret <=20 flags are NEVER included.
   */
  public getSnapshotForSeat(viewerSeat: SeatIndex): GameStateSnapshot {
    const dealerDrawPublic: DealerDrawEntry[] =
      this.phase === 'dealer_draw' && this.dealerDrawCards.some((e) => e.card === null)
        ? this.dealerDrawCards.map((e) => ({
            seat: e.seat,
            // Keep unrevealed until all candidates have picked, or show picked status via -1?
            // Spec: "Each player selects one card. The selected cards are revealed."
            card: e.card !== null ? -1 : null,
          }))
        : this.dealerDrawCards.map((e) => ({ ...e }));

    return {
      roomCode: this.roomCode,
      config: { ...this.config },
      phase: this.phase,
      roundNumber: this.roundNumber,
      dealerSeat: this.dealerSeat,
      turnSeat: this.turnSeat,
      leadSeat: this.leadSeat,
      trickNumber: this.trickNumber,
      players: this.players.map((p) => ({
        ...p,
        // Keep AI/opponent reactions neutral about hidden cards during bidding
        reaction: this.phase === 'bidding' && p.seat !== viewerSeat ? 'neutral' : p.reaction,
      })),
      mySeat: viewerSeat,
      myHand: [...this.hands[viewerSeat]],
      canCancelNoHighCard:
        this.phase === 'bidding' &&
        this.noHighCardEligible[viewerSeat] &&
        !this.noHighCardDecided[viewerSeat],
      hasDecidedNoHighCard: this.noHighCardDecided[viewerSeat],
      dealerDrawCards: dealerDrawPublic,
      dealerDrawCandidates: [...this.dealerDrawCandidates],
      dealerDrawDeckSlots: [...this.dealerDrawDeckSlots],
      cutDone: this.cutDone,
      currentTrick: [...this.currentTrick],
      lastTrickWinner: this.lastTrickWinner,
      lastTrickCards: [...this.lastTrickCards],
      wonTricksBySeat: {
        0: this.wonTricksBySeat[0].map((t) => [...t]),
        1: this.wonTricksBySeat[1].map((t) => [...t]),
        2: this.wonTricksBySeat[2].map((t) => [...t]),
        3: this.wonTricksBySeat[3].map((t) => [...t]),
      },
      roundHistory: [...this.roundHistory],
      winnerSeat: this.winnerSeat,
      statusMessageKey:
        this.phase === 'cutting'
          ? viewerSeat === this.turnSeat
            ? 'gameplay.cutPrompt'
            : 'gameplay.cutWaiting'
          : this.statusMessageKey,
      statusMessageParams: this.statusMessageParams ? { ...this.statusMessageParams } : undefined,
      teaSnackTray: {
        ...this.teaSnackTray,
        items: { ...this.teaSnackTray.items },
      },
      reconnectSecondsLeft: { ...this.reconnectSecondsLeft },
    };
  }

  public serialize(): SerializedDan32State {
    return {
      roomCode: this.roomCode,
      config: { ...this.config },
      phase: this.phase,
      roundNumber: this.roundNumber,
      dealerSeat: this.dealerSeat,
      turnSeat: this.turnSeat,
      leadSeat: this.leadSeat,
      trickNumber: this.trickNumber,
      players: this.players.map((p) => ({
        ...p,
        character: { ...p.character },
      })),
      hands: {
        0: [...this.hands[0]],
        1: [...this.hands[1]],
        2: [...this.hands[2]],
        3: [...this.hands[3]],
      },
      deck: [...this.deck],
      noHighCardEligible: { ...this.noHighCardEligible },
      noHighCardDecided: { ...this.noHighCardDecided },
      dealerDrawCards: this.dealerDrawCards.map((d) => ({ ...d })),
      dealerDrawCandidates: [...this.dealerDrawCandidates],
      dealerDrawDeckSlots: [...this.dealerDrawDeckSlots],
      dealerDrawPool: [...this.dealerDrawPool],
      cutDone: this.cutDone,
      currentTrick: this.currentTrick.map((t) => ({ ...t })),
      playedCardsInRound: [...this.playedCardsInRound],
      lastTrickWinner: this.lastTrickWinner,
      lastTrickCards: this.lastTrickCards.map((t) => ({ ...t })),
      wonTricksBySeat: {
        0: this.wonTricksBySeat[0].map((t) => [...t]),
        1: this.wonTricksBySeat[1].map((t) => [...t]),
        2: this.wonTricksBySeat[2].map((t) => [...t]),
        3: this.wonTricksBySeat[3].map((t) => [...t]),
      },
      roundHistory: this.roundHistory.map((r) => ({ ...r })),
      winnerSeat: this.winnerSeat,
      statusMessageKey: this.statusMessageKey,
      statusMessageParams: this.statusMessageParams ? { ...this.statusMessageParams } : undefined,
      reconnectSecondsLeft: { ...this.reconnectSecondsLeft },
      teaSnackTray: {
        ...this.teaSnackTray,
        servantStage: 'idle',
        doorAsking: false,
        items: { ...this.teaSnackTray.items },
      },
      savedAt: Date.now(),
    };
  }

  public static deserialize(state: SerializedDan32State): Dan32Engine {
    const engine = new Dan32Engine(state.config, state.players, state.roomCode);
    engine.phase = state.phase;
    engine.roundNumber = state.roundNumber;
    engine.dealerSeat = state.dealerSeat;
    engine.turnSeat = state.turnSeat;
    engine.leadSeat = state.leadSeat;
    engine.trickNumber = state.trickNumber;
    engine.players = state.players.map((p) => ({
      ...p,
      character: { ...p.character },
      reaction: 'neutral',
      reactionTimestamp: 0,
    }));
    engine.hands = {
      0: [...(state.hands?.[0] ?? [])],
      1: [...(state.hands?.[1] ?? [])],
      2: [...(state.hands?.[2] ?? [])],
      3: [...(state.hands?.[3] ?? [])],
    };
    engine.deck = [...(state.deck ?? [])];
    engine.noHighCardEligible = {
      0: Boolean(state.noHighCardEligible?.[0]),
      1: Boolean(state.noHighCardEligible?.[1]),
      2: Boolean(state.noHighCardEligible?.[2]),
      3: Boolean(state.noHighCardEligible?.[3]),
    };
    engine.noHighCardDecided = {
      0: state.noHighCardDecided?.[0] ?? true,
      1: state.noHighCardDecided?.[1] ?? true,
      2: state.noHighCardDecided?.[2] ?? true,
      3: state.noHighCardDecided?.[3] ?? true,
    };
    engine.dealerDrawCards = (state.dealerDrawCards ?? []).map((d) => ({ ...d }));
    engine.dealerDrawCandidates = [...(state.dealerDrawCandidates ?? [0, 1, 2, 3])];
    engine.dealerDrawDeckSlots = [...(state.dealerDrawDeckSlots ?? [])];
    engine.dealerDrawPool = [...(state.dealerDrawPool ?? [])];
    engine.cutDone = Boolean(state.cutDone);
    engine.currentTrick = (state.currentTrick ?? []).map((t) => ({ ...t }));
    engine.playedCardsInRound = [...(state.playedCardsInRound ?? [])];
    engine.lastTrickWinner = state.lastTrickWinner ?? null;
    engine.lastTrickCards = (state.lastTrickCards ?? []).map((t) => ({ ...t }));
    engine.wonTricksBySeat = {
      0: (state.wonTricksBySeat?.[0] ?? []).map((t) => [...t]),
      1: (state.wonTricksBySeat?.[1] ?? []).map((t) => [...t]),
      2: (state.wonTricksBySeat?.[2] ?? []).map((t) => [...t]),
      3: (state.wonTricksBySeat?.[3] ?? []).map((t) => [...t]),
    };
    engine.roundHistory = (state.roundHistory ?? []).map((r) => ({ ...r }));
    engine.winnerSeat = state.winnerSeat ?? null;
    engine.statusMessageKey = state.statusMessageKey || 'gameplay.selectDealerTitle';
    engine.statusMessageParams = state.statusMessageParams
      ? { ...state.statusMessageParams }
      : undefined;
    engine.reconnectSecondsLeft = { ...(state.reconnectSecondsLeft ?? {}) };
    engine.teaSnackTray = {
      ...engine.teaSnackTray,
      ...(state.teaSnackTray ?? {}),
      servantStage: 'idle',
      doorAsking: false,
      items: {
        ...engine.teaSnackTray.items,
        ...(state.teaSnackTray?.items ?? {}),
      },
    };
    return engine;
  }
}

export interface SerializedDan32State {
  roomCode: string | null;
  config: GameConfig;
  phase: GamePhase;
  roundNumber: number;
  dealerSeat: SeatIndex;
  turnSeat: SeatIndex;
  leadSeat: SeatIndex;
  trickNumber: number;
  players: PlayerSlot[];
  hands: Record<SeatIndex, number[]>;
  deck: number[];
  noHighCardEligible: Record<SeatIndex, boolean>;
  noHighCardDecided: Record<SeatIndex, boolean>;
  dealerDrawCards: DealerDrawEntry[];
  dealerDrawCandidates: SeatIndex[];
  dealerDrawDeckSlots: number[];
  dealerDrawPool: number[];
  cutDone: boolean;
  currentTrick: PlayedCardEntry[];
  playedCardsInRound: number[];
  lastTrickWinner: SeatIndex | null;
  lastTrickCards: PlayedCardEntry[];
  wonTricksBySeat: Record<SeatIndex, number[][]>;
  roundHistory: RoundSummary[];
  winnerSeat: SeatIndex | null;
  statusMessageKey: string;
  statusMessageParams: Record<string, string | number> | undefined;
  reconnectSecondsLeft: Record<number, number>;
  teaSnackTray: TeaSnackTrayState;
  savedAt: number;
}
