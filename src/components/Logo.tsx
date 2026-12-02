import React from 'react';
import { getT } from '../i18n/translations.ts';
import type { Language } from '../types/game.ts';

interface LogoProps {
  language: Language;
  compact?: boolean;
}

export const Logo: React.FC<LogoProps> = ({ language, compact = false }) => {
  const t = getT(language);

  if (compact) {
    return (
      <div className="flex items-center gap-2.5 shrink-0">
        <svg width="32" height="32" viewBox="0 0 48 48" fill="none" aria-hidden="true">
          <rect x="4" y="4" width="40" height="40" rx="8" fill="#103524" stroke="#D4A843" strokeWidth="2" />
          <rect x="13" y="10" width="16" height="22" rx="2.5" transform="rotate(-8 13 10)" fill="#184D35" stroke="#D4A843" strokeWidth="1.4" />
          <rect x="19" y="12" width="17" height="24" rx="2.5" transform="rotate(6 19 12)" fill="#F7F3EA" stroke="#D4A843" strokeWidth="1.6" />
          <text x="26" y="29" textAnchor="middle" fill="#0B281B" fontSize="13" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            32
          </text>
        </svg>
        <span className="font-display text-lg font-bold tracking-wide text-[#F7F3EA] whitespace-nowrap">
          {t.appName}
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center text-center select-none">
      <div className="relative mb-3">
        <svg width="88" height="88" viewBox="0 0 96 96" fill="none" aria-hidden="true">
          <rect x="6" y="6" width="84" height="84" rx="18" fill="#103524" stroke="#D4A843" strokeWidth="2.2" />
          {/* Subtle shitalpati mat weave lines */}
          <path d="M16 24H80M16 48H80M16 72H80M24 16V80M48 16V80M72 16V80" stroke="#D4A843" strokeOpacity="0.14" strokeWidth="1" />
          {/* Left tilted card */}
          <rect x="22" y="22" width="30" height="44" rx="4" transform="rotate(-11 22 22)" fill="#184C35" stroke="#D4A843" strokeWidth="1.8" />
          <text x="31" y="44" transform="rotate(-11 31 44)" fill="#E8C56E" fontSize="13" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            ২১
          </text>
          {/* Right hero card 32 */}
          <rect x="40" y="20" width="34" height="49" rx="4" transform="rotate(7 40 20)" fill="#F7F3EA" stroke="#D4A843" strokeWidth="2" />
          <text x="56" y="49" transform="rotate(7 56 49)" textAnchor="middle" fill="#0B281B" fontSize="21" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            32
          </text>
        </svg>
      </div>

      <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#F7F3EA]">
        {t.appName}
      </h1>
      <p className="mt-1.5 text-sm sm:text-base text-[#E8C56E] font-medium tracking-wide">
        {t.slogan}
      </p>
    </div>
  );
};
