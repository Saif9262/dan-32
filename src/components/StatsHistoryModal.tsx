import React, { useState } from 'react';
import { Award, Trash2, X } from 'lucide-react';
import { getT } from '../i18n/translations.ts';
import { ACHIEVEMENT_CATALOG } from '../persistence/storage.ts';
import type { CompletedGameRecord, Language, PlayerStats } from '../types/game.ts';

interface StatsHistoryModalProps {
  language: Language;
  initialTab: 'stats' | 'history' | 'achievements';
  stats: PlayerStats;
  history: CompletedGameRecord[];
  onClearData: () => void;
  onClose: () => void;
}

export const StatsHistoryModal: React.FC<StatsHistoryModalProps> = ({
  language,
  initialTab,
  stats,
  history,
  onClearData,
  onClose,
}) => {
  const t = getT(language);
  const [tab, setTab] = useState(initialTab);
  const winRate =
    stats.totalGames > 0 ? Math.round((stats.wins / stats.totalGames) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-[#D4A843]/35 bg-[#0B281B] text-[#F7F3EA] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#D4A843]/20 px-6 py-4">
          <h2 className="font-display text-xl font-bold">{t.stats.title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-[#14402C]"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 border-b border-[#D4A843]/15 px-6 py-2.5">
          {(
            [
              { id: 'stats', label: t.stats.tabsStats },
              { id: 'history', label: t.stats.tabsHistory },
              { id: 'achievements', label: t.stats.tabsAchievements },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`min-h-[38px] rounded-lg px-3.5 text-xs font-bold transition-colors ${
                tab === item.id
                  ? 'bg-[#D4A843] text-[#0B281B]'
                  : 'text-[#F7F3EA]/75 hover:bg-[#14402C]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto baithak-scroll p-6">
          {tab === 'stats' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#D4A843]/30 bg-[#123D29] p-4">
                <div className="text-xs font-semibold text-[#E8C56E]">{t.stats.dailyChallenge}</div>
                <div className="mt-1 text-sm font-medium">
                  {stats.dailyChallengeCompleted
                    ? t.stats.dailyDone
                    : t.stats.dailyDesc.replace('{p}', String(stats.dailyChallengeProgress))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {[
                  { label: t.stats.totalGames, val: stats.totalGames },
                  { label: t.stats.wins, val: stats.wins },
                  { label: t.stats.losses, val: stats.losses },
                  { label: t.stats.winRate, val: `${winRate}%` },
                  { label: t.stats.highestScore, val: stats.highestScore },
                  {
                    label: t.stats.bidSuccess,
                    val: `${stats.successfulBids}/${stats.totalBids}`,
                  },
                  { label: t.stats.tricksWon, val: stats.tricksWon },
                  { label: t.stats.bestStreak, val: stats.bestBidStreak },
                  {
                    label: `${t.stats.teaDrunk} / ${t.stats.snacksEaten}`,
                    val: `${stats.teaCupsConsumed} / ${stats.snacksConsumed}`,
                  },
                ].map((m) => (
                  <div
                    key={m.label}
                    className="rounded-xl border border-[#D4A843]/15 bg-[#0E3121] p-3.5"
                  >
                    <div className="text-xs text-[#F7F3EA]/65">{m.label}</div>
                    <div className="mt-1 font-mono-tabular text-2xl font-bold text-[#E8C56E]">
                      {m.val}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'history' && (
            <div className="space-y-3">
              {history.length === 0 ? (
                <div className="rounded-xl border border-[#D4A843]/15 bg-[#0E3121] p-6 text-center text-sm text-[#F7F3EA]/70">
                  {t.stats.noHistory}
                </div>
              ) : (
                history.map((g) => (
                  <div
                    key={g.id}
                    className="rounded-xl border border-[#D4A843]/20 bg-[#0E3121] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D4A843]/10 pb-2 text-xs">
                      <span className="font-semibold text-[#E8C56E]">
                        {g.winnerName} · Target {g.targetScore}
                      </span>
                      <span className="text-[#F7F3EA]/60 font-mono-tabular">
                        {new Date(g.dateIso).toLocaleDateString()} · {g.rounds.length} rounds
                      </span>
                    </div>
                    <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                      {g.players.map((p) => (
                        <div key={p.seat} className="flex justify-between rounded bg-[#081F15] px-2.5 py-1.5">
                          <span className="truncate pr-2">{p.name}</span>
                          <span className="font-mono-tabular font-bold text-[#E8C56E]">
                            {p.finalScore}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'achievements' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {ACHIEVEMENT_CATALOG.map((ach) => {
                const unlocked = stats.achievements.includes(ach.id);
                return (
                  <div
                    key={ach.id}
                    className={`flex items-start gap-3 rounded-xl border p-4 ${
                      unlocked
                        ? 'border-[#D4A843]/50 bg-[#14402C]'
                        : 'border-[#D4A843]/15 bg-[#0E3121] opacity-60'
                    }`}
                  >
                    <Award
                      className={`mt-0.5 h-5 w-5 shrink-0 ${
                        unlocked ? 'text-[#E8C56E]' : 'text-[#F7F3EA]/40'
                      }`}
                    />
                    <div>
                      <div className="text-sm font-bold">
                        {language === 'bn' ? ach.titleBn : ach.titleEn}
                      </div>
                      <div className="mt-0.5 text-xs text-[#F7F3EA]/75">
                        {language === 'bn' ? ach.descBn : ach.descEn}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#D4A843]/20 px-6 py-4">
          <button
            type="button"
            onClick={onClearData}
            className="flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-red-300 hover:bg-red-950/40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>{t.stats.clearData}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] rounded-xl bg-[#D4A843] px-6 text-sm font-bold text-[#0B281B]"
          >
            {t.hud.continue}
          </button>
        </div>
      </div>
    </div>
  );
};
