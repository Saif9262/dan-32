import React, { useState } from 'react';
import { Download, Share, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';
import { getT } from '../i18n/translations.ts';
import type { Language } from '../types/game.ts';

export const PWAInstallButton: React.FC<{ language: Language }> = ({ language }) => {
  const t = getT(language);
  const { canInstall, canShowIOSHint, isInstalled, promptInstall } = usePWAInstall();
  const [showIOSModal, setShowIOSModal] = useState(false);

  if (isInstalled || (!canInstall && !canShowIOSHint)) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (canInstall) {
            promptInstall().catch(() => {});
          } else if (canShowIOSHint) {
            setShowIOSModal(true);
          }
        }}
        className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#D4A843]/45 bg-[#123D29] px-3 text-xs font-bold text-[#E8C56E] shadow-sm transition hover:border-[#E8C56E] hover:bg-[#195338]"
      >
        <Download className="h-3.5 w-3.5 shrink-0" />
        <span className="whitespace-nowrap">{t.pwa.installApp}</span>
      </button>

      {showIOSModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-[#D4A843]/50 bg-[#0B281B] p-5 text-[#F7F3EA] shadow-2xl">
            <div className="mb-3 flex items-center justify-between border-b border-[#D4A843]/20 pb-2">
              <div className="flex items-center gap-2 font-display text-base font-bold text-[#E8C56E]">
                <Share className="h-4 w-4" />
                <span>{t.pwa.iosTitle}</span>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSModal(false)}
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#123D29] text-[#E8C56E]"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ol className="space-y-2 text-xs leading-relaxed text-[#F7F3EA]/90">
              <li>1. {t.pwa.iosStep1}</li>
              <li>2. {t.pwa.iosStep2}</li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSModal(false)}
              className="mt-4 min-h-[42px] w-full rounded-xl bg-[#D4A843] text-xs font-bold text-[#0B281B] hover:bg-[#E4B853]"
            >
              {t.pwa.close}
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineStatusBanner: React.FC<{ language: Language }> = ({ language }) => {
  const { isOffline } = usePWAInstall();
  const t = getT(language);

  if (!isOffline) return null;

  return (
    <div className="pointer-events-none fixed top-2 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-2 rounded-full border border-amber-400/50 bg-amber-950/95 px-3.5 py-1.5 text-[11px] font-semibold text-amber-100 shadow-2xl">
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>{t.pwa.offlineNotice}</span>
    </div>
  );
};
