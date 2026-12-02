import React from 'react';
import { X } from 'lucide-react';
import { getT } from '../i18n/translations.ts';
import type { CardThemeId, Language, RoomEnvironmentId } from '../types/game.ts';

interface RoomModalProps {
  language: Language;
  selectedRoom: RoomEnvironmentId;
  selectedTheme: CardThemeId;
  onSelectRoom: (env: RoomEnvironmentId) => void;
  onSelectTheme: (theme: CardThemeId) => void;
  onClose: () => void;
}

const ROOMS: Array<{ id: RoomEnvironmentId; swatch: string }> = [
  { id: 'simple_rural', swatch: '#dfd7c8' },
  { id: 'traditional_village', swatch: '#c5a578' },
  { id: 'bamboo_room', swatch: '#a6824e' },
  { id: 'modern_living', swatch: '#cfd7cf' },
  { id: 'luxury_living', swatch: '#d9c59a' },
  { id: 'daytime_courtyard', swatch: '#9cd0f5' },
  { id: 'nighttime_baithak', swatch: '#1e2c44' },
];

const CARD_THEMES: Array<{ id: CardThemeId; bg: string; accent: string }> = [
  { id: 'classic_white', bg: '#fcfaf4', accent: '#1f4d36' },
  { id: 'black_gold', bg: '#161618', accent: '#d4a843' },
  { id: 'modern_blue', bg: '#e3eef9', accent: '#1b4978' },
  { id: 'vintage', bg: '#efe3c8', accent: '#693c1e' },
  { id: 'emerald_green', bg: '#0f3624', accent: '#d4a843' },
  { id: 'colorful', bg: '#fff1db', accent: '#b53737' },
];

export const RoomModal: React.FC<RoomModalProps> = ({
  language,
  selectedRoom,
  selectedTheme,
  onSelectRoom,
  onSelectTheme,
  onClose,
}) => {
  const t = getT(language);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-[#D4A843]/35 bg-[#0B281B] text-[#F7F3EA] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#D4A843]/20 px-6 py-4">
          <h2 className="font-display text-xl font-bold">{t.menu.rooms}</h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-[#14402C]"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto baithak-scroll p-6">
          <div>
            <h3 className="mb-3 text-sm font-bold text-[#E8C56E]">{t.setup.roomEnv}</h3>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {ROOMS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => onSelectRoom(r.id)}
                  className={`flex min-h-[48px] items-center gap-3 rounded-xl border px-4 py-2.5 text-left text-sm font-medium transition-colors ${
                    selectedRoom === r.id
                      ? 'border-[#D4A843] bg-[#174A32] text-[#E8C56E]'
                      : 'border-[#D4A843]/20 bg-[#0E3121] hover:border-[#D4A843]/45'
                  }`}
                >
                  <span
                    className="h-6 w-6 shrink-0 rounded-md border border-white/25"
                    style={{ backgroundColor: r.swatch }}
                  />
                  <span>{t.rooms[r.id]}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-bold text-[#E8C56E]">{t.setup.cardTheme}</h3>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {CARD_THEMES.map((ct) => (
                <button
                  key={ct.id}
                  type="button"
                  onClick={() => onSelectTheme(ct.id)}
                  className={`flex min-h-[48px] items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition-colors ${
                    selectedTheme === ct.id
                      ? 'border-[#D4A843] bg-[#174A32] text-[#E8C56E]'
                      : 'border-[#D4A843]/20 bg-[#0E3121] hover:border-[#D4A843]/45'
                  }`}
                >
                  <span
                    className="flex h-7 w-5 shrink-0 items-center justify-center rounded border text-[10px] font-bold"
                    style={{
                      backgroundColor: ct.bg,
                      borderColor: ct.accent,
                      color: ct.accent,
                    }}
                  >
                    32
                  </span>
                  <span className="truncate">{t.cardThemes[ct.id]}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="border-t border-[#D4A843]/20 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] w-full rounded-xl bg-[#D4A843] text-sm font-bold text-[#0B281B] hover:bg-[#E4B853]"
          >
            {t.hud.continue}
          </button>
        </div>
      </div>
    </div>
  );
};
