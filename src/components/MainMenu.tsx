import React from 'react';
import {
  BarChart3,
  BookOpen,
  History,
  Home,
  Play,
  Settings,
  User,
  Users,
} from 'lucide-react';
import { formatText, getT } from '../i18n/translations.ts';
import type { SerializedDan32State } from '../engine/gameController.ts';
import type { Language, PlayerProfile, PlayerStats } from '../types/game.ts';
import { AVATAR_COLORS } from '../persistence/storage.ts';
import { Logo } from './Logo.tsx';
import { PWAInstallButton } from './PWAInstallBanner.tsx';

interface MainMenuProps {
  language: Language;
  profile: PlayerProfile;
  stats: PlayerStats;
  savedGame?: SerializedDan32State | null;
  onToggleLanguage: (lang: Language) => void;
  onContinueGame?: () => void;
  onSinglePlayer: () => void;
  onPlayWithFriends: () => void;
  onOpenCharacter: () => void;
  onOpenRooms: () => void;
  onOpenSettings: () => void;
  onOpenStats: (tab: 'stats' | 'history') => void;
  onOpenRules: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  language,
  profile,
  stats,
  savedGame = null,
  onToggleLanguage,
  onContinueGame,
  onSinglePlayer,
  onPlayWithFriends,
  onOpenCharacter,
  onOpenRooms,
  onOpenSettings,
  onOpenStats,
  onOpenRules,
}) => {
  const t = getT(language);
  const avatar = AVATAR_COLORS.find((a) => a.id === profile.avatarId) ?? AVATAR_COLORS[0];

  return (
    <div className="relative h-full w-full overflow-y-auto baithak-scroll bg-[#0B281B] text-[#F7F3EA]">
      {/* Subtle warm radial vignette */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 25%, rgba(212, 168, 67, 0.12) 0%, rgba(16, 53, 36, 0.55) 45%, rgba(7, 26, 17, 0.96) 100%)',
        }}
      />

      <div className="relative z-10 mx-auto flex min-h-full max-w-5xl flex-col justify-between px-4 py-5 sm:px-8 sm:py-8">
        {/* Top bar */}
        <header className="flex items-center justify-between gap-4 border-b border-[#D4A843]/20 pb-4">
          <button
            type="button"
            onClick={onOpenCharacter}
            className="flex min-h-[44px] items-center gap-3 rounded-xl px-2 py-1 text-left transition-colors hover:bg-[#14402C]"
          >
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold"
              style={{ backgroundColor: avatar.bg, borderColor: avatar.ring }}
            >
              {avatar.initials}
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-[#F7F3EA]">{profile.name}</div>
              <div className="text-xs text-[#E8C56E]/80 tabular-nums">
                {stats.wins} {t.stats.wins} · {stats.totalGames} {t.stats.totalGames}
              </div>
            </div>
          </button>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <PWAInstallButton language={language} />
            <div className="flex items-center gap-1 rounded-lg border border-[#D4A843]/25 bg-[#081F15] p-1">
              <button
                type="button"
                onClick={() => onToggleLanguage('bn')}
                className={`min-h-[36px] rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                  language === 'bn'
                    ? 'bg-[#D4A843] text-[#0B281B]'
                    : 'text-[#F7F3EA]/75 hover:text-[#F7F3EA]'
                }`}
              >
                বাংলা
              </button>
              <button
                type="button"
                onClick={() => onToggleLanguage('en')}
                className={`min-h-[36px] rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                  language === 'en'
                    ? 'bg-[#D4A843] text-[#0B281B]'
                    : 'text-[#F7F3EA]/75 hover:text-[#F7F3EA]'
                }`}
              >
                English
              </button>
            </div>
          </div>
        </header>

        {/* Main hero & menu actions */}
        <main className="my-auto grid grid-cols-1 items-center gap-8 py-6 lg:grid-cols-12">
          <div className="flex flex-col items-center lg:col-span-5">
            <Logo language={language} />
            <p className="mt-4 max-w-sm text-center text-sm leading-relaxed text-[#F7F3EA]/75">
              {language === 'bn'
                ? '১ থেকে ৩২ নম্বর কার্ডের ৪ জনের বাস্তবসম্মত ৩ডি আড্ডা। বিড করুন, দান জিতুন এবং চায়ের আসর উপভোগ করুন।'
                : 'A realistic 3D 4-player Bangladeshi card gathering with numbered cards 1–32, strategic bidding, and shared tea & snacks.'}
            </p>
          </div>

          <div className="flex flex-col gap-3 lg:col-span-7">
            {savedGame && onContinueGame && (
              <div className="flex flex-col gap-3 rounded-xl border border-[#E8C56E]/60 bg-[#14422D]/95 p-4 shadow-xl sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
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
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={onContinueGame}
                    className="flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#D4A843] px-4 py-2 text-xs font-extrabold text-[#0B281B] shadow hover:bg-[#E5B952]"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>{t.menu.continueGame}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onSinglePlayer}
                    className="min-h-[42px] rounded-xl border border-[#D4A843]/40 bg-[#0B281B] px-3.5 py-2 text-xs font-bold text-[#F7F3EA] hover:bg-[#123D29]"
                  >
                    {t.menu.startNewGame}
                  </button>
                </div>
              </div>
            )}

            {/* Primary Modes */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={onSinglePlayer}
                className="group flex min-h-[68px] items-center justify-between rounded-xl border border-[#D4A843]/60 bg-[#D4A843] px-5 py-4 text-left text-[#0B281B] shadow-lg transition-transform active:scale-[0.99] hover:bg-[#E2B954]"
              >
                <div>
                  <div className="text-lg font-bold leading-tight">
                    {savedGame ? t.menu.startNewGame : t.menu.singlePlayer}
                  </div>
                  <div className="mt-0.5 text-xs font-medium text-[#0B281B]/75">
                    {language === 'bn' ? '৩ জন বুদ্ধিমান AI-এর বিরুদ্ধে' : '1 Human vs 3 Strategic AI'}
                  </div>
                </div>
                <Play className="h-6 w-6 shrink-0 fill-current" />
              </button>

              <button
                type="button"
                onClick={onPlayWithFriends}
                className="flex min-h-[68px] items-center justify-between rounded-xl border border-[#D4A843]/40 bg-[#123D29] px-5 py-4 text-left text-[#F7F3EA] transition-colors hover:bg-[#174B33]"
              >
                <div>
                  <div className="text-lg font-bold leading-tight">{t.menu.playWithFriends}</div>
                  <div className="mt-0.5 text-xs text-[#E8C56E]/85">
                    {language === 'bn' ? 'রুম কোড ও ভয়েস চ্যাটসহ ৪ জন' : 'Private 4-Player Room & Voice'}
                  </div>
                </div>
                <Users className="h-6 w-6 shrink-0 text-[#D4A843]" />
              </button>
            </div>

            {/* Secondary Menu Grid */}
            <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              <button
                type="button"
                onClick={onOpenCharacter}
                className="flex min-h-[54px] items-center gap-3 rounded-xl border border-[#D4A843]/20 bg-[#0E3121] px-4 py-3 text-sm font-medium transition-colors hover:border-[#D4A843]/45 hover:bg-[#14402C]"
              >
                <User className="h-4 w-4 shrink-0 text-[#D4A843]" />
                <span className="truncate">{t.menu.character}</span>
              </button>

              <button
                type="button"
                onClick={onOpenRooms}
                className="flex min-h-[54px] items-center gap-3 rounded-xl border border-[#D4A843]/20 bg-[#0E3121] px-4 py-3 text-sm font-medium transition-colors hover:border-[#D4A843]/45 hover:bg-[#14402C]"
              >
                <Home className="h-4 w-4 shrink-0 text-[#D4A843]" />
                <span className="truncate">{t.menu.rooms}</span>
              </button>

              <button
                type="button"
                onClick={onOpenSettings}
                className="flex min-h-[54px] items-center gap-3 rounded-xl border border-[#D4A843]/20 bg-[#0E3121] px-4 py-3 text-sm font-medium transition-colors hover:border-[#D4A843]/45 hover:bg-[#14402C]"
              >
                <Settings className="h-4 w-4 shrink-0 text-[#D4A843]" />
                <span className="truncate">{t.menu.settings}</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenStats('stats')}
                className="flex min-h-[54px] items-center gap-3 rounded-xl border border-[#D4A843]/20 bg-[#0E3121] px-4 py-3 text-sm font-medium transition-colors hover:border-[#D4A843]/45 hover:bg-[#14402C]"
              >
                <BarChart3 className="h-4 w-4 shrink-0 text-[#D4A843]" />
                <span className="truncate">{t.menu.statistics}</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenStats('history')}
                className="flex min-h-[54px] items-center gap-3 rounded-xl border border-[#D4A843]/20 bg-[#0E3121] px-4 py-3 text-sm font-medium transition-colors hover:border-[#D4A843]/45 hover:bg-[#14402C]"
              >
                <History className="h-4 w-4 shrink-0 text-[#D4A843]" />
                <span className="truncate">{t.menu.history}</span>
              </button>

              <button
                type="button"
                onClick={onOpenRules}
                className="flex min-h-[54px] items-center gap-3 rounded-xl border border-[#D4A843]/20 bg-[#0E3121] px-4 py-3 text-sm font-medium transition-colors hover:border-[#D4A843]/45 hover:bg-[#14402C]"
              >
                <BookOpen className="h-4 w-4 shrink-0 text-[#D4A843]" />
                <span className="truncate">{t.menu.rules}</span>
              </button>
            </div>
          </div>
        </main>

        {/* Quiet footer */}
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D4A843]/15 pt-4 text-xs text-[#F7F3EA]/55">
          <span>DAN 32 · WebGL 3D Interactive Edition</span>
          <span>
            {language === 'bn'
              ? 'দৈনিক লক্ষ্য: ' + stats.dailyChallengeProgress + '/৩ সফল বিড'
              : 'Daily Challenge: ' + stats.dailyChallengeProgress + '/3 bids'}
          </span>
        </footer>
      </div>
    </div>
  );
};
