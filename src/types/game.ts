export type Language = 'bn' | 'en';

export type AIDifficulty = 'easy' | 'normal' | 'hard' | 'expert';

export type AIPersonality = 'calm' | 'friendly' | 'thoughtful' | 'confident' | 'expressive';

export type RoomEnvironmentId =
  | 'simple_rural'
  | 'traditional_village'
  | 'bamboo_room'
  | 'modern_living'
  | 'luxury_living'
  | 'daytime_courtyard'
  | 'nighttime_baithak';

export type CardThemeId =
  | 'classic_white'
  | 'black_gold'
  | 'modern_blue'
  | 'vintage'
  | 'emerald_green'
  | 'colorful';

export type ClothingStyle =
  | 'panjabi'
  | 'lungi_kurta'
  | 'shirt_pajama'
  | 'tshirt'
  | 'salwar_kameez'
  | 'saree';

export type HairStyle = 'short_parted' | 'curly' | 'bun_classic' | 'long_braid' | 'buzz' | 'swept_back';

export type FacialHairStyle = 'none' | 'stubble' | 'full_beard' | 'moustache' | 'goatee';

export type BodyBuild = 'slim' | 'average' | 'broad';

export interface CharacterCustomization {
  presetId: string;
  gender: 'male' | 'female';
  skinTone: string;
  clothing: ClothingStyle;
  clothingColor: string;
  hairStyle: HairStyle;
  hairColor: string;
  facialHair: FacialHairStyle;
  bodyBuild: BodyBuild;
}

export interface PlayerProfile {
  id: string;
  name: string;
  avatarId: string;
  character: CharacterCustomization;
}

export interface FriendProfile {
  seat: 1 | 2 | 3;
  name: string;
  character: CharacterCustomization;
}

export type GameMode = 'single' | 'online';

export type GamePhase =
  | 'dealer_draw'
  | 'shuffling'
  | 'cutting'
  | 'dealing'
  | 'bidding'
  | 'playing'
  | 'trick_end'
  | 'round_end'
  | 'round_canceled'
  | 'game_over';

export type SeatIndex = 0 | 1 | 2 | 3;

export type ReactionExpression =
  | 'neutral'
  | 'thinking'
  | 'happy'
  | 'mild_disappointment'
  | 'smile'
  | 'nod'
  | 'angry'
  | 'crying'
  | 'sip_tea'
  | 'eat_snack';

export interface PlayerSlot {
  seat: SeatIndex;
  id: string;
  name: string;
  avatarId: string;
  isAI: boolean;
  aiDifficulty: AIDifficulty;
  aiPersonality: AIPersonality;
  character: CharacterCustomization;
  connected: boolean;
  ready: boolean;
  disconnectedAt: number | null;
  aiTakeover: boolean;
  voluntarilyLeft: boolean;
  score: number;
  bid: number | null;
  tricksWon: number;
  handCount: number;
  speaking: boolean;
  voiceLevel: number;
  mutedByLocal: boolean;
  reaction: ReactionExpression;
  reactionTimestamp?: number;
}

export interface PlayedCardEntry {
  seat: SeatIndex;
  card: number;
}

export interface DealerDrawEntry {
  seat: SeatIndex;
  card: number | null;
}

export interface RoundSummary {
  roundNumber: number;
  dealerSeat: SeatIndex;
  canceled: boolean;
  cancelReason: 'low_bids' | 'no_high_card' | null;
  canceledBySeat: SeatIndex | null;
  bids: Record<number, number | null>;
  tricksWon: Record<number, number>;
  scoreDeltas: Record<number, number>;
  scoresAfter: Record<number, number>;
}

export interface GameConfig {
  mode: GameMode;
  targetScore: number; // 30 to 100
  aiDifficulty: AIDifficulty;
  canceledLowBidAffectsScore: boolean;
  roomEnvironment: RoomEnvironmentId;
  cardTheme: CardThemeId;
}

export type TeaSnackItemId =
  | 'tea'
  | 'water'
  | 'biscuits'
  | 'singara'
  | 'nimki'
  | 'piyaju'
  | 'beguni'
  | 'sweets';

export interface TeaSnackTrayState {
  active: boolean;
  orderedBySeat: SeatIndex | null;
  servantStage: 'idle' | 'preparing' | 'entering' | 'placing' | 'asking' | 'leaving';
  items: Record<TeaSnackItemId, number>;
  lastActionTimestamp: number;
  lastActorSeat?: SeatIndex | null;
  orderSeq?: number;
  clearSeq?: number;
  doorAsking?: boolean;
  doorAskSeq?: number;
  doorDismissSeq?: number;
  doorLastActorName?: string | null;
  doorLastAccepted?: boolean | null;
}

export interface ChatMessage {
  id: string;
  seat: SeatIndex | null;
  senderName: string;
  text: string;
  timestamp: number;
  isVoiceTranscript?: boolean;
  isSystem?: boolean;
}

export interface GameStateSnapshot {
  roomCode: string | null;
  config: GameConfig;
  phase: GamePhase;
  roundNumber: number;
  dealerSeat: SeatIndex;
  turnSeat: SeatIndex;
  leadSeat: SeatIndex;
  trickNumber: number; // 1..8
  players: PlayerSlot[];
  /** Private hand belonging ONLY to the requesting player (or seat 0 in single-player) */
  mySeat: SeatIndex;
  myHand: number[];
  /** True only for the player who holds no card > 20 and hasn't decided yet */
  canCancelNoHighCard: boolean;
  hasDecidedNoHighCard: boolean;
  dealerDrawCards: DealerDrawEntry[];
  dealerDrawCandidates: SeatIndex[];
  dealerDrawDeckSlots: number[]; // indices of available mystery cards
  cutDone: boolean;
  currentTrick: PlayedCardEntry[];
  lastTrickWinner: SeatIndex | null;
  lastTrickCards: PlayedCardEntry[];
  wonTricksBySeat: Record<number, number[][]>;
  roundHistory: RoundSummary[];
  winnerSeat: SeatIndex | null;
  statusMessageKey: string;
  statusMessageParams?: Record<string, string | number>;
  teaSnackTray: TeaSnackTrayState;
  reconnectSecondsLeft: Record<number, number>;
}

export type GraphicsQuality = 'low' | 'medium' | 'high';
export type AnimationLevel = 'off' | 'reduced' | 'full';
export type SensitivityLevel = 'low' | 'medium' | 'high';
export type SpeedLevel = 'slow' | 'normal' | 'fast';

export interface GameSettings {
  language: Language;
  graphics: GraphicsQuality;
  animations: AnimationLevel;
  touchCamera: boolean;
  gyroCamera: boolean;
  cameraSensitivity: SensitivityLevel;
  cardSoundVolume: number; // 0..1
  ambientSoundVolume: number; // 0..1
  musicVolume: number; // 0..1
  voiceVolume: number; // 0..1
  reduceAmbientOnMusic: boolean;
  gameSpeed: SpeedLevel;
  cardSize: 'compact' | 'normal' | 'large';
  vibration: boolean;
  targetFps: 30 | 60;
}

export interface PlayerStats {
  totalGames: number;
  wins: number;
  losses: number;
  highestScore: number;
  successfulBids: number;
  totalBids: number;
  currentBidStreak: number;
  bestBidStreak: number;
  tricksWon: number;
  roundsPlayed: number;
  teaCupsConsumed: number;
  snacksConsumed: number;
  achievements: string[];
  dailyChallengeDate: string;
  dailyChallengeProgress: number;
  dailyChallengeCompleted: boolean;
}

export interface CompletedGameRecord {
  id: string;
  dateIso: string;
  mode: GameMode;
  targetScore: number;
  winnerName: string;
  winnerSeat: SeatIndex;
  humanWon: boolean;
  mySeat?: SeatIndex;
  players: Array<{
    seat: SeatIndex;
    name: string;
    finalScore: number;
    isAI: boolean;
  }>;
  rounds: RoundSummary[];
}

export interface LobbyRoomState {
  roomCode: string;
  hostId: string;
  config: GameConfig;
  seats: Array<{
    seat: SeatIndex;
    playerId: string | null;
    name: string;
    avatarId: string;
    character: CharacterCustomization | null;
    ready: boolean;
    connected: boolean;
    isHost: boolean;
  }>;
  started: boolean;
}
