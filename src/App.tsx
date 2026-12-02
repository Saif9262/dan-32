import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine.ts';
import { BaithakViewport } from './components/BaithakViewport.tsx';
import { CharacterModal } from './components/CharacterModal.tsx';
import { GameHUD, type SpeechBubbleItem } from './components/GameHUD.tsx';
import { MainMenu } from './components/MainMenu.tsx';
import { MultiplayerLobby } from './components/MultiplayerLobby.tsx';
import { OfflineStatusBanner } from './components/PWAInstallBanner.tsx';
import { RoomModal } from './components/RoomModal.tsx';
import { RulesModal } from './components/RulesModal.tsx';
import { SettingsModal } from './components/SettingsModal.tsx';
import { SinglePlayerSetup } from './components/SinglePlayerSetup.tsx';
import { StatsHistoryModal } from './components/StatsHistoryModal.tsx';
import { TeaSnackDrawer } from './components/TeaSnackDrawer.tsx';
import {
  QUICK_ADDA_PHRASES,
  generateAiReplyToUserMessage,
  pickAddaCategoryLine,
  pickNextAddaStory,
  pickQuickReply,
  type AddaMood,
} from './engine/addaDialogue.ts';
import {
  decideAIBid,
  decideAICardPlay,
  decideAINoHighCardCancel,
} from './engine/ai.ts';
import { Dan32Engine, type SerializedDan32State } from './engine/gameController.ts';
import { multiplayerClient } from './multiplayer/client.ts';
import { voiceChat } from './multiplayer/voiceChat.ts';
import { formatText, getT } from './i18n/translations.ts';
import {
  clearSavedSingleGame,
  clearStatsAndHistory,
  getDefaultFriends,
  getDefaultProfile,
  getDefaultSettings,
  getDefaultSetup,
  getGameHistory,
  getSavedSingleGame,
  getStats,
  recordCompletedGame,
  recordTeaSnackConsumption,
  saveFriends,
  saveProfile,
  saveSettings,
  saveSetup,
  saveSingleGame,
} from './persistence/storage.ts';
import type { BaithakScene } from './scene3d/BaithakScene.ts';
import type {
  AIPersonality,
  ChatMessage,
  CompletedGameRecord,
  FriendProfile,
  GameConfig,
  GameSettings,
  GameStateSnapshot,
  LobbyRoomState,
  PlayerProfile,
  PlayerSlot,
  PlayerStats,
  ReactionExpression,
  SeatIndex,
  TeaSnackItemId,
} from './types/game.ts';

type ScreenView = 'menu' | 'single_setup' | 'lobby' | 'playing';

const AI_PERSONALITIES: AIPersonality[] = ['friendly', 'thoughtful', 'confident'];

export default function App() {
  const [screen, setScreen] = useState<ScreenView>('menu');
  const [settings, setSettings] = useState<GameSettings>(() => getDefaultSettings());
  const [profile, setProfile] = useState<PlayerProfile>(() => getDefaultProfile());
  const [friends, setFriends] = useState<FriendProfile[]>(() =>
    getDefaultFriends(getDefaultSettings().language),
  );
  const [setup, setSetup] = useState(() => getDefaultSetup());
  const [savedGame, setSavedGame] = useState<SerializedDan32State | null>(() => getSavedSingleGame());
  const [stats, setStats] = useState<PlayerStats>(() => getStats());
  const [history, setHistory] = useState<CompletedGameRecord[]>(() => getGameHistory());

  const [showCharModal, setShowCharModal] = useState(false);
  const [showRoomModal, setShowRoomModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [statsModalTab, setStatsModalTab] = useState<'stats' | 'history' | 'achievements' | null>(null);
  const [showTeaDrawer, setShowTeaDrawer] = useState(false);
  const [showScoreboard, setShowScoreboard] = useState(false);

  const [snapshot, setSnapshot] = useState<GameStateSnapshot | null>(null);
  const [selectedCard, setSelectedCard] = useState<number | null>(null);
  const [cutStage, setCutStage] = useState<'choosing' | 'upper_aside'>('choosing');
  const [cutCount, setCutCount] = useState<number>(16);
  const [lobby, setLobby] = useState<LobbyRoomState | null>(null);
  const [lobbyError, setLobbyError] = useState<string | null>(null);
  const [micMuted, setMicMuted] = useState(true);
  const [allSpeakersMuted, setAllSpeakersMuted] = useState(false);
  const [mutedSeats, setMutedSeats] = useState<Record<number, boolean>>({});
  const mutedSeatsRef = useRef<Record<number, boolean>>({});
  mutedSeatsRef.current = mutedSeats;
  const allSpeakersMutedRef = useRef<boolean>(false);
  allSpeakersMutedRef.current = allSpeakersMuted;
  const [servantAsking, setServantAsking] = useState(false);
  const [servantDoorAsking, setServantDoorAsking] = useState(false);
  const [prepStatus, setPrepStatus] = useState<{ preparing: boolean; secondsRemaining: number }>({
    preparing: false,
    secondsRemaining: 0,
  });
  const [hoveredSnackItem, setHoveredSnackItem] = useState<string | null>(null);
  const [hoveredWonBundle, setHoveredWonBundle] = useState<{
    seat: SeatIndex;
    x: number;
    y: number;
  } | null>(null);
  const [pinnedWonBundle, setPinnedWonBundle] = useState<{
    seat: SeatIndex;
    x: number;
    y: number;
  } | null>(null);
  const [speechBubbles, setSpeechBubbles] = useState<Partial<Record<SeatIndex, SpeechBubbleItem>>>({});
  const [groupLaughSeats, setGroupLaughSeats] = useState<Partial<Record<SeatIndex, number>>>({});
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [micError, setMicError] = useState<string | null>(null);
  const [doorActionNotice, setDoorActionNotice] = useState<string | null>(null);

  const singleEngineRef = useRef<Dan32Engine | null>(null);
  const singleTimerRef = useRef<number | null>(null);
  const teaAiTimersRef = useRef<number[]>([]);
  const turnDelayTimersRef = useRef<number[]>([]);
  const humanConsumedTrayRef = useRef<boolean>(false);
  const addaTimersRef = useRef<number[]>([]);
  const speechQueueRef = useRef<
    Array<{ seat: SeatIndex; textBn: string; textEn: string; mood: AddaMood }>
  >([]);
  const activeBubbleRef = useRef<boolean>(false);
  const bubbleFadeTimerRef = useRef<number | null>(null);
  const bubbleClearTimerRef = useRef<number | null>(null);
  const bubbleNextTimerRef = useRef<number | null>(null);
  const languageRef = useRef(settings.language);
  languageRef.current = settings.language;
  const lastAddaAtRef = useRef<number>(0);
  const prevAddaPhaseKeyRef = useRef<string>('');
  const prevBidsKeyRef = useRef<string>('');
  const prevTrickCardsKeyRef = useRef<string>('');
  const prevTrickEndReactionKeyRef = useRef<string>('');
  const midRoundRemarkKeyRef = useRef<string>('');
  const prevDoorDismissSeqRef = useRef<number>(0);
  const snapshotRef = useRef<GameStateSnapshot | null>(null);
  snapshotRef.current = snapshot;
  const screenRef = useRef<ScreenView>(screen);
  screenRef.current = screen;
  const profileRef = useRef<PlayerProfile>(profile);
  profileRef.current = profile;
  const sceneRef = useRef<BaithakScene | null>(null);
  const headLabelElementsRef = useRef<Partial<Record<SeatIndex, HTMLDivElement | null>>>({});
  const speechBubbleElementsRef = useRef<Partial<Record<SeatIndex, HTMLDivElement | null>>>({});
  const cutLevelElementRef = useRef<HTMLDivElement | null>(null);
  const cutActionElementRef = useRef<HTMLDivElement | null>(null);
  const shuffleActionElementRef = useRef<HTMLDivElement | null>(null);
  const recordedMatchRef = useRef<string | null>(null);
  const prevReactionTsRef = useRef<Record<number, number>>({});
  const speakAddaLineRef = useRef<
    (
      seat: SeatIndex,
      textBn: string,
      textEn: string,
      mood?: AddaMood,
      durationMs?: number,
      priority?: boolean,
    ) => void
  >(() => {});

  // Apply saved audio volumes on mount
  useEffect(() => {
    soundEngine.updateSettings(settings);
    voiceChat.setVoiceVolume(settings.voiceVolume);
  }, [settings]);

  // Check URL ?room=XXXXXX invite link on load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const inviteCode = params.get('room');
    if (inviteCode && inviteCode.trim().length >= 4) {
      setScreen('lobby');
      multiplayerClient
        .joinRoom({
          roomCode: inviteCode.trim().toUpperCase(),
          playerId: profile.id,
          name: profile.name,
          avatarId: profile.avatarId,
          character: profile.character,
        })
        .catch(() => {
          setLobbyError('Unable to reach multiplayer server.');
        });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Subscribe to WebSocket server events for online multiplayer
  useEffect(() => {
    const unsub = multiplayerClient.onMessage((msg) => {
      if (msg.type === 'room:error') {
        setLobbyError(msg.message);
      } else if (msg.type === 'room:joined') {
        recordedMatchRef.current = null;
        setLobbyError(null);
        setLobby(msg.lobby);
        setChatMessages(msg.chatHistory ?? []);
        const curProfile = profileRef.current;
        multiplayerClient.rememberActiveRoom({
          roomCode: msg.roomCode,
          playerId: curProfile.id,
          name: curProfile.name,
          avatarId: curProfile.avatarId,
          character: curProfile.character,
        });
      } else if (msg.type === 'lobby:state') {
        setLobby(msg.lobby);
      } else if (msg.type === 'lobby:chat') {
        setChatMessages((prev) => [...prev.slice(-59), msg.message]);
      } else if (msg.type === 'game:chat') {
        setChatMessages((prev) => [...prev.slice(-59), msg.message]);
        if (msg.message.seat !== null) {
          const bubbleText = msg.message.isVoiceTranscript
            ? `🎙️ ${msg.message.text}`
            : msg.message.text;
          speakAddaLineRef.current(msg.message.seat, bubbleText, bubbleText, 'talk', 4500, true);
        }
      } else if (msg.type === 'game:state') {
        const prevSnap = snapshotRef.current;
        const nextSnap = msg.snapshot;
        setSnapshot(nextSnap);
        setSelectedCard((prev) =>
          prev !== null && nextSnap.myHand.includes(prev) ? prev : null,
        );

        // Play audio cues for remote human & AI actions in online matches
        if (prevSnap) {
          if (
            nextSnap.phase === 'playing' &&
            nextSnap.currentTrick.length > prevSnap.currentTrick.length
          ) {
            const latest = nextSnap.currentTrick[nextSnap.currentTrick.length - 1];
            if (latest && latest.seat !== nextSnap.mySeat) {
              soundEngine.playCardPlace();
            }
          } else if (nextSnap.phase === 'trick_end' && prevSnap.phase !== 'trick_end') {
            soundEngine.playTrickWin();
          } else if (
            nextSnap.phase === 'shuffling' &&
            prevSnap.phase !== 'shuffling' &&
            nextSnap.dealerSeat !== nextSnap.mySeat
          ) {
            soundEngine.playShuffle();
          } else if (nextSnap.phase === 'dealing' && prevSnap.phase === 'cutting') {
            soundEngine.playCardPickup();
          }
        }

        // Record completed online match stats once per match
        if (nextSnap.phase === 'game_over' && nextSnap.winnerSeat !== null) {
          const matchKey = `online_${nextSnap.roomCode ?? 'room'}_${nextSnap.roundNumber}_${nextSnap.players.map((p) => p.score).join('_')}`;
          if (recordedMatchRef.current !== matchKey) {
            recordedMatchRef.current = matchKey;
            const winner = nextSnap.players.find((p) => p.seat === nextSnap.winnerSeat);
            const updatedStats = recordCompletedGame({
              id: 'match_' + Date.now(),
              dateIso: new Date().toISOString(),
              mode: 'online',
              targetScore: nextSnap.config.targetScore,
              winnerName: winner?.name ?? '',
              winnerSeat: nextSnap.winnerSeat,
              humanWon: nextSnap.winnerSeat === nextSnap.mySeat,
              mySeat: nextSnap.mySeat,
              players: nextSnap.players.map((p) => ({
                seat: p.seat,
                name: p.name,
                finalScore: p.score,
                isAI: p.isAI,
              })),
              rounds: nextSnap.roundHistory,
            });
            setStats(updatedStats);
            setHistory(getGameHistory());
          }
        }

        setServantDoorAsking(Boolean(nextSnap.teaSnackTray.doorAsking));
        const dismissSeq = nextSnap.teaSnackTray.doorDismissSeq ?? 0;
        if (dismissSeq > prevDoorDismissSeqRef.current) {
          prevDoorDismissSeqRef.current = dismissSeq;
          const actorName = nextSnap.teaSnackTray.doorLastActorName;
          if (actorName) {
            const tr = getT(languageRef.current);
            const notice = formatText(
              nextSnap.teaSnackTray.doorLastAccepted
                ? tr.teaSnacks.servantDoorAcceptedNotice
                : tr.teaSnacks.servantDoorRejectedNotice,
              { name: actorName },
            );
            setDoorActionNotice(notice);
            window.setTimeout(() => {
              setDoorActionNotice((cur) => (cur === notice ? null : cur));
            }, 4200);
          }
        }
        if (screenRef.current !== 'playing') {
          setScreen('playing');
          soundEngine.startAmbient(nextSnap.config.roomEnvironment);
          const humanSeats = nextSnap.players
            .filter((pl) => !pl.isAI)
            .map((pl) => pl.seat);
          voiceChat.initiatePeers(nextSnap.mySeat, humanSeats).catch(() => {});
          // Automatically enable always-on mic when browser permits; falls back cleanly to listen-only until unmuted
          voiceChat
            .enableMic(nextSnap.mySeat)
            .then((ok) => {
              if (ok) {
                setMicMuted(false);
                setMicError(null);
              }
            })
            .catch(() => {});
        }
      } else if (msg.type === 'voice:state') {
        setSnapshot((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            players: prev.players.map((pl) =>
              pl.seat === msg.seat
                ? { ...pl, speaking: msg.speaking, voiceLevel: msg.voiceLevel }
                : pl,
            ),
          };
        });
      } else if (msg.type === 'voice:peer_ready') {
        const cur = snapshotRef.current;
        if (cur && cur.config.mode === 'online') {
          voiceChat.connectToSeat(msg.seat, cur.mySeat).catch(() => {});
        }
      } else if (msg.type === 'rtc:signal') {
        voiceChat
          .handleSignal(
            msg.fromSeat,
            msg.signal as { sdp?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit },
          )
          .catch(() => {});
      }
    });
    return unsub;
  }, []);

  // Ensure remote WebRTC friend audio resumes immediately on any user interaction
  useEffect(() => {
    if (screen !== 'playing' || snapshot?.config.mode !== 'online') return;
    const onGesture = () => {
      voiceChat.resumePlayback();
    };
    window.addEventListener('pointerdown', onGesture, { passive: true });
    return () => window.removeEventListener('pointerdown', onGesture);
  }, [screen, snapshot?.config.mode]);

  const updateSettings = (next: GameSettings) => {
    setSettings(next);
    saveSettings(next);
    soundEngine.updateSettings(next);
    voiceChat.setVoiceVolume(next.voiceVolume);
  };

  const updateProfile = (next: PlayerProfile) => {
    setProfile(next);
    saveProfile(next);
    if (singleEngineRef.current && snapshot?.config.mode === 'single') {
      const p0 = singleEngineRef.current.players.find((pl) => pl.seat === 0);
      if (p0) {
        p0.name = next.name;
        p0.avatarId = next.avatarId;
        p0.character = { ...next.character };
        syncSingleSnapshot(singleEngineRef.current);
      }
    }
  };

  const updateFriends = (next: FriendProfile[]) => {
    setFriends(next);
    saveFriends(next);
    if (singleEngineRef.current && snapshot?.config.mode === 'single') {
      next.forEach((f) => {
        const p = singleEngineRef.current!.players.find((pl) => pl.seat === f.seat);
        if (p) {
          p.name = f.name;
          p.character = { ...f.character };
        }
      });
      syncSingleSnapshot(singleEngineRef.current);
    }
  };

  useEffect(() => {
    if (snapshot?.phase !== 'cutting') {
      setCutStage('choosing');
    }
  }, [snapshot?.phase]);

  useEffect(() => {
    setPinnedWonBundle(null);
  }, [snapshot?.roundNumber]);

  // Play voiced reaction sounds when any player (AI, remote friend, or local) expresses an emotion
  useEffect(() => {
    if (!snapshot) return;
    for (const p of snapshot.players) {
      const ts = p.reactionTimestamp ?? 0;
      if (!ts || prevReactionTsRef.current[p.seat] === ts) continue;
      prevReactionTsRef.current[p.seat] = ts;
      if (allSpeakersMutedRef.current || mutedSeatsRef.current[p.seat]) continue;
      const pitchOffset = (p.seat - 1.5) * 16 + (p.character.gender === 'female' ? 42 : 0);
      if (p.reaction === 'happy') {
        soundEngine.playSoftLaugh(pitchOffset);
      } else if (p.reaction === 'angry') {
        soundEngine.playAngry(pitchOffset);
      } else if (p.reaction === 'crying') {
        soundEngine.playCry(pitchOffset);
      } else if (p.reaction === 'smile') {
        soundEngine.playSmileChime(pitchOffset);
      }
    }
  }, [snapshot]);

  const updateSetup = (partial: Partial<typeof setup>) => {
    const next = { ...setup, ...partial };
    setSetup(next);
    saveSetup(next);
  };

  const clearAddaTimers = useCallback(() => {
    addaTimersRef.current.forEach((id) => window.clearTimeout(id));
    addaTimersRef.current = [];
    if (bubbleFadeTimerRef.current !== null) {
      window.clearTimeout(bubbleFadeTimerRef.current);
      bubbleFadeTimerRef.current = null;
    }
    if (bubbleClearTimerRef.current !== null) {
      window.clearTimeout(bubbleClearTimerRef.current);
      bubbleClearTimerRef.current = null;
    }
    if (bubbleNextTimerRef.current !== null) {
      window.clearTimeout(bubbleNextTimerRef.current);
      bubbleNextTimerRef.current = null;
    }
    speechQueueRef.current = [];
    activeBubbleRef.current = false;
    setSpeechBubbles({});
    setGroupLaughSeats({});
  }, []);

  const processSpeechQueue = useCallback(() => {
    if (activeBubbleRef.current) return;

    while (speechQueueRef.current.length > 0) {
      const nextItem = speechQueueRef.current.shift()!;
      const snap = snapshotRef.current;
      const p = snap?.players.find((pl) => pl.seat === nextItem.seat);
      if (p?.voluntarilyLeft) continue;

      activeBubbleRef.current = true;
      const text =
        languageRef.current === 'bn'
          ? nextItem.textBn
          : `${nextItem.textBn} (${nextItem.textEn})`;
      const stamp = Date.now() + Math.floor(Math.random() * 1000);

      // Extra-slow readable display time so every message can easily be read twice
      const holdMs = Math.min(13500, Math.max(9200, 6200 + text.length * 110));
      const fadeMs = 1350;
      const pauseBetweenMs = 650;

      // Strictly 1 bubble visible at a time across the entire table
      setSpeechBubbles({
        [nextItem.seat]: {
          seat: nextItem.seat,
          text,
          mood: nextItem.mood,
          stamp,
          closing: false,
        },
      });

      // Voice chatter & shared buddy laugh (respect per-seat & all-speaker mute)
      if (!allSpeakersMutedRef.current && !mutedSeatsRef.current[nextItem.seat]) {
        const genderBoost = p?.character.gender === 'female' ? 42 : 0;
        const pitchOffset = (nextItem.seat - 1.5) * 16 + genderBoost;
        soundEngine.playBengaliChatter(pitchOffset, nextItem.mood);
      }

      if (nextItem.mood === 'laugh' && nextItem.seat !== (snap?.mySeat ?? 0)) {
        const companionSeats = ([0, 1, 2, 3] as SeatIndex[]).filter(
          (s) => s !== nextItem.seat && s !== (snap?.mySeat ?? 0),
        );
        const buddy = companionSeats[Math.floor(Math.random() * companionSeats.length)];
        const buddyStamp = stamp + 750;
        const tid = window.setTimeout(() => {
          setGroupLaughSeats((prev) => ({ ...prev, [buddy]: buddyStamp }));
          const clearBuddy = window.setTimeout(() => {
            setGroupLaughSeats((prev) => {
              if (prev[buddy] !== buddyStamp) return prev;
              const next = { ...prev };
              delete next[buddy];
              return next;
            });
          }, 2800);
          addaTimersRef.current.push(clearBuddy);
        }, 750);
        addaTimersRef.current.push(tid);
      }

      bubbleFadeTimerRef.current = window.setTimeout(() => {
        setSpeechBubbles((prev) => {
          const cur = prev[nextItem.seat];
          if (!cur || cur.stamp !== stamp) return prev;
          return {
            [nextItem.seat]: { ...cur, closing: true },
          };
        });
      }, holdMs);

      bubbleClearTimerRef.current = window.setTimeout(() => {
        setSpeechBubbles((prev) => {
          const cur = prev[nextItem.seat];
          if (!cur || cur.stamp !== stamp) return prev;
          return {};
        });
      }, holdMs + fadeMs);

      bubbleNextTimerRef.current = window.setTimeout(() => {
        activeBubbleRef.current = false;
        lastAddaAtRef.current = Date.now();
        processSpeechQueue();
      }, holdMs + fadeMs + pauseBetweenMs);

      return;
    }
  }, []);

  const speakAddaLine = useCallback(
    (
      seat: SeatIndex,
      textBn: string,
      textEn: string,
      mood: AddaMood = 'talk',
      _durationMs = 4200,
      priority = false,
    ) => {
      // Never overlap or rush bubbles: enqueue sequentially
      if (speechQueueRef.current.length >= 3) {
        if (!priority) return;
        speechQueueRef.current.pop();
      }
      if (priority) {
        speechQueueRef.current.unshift({ seat, textBn, textEn, mood });
      } else {
        speechQueueRef.current.push({ seat, textBn, textEn, mood });
      }
      processSpeechQueue();
    },
    [processSpeechQueue],
  );
  speakAddaLineRef.current = speakAddaLine;

  const startAddaStory = useCallback(
    (startOffset = Math.floor(Math.random() * 3), replacePending = false) => {
      if (!replacePending && (activeBubbleRef.current || speechQueueRef.current.length > 0)) {
        return;
      }
      const snap = snapshotRef.current;
      const seats: SeatIndex[] = snap
        ? snap.players
            .filter(
              (pl) =>
                pl.seat !== snap.mySeat &&
                !pl.voluntarilyLeft &&
                (snap.config.mode === 'single' || pl.isAI),
            )
            .map((pl) => pl.seat)
        : [1, 2, 3];
      if (seats.length === 0) return;

      if (replacePending) {
        speechQueueRef.current = [];
      }
      const story = pickNextAddaStory();
      story.forEach((beat) => {
        const seat = seats[(startOffset + beat.seatOffset) % seats.length];
        speechQueueRef.current.push({
          seat,
          textBn: beat.textBn,
          textEn: beat.textEn,
          mood: beat.mood,
        });
      });
      processSpeechQueue();
    },
    [processSpeechQueue],
  );

  const enqueueAddaSequence = useCallback(
    (
      items: Array<{ seat: SeatIndex; textBn: string; textEn: string; mood: AddaMood }>,
      replacePending = false,
    ) => {
      if (items.length === 0) return;
      if (replacePending) {
        speechQueueRef.current = [];
      }
      for (const item of items) {
        if (speechQueueRef.current.length < 4) {
          speechQueueRef.current.push(item);
        }
      }
      processSpeechQueue();
    },
    [processSpeechQueue],
  );

  // Contextual Bengali conversation & storytelling triggers during gameplay
  useEffect(() => {
    if (screen !== 'playing' || !snapshot) return;
    const aiCompanions = snapshot.players.filter(
      (pl) =>
        pl.seat !== snapshot.mySeat &&
        !pl.voluntarilyLeft &&
        (snapshot.config.mode === 'single' || pl.isAI),
    );
    const phaseKey = `${snapshot.roundNumber}:${snapshot.phase}:${snapshot.trickNumber}:${snapshot.lastTrickWinner ?? 'n'}`;
    if (prevAddaPhaseKeyRef.current !== phaseKey) {
      prevAddaPhaseKeyRef.current = phaseKey;
      const randFriend =
        aiCompanions.length > 0
          ? aiCompanions[Math.floor(Math.random() * aiCompanions.length)].seat
          : null;

      // Only enqueue contextual phase comments when no story/bubble is currently in progress
      if (randFriend !== null && !activeBubbleRef.current && speechQueueRef.current.length === 0) {
        const dealerIsAi = aiCompanions.some((pl) => pl.seat === snapshot.dealerSeat);
        if (snapshot.phase === 'dealer_draw' && snapshot.roundNumber === 1) {
          const line = pickAddaCategoryLine('matchStart');
          speakAddaLine(randFriend, line.textBn, line.textEn, line.mood);
        } else if (snapshot.phase === 'shuffling' && Math.random() < 0.6) {
          const speaker = dealerIsAi ? snapshot.dealerSeat : randFriend;
          const line = pickAddaCategoryLine('shuffling');
          speakAddaLine(speaker, line.textBn, line.textEn, line.mood);
        } else if (snapshot.phase === 'cutting' && Math.random() < 0.6) {
          const line = pickAddaCategoryLine('cutting');
          speakAddaLine(randFriend, line.textBn, line.textEn, line.mood);
        } else if (snapshot.phase === 'dealing' && Math.random() < 0.65) {
          const speaker = dealerIsAi ? snapshot.dealerSeat : randFriend;
          const line = pickAddaCategoryLine('dealing');
          speakAddaLine(speaker, line.textBn, line.textEn, line.mood);
        } else if (snapshot.phase === 'trick_end' && snapshot.lastTrickWinner !== null) {
          const midRoundTag = `${snapshot.roundNumber}`;
          const aiOpponents = aiCompanions;
          const tricksRemaining = Math.max(0, 8 - snapshot.trickNumber);
          const bidHitAI = aiOpponents.find(
            (pl) =>
              pl.bid !== null &&
              pl.bid >= 2 &&
              pl.tricksWon === pl.bid &&
              tricksRemaining >= 1 &&
              midRoundRemarkKeyRef.current !== `${midRoundTag}:hit:${pl.seat}`,
          );
          const bidNeedAI = aiOpponents.find(
            (pl) =>
              pl.bid !== null &&
              pl.bid >= 3 &&
              pl.tricksWon < pl.bid &&
              tricksRemaining > 0 &&
              tricksRemaining <= pl.bid - pl.tricksWon + 1 &&
              midRoundRemarkKeyRef.current !== `${midRoundTag}:need:${pl.seat}`,
          );

          if (bidHitAI && Math.random() < 0.72) {
            midRoundRemarkKeyRef.current = `${midRoundTag}:hit:${bidHitAI.seat}`;
            const line = pickAddaCategoryLine('midRoundBidHit');
            const textBn = line.textBn.replace(/\{bid\}/g, String(bidHitAI.bid));
            const textEn = line.textEn.replace(/\{bid\}/g, String(bidHitAI.bid));
            speakAddaLine(bidHitAI.seat, textBn, textEn, line.mood);
          } else if (bidNeedAI && Math.random() < 0.72) {
            midRoundRemarkKeyRef.current = `${midRoundTag}:need:${bidNeedAI.seat}`;
            const need = Math.max(1, (bidNeedAI.bid ?? 1) - bidNeedAI.tricksWon);
            const line = pickAddaCategoryLine('midRoundNeedTrick');
            const textBn = line.textBn
              .replace(/\{need\}/g, String(need))
              .replace(/\{left\}/g, String(tricksRemaining));
            const textEn = line.textEn
              .replace(/\{need\}/g, String(need))
              .replace(/\{left\}/g, String(tricksRemaining));
            speakAddaLine(bidNeedAI.seat, textBn, textEn, line.mood);
          } else if (Math.random() < 0.5) {
            if (snapshot.lastTrickWinner === snapshot.mySeat) {
              const line = pickAddaCategoryLine('trickWinHuman');
              speakAddaLine(randFriend, line.textBn, line.textEn, line.mood);
            } else {
              const winnerIsAi = aiOpponents.some((pl) => pl.seat === snapshot.lastTrickWinner);
              const line = pickAddaCategoryLine('trickWinAI');
              speakAddaLine(winnerIsAi ? snapshot.lastTrickWinner : randFriend, line.textBn, line.textEn, line.mood);
            }
          }
        } else if (snapshot.phase === 'round_end') {
          const lastRound = snapshot.roundHistory[snapshot.roundHistory.length - 1];
          if (lastRound) {
            const aiSeats = aiCompanions;
            const riskySuccess = aiSeats.find((pl) => {
              const b = lastRound.bids[pl.seat];
              const d = lastRound.scoreDeltas[pl.seat] ?? 0;
              return b !== null && b !== undefined && b >= 4 && d > 0;
            });
            const missedSeat = aiSeats.find(
              (pl) => (lastRound.scoreDeltas[pl.seat] ?? 0) < 0,
            );

            if (missedSeat && (!riskySuccess || Math.random() < 0.55)) {
              const others = snapshot.players.filter(
                (pl) => pl.seat !== missedSeat.seat && !pl.voluntarilyLeft,
              );
              const aiOthers = aiSeats.filter((pl) => pl.seat !== missedSeat.seat);
              const target =
                others.length > 0
                  ? others[Math.floor(Math.random() * others.length)]
                  : aiSeats[0];
              const targetName = target?.name?.trim() || 'বন্ধু';
              const bidStr = String(lastRound.bids[missedSeat.seat] ?? missedSeat.bid ?? 3);

              const blameLine = pickAddaCategoryLine('roundMissedBidBlame');
              const seq: Array<{ seat: SeatIndex; textBn: string; textEn: string; mood: AddaMood }> = [
                {
                  seat: missedSeat.seat,
                  textBn: blameLine.textBn
                    .replace(/\{target\}/g, targetName)
                    .replace(/\{bid\}/g, bidStr),
                  textEn: blameLine.textEn
                    .replace(/\{target\}/g, targetName)
                    .replace(/\{bid\}/g, bidStr),
                  mood: blameLine.mood,
                },
              ];

              const defender =
                target &&
                target.seat !== snapshot.mySeat &&
                (snapshot.config.mode === 'single' || target.isAI)
                  ? target
                  : aiOthers[0];
              if (defender) {
                const defLine = pickAddaCategoryLine('roundBlameDefense');
                seq.push({
                  seat: defender.seat,
                  textBn: defLine.textBn,
                  textEn: defLine.textEn,
                  mood: defLine.mood,
                });
              }

              const teaser =
                aiOthers.find((pl) => pl.seat !== defender?.seat) ?? defender;
              if (teaser) {
                const teaseLine = pickAddaCategoryLine('roundBlameTease');
                seq.push({
                  seat: teaser.seat,
                  textBn: teaseLine.textBn
                    .replace(/\{bid\}/g, bidStr)
                    .replace(/\{target\}/g, targetName),
                  textEn: teaseLine.textEn
                    .replace(/\{bid\}/g, bidStr)
                    .replace(/\{target\}/g, targetName),
                  mood: teaseLine.mood,
                });
              }

              enqueueAddaSequence(seq, false);
            } else if (riskySuccess) {
              const bidStr = String(lastRound.bids[riskySuccess.seat] ?? riskySuccess.bid ?? 4);
              const boastLine = pickAddaCategoryLine('riskyBidMade');
              const buddy = aiSeats.find((pl) => pl.seat !== riskySuccess.seat);
              const seq: Array<{ seat: SeatIndex; textBn: string; textEn: string; mood: AddaMood }> = [
                {
                  seat: riskySuccess.seat,
                  textBn: boastLine.textBn.replace(/\{bid\}/g, bidStr),
                  textEn: boastLine.textEn.replace(/\{bid\}/g, bidStr),
                  mood: boastLine.mood,
                },
              ];
              if (buddy) {
                const replyLine = pickAddaCategoryLine('riskyBidMadeReply');
                seq.push({
                  seat: buddy.seat,
                  textBn: replyLine.textBn,
                  textEn: replyLine.textEn,
                  mood: replyLine.mood,
                });
              }
              enqueueAddaSequence(seq, false);
            } else {
              const delta = lastRound.scoreDeltas[randFriend] ?? 0;
              const line =
                delta >= 0
                  ? pickAddaCategoryLine('roundMadeBid')
                  : pickAddaCategoryLine('roundMissedBid');
              speakAddaLine(randFriend, line.textBn, line.textEn, line.mood);
            }
          }
        }
      }
    }

    // High-card (28–32) play reactions & stolen high-card (28–31) reactions
    const trickEntries =
      snapshot.currentTrick.length > 0 ? snapshot.currentTrick : snapshot.lastTrickCards;
    const trickKey = `${snapshot.roundNumber}:${snapshot.trickNumber}:${trickEntries
      .map((e) => `${e.seat}-${e.card}`)
      .join(',')}`;
    if (prevTrickCardsKeyRef.current !== trickKey) {
      const prevRaw = prevTrickCardsKeyRef.current;
      prevTrickCardsKeyRef.current = trickKey;
      if (snapshot.currentTrick.length > 0) {
        const prevPrefix = `${snapshot.roundNumber}:${snapshot.trickNumber}:`;
        const prevCount = prevRaw.startsWith(prevPrefix)
          ? prevRaw.slice(prevPrefix.length).split(',').filter(Boolean).length
          : 0;
        const newlyPlayed = snapshot.currentTrick.slice(prevCount);
        for (const entry of newlyPlayed) {
          if (entry.card >= 28 && entry.card <= 32) {
            const otherSeats = aiCompanions.filter((pl) => pl.seat !== entry.seat);
            const speaker =
              otherSeats.length > 0
                ? otherSeats[Math.floor(Math.random() * otherSeats.length)]
                : null;
            if (speaker) {
              const actorName =
                snapshot.players.find((pl) => pl.seat === entry.seat)?.name?.trim() || 'বন্ধু';
              const line = pickAddaCategoryLine('highCardPlay');
              const textBn = line.textBn
                .replace(/\{name\}/g, actorName)
                .replace(/\{card\}/g, String(entry.card));
              const textEn = line.textEn
                .replace(/\{name\}/g, actorName)
                .replace(/\{card\}/g, String(entry.card));
              speakAddaLine(speaker.seat, textBn, textEn, line.mood, 4500, true);
            }
          }
        }
      }
    }

    if (snapshot.phase === 'trick_end' && snapshot.lastTrickWinner !== null) {
      const endKey = `${snapshot.roundNumber}:${snapshot.trickNumber}:${snapshot.lastTrickWinner}`;
      if (prevTrickEndReactionKeyRef.current !== endKey) {
        prevTrickEndReactionKeyRef.current = endKey;
        const cards =
          snapshot.lastTrickCards.length > 0 ? snapshot.lastTrickCards : snapshot.currentTrick;
        const stolenEntry = cards.find(
          (e) => e.seat !== snapshot.lastTrickWinner && e.card >= 28 && e.card <= 31,
        );
        if (stolenEntry) {
          const winnerPlayer = snapshot.players.find((pl) => pl.seat === snapshot.lastTrickWinner);
          const victimPlayer = snapshot.players.find((pl) => pl.seat === stolenEntry.seat);
          const winCard = cards.find((e) => e.seat === snapshot.lastTrickWinner)?.card ?? 32;
          const victimName = victimPlayer?.name?.trim() || 'বন্ধু';
          const winnerName = winnerPlayer?.name?.trim() || 'বন্ধু';

          if (victimPlayer && victimPlayer.seat !== snapshot.mySeat && (snapshot.config.mode === 'single' || victimPlayer.isAI) && Math.random() < 0.55) {
            const line = pickAddaCategoryLine('highCardStolenVictim');
            const textBn = line.textBn
              .replace(/\{card\}/g, String(stolenEntry.card))
              .replace(/\{winCard\}/g, String(winCard))
              .replace(/\{winner\}/g, winnerName);
            const textEn = line.textEn
              .replace(/\{card\}/g, String(stolenEntry.card))
              .replace(/\{winCard\}/g, String(winCard))
              .replace(/\{winner\}/g, winnerName);
            speakAddaLine(victimPlayer.seat, textBn, textEn, line.mood, 4600, true);
          } else {
            const pool = aiCompanions.filter((pl) => pl.seat !== stolenEntry.seat);
            const fallbackPool = aiCompanions;
            const candidates = pool.length > 0 ? pool : fallbackPool;
            if (candidates.length > 0) {
              const speaker = candidates[Math.floor(Math.random() * candidates.length)];
              const line = pickAddaCategoryLine('highCardStolenTease');
              const textBn = line.textBn
                .replace(/\{victim\}/g, victimName)
                .replace(/\{winner\}/g, winnerName)
                .replace(/\{card\}/g, String(stolenEntry.card))
                .replace(/\{winCard\}/g, String(winCard));
              const textEn = line.textEn
                .replace(/\{victim\}/g, victimName)
                .replace(/\{winner\}/g, winnerName)
                .replace(/\{card\}/g, String(stolenEntry.card))
                .replace(/\{winCard\}/g, String(winCard));
              speakAddaLine(speaker.seat, textBn, textEn, line.mood, 4600, true);
            }
          }
        }
      }
    }

    // Bid remarks when an AI opponent announces a bid (only if queue is free)
    const bidsKey = snapshot.players.map((p) => `${p.seat}:${p.bid ?? '-'}`).join('|');
    if (prevBidsKeyRef.current && prevBidsKeyRef.current !== bidsKey && snapshot.phase === 'bidding') {
      const prevParts = prevBidsKeyRef.current.split('|');
      snapshot.players.forEach((p, idx) => {
        if (
          p.seat === snapshot.mySeat ||
          p.bid === null ||
          (snapshot.config.mode === 'online' && !p.isAI)
        ) {
          return;
        }
        const prevVal = prevParts[idx]?.split(':')[1];
        if (
          prevVal === '-' &&
          Math.random() < 0.4 &&
          !activeBubbleRef.current &&
          speechQueueRef.current.length === 0
        ) {
          const line =
            p.bid >= 5 ? pickAddaCategoryLine('highBid') : pickAddaCategoryLine('lowBid');
          speakAddaLine(p.seat, line.textBn, line.textEn, line.mood);
        }
      });
    }
    prevBidsKeyRef.current = bidsKey;
  }, [screen, snapshot, speakAddaLine, enqueueAddaSequence]);

  // Playful teasing / scolding by player's name when they take long to play/bid/cut/draw
  useEffect(() => {
    turnDelayTimersRef.current.forEach((id) => window.clearTimeout(id));
    turnDelayTimersRef.current = [];

    if (screen !== 'playing' || !snapshot) return;
    const activeTurnPhases = new Set(['dealer_draw', 'shuffling', 'cutting', 'bidding', 'playing']);
    if (snapshot.turnSeat !== snapshot.mySeat || !activeTurnPhases.has(snapshot.phase)) {
      return;
    }

    const opponents = snapshot.players.filter(
      (pl) =>
        pl.seat !== snapshot.mySeat &&
        !pl.voluntarilyLeft &&
        (snapshot.config.mode === 'single' || pl.isAI),
    );
    if (opponents.length === 0) return;

    const myName =
      snapshot.players.find((pl) => pl.seat === snapshot.mySeat)?.name?.trim() || 'বন্ধু';

    const schedule: Array<{ delay: number; angry: boolean }> = [
      { delay: 11000, angry: false },
      { delay: 22000, angry: false },
      { delay: 34000, angry: true },
      { delay: 50000, angry: true },
    ];

    schedule.forEach((step, idx) => {
      const tid = window.setTimeout(() => {
        const cur = snapshotRef.current;
        if (!cur || cur.turnSeat !== cur.mySeat || !activeTurnPhases.has(cur.phase)) return;
        const speaker = opponents[idx % opponents.length];
        const line = pickAddaCategoryLine(step.angry ? 'lateTurnAngry' : 'lateTurnJoke');
        const textBn = line.textBn.replace(/\{name\}/g, myName);
        const textEn = line.textEn.replace(/\{name\}/g, myName);
        speakAddaLine(speaker.seat, textBn, textEn, line.mood, 4500, true);
      }, step.delay);
      turnDelayTimersRef.current.push(tid);
    });

    return () => {
      turnDelayTimersRef.current.forEach((id) => window.clearTimeout(id));
      turnDelayTimersRef.current = [];
    };
  }, [
    screen,
    snapshot?.phase,
    snapshot?.turnSeat,
    snapshot?.mySeat,
    snapshot?.roundNumber,
    snapshot?.trickNumber,
    speakAddaLine,
  ]);

  // Continuous ambient Bengali storytelling & joyful laughter loop throughout gameplay
  // Strictly waits for active bubble & pending queue to finish before queuing next story!
  useEffect(() => {
    if (screen !== 'playing') return;
    const kickTimer = window.setTimeout(() => {
      if (
        !activeBubbleRef.current &&
        speechQueueRef.current.length === 0 &&
        snapshotRef.current?.phase !== 'game_over'
      ) {
        startAddaStory();
      }
    }, 3200);

    const interval = window.setInterval(() => {
      const snap = snapshotRef.current;
      if (!snap || snap.phase === 'game_over') return;
      if (activeBubbleRef.current || speechQueueRef.current.length > 0) return;
      if (Date.now() - lastAddaAtRef.current < 3600) return;
      startAddaStory();
    }, 2400);

    return () => {
      window.clearTimeout(kickTimer);
      window.clearInterval(interval);
    };
  }, [screen, startAddaStory]);

  // Overlay active Bengali speech & shared laugh animations onto the snapshot passed to 3D/2D scene
  const displaySnapshot = useMemo(() => {
    if (!snapshot) return null;
    const activeEntries = Object.values(speechBubbles);
    const activeLaughs = Object.keys(groupLaughSeats);
    if (activeEntries.length === 0 && activeLaughs.length === 0) return snapshot;
    return {
      ...snapshot,
      players: snapshot.players.map((p) => {
        const bubble = speechBubbles[p.seat];
        const laughStamp = groupLaughSeats[p.seat];
        if (!bubble && !laughStamp) return p;
        if (!bubble && laughStamp) {
          return {
            ...p,
            reaction: 'happy' as const,
            reactionTimestamp: laughStamp,
          };
        }
        return {
          ...p,
          speaking: true,
          voiceLevel: 0.78,
          reaction:
            bubble!.mood === 'laugh'
              ? 'happy'
              : bubble!.mood === 'smile'
                ? 'smile'
                : bubble!.mood === 'angry'
                  ? 'angry'
                  : p.reaction,
          reactionTimestamp:
            bubble!.mood === 'laugh' ||
            bubble!.mood === 'smile' ||
            bubble!.mood === 'angry'
              ? bubble!.stamp
              : p.reactionTimestamp,
        };
      }),
    };
  }, [snapshot, speechBubbles, groupLaughSeats]);

  const clearTeaAiTimers = useCallback(() => {
    teaAiTimersRef.current.forEach((id) => window.clearTimeout(id));
    teaAiTimersRef.current = [];
  }, []);

  const clearSingleGameTick = useCallback(() => {
    if (singleTimerRef.current !== null) {
      window.clearTimeout(singleTimerRef.current);
      singleTimerRef.current = null;
    }
  }, []);

  const clearAllMatchTimers = useCallback(() => {
    clearSingleGameTick();
    clearTeaAiTimers();
    turnDelayTimersRef.current.forEach((id) => window.clearTimeout(id));
    turnDelayTimersRef.current = [];
    clearAddaTimers();
  }, [clearSingleGameTick, clearTeaAiTimers, clearAddaTimers]);

  useEffect(() => {
    const flushSavedMatch = () => {
      const eng = singleEngineRef.current;
      if (eng && eng.config.mode === 'single' && eng.phase !== 'game_over') {
        saveSingleGame(eng.serialize());
      }
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') flushSavedMatch();
    };
    window.addEventListener('beforeunload', flushSavedMatch);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('beforeunload', flushSavedMatch);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      clearAllMatchTimers();
    };
  }, [clearAllMatchTimers]);

  const getPaceMultiplier = useCallback(() => {
    return settings.gameSpeed === 'fast' ? 0.55 : settings.gameSpeed === 'slow' ? 1.45 : 1.0;
  }, [settings.gameSpeed]);

  const syncSingleSnapshot = useCallback((engine: Dan32Engine) => {
    const snap = engine.getSnapshotForSeat(0);
    setSnapshot(snap);

    // Persist unfinished single-player match or clear once finished
    if (snap.phase === 'game_over') {
      clearSavedSingleGame();
      setSavedGame(null);
    } else if (snap.config.mode === 'single') {
      const serialized = engine.serialize();
      saveSingleGame(serialized);
      setSavedGame(serialized);
    }

    // Record game stats once when game_over is reached
    if (snap.phase === 'game_over' && snap.winnerSeat !== null) {
      const matchKey = `${snap.roundNumber}_${snap.players.map((p) => p.score).join('_')}`;
      if (recordedMatchRef.current !== matchKey) {
        recordedMatchRef.current = matchKey;
        const winner = snap.players.find((p) => p.seat === snap.winnerSeat);
        const updatedStats = recordCompletedGame({
          id: 'match_' + Date.now(),
          dateIso: new Date().toISOString(),
          mode: snap.config.mode,
          targetScore: snap.config.targetScore,
          winnerName: winner?.name ?? '',
          winnerSeat: snap.winnerSeat,
          humanWon: snap.winnerSeat === 0,
          players: snap.players.map((p) => ({
            seat: p.seat,
            name: p.name,
            finalScore: p.score,
            isAI: p.isAI,
          })),
          rounds: snap.roundHistory,
        });
        setStats(updatedStats);
        setHistory(getGameHistory());
      }
    }
  }, []);

  const scheduleSinglePlayerTick = useCallback(
    (engine: Dan32Engine) => {
      clearSingleGameTick();
      const mult = getPaceMultiplier();

      if (engine.phase === 'dealer_draw') {
        const allPicked = engine.dealerDrawCards.every((e) => e.card !== null);
        if (allPicked) {
          singleTimerRef.current = window.setTimeout(() => {
            engine.finalizeDealerDraw();
            if (engine.phase === 'shuffling' && engine.dealerSeat !== 0) soundEngine.playShuffle();
            syncSingleSnapshot(engine);
            scheduleSinglePlayerTick(engine);
          }, Math.round(1600 * mult));
          return;
        }
        if (engine.turnSeat !== 0) {
          singleTimerRef.current = window.setTimeout(() => {
            const slot = engine.dealerDrawDeckSlots[Math.floor(Math.random() * engine.dealerDrawDeckSlots.length)];
            if (typeof slot === 'number') {
              soundEngine.playCardPickup();
              engine.pickDealerDrawCard(engine.turnSeat, slot);
              syncSingleSnapshot(engine);
              scheduleSinglePlayerTick(engine);
            }
          }, Math.round(750 * mult));
        }
        return;
      }

      if (engine.phase === 'shuffling') {
        if (engine.dealerSeat !== 0) {
          singleTimerRef.current = window.setTimeout(() => {
            engine.advanceToCutting();
            syncSingleSnapshot(engine);
            scheduleSinglePlayerTick(engine);
          }, Math.round(1600 * mult));
        }
        return;
      }

      if (engine.phase === 'cutting' && engine.turnSeat !== 0) {
        singleTimerRef.current = window.setTimeout(() => {
          soundEngine.playCardPlace();
          engine.performCut(engine.turnSeat);
          syncSingleSnapshot(engine);
          scheduleSinglePlayerTick(engine);
        }, Math.round(900 * mult));
        return;
      }

      if (engine.phase === 'dealing') {
        singleTimerRef.current = window.setTimeout(() => {
          engine.completeDealing();
          soundEngine.playCardPickup();
          syncSingleSnapshot(engine);
          scheduleSinglePlayerTick(engine);
        }, Math.round(1700 * mult));
        return;
      }

      if (engine.phase === 'bidding' && engine.turnSeat !== 0) {
        singleTimerRef.current = window.setTimeout(() => {
          const seat = engine.turnSeat;
          const player = engine.players.find((p) => p.seat === seat)!;
          const hand = engine.getPrivateHand(seat);

          if (engine.getSnapshotForSeat(seat).canCancelNoHighCard) {
            const cancel = decideAINoHighCardCancel(
              hand,
              player.aiDifficulty,
              player.aiPersonality,
            );
            const res = engine.decideNoHighCard(seat, cancel);
            if (res.canceled) {
              syncSingleSnapshot(engine);
              scheduleSinglePlayerTick(engine);
              return;
            }
          }

          const prevBids = engine.players.map((p) => p.bid);
          const bid = decideAIBid(hand, prevBids, player.aiDifficulty, player.aiPersonality);
          engine.submitBid(seat, bid);
          soundEngine.playClick();
          syncSingleSnapshot(engine);
          scheduleSinglePlayerTick(engine);
        }, Math.round(850 * mult));
        return;
      }

      if (engine.phase === 'playing' && engine.turnSeat !== 0) {
        singleTimerRef.current = window.setTimeout(() => {
          const seat = engine.turnSeat;
          const player = engine.players.find((p) => p.seat === seat)!;
          const hand = engine.getPrivateHand(seat);
          const card = decideAICardPlay({
            mySeat: seat,
            hand,
            currentTrick: engine.currentTrick,
            playedCardsInRound: engine.playedCardsInRound,
            players: engine.players,
            trickNumber: engine.trickNumber,
            difficulty: player.aiDifficulty,
            personality: player.aiPersonality,
          });
          const res = engine.playCard(seat, card);
          soundEngine.playCardPlace();
          if (res.trickCompleted) {
            soundEngine.playTrickWin();
          }
          syncSingleSnapshot(engine);
          scheduleSinglePlayerTick(engine);
        }, Math.round(850 * mult));
        return;
      }

      if (engine.phase === 'trick_end') {
        singleTimerRef.current = window.setTimeout(() => {
          engine.advanceAfterTrick();
          syncSingleSnapshot(engine);
          scheduleSinglePlayerTick(engine);
        }, Math.round(1550 * mult));
        return;
      }

      if (engine.phase === 'round_canceled') {
        singleTimerRef.current = window.setTimeout(() => {
          engine.startNextRound();
          if (engine.dealerSeat !== 0) soundEngine.playShuffle();
          syncSingleSnapshot(engine);
          scheduleSinglePlayerTick(engine);
        }, Math.round(2200 * mult));
      }
    },
    [clearSingleGameTick, getPaceMultiplier, syncSingleSnapshot],
  );

  const resumeSavedSingleGame = () => {
    const stored = getSavedSingleGame();
    if (!stored) {
      setSavedGame(null);
      setScreen('single_setup');
      return;
    }
    clearAllMatchTimers();
    humanConsumedTrayRef.current = false;
    soundEngine.unlock();
    soundEngine.playClick();
    recordedMatchRef.current = null;
    prevTrickCardsKeyRef.current = '';
    prevTrickEndReactionKeyRef.current = '';
    prevDoorDismissSeqRef.current = 0;

    const engine = Dan32Engine.deserialize(stored);
    singleEngineRef.current = engine;
    setSelectedCard(null);
    setCutStage('choosing');
    syncSingleSnapshot(engine);
    setScreen('playing');
    soundEngine.startAmbient(engine.config.roomEnvironment);
    scheduleSinglePlayerTick(engine);
  };

  const startSinglePlayerMatch = () => {
    clearAllMatchTimers();
    clearSavedSingleGame();
    setSavedGame(null);
    humanConsumedTrayRef.current = false;
    soundEngine.unlock();
    soundEngine.playClick();
    recordedMatchRef.current = null;

    const config: GameConfig = {
      mode: 'single',
      targetScore: setup.targetScore,
      aiDifficulty: setup.aiDifficulty,
      canceledLowBidAffectsScore: setup.canceledLowBidAffectsScore,
      roomEnvironment: setup.roomEnvironment,
      cardTheme: setup.cardTheme,
    };

    const seats: PlayerSlot[] = [
      {
        seat: 0,
        id: profile.id,
        name: profile.name,
        avatarId: profile.avatarId,
        isAI: false,
        aiDifficulty: setup.aiDifficulty,
        aiPersonality: 'calm',
        character: profile.character,
        connected: true,
        ready: true,
        disconnectedAt: null,
        aiTakeover: false,
        voluntarilyLeft: false,
        score: 0,
        bid: null,
        tricksWon: 0,
        handCount: 0,
        speaking: false,
        voiceLevel: 0,
        mutedByLocal: false,
        reaction: 'neutral',
      },
      ...friends.map((friend, i) => ({
        seat: friend.seat as SeatIndex,
        id: `ai_${friend.seat}`,
        name: friend.name,
        avatarId: `av${i + 2}`,
        isAI: true,
        aiDifficulty: setup.aiDifficulty,
        aiPersonality: AI_PERSONALITIES[i] ?? 'friendly',
        character: { ...friend.character },
        connected: true,
        ready: true,
        disconnectedAt: null,
        aiTakeover: false,
        voluntarilyLeft: false,
        score: 0,
        bid: null,
        tricksWon: 0,
        handCount: 0,
        speaking: false,
        voiceLevel: 0,
        mutedByLocal: false,
        reaction: 'neutral' as const,
      })),
    ];

    const engine = new Dan32Engine(config, seats, null);
    singleEngineRef.current = engine;
    setSelectedCard(null);
    syncSingleSnapshot(engine);
    setScreen('playing');
    soundEngine.startAmbient(config.roomEnvironment);
    scheduleSinglePlayerTick(engine);
  };

  // Unified Player Action Handlers (route to singleEngine OR multiplayerClient)
  const handlePickDealerCard = (slotIndex: number) => {
    if (!snapshot || snapshot.phase !== 'dealer_draw') return;
    if (snapshot.turnSeat !== snapshot.mySeat) return;
    soundEngine.playCardPickup();

    if (snapshot.config.mode === 'online') {
      multiplayerClient.pickDealerCard(slotIndex);
    } else if (singleEngineRef.current) {
      singleEngineRef.current.pickDealerDrawCard(0, slotIndex);
      syncSingleSnapshot(singleEngineRef.current);
      scheduleSinglePlayerTick(singleEngineRef.current);
    }
  };

  const commitDealerShuffleComplete = () => {
    const cur = snapshotRef.current;
    if (!cur || cur.phase !== 'shuffling' || cur.dealerSeat !== cur.mySeat) return;
    if (cur.config.mode === 'online') {
      multiplayerClient.completeShuffle();
    } else if (singleEngineRef.current && singleEngineRef.current.phase === 'shuffling') {
      singleEngineRef.current.advanceToCutting();
      syncSingleSnapshot(singleEngineRef.current);
      scheduleSinglePlayerTick(singleEngineRef.current);
    }
  };

  const handleDealerShuffle = () => {
    if (!snapshot || snapshot.phase !== 'shuffling') return;
    if (snapshot.dealerSeat !== snapshot.mySeat) return;
    if (!sceneRef.current) {
      soundEngine.playShuffle();
      commitDealerShuffleComplete();
      return;
    }
    const started = sceneRef.current.triggerDealerShuffle(() => {
      commitDealerShuffleComplete();
    });
    if (started) {
      soundEngine.playShuffle();
    }
  };

  const commitCutDeck = (cutIndex?: number) => {
    const cur = snapshotRef.current;
    if (!cur || cur.phase !== 'cutting') return;
    if (cur.turnSeat !== cur.mySeat) return;
    soundEngine.playCardPlace();
    setCutStage('choosing');

    if (cur.config.mode === 'online') {
      multiplayerClient.cutDeck(cutIndex);
    } else if (singleEngineRef.current) {
      singleEngineRef.current.performCut(0, cutIndex);
      syncSingleSnapshot(singleEngineRef.current);
      scheduleSinglePlayerTick(singleEngineRef.current);
    }
  };

  const handleCutDeck = (cutIndex?: number, skipAnim = false) => {
    if (!snapshot || snapshot.phase !== 'cutting') return;
    if (snapshot.turnSeat !== snapshot.mySeat) return;
    if (skipAnim || !sceneRef.current) {
      commitCutDeck(cutIndex);
      return;
    }
    const started = sceneRef.current.triggerAnimatedCut(cutIndex, () => {
      commitCutDeck(cutIndex);
    });
    if (started) {
      soundEngine.playCardPickup();
    }
  };

  const handleDecideNoHighCard = (cancelRound: boolean) => {
    if (!snapshot) return;
    soundEngine.playClick();
    if (snapshot.config.mode === 'online') {
      multiplayerClient.decideNoHighCard(cancelRound);
    } else if (singleEngineRef.current) {
      singleEngineRef.current.decideNoHighCard(0, cancelRound);
      syncSingleSnapshot(singleEngineRef.current);
      scheduleSinglePlayerTick(singleEngineRef.current);
    }
  };

  const handleSubmitBid = (bid: number) => {
    if (!snapshot) return;
    soundEngine.playClick();
    if (snapshot.config.mode === 'online') {
      multiplayerClient.submitBid(bid);
    } else if (singleEngineRef.current) {
      singleEngineRef.current.submitBid(0, bid);
      syncSingleSnapshot(singleEngineRef.current);
      scheduleSinglePlayerTick(singleEngineRef.current);
    }
  };

  const handlePlayCard = (card: number) => {
    if (!snapshot || snapshot.phase !== 'playing') return;
    if (snapshot.turnSeat !== snapshot.mySeat) return;

    // If holding tea or snack, safely set it down before playing card
    sceneRef.current?.dropHeldTeaSnack();
    soundEngine.playCardPlace();
    setSelectedCard(null);

    if (snapshot.config.mode === 'online') {
      multiplayerClient.playCard(card);
    } else if (singleEngineRef.current) {
      const res = singleEngineRef.current.playCard(0, card);
      if (res.trickCompleted) soundEngine.playTrickWin();
      syncSingleSnapshot(singleEngineRef.current);
      scheduleSinglePlayerTick(singleEngineRef.current);
    }
  };

  const handleSelectHandCard = (card: number) => {
    if (!snapshot || !snapshot.myHand.includes(card)) {
      return;
    }
    soundEngine.playCardPickup();
    if (snapshot.phase === 'playing' && snapshot.turnSeat === snapshot.mySeat && selectedCard === card) {
      handlePlayCard(card);
    } else {
      setSelectedCard((prev) => (prev === card ? null : card));
    }
  };

  const handleNextRound = () => {
    if (!snapshot) return;
    if (snapshot.config.mode === 'online') {
      multiplayerClient.nextRound();
    } else if (singleEngineRef.current) {
      singleEngineRef.current.startNextRound();
      if (singleEngineRef.current.dealerSeat !== 0) soundEngine.playShuffle();
      syncSingleSnapshot(singleEngineRef.current);
      scheduleSinglePlayerTick(singleEngineRef.current);
    } else {
      startSinglePlayerMatch();
    }
  };

  const handleOrderTeaSnacks = (items: Partial<Record<TeaSnackItemId, number>>) => {
    if (!snapshot) return;
    clearTeaAiTimers();
    humanConsumedTrayRef.current = false;
    setServantDoorAsking(false);
    soundEngine.playTrayServe();
    if (snapshot.config.mode === 'online') {
      multiplayerClient.orderTeaSnacks(items);
    } else if (singleEngineRef.current) {
      singleEngineRef.current.orderTeaSnacks(0, items);
      syncSingleSnapshot(singleEngineRef.current);
    }
  };

  const handleClearTeaTray = () => {
    if (!snapshot) return;
    clearTeaAiTimers();
    humanConsumedTrayRef.current = false;
    setServantAsking(false);
    setServantDoorAsking(false);
    if (snapshot.config.mode === 'online') {
      multiplayerClient.clearTeaTray();
    } else if (singleEngineRef.current) {
      singleEngineRef.current.clearTeaTray();
      syncSingleSnapshot(singleEngineRef.current);
    }
  };

  const handleAutoClearTray = () => {
    clearTeaAiTimers();
    humanConsumedTrayRef.current = false;
    if (snapshot?.config.mode === 'online') {
      multiplayerClient.clearTeaTray();
    } else if (singleEngineRef.current) {
      singleEngineRef.current.clearTeaTray();
      syncSingleSnapshot(singleEngineRef.current);
    }
  };

  const handleTrayServed = () => {
    const engine = singleEngineRef.current;
    if (!engine || engine.config.mode !== 'single') return;
    clearTeaAiTimers();

    // Each AI player independently eats snacks and sips tea/water on their own staggered schedule
    const snackOrder: Array<Exclude<TeaSnackItemId, 'tea' | 'water'>> = [
      'singara',
      'biscuits',
      'piyaju',
      'nimki',
      'beguni',
      'sweets',
    ];
    const shuffledSeats = ([1, 2, 3] as SeatIndex[]).sort(() => Math.random() - 0.5);
    const hasWaterOnly =
      engine.teaSnackTray.items.water > 0 &&
      engine.teaSnackTray.items.tea === 0 &&
      snackOrder.every((s) => engine.teaSnackTray.items[s] === 0);

    shuffledSeats.forEach((seat, idx) => {
      if (hasWaterOnly) {
        const waterDelay = 2200 + idx * 3200 + Math.round(Math.random() * 1800);
        const tWater = window.setTimeout(() => {
          const cur = singleEngineRef.current;
          if (!cur || !cur.teaSnackTray.active) return;
          if (cur.teaSnackTray.items.water > 0 && cur.consumeTeaSnack(seat, 'water')) {
            soundEngine.playTeaSip();
            syncSingleSnapshot(cur);
          }
        }, waterDelay);
        teaAiTimersRef.current.push(tWater);
        return;
      }

      const snackDelay = 2400 + idx * 3800 + Math.round(Math.random() * 2200);
      const tSnack = window.setTimeout(() => {
        const cur = singleEngineRef.current;
        if (!cur || !cur.teaSnackTray.active) return;
        const availableSnacks = snackOrder.filter((item) => cur.teaSnackTray.items[item] > 0);
        if (availableSnacks.length > 0) {
          const picked = availableSnacks[Math.floor(Math.random() * availableSnacks.length)];
          if (cur.consumeTeaSnack(seat, picked)) {
            soundEngine.playSnackCrunch();
            if (Math.random() < 0.65) {
              const line = pickAddaCategoryLine('snackEat');
              speakAddaLine(seat, line.textBn, line.textEn, line.mood, 3200);
            }
            syncSingleSnapshot(cur);
          }
        }
      }, snackDelay);
      teaAiTimersRef.current.push(tSnack);

      const teaDelay = 5200 + idx * 4300 + Math.round(Math.random() * 2600);
      const tTea = window.setTimeout(() => {
        const cur = singleEngineRef.current;
        if (!cur || !cur.teaSnackTray.active) return;
        if (cur.teaSnackTray.items.tea > 0 && cur.consumeTeaSnack(seat, 'tea')) {
          soundEngine.playTeaSip();
          if (Math.random() < 0.68) {
            const line = pickAddaCategoryLine('teaSip');
            speakAddaLine(seat, line.textBn, line.textEn, line.mood, 3200);
          }
          syncSingleSnapshot(cur);
        }
      }, teaDelay);
      teaAiTimersRef.current.push(tTea);
    });

    // If the local player delays eating/drinking, friends call them by name with jokes and playful anger
    const lateSchedule: Array<{ delay: number; angry: boolean }> = [
      { delay: 17500, angry: false },
      { delay: 33500, angry: false },
      { delay: 51000, angry: true },
      { delay: 70000, angry: true },
    ];
    lateSchedule.forEach((step, stepIdx) => {
      const tLate = window.setTimeout(() => {
        const cur = singleEngineRef.current;
        if (!cur || !cur.teaSnackTray.active || humanConsumedTrayRef.current) return;
        const items = cur.teaSnackTray.items;
        const remainingCount =
          items.tea +
          items.water +
          items.biscuits +
          items.singara +
          items.nimki +
          items.piyaju +
          items.beguni +
          items.sweets;
        if (remainingCount <= 0) return;

        const speaker = shuffledSeats[stepIdx % shuffledSeats.length];
        const rawName = cur.players.find((pl) => pl.seat === 0)?.name?.trim() || 'বন্ধু';
        const line = pickAddaCategoryLine(step.angry ? 'lateEatAngry' : 'lateEatJoke');
        const textBn = line.textBn.replace(/\{name\}/g, rawName);
        const textEn = line.textEn.replace(/\{name\}/g, rawName);
        speakAddaLine(speaker, textBn, textEn, line.mood, 4200, true);
      }, step.delay);
      teaAiTimersRef.current.push(tLate);
    });
  };

  const handleConsumeTeaSnack = (item: TeaSnackItemId) => {
    if (!snapshot) return;
    humanConsumedTrayRef.current = true;
    soundEngine.unlock();
    if (item === 'tea') {
      soundEngine.playTeaClink();
      window.setTimeout(() => soundEngine.playTeaSip(), 460);
    } else if (item === 'water') {
      soundEngine.playTeaSip();
    } else {
      soundEngine.playSnackCrunch();
    }

    sceneRef.current?.playFirstPersonConsume(item);
    if (item !== 'water') {
      setStats(recordTeaSnackConsumption(item === 'tea'));
    }

    if (snapshot.config.mode === 'online') {
      multiplayerClient.consumeTeaSnack(item);
    } else if (singleEngineRef.current) {
      singleEngineRef.current.consumeTeaSnack(0, item);
      syncSingleSnapshot(singleEngineRef.current);
    }
  };

  const handleTriggerReaction = (reaction: ReactionExpression) => {
    if (!snapshot) return;
    soundEngine.unlock();
    if (snapshot.config.mode === 'online') {
      multiplayerClient.sendReaction(reaction);
    } else if (singleEngineRef.current) {
      singleEngineRef.current.setPlayerReaction(0, reaction);
      syncSingleSnapshot(singleEngineRef.current);
    }
  };

  const handleSendQuickAdda = (phraseId: string) => {
    const phrase = QUICK_ADDA_PHRASES.find((p) => p.id === phraseId);
    if (!phrase || !snapshot) return;
    soundEngine.unlock();

    const mySeat = snapshot.mySeat;
    if (snapshot.config.mode === 'online') {
      const text = settings.language === 'bn' ? phrase.textBn : phrase.textEn;
      multiplayerClient.sendGameChat(text, false);
      return;
    }

    const myDisplayName =
      snapshot.players.find((p) => p.seat === mySeat)?.name?.trim() || profile.name;
    const myLine = settings.language === 'bn' ? phrase.textBn : phrase.textEn;
    setChatMessages((prev) => [
      ...prev.slice(-58),
      {
        id: `local_${Date.now()}_u`,
        seat: mySeat,
        senderName: myDisplayName,
        text: myLine,
        timestamp: Date.now(),
      },
    ]);

    // Clear only unshown background queue items so quick-chat follows cleanly right after any current bubble finishes
    speechQueueRef.current = [];
    speechQueueRef.current.push({
      seat: mySeat,
      textBn: phrase.textBn,
      textEn: phrase.textEn,
      mood: phrase.mood,
    });

    if (phrase.id === 'story_ask') {
      const story = pickNextAddaStory();
      const seats: SeatIndex[] = ([0, 1, 2, 3] as SeatIndex[]).filter((s) => s !== mySeat);
      const startOffset = Math.floor(Math.random() * seats.length);
      story.forEach((beat) => {
        speechQueueRef.current.push({
          seat: seats[(startOffset + beat.seatOffset) % seats.length],
          textBn: beat.textBn,
          textEn: beat.textEn,
          mood: beat.mood,
        });
      });
    } else {
      const otherSeats = ([0, 1, 2, 3] as SeatIndex[]).filter((s) => s !== mySeat);
      const friendSeat = otherSeats[Math.floor(Math.random() * otherSeats.length)];
      const friendName =
        snapshot.players.find((p) => p.seat === friendSeat)?.name?.trim() || 'বন্ধু';
      const reply = pickQuickReply(phrase.id, phrase.replyPool);
      speechQueueRef.current.push({
        seat: friendSeat,
        textBn: reply.textBn,
        textEn: reply.textEn,
        mood: reply.mood,
      });
      setChatMessages((prev) => [
        ...prev.slice(-58),
        {
          id: `local_${Date.now()}_ai`,
          seat: friendSeat,
          senderName: friendName,
          text: settings.language === 'bn' ? reply.textBn : reply.textEn,
          timestamp: Date.now(),
        },
      ]);
    }

    processSpeechQueue();
  };

  const handleSendCustomAdda = (rawText: string, isVoiceTranscript = false) => {
    const clean = rawText.trim().slice(0, 240);
    if (!clean || !snapshot) return;
    soundEngine.unlock();

    if (snapshot.config.mode === 'online') {
      multiplayerClient.sendGameChat(clean, isVoiceTranscript);
      return;
    }

    const mySeat = snapshot.mySeat;
    const myDisplayName =
      snapshot.players.find((p) => p.seat === mySeat)?.name?.trim() || profile.name;
    setChatMessages((prev) => [
      ...prev.slice(-58),
      {
        id: `custom_${Date.now()}_u`,
        seat: mySeat,
        senderName: myDisplayName,
        text: clean,
        timestamp: Date.now(),
        isVoiceTranscript,
      },
    ]);

    const bubbleText = isVoiceTranscript ? `🎙️ ${clean}` : clean;
    speechQueueRef.current = [];
    speakAddaLine(mySeat, bubbleText, bubbleText, 'talk', 4500, true);

    const otherSeats = ([0, 1, 2, 3] as SeatIndex[]).filter((s) => s !== mySeat);
    const friendSeat = otherSeats[Math.floor(Math.random() * otherSeats.length)];
    const friendName =
      snapshot.players.find((p) => p.seat === friendSeat)?.name?.trim() || 'বন্ধু';
    const reply = generateAiReplyToUserMessage(clean, myDisplayName);
    speakAddaLine(friendSeat, reply.textBn, reply.textEn, reply.mood, 4200, false);
    setChatMessages((prev) => [
      ...prev.slice(-58),
      {
        id: `custom_${Date.now()}_ai`,
        seat: friendSeat,
        senderName: friendName,
        text: settings.language === 'bn' ? reply.textBn : reply.textEn,
        timestamp: Date.now(),
      },
    ]);
  };

  const handleToggleWonBundle = (
    info: { seat: SeatIndex; x: number; y: number } | null,
  ) => {
    if (!info) {
      setPinnedWonBundle(null);
      return;
    }
    soundEngine.playClick();
    setPinnedWonBundle((prev) => (prev && prev.seat === info.seat ? null : info));
  };

  const handleLeaveGame = () => {
    clearAllMatchTimers();
    soundEngine.stopAmbient();
    voiceChat.dispose();
    setMicMuted(true);
    setAllSpeakersMuted(false);
    setMutedSeats({});
    setMicError(null);
    setDoorActionNotice(null);
    setChatMessages([]);
    setServantAsking(false);
    setServantDoorAsking(false);
    setHoveredWonBundle(null);
    setPinnedWonBundle(null);
    prevTrickCardsKeyRef.current = '';
    prevTrickEndReactionKeyRef.current = '';
    prevDoorDismissSeqRef.current = 0;
    if (snapshot?.config.mode === 'online') {
      multiplayerClient.leaveRoom();
    }
    singleEngineRef.current = null;
    setSnapshot(null);
    setLobby(null);
    setSelectedCard(null);
    setScreen('menu');
  };

  const handleToggleMic = async () => {
    if (!snapshot) return;
    setMicError(null);
    voiceChat.resumePlayback();
    if (micMuted) {
      if (voiceChat.hasMicStream()) {
        voiceChat.setMicMuted(false);
        setMicMuted(false);
        return;
      }
      const ok = await voiceChat.enableMic(snapshot.mySeat);
      if (ok) {
        setMicMuted(false);
        const humanSeats = snapshot.players.filter((pl) => !pl.isAI).map((pl) => pl.seat);
        voiceChat.initiatePeers(snapshot.mySeat, humanSeats).catch(() => {});
      } else {
        const errKind = voiceChat.getLastError();
        const tr = getT(settings.language);
        setMicError(errKind === 'unsupported' ? tr.chat.micUnsupported : tr.chat.micDenied);
      }
    } else {
      voiceChat.setMicMuted(true);
      setMicMuted(true);
    }
  };

  const handleToggleSeatMute = (seat: SeatIndex) => {
    const muted = voiceChat.toggleMuteSeat(seat);
    setMutedSeats((prev) => ({ ...prev, [seat]: muted }));
  };

  const handleToggleAllSpeakersMute = () => {
    const next = !allSpeakersMuted;
    voiceChat.setAllSpeakersMuted(next);
    setAllSpeakersMuted(next);
  };

  const defaultConfig: GameConfig = {
    mode: 'online',
    targetScore: setup.targetScore,
    aiDifficulty: setup.aiDifficulty,
    canceledLowBidAffectsScore: setup.canceledLowBidAffectsScore,
    roomEnvironment: setup.roomEnvironment,
    cardTheme: setup.cardTheme,
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0B281B]">
      <OfflineStatusBanner language={settings.language} />
      {screen === 'menu' && (
        <MainMenu
          language={settings.language}
          profile={profile}
          stats={stats}
          savedGame={savedGame}
          onToggleLanguage={(lang) => updateSettings({ ...settings, language: lang })}
          onContinueGame={resumeSavedSingleGame}
          onSinglePlayer={() => {
            soundEngine.unlock();
            soundEngine.playClick();
            setScreen('single_setup');
          }}
          onPlayWithFriends={() => {
            soundEngine.unlock();
            soundEngine.playClick();
            setLobbyError(null);
            setScreen('lobby');
          }}
          onOpenCharacter={() => {
            soundEngine.playClick();
            setShowCharModal(true);
          }}
          onOpenRooms={() => {
            soundEngine.playClick();
            setShowRoomModal(true);
          }}
          onOpenSettings={() => {
            soundEngine.playClick();
            setShowSettingsModal(true);
          }}
          onOpenStats={(tab) => {
            soundEngine.playClick();
            setStatsModalTab(tab);
          }}
          onOpenRules={() => {
            soundEngine.playClick();
            setShowRulesModal(true);
          }}
        />
      )}

      {screen === 'single_setup' && (
        <SinglePlayerSetup
          language={settings.language}
          targetScore={setup.targetScore}
          aiDifficulty={setup.aiDifficulty}
          canceledLowBidAffectsScore={setup.canceledLowBidAffectsScore}
          roomEnvironment={setup.roomEnvironment}
          cardTheme={setup.cardTheme}
          savedGame={savedGame}
          onContinueSaved={resumeSavedSingleGame}
          onChangeTargetScore={(targetScore) => updateSetup({ targetScore })}
          onChangeAiDifficulty={(aiDifficulty) => updateSetup({ aiDifficulty })}
          onChangeLowBidRule={(canceledLowBidAffectsScore) =>
            updateSetup({ canceledLowBidAffectsScore })
          }
          onChangeRoom={(roomEnvironment) => updateSetup({ roomEnvironment })}
          onChangeCardTheme={(cardTheme) => updateSetup({ cardTheme })}
          onStart={startSinglePlayerMatch}
          onBack={() => setScreen('menu')}
        />
      )}

      {screen === 'lobby' && (
        <MultiplayerLobby
          language={settings.language}
          profile={profile}
          lobby={lobby}
          defaultConfig={defaultConfig}
          error={lobbyError}
          chatMessages={chatMessages}
          onCreateRoom={() => {
            setLobbyError(null);
            setChatMessages([]);
            multiplayerClient
              .createRoom({
                playerId: profile.id,
                name: profile.name,
                avatarId: profile.avatarId,
                character: profile.character,
                config: defaultConfig,
              })
              .catch(() => setLobbyError('Failed to connect to multiplayer server.'));
          }}
          onJoinRoom={(code) => {
            setLobbyError(null);
            setChatMessages([]);
            multiplayerClient
              .joinRoom({
                roomCode: code,
                playerId: profile.id,
                name: profile.name,
                avatarId: profile.avatarId,
                character: profile.character,
              })
              .catch(() => setLobbyError('Failed to connect to multiplayer server.'));
          }}
          onToggleReady={(ready) => multiplayerClient.setReady(ready)}
          onUpdateConfig={(partial) => multiplayerClient.updateConfig(partial)}
          onSendChat={(text) => multiplayerClient.sendLobbyChat(text)}
          onStartGame={() => multiplayerClient.startGame()}
          onLeaveRoom={() => {
            multiplayerClient.leaveRoom();
            setLobby(null);
            setChatMessages([]);
            setScreen('menu');
          }}
          onBack={() => setScreen('menu')}
        />
      )}

      {screen === 'playing' && displaySnapshot && (
        <div className="relative h-full w-full">
          <BaithakViewport
            snapshot={displaySnapshot}
            settings={settings}
            selectedCard={selectedCard}
            sceneRef={sceneRef}
            headLabelElementsRef={headLabelElementsRef}
            speechBubbleElementsRef={speechBubbleElementsRef}
            cutLevelElementRef={cutLevelElementRef}
            cutActionElementRef={cutActionElementRef}
            shuffleActionElementRef={shuffleActionElementRef}
            onSelectHandCard={handleSelectHandCard}
            onPlayCard={handlePlayCard}
            onPickDealerCard={handlePickDealerCard}
            onCutDeck={handleCutDeck}
            onCutStageChange={setCutStage}
            onCutCountChange={setCutCount}
            onConsumeItem={handleConsumeTeaSnack}
            onServantAsk={(asking) => setServantAsking(asking)}
            onServantDoorAsk={(asking) => setServantDoorAsking(asking)}
            onTrayServed={handleTrayServed}
            onAutoClearTray={handleAutoClearTray}
            onPrepStatus={(preparing, secondsRemaining) =>
              setPrepStatus({ preparing, secondsRemaining })
            }
            onHoverItem={(item) => setHoveredSnackItem(item)}
            onHoverWonBundle={setHoveredWonBundle}
            onToggleWonBundle={handleToggleWonBundle}
            onOpenScoreboard={() => {
              soundEngine.playClick();
              setShowScoreboard(true);
            }}
            onCatVisit={() => {
              const cur = snapshotRef.current;
              if (!cur) return;
              const aiSeats = cur.players.filter(
                (pl) => pl.seat !== cur.mySeat && !pl.voluntarilyLeft,
              );
              const speaker =
                aiSeats.length > 0
                  ? aiSeats[Math.floor(Math.random() * aiSeats.length)]
                  : null;
              if (speaker) {
                const line = pickAddaCategoryLine('catVisitReact');
                speakAddaLine(speaker.seat, line.textBn, line.textEn, line.mood, 4400, true);
              }
            }}
          />

          {/* Preparation Status Banner when order is cooking in the kitchen */}
          {prepStatus.preparing && (
            <div className="pointer-events-none absolute top-16 left-1/2 z-40 -translate-x-1/2 flex items-center gap-2 rounded-full border border-[#D4A843]/50 bg-[#0B281B]/95 px-4 py-2 text-xs font-bold text-[#E8C56E] shadow-2xl">
              <span className="text-sm">🍵</span>
              <span>
                {settings.language === 'bn'
                  ? `বাবুর্চি চা-নাশতা তাজা তৈরি করছেন... (${prepStatus.secondsRemaining}s)`
                  : `Kitchen preparing fresh tea & snacks... (${prepStatus.secondsRemaining}s)`}
              </span>
            </div>
          )}

          {/* Servant Dialogue Balloon: "আর কিছু লাগবে কি, সাহেব?" */}
          {servantAsking && (
            <div className="absolute top-20 left-1/2 z-50 -translate-x-1/2 flex flex-col items-center">
              <div className="flex w-[90vw] max-w-sm flex-col items-center rounded-2xl border-2 border-[#D4A843] bg-[#0B281B]/95 p-4 text-[#F7F3EA] shadow-2xl">
                <div className="mb-1.5 flex items-center gap-2">
                  <span className="text-xl">🤵</span>
                  <span className="font-display font-bold text-[#E8C56E]">
                    {settings.language === 'bn' ? 'গৃহকর্মী' : 'Servant'}
                  </span>
                </div>
                <p className="mb-3.5 text-center text-sm font-semibold text-[#F7F3EA]">
                  {settings.language === 'bn'
                    ? '“আর কিছু লাগবে কি, সাহেব?”'
                    : '“Need anything else, sir?”'}
                </p>
                <div className="flex w-full items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      sceneRef.current?.respondToServant(true);
                      setServantAsking(false);
                      setShowTeaDrawer(true);
                    }}
                    className="min-h-[40px] flex-1 rounded-xl bg-[#D4A843] px-3 text-xs font-bold text-[#0B281B] hover:bg-[#E4B853]"
                  >
                    {settings.language === 'bn' ? 'হ্যাঁ, আরো লাগবে' : 'Yes, need more'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sceneRef.current?.respondToServant(false);
                      setServantAsking(false);
                    }}
                    className="min-h-[40px] flex-1 rounded-xl border border-[#D4A843]/40 bg-[#113A27] px-3 text-xs font-bold text-[#F7F3EA] hover:bg-[#184E35]"
                  >
                    {settings.language === 'bn' ? 'না, ধন্যবাদ' : 'No, thank you'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Servant Doorway Idle Ask Banner (synchronized across all players in online mode) */}
          {servantDoorAsking && !servantAsking && (
            <div className="absolute top-20 left-1/2 z-50 -translate-x-1/2 flex flex-col items-center">
              <div className="flex w-[92vw] max-w-md flex-col items-center rounded-2xl border-2 border-[#D4A843] bg-[#0B281B]/95 p-4 text-[#F7F3EA] shadow-2xl">
                <div className="mb-1.5 flex items-center gap-2">
                  <span className="text-xl">🚪</span>
                  <span className="font-display font-bold text-[#E8C56E]">
                    {settings.language === 'bn' ? 'দরজার পাশে গৃহকর্মী' : 'Servant at the Door'}
                  </span>
                </div>
                <p className="mb-3.5 text-center text-sm font-semibold text-[#F7F3EA]">
                  {getT(settings.language).teaSnacks.servantDoorAsk}
                </p>
                <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-3">
                  <button
                    type="button"
                    onClick={() => {
                      const items = { tea: 4, biscuits: 4, singara: 4, sweets: 4, piyaju: 4 };
                      sceneRef.current?.respondToDoorAsk(true);
                      setServantDoorAsking(false);
                      if (displaySnapshot.config.mode === 'online') {
                        soundEngine.playTrayServe();
                        multiplayerClient.respondToDoorAsk(true, items);
                      } else {
                        handleOrderTeaSnacks(items);
                      }
                    }}
                    className="min-h-[40px] rounded-xl bg-[#D4A843] px-3 text-xs font-bold text-[#0B281B] hover:bg-[#E4B853]"
                  >
                    {getT(settings.language).teaSnacks.servantDoorYes}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const items = { water: 4 };
                      sceneRef.current?.respondToDoorAsk(true);
                      setServantDoorAsking(false);
                      if (displaySnapshot.config.mode === 'online') {
                        soundEngine.playTrayServe();
                        multiplayerClient.respondToDoorAsk(true, items);
                      } else {
                        handleOrderTeaSnacks(items);
                      }
                    }}
                    className="min-h-[40px] rounded-xl border border-sky-400/50 bg-sky-950/80 px-3 text-xs font-bold text-sky-100 hover:bg-sky-900"
                  >
                    {getT(settings.language).teaSnacks.servantDoorYesWater}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sceneRef.current?.respondToDoorAsk(false);
                      setServantDoorAsking(false);
                      if (displaySnapshot.config.mode === 'online') {
                        multiplayerClient.respondToDoorAsk(false);
                      }
                    }}
                    className="min-h-[40px] rounded-xl border border-[#D4A843]/40 bg-[#113A27] px-3 text-xs font-bold text-[#F7F3EA] hover:bg-[#184E35]"
                  >
                    {getT(settings.language).teaSnacks.servantDoorNo}
                  </button>
                </div>
              </div>
            </div>
          )}

          {doorActionNotice && (
            <div className="pointer-events-none absolute top-20 left-1/2 z-40 -translate-x-1/2 rounded-full border border-[#D4A843]/50 bg-[#0B281B]/95 px-4 py-1.5 text-xs font-bold text-[#E8C56E] shadow-2xl">
              {doorActionNotice}
            </div>
          )}

          {/* 3D Click Tooltip when hovering over scorebook, tea cup, water glass, or snack */}
          {hoveredSnackItem && (
            <div className="pointer-events-none absolute bottom-28 left-1/2 z-40 -translate-x-1/2 flex items-center gap-2 rounded-full border border-[#D4A843] bg-[#0B281B]/95 px-4 py-1.5 text-xs font-bold text-[#F7F3EA] shadow-2xl">
              <span>
                {hoveredSnackItem === 'scorebook'
                  ? getT(settings.language).gameplay.scorebookTooltip
                  : hoveredSnackItem === 'tea'
                    ? settings.language === 'bn'
                      ? '🍵 গরম চা (মাউস দিয়ে ক্লিক করে পান করুন)'
                      : '🍵 Hot Tea (Click to sip)'
                    : hoveredSnackItem === 'water'
                      ? settings.language === 'bn'
                        ? '💧 খাবার পানি (মাউস দিয়ে ক্লিক করে পান করুন)'
                        : '💧 Drinking Water (Click to drink)'
                      : settings.language === 'bn'
                        ? `🍪 ${getT(settings.language).teaSnacks.items[hoveredSnackItem as TeaSnackItemId] ?? hoveredSnackItem} (মাউস দিয়ে ক্লিক করে মুখে দিন)`
                        : `🍪 ${getT(settings.language).teaSnacks.items[hoveredSnackItem as TeaSnackItemId] ?? hoveredSnackItem} (Click to eat)`}
              </span>
            </div>
          )}

          <GameHUD
            language={settings.language}
            snapshot={displaySnapshot}
            selectedCard={selectedCard}
            micMuted={micMuted}
            allSpeakersMuted={allSpeakersMuted}
            mutedSeats={mutedSeats}
            hoveredWonBundle={hoveredWonBundle}
            pinnedWonBundle={pinnedWonBundle}
            cutStage={cutStage}
            cutCount={cutCount}
            showScoreboard={showScoreboard}
            speechBubbles={speechBubbles}
            chatMessages={chatMessages}
            micError={micError}
            headLabelElementsRef={headLabelElementsRef}
            speechBubbleElementsRef={speechBubbleElementsRef}
            cutLevelElementRef={cutLevelElementRef}
            cutActionElementRef={cutActionElementRef}
            shuffleActionElementRef={shuffleActionElementRef}
            onSelectCard={(card) => {
              if (card !== null) soundEngine.playCardPickup();
              setSelectedCard(card);
            }}
            onPlayCard={handlePlayCard}
            onCutDeck={() => handleCutDeck(32 - cutCount, cutStage === 'upper_aside')}
            onDealerShuffle={handleDealerShuffle}
            onChangeCutCount={(next) => {
              const c = Math.min(28, Math.max(4, Math.round(next)));
              setCutCount(c);
              sceneRef.current?.setCutTopCount(c);
            }}
            onSubmitBid={handleSubmitBid}
            onDecideNoHighCard={handleDecideNoHighCard}
            onNextRound={handleNextRound}
            onRematch={startSinglePlayerMatch}
            onOpenTeaSnacks={() => setShowTeaDrawer(true)}
            onOpenSettings={() => setShowSettingsModal(true)}
            onOpenRules={() => setShowRulesModal(true)}
            onOpenScoreboard={() => setShowScoreboard(true)}
            onCloseScoreboard={() => setShowScoreboard(false)}
            onClosePinnedWonBundle={() => setPinnedWonBundle(null)}
            onTogglePinnedWonBundle={handleToggleWonBundle}
            onTriggerReaction={handleTriggerReaction}
            onSendQuickAdda={handleSendQuickAdda}
            onSendCustomAdda={handleSendCustomAdda}
            onResetCamera={() => sceneRef.current?.resetCamera()}
            onToggleMic={handleToggleMic}
            onToggleSeatMute={handleToggleSeatMute}
            onToggleAllSpeakersMute={handleToggleAllSpeakersMute}
            onTriggerCat={() => sceneRef.current?.triggerCatVisit()}
            onLeaveGame={handleLeaveGame}
          />
        </div>
      )}

      {showCharModal && (
        <CharacterModal
          language={settings.language}
          profile={profile}
          friends={friends}
          onSave={updateProfile}
          onSaveFriends={updateFriends}
          onClose={() => setShowCharModal(false)}
        />
      )}

      {showRoomModal && (
        <RoomModal
          language={settings.language}
          selectedRoom={setup.roomEnvironment}
          selectedTheme={setup.cardTheme}
          onSelectRoom={(roomEnvironment) => {
            updateSetup({ roomEnvironment });
            if (singleEngineRef.current && snapshot?.config.mode === 'single') {
              singleEngineRef.current.config.roomEnvironment = roomEnvironment;
              syncSingleSnapshot(singleEngineRef.current);
              soundEngine.startAmbient(roomEnvironment);
            }
          }}
          onSelectTheme={(cardTheme) => {
            updateSetup({ cardTheme });
            if (singleEngineRef.current && snapshot?.config.mode === 'single') {
              singleEngineRef.current.config.cardTheme = cardTheme;
              syncSingleSnapshot(singleEngineRef.current);
            }
          }}
          onClose={() => setShowRoomModal(false)}
        />
      )}

      {showSettingsModal && (
        <SettingsModal
          settings={settings}
          onUpdate={updateSettings}
          onClose={() => setShowSettingsModal(false)}
        />
      )}

      {statsModalTab && (
        <StatsHistoryModal
          language={settings.language}
          initialTab={statsModalTab}
          stats={stats}
          history={history}
          onClearData={() => {
            clearStatsAndHistory();
            setStats(getStats());
            setHistory([]);
          }}
          onClose={() => setStatsModalTab(null)}
        />
      )}

      {showRulesModal && (
        <RulesModal language={settings.language} onClose={() => setShowRulesModal(false)} />
      )}

      {showTeaDrawer && snapshot && (
        <TeaSnackDrawer
          language={settings.language}
          tray={snapshot.teaSnackTray}
          onOrder={handleOrderTeaSnacks}
          onConsume={handleConsumeTeaSnack}
          onClearTray={handleClearTeaTray}
          onClose={() => setShowTeaDrawer(false)}
        />
      )}
    </div>
  );
}
