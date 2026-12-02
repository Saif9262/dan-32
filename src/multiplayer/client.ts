import type {
  CharacterCustomization,
  ChatMessage,
  GameConfig,
  GameStateSnapshot,
  LobbyRoomState,
  ReactionExpression,
  SeatIndex,
  TeaSnackItemId,
} from '../types/game.ts';

export type ServerMessage =
  | {
      type: 'room:joined';
      roomCode: string;
      seat: SeatIndex;
      playerId: string;
      sessionToken: string;
      lobby: LobbyRoomState;
      chatHistory?: ChatMessage[];
    }
  | { type: 'room:error'; message: string }
  | { type: 'lobby:state'; lobby: LobbyRoomState }
  | { type: 'lobby:chat'; message: ChatMessage }
  | { type: 'game:state'; snapshot: GameStateSnapshot }
  | { type: 'game:chat'; message: ChatMessage }
  | { type: 'voice:state'; seat: SeatIndex; speaking: boolean; voiceLevel: number }
  | { type: 'voice:peer_ready'; seat: SeatIndex }
  | { type: 'rtc:signal'; fromSeat: SeatIndex; signal: unknown };

export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private listeners = new Set<(msg: ServerMessage) => void>();
  private reconnectTimer: number | null = null;
  private lastJoinPayload: {
    roomCode: string;
    playerId: string;
    name: string;
    avatarId: string;
    character: CharacterCustomization;
  } | null = null;

  public connect(): Promise<void> {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return Promise.resolve();
    }
    return new Promise((resolve, reject) => {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${proto}//${window.location.host}/ws`;
      const socket = new WebSocket(url);
      this.ws = socket;

      socket.onopen = () => {
        if (this.lastJoinPayload) {
          this.send({ type: 'room:join', ...this.lastJoinPayload });
        }
        resolve();
      };
      socket.onerror = (err) => {
        reject(err);
      };
      socket.onmessage = (ev) => {
        try {
          const msg = JSON.parse(String(ev.data)) as ServerMessage;
          this.listeners.forEach((fn) => fn(msg));
        } catch {
          // ignore malformed messages
        }
      };
      socket.onclose = () => {
        if (this.lastJoinPayload && this.reconnectTimer === null) {
          this.reconnectTimer = window.setTimeout(() => {
            this.reconnectTimer = null;
            this.connect().catch(() => {});
          }, 2000);
        }
      };
    });
  }

  public onMessage(fn: (msg: ServerMessage) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  public send(payload: Record<string, unknown>): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify(payload));
  }

  public async createRoom(params: {
    playerId: string;
    name: string;
    avatarId: string;
    character: CharacterCustomization;
    config: GameConfig;
  }): Promise<void> {
    await this.connect();
    this.send({ type: 'room:create', ...params });
  }

  public async joinRoom(params: {
    roomCode: string;
    playerId: string;
    name: string;
    avatarId: string;
    character: CharacterCustomization;
  }): Promise<void> {
    this.lastJoinPayload = params;
    await this.connect();
    this.send({ type: 'room:join', ...params });
  }

  public rememberActiveRoom(params: {
    roomCode: string;
    playerId: string;
    name: string;
    avatarId: string;
    character: CharacterCustomization;
  }): void {
    this.lastJoinPayload = params;
  }

  public setReady(ready: boolean): void {
    this.send({ type: 'lobby:ready', ready });
  }

  public updateConfig(config: Partial<GameConfig>): void {
    this.send({ type: 'lobby:update_config', config });
  }

  public startGame(): void {
    this.send({ type: 'lobby:start' });
  }

  public leaveRoom(): void {
    this.lastJoinPayload = null;
    this.send({ type: 'lobby:leave' });
  }

  public pickDealerCard(slotIndex: number): void {
    this.send({ type: 'game:dealer_pick', slotIndex });
  }

  public completeShuffle(): void {
    this.send({ type: 'game:complete_shuffle' });
  }

  public cutDeck(cutIndex?: number): void {
    this.send({ type: 'game:cut_deck', cutIndex });
  }

  public decideNoHighCard(cancelRound: boolean): void {
    this.send({ type: 'game:no_high_card_decision', cancelRound });
  }

  public submitBid(bid: number): void {
    this.send({ type: 'game:submit_bid', bid });
  }

  public playCard(card: number): void {
    this.send({ type: 'game:play_card', card });
  }

  public nextRound(): void {
    this.send({ type: 'game:next_round' });
  }

  public orderTeaSnacks(items: Partial<Record<TeaSnackItemId, number>>): void {
    this.send({ type: 'game:order_tea_snacks', items });
  }

  public consumeTeaSnack(item: TeaSnackItemId): void {
    this.send({ type: 'game:consume_tea_snack', item });
  }

  public clearTeaTray(): void {
    this.send({ type: 'game:clear_tea_tray' });
  }

  public sendReaction(reaction: ReactionExpression): void {
    this.send({ type: 'game:reaction', reaction });
  }

  public sendLobbyChat(text: string): void {
    this.send({ type: 'lobby:chat', text });
  }

  public sendGameChat(text: string, isVoiceTranscript = false): void {
    this.send({ type: 'game:chat', text, isVoiceTranscript });
  }

  public respondToDoorAsk(accept: boolean, items?: Partial<Record<TeaSnackItemId, number>>): void {
    this.send({ type: 'game:door_ask_respond', accept, items });
  }

  public sendVoiceActivity(speaking: boolean, level: number): void {
    this.send({ type: 'voice:activity', speaking, level });
  }

  public sendRtcSignal(targetSeat: SeatIndex, signal: unknown): void {
    this.send({ type: 'rtc:signal', targetSeat, signal });
  }

  public disconnect(): void {
    this.lastJoinPayload = null;
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}

export const multiplayerClient = new MultiplayerClient();
