import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Cat,
  Coffee,
  Eye,
  EyeOff,
  LogOut,
  Menu,
  MessageCircle,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Settings,
  Table2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { QUICK_ADDA_PHRASES, type AddaMood } from '../engine/addaDialogue.ts';
import { formatText, getT } from '../i18n/translations.ts';
import type {
  ChatMessage,
  GameStateSnapshot,
  Language,
  ReactionExpression,
  SeatIndex,
} from '../types/game.ts';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
  isFinal: boolean;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorLike {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: SpeechRecognitionErrorLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

const INITIAL_HIDDEN_OVERLAY_STYLE: React.CSSProperties = { opacity: 0 };

export interface SpeechBubbleItem {
  seat: SeatIndex;
  text: string;
  mood: AddaMood;
  stamp: number;
  closing?: boolean;
}

function AnimatedSpeechBubbleCard({
  bubble,
  speakerName,
  alignRight = false,
}: {
  bubble: SpeechBubbleItem;
  speakerName?: string;
  alignRight?: boolean;
}) {
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => setEntered(true));
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [bubble.stamp]);

  const visible = entered && !bubble.closing;
  const moodTone =
    bubble.mood === 'angry'
      ? 'text-[#FFD1C7]'
      : bubble.mood === 'laugh' || bubble.mood === 'smile'
        ? 'text-[#FFF2C2]'
        : 'text-[#FFFFFF]';
  const nameTone =
    bubble.mood === 'angry'
      ? 'text-[#FF9E8A]'
      : 'text-[#F5D06B]';

  return (
    <div
      style={{
        textShadow:
          '0 2px 6px rgba(0, 0, 0, 0.96), 0 0 3px rgba(0, 0, 0, 1), 0 1px 14px rgba(0, 0, 0, 0.88)',
      }}
      className={`px-1 py-0.5 text-xs sm:text-[13px] font-bold leading-snug tracking-[0.01em] transition-all ease-in-out ${
        bubble.closing ? 'duration-[1350ms]' : 'duration-[1100ms]'
      } ${
        visible
          ? 'translate-y-0 scale-100 opacity-100'
          : bubble.closing
            ? '-translate-y-1.5 scale-95 opacity-0'
            : 'translate-y-2 scale-95 opacity-0'
      } ${alignRight ? 'text-right' : 'text-left'} ${moodTone}`}
    >
      {speakerName ? (
        <div
          className={`mb-0.5 flex items-center gap-1 text-[11px] font-extrabold tracking-wide ${
            alignRight ? 'justify-end' : 'justify-start'
          } ${nameTone}`}
        >
          <span>
            {bubble.mood === 'angry'
              ? '😠'
              : bubble.mood === 'laugh'
                ? '😂'
                : bubble.mood === 'smile'
                  ? '😊'
                  : bubble.mood === 'sigh'
                    ? '😅'
                    : '💬'}
          </span>
          <span className="truncate">{speakerName}</span>
        </div>
      ) : (
        <span className="mr-1">💬</span>
      )}
      <span>{bubble.text}</span>
    </div>
  );
}

interface GameHUDProps {
  language: Language;
  snapshot: GameStateSnapshot;
  selectedCard: number | null;
  micMuted: boolean;
  allSpeakersMuted?: boolean;
  mutedSeats: Record<number, boolean>;
  hoveredWonBundle?: { seat: SeatIndex; x: number; y: number } | null;
  pinnedWonBundle?: { seat: SeatIndex; x: number; y: number } | null;
  cutStage?: 'choosing' | 'upper_aside';
  cutCount?: number;
  showScoreboard?: boolean;
  speechBubbles?: Partial<Record<SeatIndex, SpeechBubbleItem>>;
  chatMessages?: ChatMessage[];
  micError?: string | null;
  headLabelElementsRef: React.MutableRefObject<Partial<Record<SeatIndex, HTMLDivElement | null>>>;
  speechBubbleElementsRef?: React.MutableRefObject<Partial<Record<SeatIndex, HTMLDivElement | null>>>;
  cutLevelElementRef?: React.MutableRefObject<HTMLDivElement | null>;
  cutActionElementRef?: React.MutableRefObject<HTMLDivElement | null>;
  shuffleActionElementRef?: React.MutableRefObject<HTMLDivElement | null>;
  onSelectCard: (card: number | null) => void;
  onPlayCard: (card: number) => void;
  onCutDeck: () => void;
  onDealerShuffle?: () => void;
  onChangeCutCount?: (topCount: number) => void;
  onSubmitBid: (bid: number) => void;
  onDecideNoHighCard: (cancelRound: boolean) => void;
  onNextRound: () => void;
  onRematch: () => void;
  onOpenTeaSnacks: () => void;
  onOpenSettings: () => void;
  onOpenRules: () => void;
  onOpenScoreboard?: () => void;
  onCloseScoreboard?: () => void;
  onClosePinnedWonBundle?: () => void;
  onTogglePinnedWonBundle?: (info: { seat: SeatIndex; x: number; y: number } | null) => void;
  onTriggerReaction?: (reaction: ReactionExpression) => void;
  onSendQuickAdda?: (phraseId: string) => void;
  onSendCustomAdda?: (text: string, isVoiceTranscript?: boolean) => void;
  onResetCamera: () => void;
  onToggleMic: () => void;
  onToggleSeatMute: (seat: SeatIndex) => void;
  onToggleAllSpeakersMute?: () => void;
  onTriggerCat?: () => void;
  onLeaveGame: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  language,
  snapshot,
  selectedCard,
  micMuted,
  allSpeakersMuted = false,
  mutedSeats,
  hoveredWonBundle = null,
  pinnedWonBundle = null,
  cutStage = 'choosing',
  cutCount = 16,
  showScoreboard: controlledScoreboard,
  speechBubbles = {},
  chatMessages = [],
  micError = null,
  headLabelElementsRef,
  speechBubbleElementsRef,
  cutLevelElementRef,
  cutActionElementRef,
  shuffleActionElementRef,
  onSelectCard,
  onPlayCard,
  onCutDeck,
  onDealerShuffle,
  onChangeCutCount,
  onSubmitBid,
  onDecideNoHighCard,
  onNextRound,
  onRematch,
  onOpenTeaSnacks,
  onOpenSettings,
  onOpenRules,
  onOpenScoreboard,
  onCloseScoreboard,
  onClosePinnedWonBundle,
  onTogglePinnedWonBundle,
  onTriggerReaction,
  onSendQuickAdda,
  onSendCustomAdda,
  onResetCamera,
  onToggleMic,
  onToggleSeatMute,
  onToggleAllSpeakersMute,
  onTriggerCat,
  onLeaveGame,
}) => {
  const t = getT(language);
  const [leftMenuOpen, setLeftMenuOpen] = useState(false);
  const [addaMenuOpen, setAddaMenuOpen] = useState(false);
  const [mobileHudHidden, setMobileHudHidden] = useState(false);
  const [draftChat, setDraftChat] = useState('');
  const [listeningVoice, setListeningVoice] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [seenChatCount, setSeenChatCount] = useState(chatMessages.length);
  const [internalScoreboard, setInternalScoreboard] = useState(false);
  const lastSelfSummaryTapRef = React.useRef<number>(0);
  const speechRecRef = useRef<SpeechRecognitionInstance | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const cutTrackRef = useRef<HTMLDivElement | null>(null);
  const draggingCutBarRef = useRef(false);

  const updateCutFromClientY = (clientY: number) => {
    if (!cutTrackRef.current || !onChangeCutCount) return;
    const rect = cutTrackRef.current.getBoundingClientRect();
    if (rect.height <= 0) return;
    const ratio = 1 - Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    const nextCount = Math.round(4 + ratio * 24);
    onChangeCutCount(Math.max(4, Math.min(28, nextCount)));
  };

  useEffect(() => {
    if (addaMenuOpen) {
      setSeenChatCount(chatMessages.length);
      if (chatScrollRef.current) {
        chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
      }
    }
  }, [addaMenuOpen, chatMessages.length]);

  useEffect(() => {
    return () => {
      try {
        speechRecRef.current?.abort();
      } catch {
        // ignore abort failures
      }
      speechRecRef.current = null;
    };
  }, []);

  const unreadChatCount = addaMenuOpen ? 0 : Math.max(0, chatMessages.length - seenChatCount);

  const handleSubmitDraftChat = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = draftChat.trim();
    if (!trimmed || !onSendCustomAdda) return;
    onSendCustomAdda(trimmed, false);
    setDraftChat('');
  };

  const handleToggleVoiceSpeech = () => {
    setVoiceError(null);
    if (listeningVoice && speechRecRef.current) {
      try {
        speechRecRef.current.stop();
      } catch {
        // ignore stop failure
      }
      setListeningVoice(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const RecCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!RecCtor) {
      setVoiceError(t.chat.voiceUnsupported);
      return;
    }

    try {
      const rec = new RecCtor();
      rec.lang = language === 'bn' ? 'bn-BD' : 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.continuous = false;

      rec.onresult = (event) => {
        const result = event.results?.[0]?.[0]?.transcript?.trim();
        if (result) {
          if (onSendCustomAdda) {
            onSendCustomAdda(result, true);
          } else {
            setDraftChat(result);
          }
        }
      };

      rec.onerror = (ev) => {
        setListeningVoice(false);
        if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
          setVoiceError(t.chat.voicePermissionDenied);
        } else if (ev.error !== 'no-speech' && ev.error !== 'aborted') {
          setVoiceError(t.chat.voiceUnsupported);
        }
      };

      rec.onend = () => {
        setListeningVoice(false);
      };

      speechRecRef.current = rec;
      setListeningVoice(true);
      rec.start();
    } catch {
      setListeningVoice(false);
      setVoiceError(t.chat.voiceUnsupported);
    }
  };

  const showScoreboard = controlledScoreboard ?? internalScoreboard;
  const openScoreboard = () => {
    if (onOpenScoreboard) onOpenScoreboard();
    else setInternalScoreboard(true);
  };
  const closeScoreboard = () => {
    if (onCloseScoreboard) onCloseScoreboard();
    else setInternalScoreboard(false);
  };

  const mySeat = snapshot.mySeat;
  const myPlayer = snapshot.players.find((p) => p.seat === mySeat);
  const opponentPlayers = snapshot.players.filter((p) => p.seat !== mySeat);
  const isMyTurn = snapshot.turnSeat === mySeat;
  const isOnline = snapshot.config.mode === 'online';

  const resolveStatusText = () => {
    if (snapshot.phase === 'shuffling' && snapshot.dealerSeat === mySeat) {
      return t.gameplay.shufflingWaitSelf;
    }
    const parts = snapshot.statusMessageKey.split('.');
    let raw: unknown = t;
    for (const p of parts) {
      if (raw && typeof raw === 'object' && p in raw) {
        raw = (raw as Record<string, unknown>)[p];
      }
    }
    const template = typeof raw === 'string' ? raw : snapshot.statusMessageKey;
    return formatText(template, snapshot.statusMessageParams);
  };

  const disconnectedPlayers = snapshot.players.filter(
    (p) => !p.connected && !p.voluntarilyLeft && !p.isAI,
  );

  const visibleTableCards =
    snapshot.phase === 'playing' || snapshot.phase === 'trick_end'
      ? snapshot.phase === 'trick_end' && snapshot.currentTrick.length === 0
        ? snapshot.lastTrickCards
        : snapshot.currentTrick
      : [];

  const highestTableCard =
    visibleTableCards.length > 0
      ? Math.max(...visibleTableCards.map((entry) => entry.card))
      : null;

  const isBundlePinned = pinnedWonBundle !== null;
  const activeWonBundle = pinnedWonBundle ?? hoveredWonBundle;
  const hoveredBundleSeat = activeWonBundle?.seat ?? null;
  const hoveredBundlePlayer =
    hoveredBundleSeat !== null
      ? snapshot.players.find((p) => p.seat === hoveredBundleSeat) ?? null
      : null;
  const hoveredBundleTricks =
    hoveredBundleSeat !== null ? snapshot.wonTricksBySeat?.[hoveredBundleSeat] ?? [] : [];

  return (
    <>
      {/* 3D-Projected Overhead Nameplates above Seated Opponents */}
      <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
        {opponentPlayers.map((p) => {
          const activeTurn = snapshot.turnSeat === p.seat;
          const isDealer = snapshot.dealerSeat === p.seat;
          return (
            <div
              key={p.seat}
              ref={(el) => {
                headLabelElementsRef.current[p.seat] = el;
              }}
              style={INITIAL_HIDDEN_OVERLAY_STYLE}
              className="absolute top-0 left-0 flex flex-col items-center transition-opacity duration-100 will-change-transform"
            >
              <div
                className={`flex flex-col items-center rounded-xl border px-2.5 py-1 text-center shadow-xl backdrop-blur-sm transition-colors ${
                  activeTurn
                    ? 'border-[#E8C56E] bg-[#164731]/95 text-[#F7F3EA] ring-1 ring-[#E8C56E]/40'
                    : 'border-[#D4A843]/40 bg-[#0B281B]/90 text-[#F7F3EA]/95'
                } ${mobileHudHidden ? 'max-sm:hidden' : ''}`}
              >
                <div className="flex items-center gap-1.5 text-xs font-bold leading-tight">
                  {isDealer && (
                    <span className="font-mono-tabular text-[11px] text-[#E8C56E]">[D]</span>
                  )}
                  <span className="max-w-[112px] truncate">{p.name}</span>
                  {p.reaction === 'happy' && <span className="text-xs">😂</span>}
                  {p.reaction === 'smile' && <span className="text-xs">😊</span>}
                  {p.reaction === 'angry' && <span className="text-xs">😠</span>}
                  {p.reaction === 'crying' && <span className="text-xs">😭</span>}
                  {isOnline && p.speaking && (
                    <Volume2 className="h-3 w-3 shrink-0 text-emerald-400" />
                  )}
                  {isOnline && p.seat !== mySeat && !p.isAI && (
                    <button
                      type="button"
                      onClick={() => onToggleSeatMute(p.seat)}
                      className="pointer-events-auto ml-0.5 flex h-5 w-5 items-center justify-center rounded border border-[#D4A843]/30 bg-[#081F15]"
                      aria-label="Mute Player"
                    >
                      {allSpeakersMuted || mutedSeats[p.seat] ? (
                        <VolumeX className="h-3 w-3 text-red-400" />
                      ) : (
                        <Volume2 className="h-3 w-3 text-[#F7F3EA]/75" />
                      )}
                    </button>
                  )}
                </div>
                <div className="mt-0.5 flex items-center gap-2 font-mono-tabular text-[11px] leading-tight text-[#E8C56E]">
                  <span>
                    {t.gameplay.bid}: {p.bid ?? (snapshot.roundNumber === 1 ? t.gameplay.noBidLabel : '—')}
                  </span>
                  <span className="text-[#D4A843]/40">·</span>
                  <span>
                    {t.gameplay.tricks}: {p.tricksWon}
                  </span>
                  <span className="text-[#D4A843]/40">·</span>
                  <span className="font-bold text-[#F7F3EA]">{p.score}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* SAFE TOP-LAYER SPEECH BUBBLES (Always above HUD text & clamped strictly inside viewport) */}
      <div className="pointer-events-none fixed inset-0 z-[35] overflow-hidden">
        {opponentPlayers.map((p) => {
          const bubble = speechBubbles[p.seat];
          if (!bubble) return null;
          return (
            <div
              key={`bubble-${p.seat}`}
              ref={(el) => {
                if (speechBubbleElementsRef) {
                  speechBubbleElementsRef.current[p.seat] = el;
                }
              }}
              style={INITIAL_HIDDEN_OVERLAY_STYLE}
              className="absolute top-0 left-0 max-w-[min(228px,calc(100vw-20px))] will-change-transform"
            >
              <AnimatedSpeechBubbleCard
                key={bubble.stamp}
                bubble={bubble}
                speakerName={p.name}
              />
            </div>
          );
        })}
      </div>

      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-4">
        {/* TOP BAR: Compact round status & local player summary */}
        <div className="flex flex-col gap-2">
          <div className="pointer-events-auto flex items-center justify-between gap-2 rounded-xl border border-[#D4A843]/40 bg-[#0B281B]/94 px-3 py-2 text-xs shadow-xl backdrop-blur-sm sm:px-3.5">
            <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-2 gap-y-1">
              <div className="flex flex-wrap items-center gap-1.5 font-mono-tabular font-semibold text-[#E8C56E] sm:gap-2">
                <span>
                  {t.gameplay.round} {snapshot.roundNumber}
                </span>
                <span className="text-[#D4A843]/40">·</span>
                <span>
                  {t.gameplay.trick} {snapshot.trickNumber}/8
                </span>
                <span className="text-[#D4A843]/40">·</span>
                <span>
                  {t.gameplay.bid}{' '}
                  {snapshot.roundNumber === 1
                    ? t.gameplay.noBidLabel
                    : snapshot.players.some((p) => p.bid !== null)
                      ? snapshot.players.reduce((sum, p) => sum + (p.bid ?? 0), 0)
                      : '—'}
                </span>
                <span className="text-[#D4A843]/40">·</span>
                <span>
                  {t.gameplay.target} {snapshot.config.targetScore}
                </span>
              </div>

              <div className="truncate font-semibold text-[#F7F3EA]/95">
                {snapshot.roundNumber === 1 && snapshot.phase === 'playing' && snapshot.trickNumber === 1 && snapshot.currentTrick.length === 0
                  ? t.gameplay.round1NoBidBanner
                  : resolveStatusText()}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setMobileHudHidden((prev) => {
                  const next = !prev;
                  if (next) {
                    setLeftMenuOpen(false);
                    setAddaMenuOpen(false);
                  }
                  return next;
                });
              }}
              aria-label={mobileHudHidden ? t.hud.showMobileButtons : t.hud.hideMobileButtons}
              title={mobileHudHidden ? t.hud.showMobileButtons : t.hud.hideMobileButtons}
              className={`sm:hidden flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition active:scale-95 ${
                mobileHudHidden
                  ? 'border-[#FFF1C2] bg-[#D4A843] text-[#0B281B] shadow'
                  : 'border-[#D4A843]/40 bg-[#123D29] text-[#E8C56E]'
              }`}
            >
              {mobileHudHidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </button>
          </div>

        {/* Disconnection / AI Takeover Notices */}
        {disconnectedPlayers.map((dp) => {
          const secs = snapshot.reconnectSecondsLeft[dp.seat];
          return (
            <div
              key={dp.seat}
              className="pointer-events-auto rounded-lg border border-amber-400/40 bg-amber-950/90 px-3 py-1.5 text-center text-xs font-medium text-amber-200"
            >
              {dp.aiTakeover
                ? formatText(t.gameplay.aiTakeoverBanner, { name: dp.name })
                : formatText(t.gameplay.reconnectBanner, {
                    name: dp.name,
                    s: secs ?? 60,
                  })}
            </div>
          );
        })}
        {/* TABLE CARDS PANEL: Vertical strip on LEFT edge on mobile (<sm), top-right horizontal on desktop */}
        {visibleTableCards.length > 0 && (
          <div className="pointer-events-none max-sm:fixed max-sm:top-[96px] max-sm:left-2 max-sm:z-20 max-sm:w-[70px] max-sm:px-1.5 max-sm:py-1.5 self-end rounded-xl border border-[#D4A843]/45 bg-[#0B281B]/93 text-xs shadow-xl sm:px-3 sm:py-2">
            <div className="mb-1.5 flex flex-col items-center gap-0.5 border-b border-[#D4A843]/20 pb-1 text-center sm:flex-row sm:justify-between sm:gap-3 sm:text-left">
              <span className="text-[10px] leading-tight font-bold text-[#E8C56E] sm:text-xs">
                {t.gameplay.tableCardsTitle}
              </span>
              <span className="font-mono-tabular text-[10px] text-[#F7F3EA]/70 sm:text-[11px]">
                {visibleTableCards.length}/4
              </span>
            </div>
            <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2">
              {visibleTableCards.map((entry) => {
                const p = snapshot.players.find((pl) => pl.seat === entry.seat);
                const isWinnerOrTop =
                  snapshot.phase === 'trick_end'
                    ? snapshot.lastTrickWinner === entry.seat
                    : highestTableCard === entry.card;
                return (
                  <div
                    key={`${entry.seat}-${entry.card}`}
                    className={`flex w-full min-w-0 flex-col items-center rounded-lg border px-1 py-1 sm:w-auto sm:min-w-[48px] sm:px-2 ${
                      isWinnerOrTop
                        ? 'border-[#E8C56E] bg-[#164731] text-[#E8C56E]'
                        : 'border-[#D4A843]/25 bg-[#081F15] text-[#F7F3EA]'
                    }`}
                  >
                    <span className="max-w-full truncate text-[9px] font-medium text-[#F7F3EA]/80 sm:max-w-[54px] sm:text-[10px]">
                      {p?.name ?? ''}
                    </span>
                    <span className="font-mono-tabular text-sm font-extrabold leading-tight sm:text-base">
                      {entry.card}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Projected Vertical Cut-Level Bar Beside the 3D Card Bundle */}
      {snapshot.phase === 'cutting' && isMyTurn && onChangeCutCount && (
        <div
          ref={cutLevelElementRef}
          style={INITIAL_HIDDEN_OVERLAY_STYLE}
          onPointerDown={(e) => e.stopPropagation()}
          className="fixed top-0 left-0 z-30 flex flex-col items-center gap-1 select-none will-change-transform"
        >
          <button
            type="button"
            onClick={() => onChangeCutCount(Math.min(28, cutCount + 1))}
            disabled={cutCount >= 28}
            aria-label="More cards"
            className="flex h-7 w-7 items-center justify-center rounded-full border border-[#D4A843]/70 bg-[#0B281B]/95 text-sm font-extrabold text-[#E8C56E] shadow-lg transition hover:bg-[#164731] active:scale-95 disabled:opacity-40"
          >
            +
          </button>

          <div
            ref={cutTrackRef}
            onPointerDown={(e) => {
              e.stopPropagation();
              draggingCutBarRef.current = true;
              (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
              updateCutFromClientY(e.clientY);
            }}
            onPointerMove={(e) => {
              if (!draggingCutBarRef.current) return;
              e.stopPropagation();
              updateCutFromClientY(e.clientY);
            }}
            onPointerUp={(e) => {
              draggingCutBarRef.current = false;
              if ((e.currentTarget as HTMLDivElement).hasPointerCapture(e.pointerId)) {
                (e.currentTarget as HTMLDivElement).releasePointerCapture(e.pointerId);
              }
            }}
            onPointerCancel={() => {
              draggingCutBarRef.current = false;
            }}
            className="relative flex h-36 w-8 cursor-ns-resize touch-none items-center justify-center"
          >
            {/* Vertical gold level rail */}
            <div className="relative h-full w-1.5 rounded-full border border-[#D4A843]/40 bg-[#081F15]/90 shadow-inner">
              <div
                style={{ height: `${((cutCount - 4) / 24) * 100}%` }}
                className="absolute right-0 bottom-0 left-0 rounded-full bg-gradient-to-t from-[#B88928] to-[#F3D179]"
              />
            </div>

            {/* Draggable level thumb with crisp card count */}
            <div
              style={{ bottom: `calc(${((cutCount - 4) / 24) * 100}% - 12px)` }}
              className="pointer-events-none absolute left-1/2 flex h-6 min-w-[26px] -translate-x-1/2 items-center justify-center rounded-full border-2 border-[#FFF1C2] bg-[#D4A843] px-1 font-mono-tabular text-[11px] font-extrabold text-[#0B281B] shadow-lg"
            >
              {cutCount}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onChangeCutCount(Math.max(4, cutCount - 1))}
            disabled={cutCount <= 4}
            aria-label="Fewer cards"
            className="flex h-7 w-7 items-center justify-center rounded-full border border-[#D4A843]/70 bg-[#0B281B]/95 text-sm font-extrabold text-[#E8C56E] shadow-lg transition hover:bg-[#164731] active:scale-95 disabled:opacity-40"
          >
            −
          </button>
        </div>
      )}

      {/* Projected Cut Action Button directly BELOW the 3D Card Bundle */}
      {snapshot.phase === 'cutting' && isMyTurn && (
        <div
          ref={cutActionElementRef}
          style={INITIAL_HIDDEN_OVERLAY_STYLE}
          onPointerDown={(e) => e.stopPropagation()}
          className="fixed top-0 left-0 z-30 select-none will-change-transform"
        >
          <button
            type="button"
            onClick={onCutDeck}
            className="pointer-events-auto min-h-[42px] whitespace-nowrap rounded-xl border-2 border-[#FFF1C2] bg-gradient-to-b from-[#E5B952] to-[#C8962E] px-5 py-2 text-xs font-extrabold tracking-wide text-[#0B281B] shadow-xl transition hover:brightness-105 active:scale-95"
          >
            {cutStage === 'upper_aside' ? t.gameplay.cutFinishBtn : t.gameplay.cutSwapBtn}
          </button>
        </div>
      )}

      {/* Projected Dealer Shuffle / Mix Button BESIDE Seat 0's 3D Card Bundle */}
      {snapshot.phase === 'shuffling' &&
        snapshot.dealerSeat === snapshot.mySeat &&
        onDealerShuffle && (
          <div
            ref={shuffleActionElementRef}
            style={INITIAL_HIDDEN_OVERLAY_STYLE}
            onPointerDown={(e) => e.stopPropagation()}
            className="fixed top-0 left-0 z-30 select-none will-change-transform"
          >
            <button
              type="button"
              onClick={onDealerShuffle}
              className="pointer-events-auto min-h-[42px] whitespace-nowrap rounded-xl border-2 border-[#FFF1C2] bg-gradient-to-b from-[#E5B952] to-[#C8962E] px-4 py-2 text-xs font-extrabold tracking-wide text-[#0B281B] shadow-xl transition hover:brightness-105 active:scale-95"
            >
              {t.gameplay.shuffleBtn}
            </button>
          </div>
        )}

      {/* CENTER NON-BLOCKING PROMPTS FOR KEY DECISIONS */}
      <div className="my-auto flex flex-col items-center justify-center gap-3">

        {snapshot.phase === 'bidding' && snapshot.canCancelNoHighCard && (
          <div className="pointer-events-auto w-full max-w-sm rounded-2xl border border-[#D4A843]/60 bg-[#0B281B]/95 p-5 text-center shadow-2xl">
            <h3 className="font-display text-lg font-bold text-[#E8C56E]">
              {t.gameplay.noHighCardTitle}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#F7F3EA]/85">
              {t.gameplay.noHighCardDesc}
            </p>
            <div className="mt-4 flex gap-2.5">
              <button
                type="button"
                onClick={() => onDecideNoHighCard(true)}
                className="min-h-[44px] flex-1 rounded-xl border border-red-400/40 bg-red-950/80 px-3 text-xs font-bold text-red-100 hover:bg-red-900"
              >
                {t.gameplay.cancelRoundBtn}
              </button>
              <button
                type="button"
                onClick={() => onDecideNoHighCard(false)}
                className="min-h-[44px] flex-1 rounded-xl bg-[#D4A843] px-3 text-xs font-bold text-[#0B281B] hover:bg-[#E4B853]"
              >
                {t.gameplay.continueRoundBtn}
              </button>
            </div>
          </div>
        )}

        {snapshot.phase === 'bidding' && isMyTurn && !snapshot.canCancelNoHighCard && (
          <div className="pointer-events-auto w-full max-w-md rounded-2xl border border-[#D4A843]/50 bg-[#0B281B]/95 p-4 text-center shadow-2xl">
            <div className="mb-3 text-sm font-bold text-[#E8C56E]">{t.gameplay.bidPrompt}</div>
            <div className="grid grid-cols-4 gap-2">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => onSubmitBid(n)}
                  className="min-h-[46px] rounded-xl border border-[#D4A843]/40 bg-[#123D29] font-mono-tabular text-lg font-bold text-[#F7F3EA] hover:border-[#D4A843] hover:bg-[#D4A843] hover:text-[#0B281B]"
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        )}

        {snapshot.phase === 'round_end' && (
          <div className="pointer-events-auto w-full max-w-md rounded-2xl border border-[#D4A843]/50 bg-[#0B281B]/96 p-5 shadow-2xl">
            <h3 className="text-center font-display text-xl font-bold text-[#E8C56E]">
              {formatText(t.gameplay.roundEndTitle, { r: snapshot.roundNumber })}
            </h3>
            <div className="mt-4 space-y-2 text-xs">
              {snapshot.players.map((p) => {
                const lastRound = snapshot.roundHistory[snapshot.roundHistory.length - 1];
                const delta = lastRound?.scoreDeltas[p.seat] ?? 0;
                return (
                  <div
                    key={p.seat}
                    className="flex items-center justify-between rounded-lg bg-[#113A27] px-3.5 py-2.5"
                  >
                    <span className="font-semibold">{p.name}</span>
                    <div className="flex items-center gap-3 font-mono-tabular">
                      <span className="text-[#F7F3EA]/75">
                        {p.bid !== null ? `${t.gameplay.bid} ${p.bid}` : t.gameplay.noBidLabel} · {t.gameplay.tricks} {p.tricksWon}
                      </span>
                      <span className={delta >= 0 ? 'text-emerald-300 font-bold' : 'text-red-300 font-bold'}>
                        {delta >= 0 ? `+${delta}` : delta}
                      </span>
                      <span className="text-sm font-bold text-[#E8C56E]">{p.score}</span>
                    </div>
                  </div>
                );
              })}
            </div>
            {Math.max(...snapshot.players.map((p) => p.score)) >= snapshot.config.targetScore && (
              <p className="mt-3 text-center text-xs font-semibold text-amber-300">
                {t.gameplay.tieContinue}
              </p>
            )}
            <button
              type="button"
              onClick={onNextRound}
              className="mt-4 min-h-[48px] w-full rounded-xl bg-[#D4A843] text-sm font-bold text-[#0B281B] hover:bg-[#E4B853]"
            >
              {t.gameplay.nextRound}
            </button>
          </div>
        )}

        {snapshot.phase === 'game_over' && (
          <div className="pointer-events-auto w-full max-w-md rounded-2xl border border-[#D4A843] bg-[#0B281B]/96 p-6 text-center shadow-2xl">
            <h3 className="font-display text-2xl font-bold text-[#E8C56E]">
              {formatText(t.gameplay.gameOverTitle, {
                name:
                  snapshot.players.find((p) => p.seat === snapshot.winnerSeat)?.name ?? '',
              })}
            </h3>
            <div className="mt-4 space-y-2 text-sm">
              {[...snapshot.players]
                .sort((a, b) => b.score - a.score)
                .map((p, idx) => (
                  <div
                    key={p.seat}
                    className="flex items-center justify-between rounded-lg bg-[#113A27] px-4 py-2.5"
                  >
                    <span className="font-semibold">
                      #{idx + 1} {p.name}
                    </span>
                    <span className="font-mono-tabular font-bold text-[#E8C56E]">{p.score}</span>
                  </div>
                ))}
            </div>
            <div className="mt-5 flex gap-3">
              {snapshot.config.mode === 'single' && (
                <button
                  type="button"
                  onClick={onRematch}
                  className="min-h-[48px] flex-1 rounded-xl bg-[#D4A843] text-sm font-bold text-[#0B281B]"
                >
                  {t.gameplay.rematch}
                </button>
              )}
              <button
                type="button"
                onClick={onLeaveGame}
                className="min-h-[48px] flex-1 rounded-xl border border-[#D4A843]/40 bg-[#123D29] text-sm font-bold text-[#F7F3EA]"
              >
                {t.gameplay.mainMenu}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* BOTTOM HAND NUMBER BUTTONS & PLAY ACTION */}
      {snapshot.myHand.length > 0 && (
        <div className="mb-[66px] flex flex-col items-center justify-end gap-1.5 sm:mb-1">
          {snapshot.phase === 'playing' && isMyTurn && selectedCard !== null && (
            <button
              type="button"
              onClick={() => onPlayCard(selectedCard)}
              className="pointer-events-auto min-h-[40px] rounded-xl border-2 border-[#FFF1C2] bg-[#D4A843] px-5 text-sm font-extrabold text-[#0B281B] shadow-2xl transition hover:bg-[#E4B853] active:scale-95"
            >
              {formatText(t.gameplay.playCardBtn, { n: selectedCard })}
            </button>
          )}

          <div className="pointer-events-auto flex max-w-[calc(100vw-16px)] flex-wrap items-center justify-center gap-1 rounded-2xl border border-[#D4A843]/45 bg-[#0B281B]/92 px-1.5 py-1.5 shadow-2xl backdrop-blur-sm sm:max-w-[calc(100vw-420px)] sm:gap-1.5 sm:px-2.5">
            {snapshot.myHand.map((card) => {
              const isSelected = selectedCard === card;
              return (
                <button
                  key={card}
                  type="button"
                  onClick={() => onSelectCard(isSelected ? null : card)}
                  className={`font-mono-tabular flex h-8 min-w-[30px] items-center justify-center rounded-lg border px-1 text-xs font-extrabold transition-all sm:h-9 sm:min-w-[38px] sm:px-1.5 sm:text-sm ${
                    isSelected
                      ? '-translate-y-1.5 border-[#FFF1C2] bg-[#D4A843] text-[#0B281B] shadow-lg ring-2 ring-[#E8C56E]/60'
                      : 'border-[#D4A843]/35 bg-[#123D29] text-[#F7F3EA] hover:border-[#E8C56E] hover:bg-[#195338]'
                  }`}
                >
                  {card}
                </button>
              );
            })}
          </div>
        </div>
      )}
      </div>

      {/* WON TRICK BUNDLE HOVER / DOUBLE-TAP TOOLTIP */}
      {activeWonBundle && hoveredBundlePlayer && hoveredBundleTricks.length > 0 && (() => {
        const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
        const vh = typeof window !== 'undefined' ? window.innerHeight : 768;
        const showBelow = activeWonBundle.y < vh * 0.42;
        const clampedLeft = Math.min(Math.max(activeWonBundle.x, 124), Math.max(124, vw - 124));
        const clampedTop = showBelow
          ? Math.max(72, activeWonBundle.y + 18)
          : Math.min(vh - 24, activeWonBundle.y - 14);
        return (
          <div
            style={{
              left: `${clampedLeft}px`,
              top: `${clampedTop}px`,
            }}
            className={`fixed z-40 w-56 -translate-x-1/2 rounded-xl border border-[#D4A843] bg-[#0B281B]/96 p-2.5 text-xs shadow-2xl ${
              showBelow ? '' : '-translate-y-full'
            } ${isBundlePinned ? 'pointer-events-auto' : 'pointer-events-none'}`}
          >
            <div className="mb-1.5 flex items-center justify-between gap-1.5 border-b border-[#D4A843]/25 pb-1">
              <span className="truncate font-bold text-[#E8C56E]">
                {formatText(t.gameplay.wonBundleTitle, { name: hoveredBundlePlayer.name })}
              </span>
              <div className="flex shrink-0 items-center gap-1.5">
                <span className="font-mono-tabular text-[11px] text-[#F7F3EA]/80">
                  {formatText(t.gameplay.wonBundleTricks, { n: hoveredBundleTricks.length })}
                </span>
                {isBundlePinned && onClosePinnedWonBundle && (
                  <button
                    type="button"
                    onClick={onClosePinnedWonBundle}
                    aria-label="Close"
                    className="flex h-5 w-5 items-center justify-center rounded-md border border-[#D4A843]/40 bg-[#113A27] text-[#E8C56E] hover:bg-[#195439]"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>
            <div className="max-h-44 space-y-1 overflow-y-auto baithak-scroll">
              {hoveredBundleTricks.map((cards, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-2 rounded bg-[#113A27] px-2 py-0.5 font-mono-tabular text-[11px]"
                >
                  <span className="text-[#E8C56E]">
                    {t.gameplay.trick} {idx + 1}
                  </span>
                  <span className="font-bold text-[#F7F3EA]">{cards.join(', ')}</span>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {/* LEFT-SIDE MENU BUTTON + VERTICAL DRAWER (replaces bulky bottom dock) */}
      <div
        className={`pointer-events-auto fixed bottom-4 left-3 z-30 flex flex-col items-start gap-2 ${
          mobileHudHidden ? 'max-sm:hidden' : ''
        }`}
      >
        {leftMenuOpen && (
          <div className="flex w-52 flex-col gap-1.5 rounded-2xl border border-[#D4A843]/40 bg-[#0B281B]/96 p-2.5 shadow-2xl">
            <button
              type="button"
              onClick={() => {
                setLeftMenuOpen(false);
                onOpenTeaSnacks();
              }}
              className="flex min-h-[42px] items-center gap-2.5 rounded-xl border border-[#D4A843]/30 bg-[#123D29] px-3 text-xs font-semibold text-[#E8C56E] hover:bg-[#174A32]"
            >
              <Coffee className="h-4 w-4 shrink-0" />
              <span>{t.hud.teaSnacks}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setLeftMenuOpen(false);
                onResetCamera();
              }}
              className="flex min-h-[42px] items-center gap-2.5 rounded-xl border border-[#D4A843]/25 bg-[#081F15] px-3 text-xs font-medium text-[#F7F3EA] hover:bg-[#14402C]"
            >
              <RotateCcw className="h-4 w-4 shrink-0 text-[#D4A843]" />
              <span>{t.hud.resetCam}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setLeftMenuOpen(false);
                openScoreboard();
              }}
              className="flex min-h-[42px] items-center gap-2.5 rounded-xl border border-[#D4A843]/25 bg-[#081F15] px-3 text-xs font-medium text-[#F7F3EA] hover:bg-[#14402C]"
            >
              <Table2 className="h-4 w-4 shrink-0 text-[#D4A843]" />
              <span>{t.hud.scoreboard}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setLeftMenuOpen(false);
                onOpenRules();
              }}
              className="flex min-h-[42px] items-center gap-2.5 rounded-xl border border-[#D4A843]/25 bg-[#081F15] px-3 text-xs font-medium text-[#F7F3EA] hover:bg-[#14402C]"
            >
              <BookOpen className="h-4 w-4 shrink-0 text-[#D4A843]" />
              <span>{t.hud.rules}</span>
            </button>

            {isOnline && (
              <button
                type="button"
                onClick={onToggleMic}
                className={`flex min-h-[42px] items-center gap-2.5 rounded-xl border px-3 text-xs font-semibold ${
                  micMuted
                    ? 'border-[#D4A843]/25 bg-[#081F15] text-[#F7F3EA]/75'
                    : 'border-emerald-400/50 bg-emerald-950 text-emerald-200'
                }`}
              >
                {micMuted ? <MicOff className="h-4 w-4 shrink-0" /> : <Mic className="h-4 w-4 shrink-0" />}
                <span>{micMuted ? t.hud.micOff : t.hud.micOn}</span>
              </button>
            )}

            {onTriggerCat && (
              <button
                type="button"
                onClick={() => {
                  setLeftMenuOpen(false);
                  onTriggerCat();
                }}
                className="flex min-h-[42px] items-center gap-2.5 rounded-xl border border-[#D4A843]/25 bg-[#081F15] px-3 text-xs font-medium text-[#F7F3EA] hover:bg-[#14402C]"
              >
                <Cat className="h-4 w-4 shrink-0 text-[#D4A843]" />
                <span>{t.hud.callCat}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setLeftMenuOpen(false);
                onOpenSettings();
              }}
              className="flex min-h-[42px] items-center gap-2.5 rounded-xl border border-[#D4A843]/25 bg-[#081F15] px-3 text-xs font-medium text-[#F7F3EA] hover:bg-[#14402C]"
            >
              <Settings className="h-4 w-4 shrink-0 text-[#D4A843]" />
              <span>{t.hud.settings}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setLeftMenuOpen(false);
                onLeaveGame();
              }}
              className="flex min-h-[42px] items-center gap-2.5 rounded-xl border border-red-400/30 bg-red-950/65 px-3 text-xs font-semibold text-red-200 hover:bg-red-900/80"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              <span>{t.hud.leave}</span>
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => setLeftMenuOpen((prev) => !prev)}
          className="flex min-h-[44px] items-center gap-2 rounded-xl border border-[#D4A843]/45 bg-[#0B281B]/94 px-3.5 text-xs font-bold text-[#E8C56E] shadow-xl hover:bg-[#123D29]"
          aria-label={t.hud.menu}
        >
          {leftMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          <span>{t.hud.menu}</span>
        </button>
      </div>

      {/* BOTTOM-RIGHT REACTION BAR + BENGALI QUICK ADDA + LOCAL PLAYER SUMMARY CARD */}
      {myPlayer && (
        <div className="pointer-events-auto fixed bottom-3 right-2.5 z-[35] flex flex-col items-end gap-1.5 sm:bottom-4 sm:right-4">
          <div
            className={`fixed right-2.5 z-[36] flex flex-col items-end gap-1.5 sm:static ${
              snapshot.myHand.length > 0 ? 'bottom-[128px]' : 'bottom-[76px]'
            }`}
          >
            {speechBubbles[mySeat] && (
              <div className="pointer-events-none relative mb-1 max-w-[min(220px,calc(100vw-72px))] sm:max-w-[min(230px,calc(100vw-24px))]">
                <AnimatedSpeechBubbleCard
                  key={speechBubbles[mySeat]!.stamp}
                  bubble={speechBubbles[mySeat]!}
                  alignRight
                />
              </div>
            )}

            <div className="relative flex flex-col items-end">
              {addaMenuOpen && (onSendQuickAdda || onSendCustomAdda) && (
                <div className="fixed right-2.5 bottom-[132px] z-[45] flex max-h-[min(510px,calc(100dvh-146px))] w-[min(316px,calc(100vw-20px))] flex-col gap-2 overflow-y-auto rounded-2xl border border-[#D4A843]/55 bg-[#0B281B]/97 p-2.5 shadow-2xl backdrop-blur-md baithak-scroll sm:static sm:mb-2 sm:w-80">
                  <div className="flex items-center justify-between gap-2 border-b border-[#D4A843]/20 pb-1.5">
                    <span className="text-xs font-bold text-[#E8C56E]">{t.chat.title}</span>
                    <button
                      type="button"
                      onClick={() => setAddaMenuOpen(false)}
                      aria-label="Close chat"
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#D4A843]/30 bg-[#113A27] text-[#E8C56E] hover:bg-[#195338]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Always-On 4-Player Live Audio & Mute/Unmute Controls */}
                  <div className="rounded-xl border border-[#D4A843]/30 bg-[#081F15]/95 p-2">
                    <div className="mb-1.5 flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#E8C56E]">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            isOnline && !micMuted
                              ? 'animate-pulse bg-emerald-400'
                              : 'bg-[#D4A843]/60'
                          }`}
                        />
                        <span>{t.chat.alwaysOnAudio}</span>
                      </div>
                      {onToggleAllSpeakersMute && (
                        <button
                          type="button"
                          onClick={onToggleAllSpeakersMute}
                          className={`flex h-6 items-center gap-1 rounded-md border px-2 text-[10px] font-bold transition ${
                            allSpeakersMuted
                              ? 'border-red-400/50 bg-red-950/75 text-red-200'
                              : 'border-[#D4A843]/35 bg-[#123D29] text-[#E8C56E] hover:bg-[#184E35]'
                          }`}
                        >
                          {allSpeakersMuted ? (
                            <VolumeX className="h-3 w-3 shrink-0" />
                          ) : (
                            <Volume2 className="h-3 w-3 shrink-0" />
                          )}
                          <span>{allSpeakersMuted ? t.chat.unmuteAll : t.chat.muteAll}</span>
                        </button>
                      )}
                    </div>

                    {isOnline && (
                      <button
                        type="button"
                        onClick={onToggleMic}
                        className={`mb-2 flex min-h-[34px] w-full items-center justify-center gap-1.5 rounded-lg border px-2.5 text-xs font-bold transition ${
                          micMuted
                            ? 'border-[#D4A843]/45 bg-[#14402C] text-[#E8C56E] hover:bg-[#1A5238]'
                            : 'border-emerald-400/70 bg-emerald-950/90 text-emerald-200 hover:bg-emerald-900/90'
                        }`}
                      >
                        {micMuted ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                        <span>
                          {micMuted
                            ? `${t.hud.micOff} · ${t.chat.unmuteMic}`
                            : `${t.hud.micOn} · ${t.chat.muteMic}`}
                        </span>
                      </button>
                    )}

                    <div className="grid grid-cols-2 gap-1">
                      {snapshot.players.map((p) => {
                        const isSelf = p.seat === mySeat;
                        const seatMuted = Boolean(allSpeakersMuted || mutedSeats[p.seat]);
                        const isSpeakingNow = Boolean(p.speaking || speechBubbles[p.seat]);
                        return (
                          <div
                            key={p.seat}
                            className={`flex items-center justify-between gap-1 rounded-lg border px-2 py-1 text-[11px] ${
                              isSpeakingNow
                                ? 'border-emerald-400/60 bg-emerald-950/55 text-[#F7F3EA]'
                                : 'border-[#D4A843]/20 bg-[#0E3121]/90 text-[#F7F3EA]/90'
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-1">
                              {isSpeakingNow && (
                                <Volume2 className="h-3 w-3 shrink-0 animate-pulse text-emerald-400" />
                              )}
                              <span className="truncate font-semibold">{p.name}</span>
                              {p.isAI && (
                                <span className="shrink-0 text-[9px] font-bold text-[#E8C56E]/80">
                                  ({t.chat.aiVoiceTag})
                                </span>
                              )}
                            </div>

                            {isSelf ? (
                              isOnline ? (
                                <button
                                  type="button"
                                  onClick={onToggleMic}
                                  title={micMuted ? t.chat.unmuteMic : t.chat.muteMic}
                                  className={`flex h-6 shrink-0 items-center gap-0.5 rounded border px-1.5 text-[10px] font-bold ${
                                    micMuted
                                      ? 'border-red-400/40 bg-red-950/60 text-red-200'
                                      : 'border-emerald-400/50 bg-emerald-950/80 text-emerald-200'
                                  }`}
                                >
                                  {micMuted ? (
                                    <MicOff className="h-2.5 w-2.5" />
                                  ) : (
                                    <Mic className="h-2.5 w-2.5" />
                                  )}
                                  <span>{micMuted ? t.chat.seatUnmute : t.chat.seatMute}</span>
                                </button>
                              ) : (
                                <span className="shrink-0 text-[10px] font-bold text-[#E8C56E]">
                                  {t.lobby.you}
                                </span>
                              )
                            ) : (
                              <button
                                type="button"
                                onClick={() => onToggleSeatMute(p.seat)}
                                title={seatMuted ? t.chat.seatUnmute : t.chat.seatMute}
                                className={`flex h-6 shrink-0 items-center gap-0.5 rounded border px-1.5 text-[10px] font-bold ${
                                  seatMuted
                                    ? 'border-red-400/40 bg-red-950/60 text-red-200'
                                    : 'border-[#D4A843]/30 bg-[#123D29] text-[#E8C56E] hover:bg-[#195338]'
                                }`}
                              >
                                {seatMuted ? (
                                  <VolumeX className="h-2.5 w-2.5" />
                                ) : (
                                  <Volume2 className="h-2.5 w-2.5" />
                                )}
                                <span>{seatMuted ? t.chat.seatUnmute : t.chat.seatMute}</span>
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {micError && (
                    <div className="rounded-lg border border-amber-400/40 bg-amber-950/75 px-2.5 py-1 text-[11px] text-amber-200">
                      {micError}
                    </div>
                  )}

                  {voiceError && (
                    <div className="rounded-lg border border-amber-400/40 bg-amber-950/75 px-2.5 py-1 text-[11px] text-amber-200">
                      {voiceError}
                    </div>
                  )}

                  {/* Recent message history */}
                  <div
                    ref={chatScrollRef}
                    className="max-h-28 space-y-1 overflow-y-auto rounded-xl border border-[#D4A843]/20 bg-[#081F15]/90 p-2 baithak-scroll"
                  >
                    {chatMessages.length === 0 ? (
                      <div className="py-2 text-center text-[11px] text-[#F7F3EA]/55">
                        {t.chat.recentMessages}
                      </div>
                    ) : (
                      chatMessages.slice(-25).map((m) => (
                        <div
                          key={m.id}
                          className={`rounded-lg px-2 py-1 text-[11px] leading-snug ${
                            m.seat === mySeat
                              ? 'bg-[#164731]/85 text-[#F7F3EA]'
                              : 'bg-[#0E3121]/90 text-[#F7F3EA]/90'
                          }`}
                        >
                          <span className="font-bold text-[#E8C56E]">{m.senderName}: </span>
                          {m.isVoiceTranscript && <span className="mr-1">🎙️</span>}
                          <span>{m.text}</span>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Manual typing + Direct Speech-to-Text Voice Input */}
                  {onSendCustomAdda && (
                    <form onSubmit={handleSubmitDraftChat} className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleToggleVoiceSpeech}
                        title={listeningVoice ? t.chat.voiceListening : t.chat.voiceSpeak}
                        className={`flex h-9 shrink-0 items-center gap-1 rounded-xl border px-2.5 text-[11px] font-bold transition ${
                          listeningVoice
                            ? 'animate-pulse border-rose-400 bg-rose-900/80 text-rose-100'
                            : 'border-[#D4A843]/40 bg-[#123D29] text-[#E8C56E] hover:bg-[#195338]'
                        }`}
                      >
                        <Mic className="h-3.5 w-3.5 shrink-0" />
                        <span className="hidden sm:inline">
                          {listeningVoice ? t.chat.voiceListening : t.chat.voiceSpeak}
                        </span>
                      </button>
                      <input
                        type="text"
                        maxLength={240}
                        value={draftChat}
                        onChange={(e) => setDraftChat(e.target.value)}
                        onKeyDown={(e) => e.stopPropagation()}
                        placeholder={t.chat.typePlaceholder}
                        className="h-9 min-w-0 flex-1 rounded-xl border border-[#D4A843]/35 bg-[#081F15] px-2.5 text-xs text-[#F7F3EA] placeholder:text-[#F7F3EA]/45 focus:border-[#E8C56E] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={!draftChat.trim()}
                        aria-label={t.chat.send}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#D4A843] text-[#0B281B] transition hover:bg-[#E4B853] disabled:opacity-45"
                      >
                        <Send className="h-3.5 w-3.5" />
                      </button>
                    </form>
                  )}

                  {/* Quick Bangla Adda Chips */}
                  {onSendQuickAdda && (
                    <div className="grid max-h-28 grid-cols-2 gap-1 overflow-y-auto pt-0.5 baithak-scroll">
                      {QUICK_ADDA_PHRASES.map((phrase) => (
                        <button
                          key={phrase.id}
                          type="button"
                          onClick={() => {
                            setAddaMenuOpen(false);
                            onSendQuickAdda(phrase.id);
                          }}
                          className="truncate rounded-lg border border-[#D4A843]/25 bg-[#123D29] px-2 py-1.5 text-left text-[11px] font-semibold text-[#F7F3EA] hover:border-[#D4A843] hover:bg-[#195338]"
                        >
                          {language === 'bn' ? phrase.labelBn : phrase.labelEn}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {(onTriggerReaction || onSendQuickAdda || onSendCustomAdda) && (
                <div
                  className={`flex flex-col items-center gap-1 rounded-xl border border-[#D4A843]/35 bg-[#0B281B]/92 p-1 shadow-lg sm:flex-row sm:px-1.5 sm:py-1 ${
                    mobileHudHidden ? 'max-sm:hidden' : ''
                  }`}
                >
                  {(onSendQuickAdda || onSendCustomAdda) && (
                    <button
                      type="button"
                      onClick={() => setAddaMenuOpen((prev) => !prev)}
                      title={language === 'bn' ? 'গল্প ও অলটাইম অডিও' : 'Adda & Live Audio'}
                      className={`relative flex flex-col items-center justify-center gap-0.5 rounded-lg border px-1.5 py-1 text-[10px] font-bold leading-none transition sm:h-8 sm:flex-row sm:gap-1 sm:px-2 sm:py-0 sm:text-xs ${
                        addaMenuOpen
                          ? 'border-[#E8C56E] bg-[#D4A843] text-[#0B281B]'
                          : 'border-[#D4A843]/35 bg-[#123D29] text-[#E8C56E] hover:bg-[#184E35]'
                      }`}
                    >
                      <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>{language === 'bn' ? 'গল্প' : 'Chat'}</span>
                      {isOnline && (
                        <span
                          className={`h-2 w-2 rounded-full ${
                            micMuted ? 'bg-amber-400/80' : 'animate-pulse bg-emerald-400'
                          }`}
                        />
                      )}
                      {unreadChatCount > 0 && (
                        <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-extrabold text-white">
                          {unreadChatCount > 9 ? '9+' : unreadChatCount}
                        </span>
                      )}
                    </button>
                  )}
                  {onTriggerReaction &&
                    (
                      [
                        { id: 'happy', icon: '😂', label: t.reactions.laugh },
                        { id: 'smile', icon: '😊', label: t.reactions.smile },
                        { id: 'angry', icon: '😠', label: t.reactions.angry },
                        { id: 'crying', icon: '😭', label: t.reactions.cry },
                      ] as Array<{ id: ReactionExpression; icon: string; label: string }>
                    ).map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        title={r.label}
                        aria-label={r.label}
                        onClick={() => onTriggerReaction(r.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-base transition hover:border-[#D4A843]/50 hover:bg-[#164731] active:scale-95"
                      >
                        {r.icon}
                      </button>
                    ))}
                </div>
              )}
            </div>
          </div>

          <div
            onPointerUp={(e) => {
              if (!onTogglePinnedWonBundle || myPlayer.tricksWon <= 0) return;
              const now = performance.now();
              if (now - lastSelfSummaryTapRef.current < 420) {
                lastSelfSummaryTapRef.current = 0;
                onTogglePinnedWonBundle({ seat: mySeat, x: e.clientX, y: e.clientY });
              } else {
                lastSelfSummaryTapRef.current = now;
              }
            }}
            className={`flex flex-col items-end rounded-xl border px-3 py-1.5 shadow-xl ${
              snapshot.turnSeat === mySeat
                ? 'border-[#E8C56E] bg-[#164731]/95 text-[#F7F3EA]'
                : 'border-[#D4A843]/35 bg-[#0B281B]/92 text-[#F7F3EA]/95'
            } ${mobileHudHidden ? 'max-sm:hidden' : ''}`}
          >
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#E8C56E]">
              {snapshot.dealerSeat === mySeat && (
                <span className="font-mono-tabular text-[11px]">[D]</span>
              )}
              <span className="max-w-[130px] truncate">{myPlayer.name}</span>
            </div>
            <div className="mt-0.5 flex items-center gap-2 font-mono-tabular text-[11px] text-[#F7F3EA]/90">
              <span>
                {t.gameplay.bid}: {myPlayer.bid ?? (snapshot.roundNumber === 1 ? t.gameplay.noBidLabel : '—')}
              </span>
              <span className="text-[#D4A843]/40">·</span>
              <span>
                {t.gameplay.tricks}: {myPlayer.tricksWon}
              </span>
              <span className="text-[#D4A843]/40">·</span>
              <span className="font-bold text-[#E8C56E]">{myPlayer.score}</span>
            </div>
          </div>
        </div>
      )}

      {/* Scoreboard Overlay (Ledger Table Format) */}
      {showScoreboard && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-[#D4A843]/45 bg-[#0B281B] p-4 sm:p-5 shadow-2xl">
            <div className="mb-3.5 flex items-center justify-between border-b border-[#D4A843]/25 pb-2.5">
              <h3 className="font-display text-lg font-bold text-[#E8C56E]">{t.hud.scoreboard}</h3>
              <button
                type="button"
                onClick={closeScoreboard}
                className="rounded-lg bg-[#D4A843] px-3 py-1.5 text-xs font-bold text-[#0B281B] hover:bg-[#E4B853]"
              >
                {t.hud.continue}
              </button>
            </div>
            <div className="max-h-[70vh] space-y-4 overflow-auto baithak-scroll text-xs">
              {/* Live Ongoing Round Breakdown: Total Bids, Player Bids, Tricks Won, Total Score */}
              {snapshot.phase !== 'game_over' && (() => {
                const bidCountedPlayers = snapshot.players.filter((p) => p.bid !== null).length;
                const totalBidSum = snapshot.players.reduce((sum, p) => sum + (p.bid ?? 0), 0);
                const totalWonSum = snapshot.players.reduce((sum, p) => sum + p.tricksWon, 0);
                const isRoundOneFree = snapshot.roundNumber === 1;

                return (
                  <div className="rounded-xl border border-[#D4A843]/40 bg-[#0E3121]/95 p-3">
                    <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-[#D4A843]/20 pb-2">
                      <div>
                        <div className="font-bold text-[#E8C56E]">
                          {t.gameplay.scoreboardLiveTitle}
                        </div>
                        <div className="mt-0.5 font-mono-tabular text-[11px] text-[#F7F3EA]/75">
                          {t.gameplay.round} {snapshot.roundNumber} · {t.gameplay.trick}{' '}
                          {snapshot.trickNumber}/8 · {t.gameplay.target} {snapshot.config.targetScore}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 font-mono-tabular">
                        <div className="rounded-lg border border-[#D4A843]/35 bg-[#081F15] px-2.5 py-1 text-[11px]">
                          <span className="text-[#F7F3EA]/75">{t.gameplay.scoreboardTotalBid}: </span>
                          <span className="font-extrabold text-[#E8C56E]">
                            {isRoundOneFree
                              ? t.gameplay.noBidLabel
                              : bidCountedPlayers === 0
                                ? t.gameplay.scoreboardBidPending
                                : totalBidSum}
                          </span>
                        </div>
                        <div className="rounded-lg border border-[#D4A843]/35 bg-[#081F15] px-2.5 py-1 text-[11px]">
                          <span className="text-[#F7F3EA]/75">{t.gameplay.scoreboardTotalWon}: </span>
                          <span className="font-extrabold text-emerald-300">{totalWonSum}/8</span>
                        </div>
                      </div>
                    </div>

                    <table className="w-full border-collapse border border-[#D4A843]/30 text-left text-xs">
                      <thead>
                        <tr className="bg-[#113A27] text-[#E8C56E]">
                          <th className="border border-[#D4A843]/25 px-2.5 py-1.5 font-bold">
                            {t.gameplay.scoreNameCol}
                          </th>
                          <th className="border border-[#D4A843]/25 px-2.5 py-1.5 text-center font-bold">
                            {t.gameplay.bid}
                          </th>
                          <th className="border border-[#D4A843]/25 px-2.5 py-1.5 text-center font-bold">
                            {t.gameplay.scoreboardWonCol}
                          </th>
                          <th className="border border-[#D4A843]/25 px-2.5 py-1.5 text-right font-bold">
                            {t.gameplay.scoreboardTotalCol}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {snapshot.players.map((p) => {
                          const isTurn = snapshot.turnSeat === p.seat;
                          const isDealer = snapshot.dealerSeat === p.seat;
                          const metBid = p.bid !== null && p.tricksWon >= p.bid;
                          return (
                            <tr
                              key={p.seat}
                              className={
                                isTurn
                                  ? 'bg-[#174B33]/90 text-[#F7F3EA]'
                                  : 'bg-[#081F15]/80 text-[#F7F3EA]/95'
                              }
                            >
                              <td className="border border-[#D4A843]/20 px-2.5 py-1.5 font-semibold">
                                <div className="flex items-center gap-1.5">
                                  {isTurn && (
                                    <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                                  )}
                                  <span className="truncate max-w-[140px]">
                                    {p.name}
                                    {p.seat === mySeat ? ` (${t.gameplay.scoreYouTag})` : ''}
                                  </span>
                                  {isDealer && (
                                    <span className="font-mono-tabular text-[10px] font-bold text-[#E8C56E]">
                                      [D]
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="border border-[#D4A843]/20 px-2.5 py-1.5 text-center font-mono-tabular font-bold text-[#E8C56E]">
                                {p.bid !== null ? p.bid : isRoundOneFree ? t.gameplay.noBidLabel : '—'}
                              </td>
                              <td className="border border-[#D4A843]/20 px-2.5 py-1.5 text-center font-mono-tabular font-bold">
                                <span
                                  className={
                                    p.bid !== null
                                      ? metBid
                                        ? 'text-emerald-300'
                                        : 'text-amber-200'
                                      : 'text-[#F7F3EA]'
                                  }
                                >
                                  {p.tricksWon}
                                  {p.bid !== null && !isRoundOneFree ? ` / ${p.bid}` : ''}
                                </span>
                              </td>
                              <td className="border border-[#D4A843]/20 px-2.5 py-1.5 text-right font-mono-tabular font-extrabold text-[#E8C56E]">
                                {p.score}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                );
              })()}

              {/* Completed Rounds Ledger */}
              <div>
                <div className="mb-1.5 font-bold text-[#E8C56E]">
                  {t.gameplay.scoreboardHistoryTitle}
                </div>
                {snapshot.roundHistory.length === 0 ? (
                  <div className="rounded-xl border border-[#D4A843]/20 bg-[#081F15]/60 py-4 text-center text-[#F7F3EA]/65">
                    {language === 'bn' ? 'এখনো কোনো রাউন্ড শেষ হয়নি।' : 'No completed rounds yet.'}
                  </div>
                ) : (
                  <table className="w-full min-w-[460px] border-collapse border border-[#D4A843]/40 text-left text-xs">
                  <thead>
                    <tr className="bg-[#113A27] text-[#E8C56E]">
                      <th className="border border-[#D4A843]/35 px-2.5 py-2 font-bold">
                        {t.gameplay.scoreNameCol}
                      </th>
                      {snapshot.players.map((p) => (
                        <th
                          key={p.seat}
                          className="border border-[#D4A843]/35 px-2.5 py-2 font-bold text-[#F7F3EA]"
                        >
                          <span className="block truncate max-w-[110px]">
                            {p.name}
                            {p.seat === mySeat ? ` (${t.gameplay.scoreYouTag})` : ''}
                          </span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {snapshot.roundHistory.map((r) => {
                      const isNoBidRound =
                        r.roundNumber === 1 ||
                        snapshot.players.every((p) => r.bids[p.seat] === null || r.bids[p.seat] === undefined);
                      return (
                        <tr key={r.roundNumber} className="bg-[#081F15]/85 odd:bg-[#0B281B]">
                          <td className="border border-[#D4A843]/30 px-2.5 py-2 align-top font-semibold text-[#E8C56E]">
                            <div>
                              {t.gameplay.round} {r.roundNumber}
                            </div>
                            {isNoBidRound && !r.canceled && (
                              <div className="mt-0.5 text-[11px] font-normal text-[#F7F3EA]/75">
                                {t.gameplay.noBidLabel}
                              </div>
                            )}
                            {r.canceled && (
                              <div className="mt-0.5 text-[11px] font-normal text-amber-300">
                                {r.cancelReason === 'low_bids'
                                  ? t.gameplay.scoreCancelLow
                                  : t.gameplay.scoreCancelHigh}
                              </div>
                            )}
                          </td>
                          {snapshot.players.map((p) => {
                            const after = r.scoresAfter?.[p.seat] ?? 0;
                            const delta = r.scoreDeltas?.[p.seat] ?? 0;
                            const prev = after - delta;
                            const deltaStr = delta >= 0 ? `+${delta}` : `${delta}`;
                            const afterStr = after < 0 ? `(${after})` : `${after}`;
                            const bidVal = r.bids?.[p.seat];
                            const wonVal = r.tricksWon?.[p.seat] ?? 0;
                            const titleTip =
                              bidVal !== null && bidVal !== undefined
                                ? `${t.gameplay.bid}: ${bidVal} · ${t.gameplay.tricks}: ${wonVal}`
                                : `${t.gameplay.noBidLabel} · ${t.gameplay.tricks}: ${wonVal}`;
                            return (
                              <td
                                key={p.seat}
                                title={titleTip}
                                className="border border-[#D4A843]/30 px-2.5 py-2 align-top font-mono-tabular whitespace-nowrap text-[#F7F3EA]"
                              >
                                <span>{prev} (</span>
                                <span
                                  className={
                                    delta > 0
                                      ? 'font-bold text-emerald-300'
                                      : delta < 0
                                        ? 'font-bold text-rose-300'
                                        : 'text-[#F7F3EA]/75'
                                  }
                                >
                                  {deltaStr}
                                </span>
                                <span>)=</span>
                                <span className="font-bold text-[#E8C56E]">{afterStr}</span>
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
