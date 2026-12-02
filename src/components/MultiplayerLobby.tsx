import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Bot, Check, Copy, Link2, MessageCircle, Play, Send, Users } from 'lucide-react';
import { formatText, getT } from '../i18n/translations.ts';
import type {
  AIDifficulty,
  ChatMessage,
  GameConfig,
  Language,
  LobbyRoomState,
  PlayerProfile,
  RoomEnvironmentId,
} from '../types/game.ts';
import { AVATAR_COLORS } from '../persistence/storage.ts';

interface MultiplayerLobbyProps {
  language: Language;
  profile: PlayerProfile;
  lobby: LobbyRoomState | null;
  defaultConfig: GameConfig;
  error: string | null;
  chatMessages?: ChatMessage[];
  onCreateRoom: () => void;
  onJoinRoom: (code: string) => void;
  onToggleReady: (ready: boolean) => void;
  onUpdateConfig: (partial: Partial<GameConfig>) => void;
  onSendChat?: (text: string) => void;
  onStartGame: () => void;
  onLeaveRoom: () => void;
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

const DIFFICULTIES: AIDifficulty[] = ['easy', 'normal', 'hard', 'expert'];

export const MultiplayerLobby: React.FC<MultiplayerLobbyProps> = ({
  language,
  profile,
  lobby,
  error,
  chatMessages = [],
  onCreateRoom,
  onJoinRoom,
  onToggleReady,
  onUpdateConfig,
  onSendChat,
  onStartGame,
  onLeaveRoom,
  onBack,
}) => {
  const t = getT(language);
  const [joinCode, setJoinCode] = useState('');
  const [copiedType, setCopiedType] = useState<'code' | 'link' | null>(null);
  const [chatInput, setChatInput] = useState('');
  const chatBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (chatBoxRef.current) {
      chatBoxRef.current.scrollTop = chatBoxRef.current.scrollHeight;
    }
  }, [chatMessages.length]);

  const handleSendLobbyMessage = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = chatInput.trim();
    if (!clean || !onSendChat) return;
    onSendChat(clean);
    setChatInput('');
  };

  const copyText = async (text: string, type: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      window.setTimeout(() => setCopiedType(null), 1800);
    } catch {
      // ignore clipboard restriction
    }
  };

  if (!lobby) {
    return (
      <div className="h-full w-full overflow-y-auto baithak-scroll bg-[#0B281B] px-4 py-6 text-[#F7F3EA] sm:px-8">
        <div className="mx-auto max-w-xl">
          <div className="mb-6 flex items-center justify-between border-b border-[#D4A843]/20 pb-4">
            <button
              type="button"
              onClick={onBack}
              className="flex min-h-[44px] items-center gap-2 rounded-lg px-3 text-sm font-medium text-[#E8C56E] hover:bg-[#14402C]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>{t.setup.back}</span>
            </button>
            <h2 className="font-display text-xl font-bold">{t.lobby.title}</h2>
            <div className="w-16" />
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-red-400/40 bg-red-950/60 px-4 py-3 text-sm text-red-200">
              {error}
            </div>
          )}

          <div className="space-y-5">
            <div className="rounded-xl border border-[#D4A843]/25 bg-[#0E3121] p-6">
              <h3 className="text-base font-bold text-[#E8C56E]">{t.lobby.createRoom}</h3>
              <p className="mt-1.5 text-sm text-[#F7F3EA]/75">{t.lobby.waitingPlayers}</p>
              <button
                type="button"
                onClick={onCreateRoom}
                className="mt-4 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#D4A843] px-5 py-3 text-sm font-bold text-[#0B281B] hover:bg-[#E4B853]"
              >
                <Users className="h-4 w-4" />
                <span>{t.lobby.createRoom}</span>
              </button>
            </div>

            <div className="rounded-xl border border-[#D4A843]/25 bg-[#0E3121] p-6">
              <h3 className="text-base font-bold text-[#E8C56E]">{t.lobby.joinRoom}</h3>
              <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                <input
                  type="text"
                  maxLength={8}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder={t.lobby.enterCode}
                  className="min-h-[48px] flex-1 rounded-xl border border-[#D4A843]/30 bg-[#081F15] px-4 font-mono-tabular text-base font-bold tracking-widest text-[#F7F3EA] placeholder:font-sans placeholder:tracking-normal placeholder:text-[#F7F3EA]/40 focus:border-[#D4A843] focus:outline-none"
                />
                <button
                  type="button"
                  disabled={joinCode.trim().length < 4}
                  onClick={() => onJoinRoom(joinCode.trim())}
                  className="min-h-[48px] rounded-xl border border-[#D4A843]/50 bg-[#174A32] px-6 text-sm font-bold text-[#F7F3EA] disabled:opacity-45 hover:bg-[#1D5C3E]"
                >
                  {t.lobby.join}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const isHost = lobby.hostId === profile.id;
  const mySeat = lobby.seats.find((s) => s.playerId === profile.id);
  const occupiedSeats = lobby.seats.filter((s) => s.playerId !== null);
  const humanCount = occupiedSeats.length;
  const aiFillCount = Math.max(0, 4 - humanCount);
  const canStart =
    humanCount >= 2 && occupiedSeats.every((s) => s.ready && s.connected);
  const inviteUrl = `${window.location.origin}/?room=${lobby.roomCode}`;

  return (
    <div className="h-full w-full overflow-y-auto baithak-scroll bg-[#0B281B] px-4 py-6 text-[#F7F3EA] sm:px-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex items-center justify-between border-b border-[#D4A843]/20 pb-4">
          <button
            type="button"
            onClick={onLeaveRoom}
            className="flex min-h-[44px] items-center gap-2 rounded-lg px-3 text-sm font-medium text-red-300 hover:bg-red-950/50"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{t.lobby.leaveRoom}</span>
          </button>
          <h2 className="font-display text-xl font-bold">{t.lobby.title}</h2>
          <div className="w-20" />
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-400/40 bg-red-950/60 px-4 py-3 text-sm text-red-200">
            {error}
          </div>
        )}

        {/* Room Code & Invite Strip */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#D4A843]/30 bg-[#0E3121] p-5">
          <div>
            <div className="text-xs text-[#F7F3EA]/70">{t.lobby.roomCode}</div>
            <div className="mt-0.5 font-mono-tabular text-3xl font-bold tracking-[0.2em] text-[#E8C56E]">
              {lobby.roomCode}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => copyText(lobby.roomCode, 'code')}
              className="flex min-h-[44px] items-center gap-2 rounded-lg border border-[#D4A843]/40 bg-[#081F15] px-4 text-sm font-semibold hover:bg-[#14402C]"
            >
              {copiedType === 'code' ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4 text-[#D4A843]" />}
              <span>{copiedType === 'code' ? t.lobby.copied : t.lobby.copyCode}</span>
            </button>

            <button
              type="button"
              onClick={() => copyText(inviteUrl, 'link')}
              className="flex min-h-[44px] items-center gap-2 rounded-lg border border-[#D4A843]/40 bg-[#081F15] px-4 text-sm font-semibold hover:bg-[#14402C]"
            >
              {copiedType === 'link' ? <Check className="h-4 w-4 text-emerald-400" /> : <Link2 className="h-4 w-4 text-[#D4A843]" />}
              <span>{copiedType === 'link' ? t.lobby.copied : t.lobby.copyLink}</span>
            </button>
          </div>
        </div>

        {/* 4 Player Seats */}
        <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {lobby.seats.map((seat) => {
            const avatar = AVATAR_COLORS.find((a) => a.id === seat.avatarId) ?? AVATAR_COLORS[0];
            const occupied = seat.playerId !== null;
            const showAiFill = !occupied && humanCount >= 2;
            return (
              <div
                key={seat.seat}
                className={`flex items-center justify-between rounded-xl border p-4 ${
                  occupied
                    ? 'border-[#D4A843]/35 bg-[#113A27]'
                    : showAiFill
                      ? 'border-dashed border-[#D4A843]/40 bg-[#0D2E1F]'
                      : 'border-dashed border-[#D4A843]/20 bg-[#0A2318]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold"
                    style={
                      occupied
                        ? { backgroundColor: avatar.bg, borderColor: avatar.ring }
                        : showAiFill
                          ? { backgroundColor: '#133C29', borderColor: '#8B7435', color: '#E8C56E' }
                          : { backgroundColor: '#0B281B', borderColor: '#375a48' }
                    }
                  >
                    {occupied ? avatar.initials : showAiFill ? <Bot className="h-5 w-5" /> : seat.seat + 1}
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[#F7F3EA]">
                      {occupied ? seat.name : t.lobby.seatEmpty}
                    </div>
                    {occupied ? (
                      <div className="text-xs text-[#E8C56E]/85">
                        {[
                          seat.isHost ? t.lobby.host : null,
                          seat.playerId === profile.id ? t.lobby.you : null,
                          !seat.connected ? t.lobby.disconnected : null,
                        ]
                          .filter(Boolean)
                          .join(' · ') || `Seat ${seat.seat + 1}`}
                      </div>
                    ) : (
                      <div className="text-xs text-[#E8C56E]/70">{t.lobby.aiAutoFill}</div>
                    )}
                  </div>
                </div>

                {occupied ? (
                  <span
                    className={`text-xs font-bold ${
                      seat.ready ? 'text-emerald-300' : 'text-[#F7F3EA]/55'
                    }`}
                  >
                    {seat.ready ? t.lobby.ready : t.lobby.notReady}
                  </span>
                ) : showAiFill ? (
                  <span className="text-xs font-bold text-[#E8C56E]">{t.lobby.aiBadge}</span>
                ) : null}
              </div>
            );
          })}
        </div>

        {/* Host Room & Rules Config */}
        <div className="mb-6 rounded-xl border border-[#D4A843]/20 bg-[#0E3121] p-5">
          <div className={`grid grid-cols-1 gap-4 ${aiFillCount > 0 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
            <div>
              <label className="block text-xs font-semibold text-[#E8C56E]">
                {t.setup.roomEnv}
              </label>
              <select
                disabled={!isHost}
                value={lobby.config.roomEnvironment}
                onChange={(e) =>
                  onUpdateConfig({ roomEnvironment: e.target.value as RoomEnvironmentId })
                }
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#D4A843]/30 bg-[#081F15] px-3 text-sm text-[#F7F3EA] disabled:opacity-65"
              >
                {ROOM_LIST.map((r) => (
                  <option key={r} value={r}>
                    {t.rooms[r]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#E8C56E]">
                {t.setup.targetScore}: <span className="font-mono-tabular">{lobby.config.targetScore}</span>
              </label>
              <input
                type="range"
                disabled={!isHost}
                min={30}
                max={100}
                step={5}
                value={lobby.config.targetScore}
                onChange={(e) => onUpdateConfig({ targetScore: Number(e.target.value) })}
                className="mt-4 h-2 w-full accent-[#D4A843] disabled:opacity-65"
              />
            </div>

            {aiFillCount > 0 && (
              <div>
                <label className="block text-xs font-semibold text-[#E8C56E]">
                  {t.setup.aiDifficulty}
                </label>
                <select
                  disabled={!isHost}
                  value={lobby.config.aiDifficulty}
                  onChange={(e) =>
                    onUpdateConfig({ aiDifficulty: e.target.value as AIDifficulty })
                  }
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#D4A843]/30 bg-[#081F15] px-3 text-sm text-[#F7F3EA] disabled:opacity-65"
                >
                  {DIFFICULTIES.map((d) => (
                    <option key={d} value={d}>
                      {t.difficulty[d]}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
          <p className="mt-3 text-xs text-[#E8C56E]/90">
            {humanCount < 2
              ? t.lobby.summaryNeedTwo
              : aiFillCount > 0
                ? formatText(t.lobby.summaryReadyAi, { humans: humanCount, ai: aiFillCount })
                : t.lobby.summaryReadyFull}
          </p>
        </div>

        {/* Ready & Start Controls */}
        <div className="flex flex-col gap-3 sm:flex-row">
          {mySeat && (
            <button
              type="button"
              onClick={() => onToggleReady(!mySeat.ready)}
              className={`min-h-[52px] flex-1 rounded-xl border px-5 py-3 text-sm font-bold transition-colors ${
                mySeat.ready
                  ? 'border-[#D4A843]/40 bg-[#14402C] text-[#E8C56E]'
                  : 'border-[#D4A843] bg-[#D4A843] text-[#0B281B]'
              }`}
            >
              {mySeat.ready ? t.lobby.cancelReady : t.lobby.toggleReady}
            </button>
          )}

          {isHost && (
            <button
              type="button"
              disabled={!canStart}
              onClick={onStartGame}
              className="flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-[#081F15] disabled:cursor-not-allowed disabled:opacity-40 hover:bg-emerald-400"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>
                {canStart && aiFillCount > 0
                  ? formatText(t.lobby.startWithAi, { ai: aiFillCount })
                  : t.lobby.startGame}
              </span>
            </button>
          )}
        </div>

        {/* Lobby Real-Time Messaging */}
        {onSendChat && (
          <div className="mt-6 rounded-xl border border-[#D4A843]/25 bg-[#0E3121] p-4">
            <div className="mb-2.5 flex items-center gap-2 text-xs font-bold text-[#E8C56E]">
              <MessageCircle className="h-4 w-4" />
              <span>{t.lobby.chatTitle}</span>
            </div>
            <div
              ref={chatBoxRef}
              className="mb-3 max-h-40 space-y-1.5 overflow-y-auto rounded-lg border border-[#D4A843]/20 bg-[#081F15] p-2.5 baithak-scroll"
            >
              {chatMessages.length === 0 ? (
                <div className="py-3 text-center text-xs text-[#F7F3EA]/50">{t.lobby.chatEmpty}</div>
              ) : (
                chatMessages.map((m) => (
                  <div key={m.id} className="text-xs leading-snug text-[#F7F3EA]/90">
                    <span className="font-bold text-[#E8C56E]">{m.senderName}: </span>
                    <span>{m.text}</span>
                  </div>
                ))
              )}
            </div>
            <form onSubmit={handleSendLobbyMessage} className="flex items-center gap-2">
              <input
                type="text"
                maxLength={240}
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder={t.lobby.chatPlaceholder}
                className="min-h-[42px] min-w-0 flex-1 rounded-xl border border-[#D4A843]/30 bg-[#081F15] px-3 text-sm text-[#F7F3EA] placeholder:text-[#F7F3EA]/40 focus:border-[#D4A843] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!chatInput.trim()}
                className="flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#D4A843] px-4 text-xs font-bold text-[#0B281B] hover:bg-[#E4B853] disabled:opacity-45"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{t.lobby.send}</span>
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
