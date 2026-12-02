import React, { useState } from 'react';
import { X } from 'lucide-react';
import { formatText, getT } from '../i18n/translations.ts';
import { AVATAR_COLORS, CHARACTER_PRESETS } from '../persistence/storage.ts';
import type {
  BodyBuild,
  CharacterCustomization,
  ClothingStyle,
  FacialHairStyle,
  FriendProfile,
  HairStyle,
  Language,
  PlayerProfile,
} from '../types/game.ts';

interface CharacterModalProps {
  language: Language;
  profile: PlayerProfile;
  friends: FriendProfile[];
  onSave: (updated: PlayerProfile) => void;
  onSaveFriends: (updated: FriendProfile[]) => void;
  onClose: () => void;
}

const SKIN_TONES = ['#d8a984', '#c8926d', '#b8825c', '#a8724e', '#8f5e3e'];
const CLOTH_COLORS = ['#f1ead8', '#8d2b34', '#255c6e', '#486a58', '#3a4f6b', '#6d3c2e', '#1c3b2c'];

export const CharacterModal: React.FC<CharacterModalProps> = ({
  language,
  profile,
  friends,
  onSave,
  onSaveFriends,
  onClose,
}) => {
  const t = getT(language);
  const [activeTab, setActiveTab] = useState<'you' | 1 | 2 | 3>('you');
  const [draft, setDraft] = useState<PlayerProfile>(() => ({
    ...profile,
    character: { ...profile.character },
  }));
  const [draftFriends, setDraftFriends] = useState<FriendProfile[]>(() =>
    friends.map((f) => ({ ...f, character: { ...f.character } })),
  );

  const activeFriendIdx = activeTab === 'you' ? -1 : activeTab - 1;
  const activeName =
    activeTab === 'you' ? draft.name : draftFriends[activeFriendIdx]?.name ?? '';
  const activeChar: CharacterCustomization =
    activeTab === 'you'
      ? draft.character
      : draftFriends[activeFriendIdx]?.character ?? draft.character;

  const setActiveName = (name: string) => {
    if (activeTab === 'you') {
      setDraft({ ...draft, name });
    } else {
      setDraftFriends((prev) =>
        prev.map((f, idx) => (idx === activeFriendIdx ? { ...f, name } : f)),
      );
    }
  };

  const setActiveCharacter = (nextChar: CharacterCustomization) => {
    if (activeTab === 'you') {
      setDraft({ ...draft, character: nextChar });
    } else {
      setDraftFriends((prev) =>
        prev.map((f, idx) => (idx === activeFriendIdx ? { ...f, character: nextChar } : f)),
      );
    }
  };

  const handleGenderChange = (gender: 'male' | 'female') => {
    if (gender === activeChar.gender) return;
    if (gender === 'female') {
      const nextClothing =
        activeChar.clothing === 'saree' || activeChar.clothing === 'salwar_kameez'
          ? activeChar.clothing
          : 'salwar_kameez';
      const nextHair =
        activeChar.hairStyle === 'bun_classic' || activeChar.hairStyle === 'long_braid'
          ? activeChar.hairStyle
          : 'long_braid';
      setActiveCharacter({
        ...activeChar,
        gender: 'female',
        facialHair: 'none',
        clothing: nextClothing,
        hairStyle: nextHair,
      });
    } else {
      const nextClothing =
        activeChar.clothing === 'saree' || activeChar.clothing === 'salwar_kameez'
          ? 'panjabi'
          : activeChar.clothing;
      const nextHair =
        activeChar.hairStyle === 'bun_classic' || activeChar.hairStyle === 'long_braid'
          ? 'short_parted'
          : activeChar.hairStyle;
      setActiveCharacter({
        ...activeChar,
        gender: 'male',
        clothing: nextClothing,
        hairStyle: nextHair,
      });
    }
  };

  const clothingList: ClothingStyle[] = [
    'panjabi',
    'lungi_kurta',
    'shirt_pajama',
    'tshirt',
    'salwar_kameez',
    'saree',
  ];
  const hairList: HairStyle[] = [
    'short_parted',
    'curly',
    'bun_classic',
    'long_braid',
    'buzz',
    'swept_back',
  ];
  const beardList: FacialHairStyle[] = ['none', 'stubble', 'full_beard', 'moustache', 'goatee'];
  const buildList: BodyBuild[] = ['slim', 'average', 'broad'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-[#D4A843]/35 bg-[#0B281B] text-[#F7F3EA] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#D4A843]/20 px-6 py-4">
          <h2 className="font-display text-xl font-bold">{t.character.title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-[#14402C]"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Character Selector Tabs: You & Friends 1-3 */}
        <div className="grid grid-cols-4 gap-1.5 border-b border-[#D4A843]/20 bg-[#081F15] px-6 py-2.5">
          <button
            type="button"
            onClick={() => setActiveTab('you')}
            className={`min-h-[38px] rounded-lg border px-2 text-xs font-bold transition-colors ${
              activeTab === 'you'
                ? 'border-[#D4A843] bg-[#D4A843] text-[#0B281B]'
                : 'border-[#D4A843]/20 bg-[#0E3121] text-[#F7F3EA]/85 hover:bg-[#14402C]'
            }`}
          >
            {t.character.tabsYou}
          </button>
          {([1, 2, 3] as const).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setActiveTab(n)}
              className={`min-h-[38px] truncate rounded-lg border px-2 text-xs font-bold transition-colors ${
                activeTab === n
                  ? 'border-[#D4A843] bg-[#D4A843] text-[#0B281B]'
                  : 'border-[#D4A843]/20 bg-[#0E3121] text-[#F7F3EA]/85 hover:bg-[#14402C]'
              }`}
            >
              {draftFriends[n - 1]?.name || formatText(t.character.friendTab, { n })}
            </button>
          ))}
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto baithak-scroll p-6">
          {/* Name + Gender / Avatar */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#E8C56E]">
                {activeTab === 'you' ? t.character.playerName : t.character.friendName}
              </label>
              <input
                type="text"
                maxLength={22}
                value={activeName}
                onChange={(e) => setActiveName(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#D4A843]/30 bg-[#081F15] px-3 text-sm text-[#F7F3EA] focus:border-[#D4A843] focus:outline-none"
              />
            </div>

            <div>
              <div className="text-xs font-semibold text-[#E8C56E]">{t.character.gender}</div>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                {(['male', 'female'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => handleGenderChange(g)}
                    className={`min-h-[44px] rounded-lg border text-xs font-bold transition-colors ${
                      activeChar.gender === g
                        ? 'border-[#D4A843] bg-[#D4A843] text-[#0B281B]'
                        : 'border-[#D4A843]/25 bg-[#0E3121] text-[#F7F3EA]/85 hover:bg-[#174A32]'
                    }`}
                  >
                    {g === 'male' ? t.character.male : t.character.female}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {activeTab === 'you' && (
            <div>
              <div className="text-xs font-semibold text-[#E8C56E]">Avatar</div>
              <div className="mt-1.5 flex gap-2.5">
                {AVATAR_COLORS.map((av) => (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => setDraft({ ...draft, avatarId: av.id })}
                    className={`flex h-11 w-11 items-center justify-center rounded-full border-2 text-sm font-bold transition-transform ${
                      draft.avatarId === av.id ? 'scale-110 ring-2 ring-[#E8C56E]' : 'opacity-75'
                    }`}
                    style={{ backgroundColor: av.bg, borderColor: av.ring }}
                  >
                    {av.initials}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Adult Presets */}
          <div>
            <div className="mb-2 text-xs font-semibold text-[#E8C56E]">{t.character.preset}</div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {CHARACTER_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setActiveCharacter({ ...preset.character })}
                  className={`min-h-[44px] rounded-lg border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                    activeChar.presetId === preset.id
                      ? 'border-[#D4A843] bg-[#174A32] text-[#E8C56E]'
                      : 'border-[#D4A843]/20 bg-[#0E3121] text-[#F7F3EA]/80'
                  }`}
                >
                  {language === 'bn' ? preset.labelBn : preset.labelEn}
                </button>
              ))}
            </div>
          </div>

          {/* Skin Tone & Clothing Color */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <div className="mb-2 text-xs font-semibold text-[#E8C56E]">{t.character.skinTone}</div>
              <div className="flex gap-2.5">
                {SKIN_TONES.map((tone) => (
                  <button
                    key={tone}
                    type="button"
                    onClick={() => setActiveCharacter({ ...activeChar, skinTone: tone })}
                    className={`h-9 w-9 rounded-full border-2 ${
                      activeChar.skinTone === tone ? 'border-[#E8C56E] scale-110' : 'border-white/20'
                    }`}
                    style={{ backgroundColor: tone }}
                  />
                ))}
              </div>
            </div>

            <div>
              <div className="mb-2 text-xs font-semibold text-[#E8C56E]">
                {t.character.clothing} Color
              </div>
              <div className="flex flex-wrap gap-2">
                {CLOTH_COLORS.map((clr) => (
                  <button
                    key={clr}
                    type="button"
                    onClick={() => setActiveCharacter({ ...activeChar, clothingColor: clr })}
                    className={`h-8 w-8 rounded-lg border-2 ${
                      activeChar.clothingColor === clr ? 'border-[#E8C56E] scale-110' : 'border-white/20'
                    }`}
                    style={{ backgroundColor: clr }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Clothing Style */}
          <div>
            <div className="mb-2 text-xs font-semibold text-[#E8C56E]">{t.character.clothing}</div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {clothingList.map((cl) => (
                <button
                  key={cl}
                  type="button"
                  onClick={() => setActiveCharacter({ ...activeChar, clothing: cl })}
                  className={`min-h-[42px] rounded-lg border px-3 text-xs font-medium ${
                    activeChar.clothing === cl
                      ? 'border-[#D4A843] bg-[#D4A843] text-[#0B281B] font-bold'
                      : 'border-[#D4A843]/20 bg-[#0E3121]'
                  }`}
                >
                  {t.character.clothes[cl]}
                </button>
              ))}
            </div>
          </div>

          {/* Hairstyle */}
          <div>
            <div className="mb-2 text-xs font-semibold text-[#E8C56E]">{t.character.hair}</div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {hairList.map((hr) => (
                <button
                  key={hr}
                  type="button"
                  onClick={() => setActiveCharacter({ ...activeChar, hairStyle: hr })}
                  className={`min-h-[42px] rounded-lg border px-3 text-xs font-medium ${
                    activeChar.hairStyle === hr
                      ? 'border-[#D4A843] bg-[#174A32] text-[#E8C56E]'
                      : 'border-[#D4A843]/20 bg-[#0E3121]'
                  }`}
                >
                  {t.character.hairs[hr]}
                </button>
              ))}
            </div>
          </div>

          {/* Facial Hair & Build */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <div className="mb-2 text-xs font-semibold text-[#E8C56E]">{t.character.facialHair}</div>
              <div className="flex flex-wrap gap-1.5">
                {beardList.map((bh) => (
                  <button
                    key={bh}
                    type="button"
                    onClick={() => setActiveCharacter({ ...activeChar, facialHair: bh })}
                    className={`min-h-[38px] rounded-lg border px-2.5 text-xs ${
                      activeChar.facialHair === bh
                        ? 'border-[#D4A843] bg-[#174A32] text-[#E8C56E]'
                        : 'border-[#D4A843]/20 bg-[#0E3121]'
                    }`}
                  >
                    {t.character.beards[bh]}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-2 text-xs font-semibold text-[#E8C56E]">{t.character.build}</div>
              <div className="grid grid-cols-3 gap-2">
                {buildList.map((bd) => (
                  <button
                    key={bd}
                    type="button"
                    onClick={() => setActiveCharacter({ ...activeChar, bodyBuild: bd })}
                    className={`min-h-[40px] rounded-lg border px-2 text-xs ${
                      activeChar.bodyBuild === bd
                        ? 'border-[#D4A843] bg-[#174A32] text-[#E8C56E]'
                        : 'border-[#D4A843]/20 bg-[#0E3121]'
                    }`}
                  >
                    {t.character.builds[bd]}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-[#D4A843]/20 px-6 py-4">
          <button
            type="button"
            onClick={() => {
              onSave({ ...draft, name: draft.name.trim() || 'Player' });
              onSaveFriends(
                draftFriends.map((f, idx) => ({
                  ...f,
                  name: f.name.trim() || formatText(t.character.friendTab, { n: idx + 1 }),
                })),
              );
              onClose();
            }}
            className="min-h-[48px] w-full rounded-xl bg-[#D4A843] text-sm font-bold text-[#0B281B] hover:bg-[#E4B853]"
          >
            {t.character.save}
          </button>
        </div>
      </div>
    </div>
  );
};
