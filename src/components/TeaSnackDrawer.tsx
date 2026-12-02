import React from 'react';
import { Coffee, Droplets, Utensils, X } from 'lucide-react';
import { getT } from '../i18n/translations.ts';
import type { Language, TeaSnackItemId, TeaSnackTrayState } from '../types/game.ts';

interface TeaSnackDrawerProps {
  language: Language;
  tray: TeaSnackTrayState;
  onOrder: (items: Partial<Record<TeaSnackItemId, number>>) => void;
  onConsume: (item: TeaSnackItemId) => void;
  onClearTray: () => void;
  onClose: () => void;
}

const ITEMS: TeaSnackItemId[] = [
  'tea',
  'water',
  'biscuits',
  'singara',
  'nimki',
  'piyaju',
  'beguni',
  'sweets',
];

export const TeaSnackDrawer: React.FC<TeaSnackDrawerProps> = ({
  language,
  tray,
  onOrder,
  onConsume,
  onClearTray,
  onClose,
}) => {
  const t = getT(language);
  const trayTotal = Object.values(tray.items).reduce((a, b) => a + b, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-0 sm:items-center sm:p-4">
      <div className="flex max-h-[88vh] w-full max-w-lg flex-col rounded-t-2xl border border-[#D4A843]/40 bg-[#0B281B] text-[#F7F3EA] shadow-2xl sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-[#D4A843]/20 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Coffee className="h-5 w-5 text-[#D4A843]" />
            <h2 className="font-display text-lg font-bold">{t.teaSnacks.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-[#14402C]"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto baithak-scroll p-5">
          {/* Direct Servant Hospitality Controls */}
          <div className="rounded-xl border border-[#D4A843]/25 bg-[#0E3121] p-4">
            <div className="mb-1 text-xs font-bold text-[#E8C56E]">{t.teaSnacks.orderTitle}</div>
            <p className="mb-3.5 text-xs text-[#F7F3EA]/75">{t.teaSnacks.servedDesc}</p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => {
                  onOrder({ tea: 4, biscuits: 4, singara: 4, sweets: 4, piyaju: 4 });
                  onClose();
                }}
                className="flex min-h-[50px] items-center justify-center gap-2 rounded-xl bg-[#D4A843] px-4 text-sm font-bold text-[#0B281B] hover:bg-[#E4B853]"
              >
                <Coffee className="h-4 w-4 shrink-0" />
                <span>{t.teaSnacks.bringAssorted}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onOrder({ water: 4 });
                  onClose();
                }}
                className="flex min-h-[50px] items-center justify-center gap-2 rounded-xl border border-sky-400/45 bg-sky-950/75 px-4 text-sm font-bold text-sky-100 hover:bg-sky-900"
              >
                <Droplets className="h-4 w-4 shrink-0 text-sky-300" />
                <span>{t.teaSnacks.bringWater}</span>
              </button>
            </div>
          </div>

          {/* Currently Served Beside Players */}
          <div className="rounded-xl border border-[#D4A843]/25 bg-[#113A27] p-4">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-bold text-[#E8C56E]">{t.teaSnacks.trayTitle}</span>
              <span className="text-[11px] text-[#D4A843]/80 italic">
                {t.teaSnacks.clickToConsume}
              </span>
            </div>
            {trayTotal === 0 ? (
              <p className="text-xs text-[#F7F3EA]/70">{t.teaSnacks.emptyTray}</p>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {ITEMS.filter((id) => tray.items[id] > 0).map((id) => (
                  <div
                    key={id}
                    className="flex items-center justify-between rounded-lg border border-[#D4A843]/20 bg-[#0B281B] px-3 py-2"
                  >
                    <div>
                      <div className="text-sm font-semibold">{t.teaSnacks.items[id]}</div>
                      <div className="font-mono-tabular text-xs text-[#E8C56E]">
                        × {tray.items[id]}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onConsume(id);
                        onClose();
                      }}
                      className="flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#D4A843] px-3 text-xs font-bold text-[#0B281B] hover:bg-[#E4B853]"
                    >
                      {id === 'tea' ? (
                        <Coffee className="h-3.5 w-3.5" />
                      ) : id === 'water' ? (
                        <Droplets className="h-3.5 w-3.5" />
                      ) : (
                        <Utensils className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {id === 'tea'
                          ? t.teaSnacks.sipTea
                          : id === 'water'
                            ? t.teaSnacks.drinkWater
                            : t.teaSnacks.eatItem}
                      </span>
                    </button>
                  </div>
                ))}
              </div>
            )}

            {(tray.active || trayTotal > 0) && (
              <button
                type="button"
                onClick={() => {
                  onClearTray();
                  onClose();
                }}
                className="mt-3 min-h-[44px] w-full rounded-xl border border-[#D4A843]/40 bg-[#081F15] px-3 text-xs font-bold text-[#E8C56E] hover:bg-[#174A32]"
              >
                {t.teaSnacks.takeTrayBtn}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
