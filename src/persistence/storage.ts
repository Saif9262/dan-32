import type {
  CharacterCustomization,
  CompletedGameRecord,
  FriendProfile,
  GameConfig,
  GameSettings,
  Language,
  PlayerProfile,
  PlayerStats,
  RoomEnvironmentId,
  CardThemeId,
} from '../types/game.ts';
import type { SerializedDan32State } from '../engine/gameController.ts';

const KEYS = {
  PROFILE: 'dan32_profile_v1',
  FRIENDS: 'dan32_friends_v1',
  SETTINGS: 'dan32_settings_v1',
  STATS: 'dan32_stats_v1',
  HISTORY: 'dan32_history_v1',
  SETUP: 'dan32_setup_v1',
  SAVED_GAME: 'dan32_saved_single_v1',
};

export const CHARACTER_PRESETS: Array<{
  id: string;
  labelEn: string;
  labelBn: string;
  character: CharacterCustomization;
}> = [
  {
    id: 'tariq',
    labelEn: 'Tariq (Panjabi)',
    labelBn: 'তারিক (পাঞ্জাবি)',
    character: {
      presetId: 'tariq',
      gender: 'male',
      skinTone: '#b8825c',
      clothing: 'panjabi',
      clothingColor: '#f1ead8',
      hairStyle: 'short_parted',
      hairColor: '#1d1917',
      facialHair: 'stubble',
      bodyBuild: 'average',
    },
  },
  {
    id: 'farhana',
    labelEn: 'Farhana (Saree)',
    labelBn: 'ফারহানা (শাড়ি)',
    character: {
      presetId: 'farhana',
      gender: 'female',
      skinTone: '#c8926d',
      clothing: 'saree',
      clothingColor: '#8d2b34',
      hairStyle: 'bun_classic',
      hairColor: '#191514',
      facialHair: 'none',
      bodyBuild: 'average',
    },
  },
  {
    id: 'mahmud',
    labelEn: 'Mahmud (Lungi & Kurta)',
    labelBn: 'মাহমুদ (লুঙ্গি ও ফতুয়া)',
    character: {
      presetId: 'mahmud',
      gender: 'male',
      skinTone: '#996644',
      clothing: 'lungi_kurta',
      clothingColor: '#486a58',
      hairStyle: 'swept_back',
      hairColor: '#2c2725',
      facialHair: 'moustache',
      bodyBuild: 'broad',
    },
  },
  {
    id: 'nusrat',
    labelEn: 'Nusrat (Salwar Kameez)',
    labelBn: 'নুসরাত (সালোয়ার কামিজ)',
    character: {
      presetId: 'nusrat',
      gender: 'female',
      skinTone: '#cfa07b',
      clothing: 'salwar_kameez',
      clothingColor: '#255c6e',
      hairStyle: 'long_braid',
      hairColor: '#1d1917',
      facialHair: 'none',
      bodyBuild: 'slim',
    },
  },
  {
    id: 'rafiq',
    labelEn: 'Rafiq (Shirt & Pajama)',
    labelBn: 'রফিক (শার্ট ও পায়জামা)',
    character: {
      presetId: 'rafiq',
      gender: 'male',
      skinTone: '#a8724e',
      clothing: 'shirt_pajama',
      clothingColor: '#3a4f6b',
      hairStyle: 'curly',
      hairColor: '#211d1b',
      facialHair: 'full_beard',
      bodyBuild: 'average',
    },
  },
  {
    id: 'kamal',
    labelEn: 'Kamal (Casual T-Shirt)',
    labelBn: 'কামাল (টি-শার্ট)',
    character: {
      presetId: 'kamal',
      gender: 'male',
      skinTone: '#bf8760',
      clothing: 'tshirt',
      clothingColor: '#6d3c2e',
      hairStyle: 'buzz',
      hairColor: '#1a1716',
      facialHair: 'goatee',
      bodyBuild: 'broad',
    },
  },
];

export const AVATAR_COLORS = [
  { id: 'av1', bg: '#164a33', ring: '#d4a843', initials: 'বৈ' },
  { id: 'av2', bg: '#5a2626', ring: '#e8c56e', initials: '৩২' },
  { id: 'av3', bg: '#1e3a5f', ring: '#d4a843', initials: 'দা' },
  { id: 'av4', bg: '#4a3520', ring: '#e8c56e', initials: 'চা' },
];

export function getDefaultProfile(): PlayerProfile {
  let id = 'player_' + Math.random().toString(36).slice(2, 10);
  try {
    const existing = localStorage.getItem(KEYS.PROFILE);
    if (existing) {
      const parsed = JSON.parse(existing) as PlayerProfile;
      if (parsed && parsed.id && parsed.character) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  const profile: PlayerProfile = {
    id,
    name: 'আপনি (You)',
    avatarId: 'av1',
    character: { ...CHARACTER_PRESETS[0].character },
  };
  saveProfile(profile);
  return profile;
}

export function saveProfile(profile: PlayerProfile): void {
  try {
    localStorage.setItem(KEYS.PROFILE, JSON.stringify(profile));
  } catch {
    // ignore
  }
}

export function getDefaultFriends(language: Language): FriendProfile[] {
  const defaults: FriendProfile[] = [
    {
      seat: 1,
      name: language === 'bn' ? 'ফারহানা' : 'Farhana',
      character: { ...CHARACTER_PRESETS[1].character },
    },
    {
      seat: 2,
      name: language === 'bn' ? 'মাহমুদ' : 'Mahmud',
      character: { ...CHARACTER_PRESETS[2].character },
    },
    {
      seat: 3,
      name: language === 'bn' ? 'রফিক' : 'Rafiq',
      character: { ...CHARACTER_PRESETS[4].character },
    },
  ];
  try {
    const raw = localStorage.getItem(KEYS.FRIENDS);
    if (raw) {
      const parsed = JSON.parse(raw) as FriendProfile[];
      if (Array.isArray(parsed) && parsed.length === 3) {
        return parsed.map((f, idx) => ({
          seat: (idx + 1) as 1 | 2 | 3,
          name: f.name || defaults[idx].name,
          character: { ...defaults[idx].character, ...f.character },
        }));
      }
    }
  } catch {
    // ignore
  }
  return defaults;
}

export function saveFriends(friends: FriendProfile[]): void {
  try {
    localStorage.setItem(KEYS.FRIENDS, JSON.stringify(friends));
  } catch {
    // ignore
  }
}

export function getDefaultSettings(): GameSettings {
  const defaults: GameSettings = {
    language: 'bn',
    graphics: 'high',
    animations: 'full',
    touchCamera: true,
    gyroCamera: false,
    cameraSensitivity: 'medium',
    cardSoundVolume: 0.8,
    ambientSoundVolume: 0.45,
    musicVolume: 0.35,
    voiceVolume: 0.85,
    reduceAmbientOnMusic: true,
    gameSpeed: 'normal',
    cardSize: 'normal',
    vibration: true,
    targetFps: 60,
  };
  try {
    const raw = localStorage.getItem(KEYS.SETTINGS);
    if (raw) {
      return { ...defaults, ...JSON.parse(raw) };
    }
  } catch {
    // ignore
  }
  return defaults;
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function getDefaultSetup(): {
  targetScore: number;
  aiDifficulty: GameConfig['aiDifficulty'];
  canceledLowBidAffectsScore: boolean;
  roomEnvironment: RoomEnvironmentId;
  cardTheme: CardThemeId;
} {
  const defaults = {
    targetScore: 40,
    aiDifficulty: 'normal' as GameConfig['aiDifficulty'],
    canceledLowBidAffectsScore: false,
    roomEnvironment: 'traditional_village' as RoomEnvironmentId,
    cardTheme: 'classic_white' as CardThemeId,
  };
  try {
    const raw = localStorage.getItem(KEYS.SETUP);
    if (raw) return { ...defaults, ...JSON.parse(raw) };
  } catch {
    // ignore
  }
  return defaults;
}

export function saveSetup(setup: ReturnType<typeof getDefaultSetup>): void {
  try {
    localStorage.setItem(KEYS.SETUP, JSON.stringify(setup));
  } catch {
    // ignore
  }
}

export function getSavedSingleGame(): SerializedDan32State | null {
  try {
    const raw = localStorage.getItem(KEYS.SAVED_GAME);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SerializedDan32State;
    if (
      !parsed ||
      parsed.config?.mode !== 'single' ||
      parsed.phase === 'game_over' ||
      !Array.isArray(parsed.players) ||
      parsed.players.length !== 4
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveSingleGame(state: SerializedDan32State): void {
  try {
    if (state.config?.mode !== 'single' || state.phase === 'game_over') {
      localStorage.removeItem(KEYS.SAVED_GAME);
      return;
    }
    localStorage.setItem(KEYS.SAVED_GAME, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function clearSavedSingleGame(): void {
  try {
    localStorage.removeItem(KEYS.SAVED_GAME);
  } catch {
    // ignore
  }
}

function todayDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getStats(): PlayerStats {
  const today = todayDateKey();
  const defaults: PlayerStats = {
    totalGames: 0,
    wins: 0,
    losses: 0,
    highestScore: 0,
    successfulBids: 0,
    totalBids: 0,
    currentBidStreak: 0,
    bestBidStreak: 0,
    tricksWon: 0,
    roundsPlayed: 0,
    teaCupsConsumed: 0,
    snacksEaten: 0,
    snacksConsumed: 0,
    achievements: [],
    dailyChallengeDate: today,
    dailyChallengeProgress: 0,
    dailyChallengeCompleted: false,
  } as PlayerStats & { snacksEaten?: number };

  try {
    const raw = localStorage.getItem(KEYS.STATS);
    if (raw) {
      const parsed = { ...defaults, ...JSON.parse(raw) } as PlayerStats;
      if (parsed.dailyChallengeDate !== today) {
        parsed.dailyChallengeDate = today;
        parsed.dailyChallengeProgress = 0;
        parsed.dailyChallengeCompleted = false;
      }
      return parsed;
    }
  } catch {
    // ignore
  }
  return defaults;
}

export function saveStats(stats: PlayerStats): void {
  try {
    localStorage.setItem(KEYS.STATS, JSON.stringify(stats));
  } catch {
    // ignore
  }
}

export function getGameHistory(): CompletedGameRecord[] {
  try {
    const raw = localStorage.getItem(KEYS.HISTORY);
    if (raw) return JSON.parse(raw) as CompletedGameRecord[];
  } catch {
    // ignore
  }
  return [];
}

export function recordCompletedGame(record: CompletedGameRecord): PlayerStats {
  const history = getGameHistory();
  history.unshift(record);
  if (history.length > 30) history.length = 30;
  try {
    localStorage.setItem(KEYS.HISTORY, JSON.stringify(history));
  } catch {
    // ignore
  }

  const stats = getStats();
  stats.totalGames += 1;
  if (record.humanWon) stats.wins += 1;
  else stats.losses += 1;

  const mySeat = record.mySeat ?? 0;
  const humanFinal = record.players.find((p) => p.seat === mySeat)?.finalScore ?? 0;
  if (humanFinal > stats.highestScore) stats.highestScore = humanFinal;

  for (const r of record.rounds) {
    if (r.canceled) continue;
    stats.roundsPlayed += 1;
    const bid = r.bids[mySeat] ?? 0;
    const tricks = r.tricksWon[mySeat] ?? 0;
    stats.tricksWon += tricks;
    if (bid > 0) {
      stats.totalBids += 1;
      if (tricks >= bid) {
        stats.successfulBids += 1;
        stats.currentBidStreak += 1;
        stats.bestBidStreak = Math.max(stats.bestBidStreak, stats.currentBidStreak);
        stats.dailyChallengeProgress += 1;
        if (stats.dailyChallengeProgress >= 3) {
          stats.dailyChallengeCompleted = true;
        }
      } else {
        stats.currentBidStreak = 0;
      }
    }
    if (tricks === 8 && !stats.achievements.includes('clean_sweep_8')) {
      stats.achievements.push('clean_sweep_8');
    }
  }

  if (stats.wins >= 1 && !stats.achievements.includes('first_win')) {
    stats.achievements.push('first_win');
  }
  if (stats.totalGames >= 5 && !stats.achievements.includes('five_games')) {
    stats.achievements.push('five_games');
  }
  if (stats.bestBidStreak >= 3 && !stats.achievements.includes('bid_streak_3')) {
    stats.achievements.push('bid_streak_3');
  }
  if (stats.dailyChallengeCompleted && !stats.achievements.includes('daily_master')) {
    stats.achievements.push('daily_master');
  }

  saveStats(stats);
  return stats;
}

export function recordTeaSnackConsumption(isTea: boolean): PlayerStats {
  const stats = getStats();
  if (isTea) stats.teaCupsConsumed += 1;
  else stats.snacksConsumed += 1;
  if (
    stats.teaCupsConsumed >= 3 &&
    stats.snacksConsumed >= 3 &&
    !stats.achievements.includes('baithak_host')
  ) {
    stats.achievements.push('baithak_host');
  }
  saveStats(stats);
  return stats;
}

export function clearStatsAndHistory(): void {
  try {
    localStorage.removeItem(KEYS.STATS);
    localStorage.removeItem(KEYS.HISTORY);
  } catch {
    // ignore
  }
}

export const ACHIEVEMENT_CATALOG = [
  {
    id: 'first_win',
    titleEn: 'First Baithak Victory',
    titleBn: 'প্রথম বৈঠক জয়',
    descEn: 'Win your first full match of CARD 32.',
    descBn: 'কার্ড ৩২-এর প্রথম পূর্ণ ম্যাচ জিতুন।',
  },
  {
    id: 'bid_streak_3',
    titleEn: 'Sharp Estimator',
    titleBn: 'নিখুঁত বিডার',
    descEn: 'Fulfill your announced bid 3 rounds in a row.',
    descBn: 'টানা ৩টি রাউন্ডে আপনার বিড সফল করুন।',
  },
  {
    id: 'clean_sweep_8',
    titleEn: 'Grand Slam (8/8)',
    titleBn: 'আট দানেই জয়',
    descEn: 'Win all 8 tricks in a single round.',
    descBn: 'এক রাউন্ডের সবগুলো (৮টি) দান জিতুন।',
  },
  {
    id: 'five_games',
    titleEn: 'Regular of the Mat',
    titleBn: 'পাটির নিয়মিত আসর',
    descEn: 'Complete 5 full matches.',
    descBn: 'মোট ৫টি পূর্ণ ম্যাচ খেলুন।',
  },
  {
    id: 'baithak_host',
    titleEn: 'Tea & Singara Regular',
    titleBn: 'আড্ডা ও চায়ের আসর',
    descEn: 'Enjoy 3 cups of tea and 3 snacks during play.',
    descBn: 'খেলার মাঝে ৩ কাপ চা এবং ৩টি নাশতা উপভোগ করুন।',
  },
  {
    id: 'daily_master',
    titleEn: 'Daily Challenge Finisher',
    titleBn: 'দৈনিক চ্যালেঞ্জ বিজয়ী',
    descEn: 'Complete 3 successful bids in a single day.',
    descBn: 'একদিনে ৩টি সফল বিড সম্পন্ন করুন।',
  },
];
