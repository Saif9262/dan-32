import React from 'react';
import { ArrowLeft, Play } from 'lucide-react';
import { formatText, getT } from '../i18n/translations.ts';
import type { SerializedDan32State } from '../engine/gameController.ts';
import type {
  AIDifficulty,
  CardThemeId,
  Language,
  RoomEnvironmentId,
} from '../types/game.ts';

interface SinglePlayerSetupProps {
  language: Language;
  targetScore: number;
  aiDifficulty: AIDifficulty;
  canceledLowBidAffectsScore: boolean;
  roomEnvironment: RoomEnvironmentId;
  cardTheme: CardThemeId;
  savedGame?: SerializedDan32State | null;
  onContinueSaved?: () => void;
  onChangeTargetScore: (score: number) => void;
  onChangeAiDifficulty: (diff: AIDifficulty) => void;
  onChangeLowBidRule: (val: boolean) => void;
  onChangeRoom: (env: RoomEnvironmentId) => void;
  onChangeCardTheme: (theme: CardThemeId) => void;
  onStart: () => void;
  onBack: () => void;
}

const ROOM_LIST: RoomEnvironmentId[] = [
  'simple_rural',
  'traditional_village',
  'bamboo_room',
  'modern_living',
  'luxury_living',
  'daytime_courtyard',
  'nighttime_baithak',
];

const THEME_LIST: CardThemeId[] = [
  'classic_white',
  'black_gold',
  'modern_blue',
  'vintage',
  'emerald_green',
  'colorful',
];

const DIFF_LIST: AIDifficulty[] = ['easy', 'normal', 'hard', 'expert'];

export const SinglePlayerSetup: React.FC<SinglePlayerSetupProps> = ({
  language,
  targetScore,
  aiDifficulty,
  canceledLowBidAffectsScore,
  roomEnvironment,
  cardTheme,
  savedGame = null,
  onContinueSaved,
  onChangeTargetScore,
  onChangeAiDifficulty,
  onChangeLowBidRule,
  onChangeRoom,
  onChangeCardTheme,
  onStart,
  onBack,
}) => {
  const t = getT(language);

  return (
    <div className="h-full w-full overflow-y-auto baithak-scroll bg-[#0B281B] px-4 py-6 text-[#F7F3EA] sm:px-8">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex items-center justify-between border-b border-[#D4A843]/20 pb-4">
          <button
            type="button"
            onClick={onBack}
            className="flex min-h-[44px] items-center gap-2 rounded-lg px-3 text-sm font-medium text-[#E8C56E] hover:bg-[#14402C]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{t.setup.back}</span>
          </button>
          <h2 className="font-display text-xl font-bold sm:text-2xl">{t.setup.title}</h2>
          <div className="w-16" />
        </div>

        <div className="space-y-6">
          {savedGame && onContinueSaved && (
            <div className="flex flex-col gap-3 rounded-xl border border-[#E8C56E]/60 bg-[#14422D]/95 p-4 shadow-xl sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-sm font-bold text-[#E8C56E]">{t.menu.savedMatchTitle}</div>
                <div className="mt-0.5 font-mono-tabular text-xs text-[#F7F3EA]/85">
                  {formatText(t.menu.savedMatchInfo, {
                    r: savedGame.roundNumber,
                    t: savedGame.trickNumber,
                    s: savedGame.players.find((p) => p.seat === 0)?.score ?? 0,
                    target: savedGame.config.targetScore,
                  })}
                </div>
              </div>
              <button
                type="button"
                onClick={onContinueSaved}
                className="flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#D4A843] px-5 py-2.5 text-sm font-extrabold text-[#0B281B] shadow hover:bg-[#E5B952]"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>{t.menu.continueGame}</span>
              </button>
            </div>
          )}
          {/* Target Score 30-100 */}
          <div className="rounded-xl border border-[#D4A843]/20 bg-[#0E3121] p-5">
            <div className="flex items-center justify-between">
              <label htmlFor="target-score-range" className="text-sm font-semibold">
                {t.setup.targetScore}
              </label>
              <span className="font-mono-tabular text-2xl font-bold text-[#E8C56E]">
                {targetScore}
              </span>
            </div>
            <input
              id="target-score-range"
              type="range"
              min={30}
              max={100}
              step={5}
              value={targetScore}
              onChange={(e) => onChangeTargetScore(Number(e.target.value))}
              className="mt-3 h-2 w-full cursor-pointer accent-[#D4A843]"
            />
            <div className="mt-1.5 flex justify-between text-xs text-[#F7F3EA]/60 font-mono-tabular">
              <span>30</span>
              <span>50</span>
              <span>75</span>
              <span>100</span>
            </div>
          </div>

          {/* AI Difficulty */}
          <div className="rounded-xl border border-[#D4A843]/20 bg-[#0E3121] p-5">
            <div className="mb-3 text-sm font-semibold">{t.setup.aiDifficulty}</div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {DIFF_LIST.map((diff) => (
                <button
                  key={diff}
                  type="button"
                  onClick={() => onChangeAiDifficulty(diff)}
                  className={`min-h-[44px] rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${
                    aiDifficulty === diff
                      ? 'border-[#D4A843] bg-[#D4A843] text-[#0B281B]'
                      : 'border-[#D4A843]/20 bg-[#0B281B] text-[#F7F3EA]/80 hover:border-[#D4A843]/50'
                  }`}
                >
                  {t.difficulty[diff]}
                </button>
              ))}
            </div>
          </div>

          {/* Low-bid <7 scoring toggle */}
          <div className="flex items-center justify-between gap-4 rounded-xl border border-[#D4A843]/20 bg-[#0E3121] p-5">
            <div>
              <div className="text-sm font-semibold">{t.setup.lowBidRule}</div>
              <div className="mt-0.5 text-xs text-[#F7F3EA]/70">{t.setup.lowBidRuleDesc}</div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={canceledLowBidAffectsScore}
              onClick={() => onChangeLowBidRule(!canceledLowBidAffectsScore)}
              className={`min-h-[40px] min-w-[72px] shrink-0 rounded-lg border px-3 text-xs font-bold transition-colors ${
                canceledLowBidAffectsScore
                  ? 'border-[#D4A843] bg-[#D4A843] text-[#0B281B]'
                  : 'border-[#D4A843]/30 bg-[#0B281B] text-[#F7F3EA]/75'
              }`}
            >
              {canceledLowBidAffectsScore
                ? language === 'bn'
                  ? 'চালু'
                  : 'ON'
                : language === 'bn'
                  ? 'বন্ধ'
                  : 'OFF'}
            </button>
          </div>

          {/* Room Environment */}
          <div className="rounded-xl border border-[#D4A843]/20 bg-[#0E3121] p-5">
            <div className="mb-3 text-sm font-semibold">{t.setup.roomEnv}</div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {ROOM_LIST.map((env) => (
                <button
                  key={env}
                  type="button"
                  onClick={() => onChangeRoom(env)}
                  className={`min-h-[44px] rounded-lg border px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                    roomEnvironment === env
                      ? 'border-[#D4A843] bg-[#174A32] text-[#E8C56E]'
                      : 'border-[#D4A843]/15 bg-[#0B281B] text-[#F7F3EA]/80 hover:border-[#D4A843]/40'
                  }`}
                >
                  {t.rooms[env]}
                </button>
              ))}
            </div>
          </div>

          {/* Card Theme */}
          <div className="rounded-xl border border-[#D4A843]/20 bg-[#0E3121] p-5">
            <div className="mb-3 text-sm font-semibold">{t.setup.cardTheme}</div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {THEME_LIST.map((theme) => (
                <button
                  key={theme}
                  type="button"
                  onClick={() => onChangeCardTheme(theme)}
                  className={`min-h-[44px] rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                    cardTheme === theme
                      ? 'border-[#D4A843] bg-[#174A32] text-[#E8C56E]'
                      : 'border-[#D4A843]/15 bg-[#0B281B] text-[#F7F3EA]/80 hover:border-[#D4A843]/40'
                  }`}
                >
                  {t.cardThemes[theme]}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={onStart}
            className="flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-xl bg-[#D4A843] px-6 py-3.5 text-base font-bold text-[#0B281B] shadow-lg transition-colors hover:bg-[#E4B853]"
          >
            <Play className="h-5 w-5 fill-current" />
            <span>{t.setup.startMatch}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
