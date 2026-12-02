import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { WebSocket, WebSocketServer } from 'ws';
import {
  decideAIBid,
  decideAICardPlay,
  decideAINoHighCardCancel,
} from './src/engine/ai.ts';
import { nextSeatRight } from './src/engine/deck.ts';
import { Dan32Engine } from './src/engine/gameController.ts';
import type {
  AIDifficulty,
  AIPersonality,
  CharacterCustomization,
  ChatMessage,
  GameConfig,
  LobbyRoomState,
  PlayerSlot,
  ReactionExpression,
  SeatIndex,
  TeaSnackItemId,
} from './src/types/game.ts';

const AI_COMPANION_TEMPLATES: Array<{
  name: string;
  avatarId: string;
  personality: AIPersonality;
  character: CharacterCustomization;
}> = [
  {
    name: 'তারিক (AI)',
    avatarId: 'av1',
    personality: 'confident',
    character: {
      presetId: 'tariq',
      gender: 'male',
      skinTone: '#b8825c',
      clothing: 'panjabi',
      clothingColor: '#f1ead8',
      hairStyle: 'short_parted',
      hairColor: '#1d1917',
      facialHair: 'stubble',
      bodyBuild: 'average',
    },
  },
  {
    name: 'ফারহানা (AI)',
    avatarId: 'av2',
    personality: 'calm',
    character: {
      presetId: 'farhana',
      gender: 'female',
      skinTone: '#c8926d',
      clothing: 'saree',
      clothingColor: '#8d2b34',
      hairStyle: 'bun_classic',
      hairColor: '#191514',
      facialHair: 'none',
      bodyBuild: 'average',
    },
  },
  {
    name: 'মাহমুদ (AI)',
    avatarId: 'av3',
    personality: 'thoughtful',
    character: {
      presetId: 'mahmud',
      gender: 'male',
      skinTone: '#996644',
      clothing: 'lungi_kurta',
      clothingColor: '#486a58',
      hairStyle: 'swept_back',
      hairColor: '#2c2725',
      facialHair: 'moustache',
      bodyBuild: 'broad',
    },
  },
  {
    name: 'রফিক (AI)',
    avatarId: 'av4',
    personality: 'friendly',
    character: {
      presetId: 'rafiq',
      gender: 'male',
      skinTone: '#a8724e',
      clothing: 'shirt_pajama',
      clothingColor: '#3a4f6b',
      hairStyle: 'curly',
      hairColor: '#211d1b',
      facialHair: 'full_beard',
      bodyBuild: 'average',
    },
  },
  {
    name: 'নুসরাত (AI)',
    avatarId: 'av2',
    personality: 'expressive',
    character: {
      presetId: 'nusrat',
      gender: 'female',
      skinTone: '#cfa07b',
      clothing: 'salwar_kameez',
      clothingColor: '#255c6e',
      hairStyle: 'long_braid',
      hairColor: '#1d1917',
      facialHair: 'none',
      bodyBuild: 'slim',
    },
  },
];

interface ConnectedMember {
  playerId: string;
  sessionToken: string;
  name: string;
  avatarId: string;
  character: CharacterCustomization;
  seat: SeatIndex;
  ready: boolean;
  connected: boolean;
  ws: WebSocket | null;
  disconnectedAt: number | null;
}

interface OnlineRoom {
  roomCode: string;
  hostId: string;
  config: GameConfig;
  members: Map<SeatIndex, ConnectedMember>;
  engine: Dan32Engine | null;
  phaseTimer: NodeJS.Timeout | null;
  reconnectInterval: NodeJS.Timeout | null;
  aiTimer: NodeJS.Timeout | null;
  doorAskTimer: NodeJS.Timeout | null;
  teaAiTimers: NodeJS.Timeout[];
  emptyRoomTimer: NodeJS.Timeout | null;
  chatHistory: ChatMessage[];
}

const PORT = Number(process.env.PORT || 3000);
const rooms = new Map<string, OnlineRoom>();
const socketToSession = new WeakMap<WebSocket, { roomCode: string; playerId: string; seat: SeatIndex }>();

function sanitizeChatText(raw: unknown, maxLen = 240): string {
  if (typeof raw !== 'string') return '';
  // Strip control characters safely and collapse excessive whitespace
  return raw.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[crypto.randomInt(0, chars.length)];
  }
  return rooms.has(code) ? generateRoomCode() : code;
}

function sendJson(ws: WebSocket | null, payload: unknown): void {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  ws.send(JSON.stringify(payload));
}

function pushAndBroadcastChat(
  room: OnlineRoom,
  eventType: 'lobby:chat' | 'game:chat',
  message: ChatMessage,
): void {
  room.chatHistory.push(message);
  if (room.chatHistory.length > 50) {
    room.chatHistory.splice(0, room.chatHistory.length - 50);
  }
  for (const m of room.members.values()) {
    if (m.connected && m.ws) {
      sendJson(m.ws, { type: eventType, message });
    }
  }
}

function clearOnlineTeaAiTimers(room: OnlineRoom): void {
  for (const tid of room.teaAiTimers) {
    clearTimeout(tid);
  }
  room.teaAiTimers = [];
}

function scheduleOnlineAiTeaConsumption(room: OnlineRoom): void {
  clearOnlineTeaAiTimers(room);
  const engine = room.engine;
  if (!engine || !engine.teaSnackTray.active) return;

  const aiSeats = engine.players
    .filter((p) => (p.isAI || p.aiTakeover) && !p.voluntarilyLeft)
    .map((p) => p.seat)
    .sort(() => Math.random() - 0.5);
  if (aiSeats.length === 0) return;

  const snackOrder: Array<Exclude<TeaSnackItemId, 'tea' | 'water'>> = [
    'singara',
    'biscuits',
    'piyaju',
    'nimki',
    'beguni',
    'sweets',
  ];
  const hasWaterOnly =
    engine.teaSnackTray.items.water > 0 &&
    engine.teaSnackTray.items.tea === 0 &&
    snackOrder.every((s) => engine.teaSnackTray.items[s] === 0);

  aiSeats.forEach((seat, idx) => {
    if (hasWaterOnly) {
      const tWater = setTimeout(() => {
        if (room.engine !== engine || !engine.teaSnackTray.active) return;
        if (engine.teaSnackTray.items.water > 0 && engine.consumeTeaSnack(seat, 'water')) {
          broadcastGameSnapshots(room);
        }
      }, 4200 + idx * 3200);
      room.teaAiTimers.push(tWater);
      return;
    }

    const tSnack = setTimeout(() => {
      if (room.engine !== engine || !engine.teaSnackTray.active) return;
      const available = snackOrder.filter((item) => engine.teaSnackTray.items[item] > 0);
      if (available.length > 0) {
        const picked = available[Math.floor(Math.random() * available.length)];
        if (engine.consumeTeaSnack(seat, picked)) {
          broadcastGameSnapshots(room);
        }
      }
    }, 4500 + idx * 3600);
    room.teaAiTimers.push(tSnack);

    const tTea = setTimeout(() => {
      if (room.engine !== engine || !engine.teaSnackTray.active) return;
      if (engine.teaSnackTray.items.tea > 0 && engine.consumeTeaSnack(seat, 'tea')) {
        broadcastGameSnapshots(room);
      }
    }, 7600 + idx * 4100);
    room.teaAiTimers.push(tTea);
  });
}

function scheduleDoorAskTimer(room: OnlineRoom): void {
  if (room.doorAskTimer) {
    clearTimeout(room.doorAskTimer);
    room.doorAskTimer = null;
  }
  const engine = room.engine;
  if (!engine || engine.phase === 'game_over') return;
  if (engine.teaSnackTray.active || engine.teaSnackTray.doorAsking) return;

  room.doorAskTimer = setTimeout(() => {
    room.doorAskTimer = null;
    if (room.engine !== engine || engine.phase === 'game_over') return;
    if (engine.triggerDoorAsk()) {
      broadcastGameSnapshots(room);
    }
  }, 75_000);
}

function buildLobbyState(room: OnlineRoom): LobbyRoomState {
  const seats: LobbyRoomState['seats'] = ([0, 1, 2, 3] as SeatIndex[]).map((seat) => {
    const m = room.members.get(seat);
    if (!m) {
      return {
        seat,
        playerId: null,
        name: '',
        avatarId: 'av1',
        character: null,
        ready: false,
        connected: false,
        isHost: false,
      };
    }
    return {
      seat,
      playerId: m.playerId,
      name: m.name,
      avatarId: m.avatarId,
      character: m.character,
      ready: m.ready,
      connected: m.connected,
      isHost: m.playerId === room.hostId,
    };
  });

  return {
    roomCode: room.roomCode,
    hostId: room.hostId,
    config: { ...room.config },
    seats,
    started: room.engine !== null,
  };
}

function broadcastLobby(room: OnlineRoom): void {
  const lobby = buildLobbyState(room);
  for (const m of room.members.values()) {
    sendJson(m.ws, { type: 'lobby:state', lobby });
  }
}

function broadcastGameSnapshots(room: OnlineRoom): void {
  if (!room.engine) return;
  for (const m of room.members.values()) {
    if (m.connected && m.ws) {
      sendJson(m.ws, {
        type: 'game:state',
        snapshot: room.engine.getSnapshotForSeat(m.seat),
      });
    }
  }
}

function scheduleServerPhaseProgress(room: OnlineRoom): void {
  if (!room.engine) return;
  if (room.phaseTimer) {
    clearTimeout(room.phaseTimer);
    room.phaseTimer = null;
  }
  if (room.aiTimer) {
    clearTimeout(room.aiTimer);
    room.aiTimer = null;
  }

  const engine = room.engine;

  if (engine.phase === 'game_over' || engine.phase === 'round_end') {
    return;
  }

  if (engine.phase === 'shuffling') {
    const dealerPlayer = engine.players.find((p) => p.seat === engine.dealerSeat);
    const dealerAuto = Boolean(
      dealerPlayer && (dealerPlayer.isAI || dealerPlayer.aiTakeover || dealerPlayer.voluntarilyLeft),
    );
    const delay = dealerAuto ? 1700 : 25000;
    room.phaseTimer = setTimeout(() => {
      if (room.engine !== engine || engine.phase !== 'shuffling') return;
      engine.advanceToCutting();
      broadcastGameSnapshots(room);
      scheduleServerPhaseProgress(room);
    }, delay);
    return;
  }

  if (engine.phase === 'dealing') {
    room.phaseTimer = setTimeout(() => {
      if (room.engine !== engine || engine.phase !== 'dealing') return;
      engine.completeDealing();
      broadcastGameSnapshots(room);
      scheduleServerPhaseProgress(room);
    }, 1800);
    return;
  }

  if (engine.phase === 'trick_end') {
    room.phaseTimer = setTimeout(() => {
      if (room.engine !== engine || engine.phase !== 'trick_end') return;
      engine.advanceAfterTrick();
      broadcastGameSnapshots(room);
      scheduleServerPhaseProgress(room);
    }, 1650);
    return;
  }

  if (engine.phase === 'round_canceled') {
    room.phaseTimer = setTimeout(() => {
      if (room.engine !== engine || engine.phase !== 'round_canceled') return;
      engine.startNextRound();
      broadcastGameSnapshots(room);
      scheduleServerPhaseProgress(room);
    }, 2400);
    return;
  }

  // Check if current turn belongs to an AI companion, AI-taken-over, or voluntarily-left seat
  const turnPlayer = engine.players.find((p) => p.seat === engine.turnSeat);
  const needsAutoTurn = Boolean(
    turnPlayer && (turnPlayer.isAI || turnPlayer.aiTakeover || turnPlayer.voluntarilyLeft),
  );

  if (engine.phase === 'dealer_draw') {
    const allPicked = engine.dealerDrawCards.every((e) => e.card !== null);
    if (allPicked) {
      room.phaseTimer = setTimeout(() => {
        if (room.engine !== engine || engine.phase !== 'dealer_draw') return;
        engine.finalizeDealerDraw();
        broadcastGameSnapshots(room);
        scheduleServerPhaseProgress(room);
      }, 1700);
      return;
    }
    if (needsAutoTurn) {
      const seat = engine.turnSeat;
      room.aiTimer = setTimeout(() => {
        if (room.engine !== engine || engine.phase !== 'dealer_draw' || engine.turnSeat !== seat) {
          return;
        }
        const slots = engine.dealerDrawDeckSlots;
        const slot = slots[Math.floor(Math.random() * slots.length)];
        if (typeof slot === 'number') {
          const res = engine.pickDealerDrawCard(seat, slot);
          if (res.ok) {
            broadcastGameSnapshots(room);
            scheduleServerPhaseProgress(room);
          }
        }
      }, 900);
    }
    return;
  }

  if (needsAutoTurn && engine.phase === 'cutting') {
    const seat = engine.turnSeat;
    room.aiTimer = setTimeout(() => {
      if (room.engine !== engine || engine.phase !== 'cutting' || engine.turnSeat !== seat) {
        return;
      }
      if (engine.performCut(seat)) {
        broadcastGameSnapshots(room);
        scheduleServerPhaseProgress(room);
      }
    }, 900);
    return;
  }

  if (needsAutoTurn && engine.phase === 'bidding') {
    const seat = engine.turnSeat;
    room.aiTimer = setTimeout(() => {
      if (room.engine !== engine || engine.phase !== 'bidding' || engine.turnSeat !== seat) {
        return;
      }
      const aiPlayer = engine.players.find((p) => p.seat === seat);
      const difficulty = aiPlayer?.aiDifficulty ?? room.config.aiDifficulty ?? 'normal';
      const personality = aiPlayer?.aiPersonality ?? 'calm';
      const hand = engine.getPrivateHand(seat);
      if (hand.length > 0 && engine.getSnapshotForSeat(seat).canCancelNoHighCard) {
        const cancel = decideAINoHighCardCancel(hand, difficulty, personality);
        const res = engine.decideNoHighCard(seat, cancel);
        if (res.canceled) {
          broadcastGameSnapshots(room);
          scheduleServerPhaseProgress(room);
          return;
        }
      }
      const prevBids = engine.players.map((p) => p.bid);
      const bid = hand.length > 0 ? decideAIBid(hand, prevBids, difficulty, personality) : 2;
      const bidRes = engine.submitBid(seat, bid);
      if (bidRes.ok) {
        broadcastGameSnapshots(room);
        scheduleServerPhaseProgress(room);
      }
    }, 950);
    return;
  }

  if (needsAutoTurn && engine.phase === 'playing') {
    const seat = engine.turnSeat;
    room.aiTimer = setTimeout(() => {
      if (room.engine !== engine || engine.phase !== 'playing' || engine.turnSeat !== seat) {
        return;
      }
      const aiPlayer = engine.players.find((p) => p.seat === seat);
      const difficulty = aiPlayer?.aiDifficulty ?? room.config.aiDifficulty ?? 'normal';
      const personality = aiPlayer?.aiPersonality ?? 'calm';
      const hand = engine.getPrivateHand(seat);
      if (hand.length === 0) return;

      const card = decideAICardPlay({
        mySeat: seat,
        hand,
        currentTrick: engine.currentTrick,
        playedCardsInRound: engine.playedCardsInRound,
        players: engine.players,
        trickNumber: engine.trickNumber,
        difficulty,
        personality,
      });
      let playRes = engine.playCard(seat, card);
      if (!playRes.ok) {
        playRes = engine.playCard(seat, hand[0]);
      }
      if (playRes.ok) {
        broadcastGameSnapshots(room);
        scheduleServerPhaseProgress(room);
      }
    }, 950);
  }
}

function startReconnectTicker(room: OnlineRoom): void {
  if (room.reconnectInterval) return;
  room.reconnectInterval = setInterval(() => {
    if (!room.engine) return;
    let changed = false;
    const now = Date.now();
    for (const p of room.engine.players) {
      if (!p.isAI && !p.connected && !p.voluntarilyLeft && !p.aiTakeover && p.disconnectedAt) {
        const elapsedSec = Math.floor((now - p.disconnectedAt) / 1000);
        const left = Math.max(0, 60 - elapsedSec);
        room.engine.reconnectSecondsLeft[p.seat] = left;
        changed = true;
        if (left === 0) {
          p.aiTakeover = true;
          delete room.engine.reconnectSecondsLeft[p.seat];
          scheduleServerPhaseProgress(room);
        }
      }
    }
    if (changed) {
      broadcastGameSnapshots(room);
    }
  }, 1000);
}

function destroyRoom(room: OnlineRoom): void {
  if (room.phaseTimer) clearTimeout(room.phaseTimer);
  if (room.reconnectInterval) clearInterval(room.reconnectInterval);
  if (room.aiTimer) clearTimeout(room.aiTimer);
  if (room.doorAskTimer) clearTimeout(room.doorAskTimer);
  if (room.emptyRoomTimer) clearTimeout(room.emptyRoomTimer);
  clearOnlineTeaAiTimers(room);
  rooms.delete(room.roomCode);
}

function cleanupRoomIfEmpty(room: OnlineRoom): void {
  const anyConnected = Array.from(room.members.values()).some((m) => m.connected);
  if (anyConnected) {
    if (room.emptyRoomTimer) {
      clearTimeout(room.emptyRoomTimer);
      room.emptyRoomTimer = null;
    }
    return;
  }
  if (!room.engine) {
    destroyRoom(room);
    return;
  }
  if (!room.emptyRoomTimer) {
    room.emptyRoomTimer = setTimeout(() => {
      const stillConnected = Array.from(room.members.values()).some((m) => m.connected);
      if (!stillConnected) {
        destroyRoom(room);
      }
    }, 10 * 60_000);
  }
}

async function bootstrap() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(raw));
      } catch {
        return;
      }

      const type = String(msg.type || '');

      if (type === 'room:create') {
        const playerId = String(msg.playerId || crypto.randomUUID());
        const name = String(msg.name || 'Player').slice(0, 24);
        const avatarId = String(msg.avatarId || 'av1');
        const character = msg.character as CharacterCustomization;
        const config = msg.config as GameConfig;
        if (!character || !config) return;

        const roomCode = generateRoomCode();
        const sessionToken = crypto.randomBytes(16).toString('hex');
        const member: ConnectedMember = {
          playerId,
          sessionToken,
          name,
          avatarId,
          character,
          seat: 0,
          ready: false,
          connected: true,
          ws,
          disconnectedAt: null,
        };

        const room: OnlineRoom = {
          roomCode,
          hostId: playerId,
          config: { ...config, mode: 'online' },
          members: new Map([[0, member]]),
          engine: null,
          phaseTimer: null,
          reconnectInterval: null,
          aiTimer: null,
          doorAskTimer: null,
          teaAiTimers: [],
          emptyRoomTimer: null,
          chatHistory: [],
        };
        rooms.set(roomCode, room);
        socketToSession.set(ws, { roomCode, playerId, seat: 0 });
        sendJson(ws, {
          type: 'room:joined',
          roomCode,
          seat: 0,
          playerId,
          sessionToken,
          lobby: buildLobbyState(room),
          chatHistory: room.chatHistory,
        });
        return;
      }

      if (type === 'room:join') {
        const roomCode = String(msg.roomCode || '').trim().toUpperCase();
        const playerId = String(msg.playerId || crypto.randomUUID());
        const name = String(msg.name || 'Player').slice(0, 24);
        const avatarId = String(msg.avatarId || 'av1');
        const character = msg.character as CharacterCustomization;
        const room = rooms.get(roomCode);
        if (!room) {
          sendJson(ws, { type: 'room:error', message: 'Room not found' });
          return;
        }

        // Check reconnection to existing seat (within or after 60s!)
        for (const m of room.members.values()) {
          if (m.playerId === playerId) {
            m.ws = ws;
            m.connected = true;
            m.disconnectedAt = null;
            if (room.emptyRoomTimer) {
              clearTimeout(room.emptyRoomTimer);
              room.emptyRoomTimer = null;
            }
            socketToSession.set(ws, { roomCode, playerId, seat: m.seat });

            if (room.engine) {
              const p = room.engine.players.find((pl) => pl.seat === m.seat);
              if (p) {
                p.connected = true;
                p.disconnectedAt = null;
                p.aiTakeover = false;
                delete room.engine.reconnectSecondsLeft[m.seat];
              }
              sendJson(ws, {
                type: 'room:joined',
                roomCode,
                seat: m.seat,
                playerId,
                sessionToken: m.sessionToken,
                lobby: buildLobbyState(room),
                chatHistory: room.chatHistory,
              });
              broadcastGameSnapshots(room);
              for (const other of room.members.values()) {
                if (other.seat !== m.seat && other.connected && other.ws) {
                  sendJson(other.ws, { type: 'voice:peer_ready', seat: m.seat });
                }
              }
              scheduleServerPhaseProgress(room);
            } else {
              sendJson(ws, {
                type: 'room:joined',
                roomCode,
                seat: m.seat,
                playerId,
                sessionToken: m.sessionToken,
                lobby: buildLobbyState(room),
                chatHistory: room.chatHistory,
              });
              broadcastLobby(room);
            }
            return;
          }
        }

        if (room.engine) {
          sendJson(ws, { type: 'room:error', message: 'Match already in progress' });
          return;
        }

        let openSeat: SeatIndex | null = null;
        for (const s of [0, 1, 2, 3] as SeatIndex[]) {
          if (!room.members.has(s)) {
            openSeat = s;
            break;
          }
        }
        if (openSeat === null) {
          sendJson(ws, { type: 'room:error', message: 'Room is full (4/4)' });
          return;
        }

        const sessionToken = crypto.randomBytes(16).toString('hex');
        const member: ConnectedMember = {
          playerId,
          sessionToken,
          name,
          avatarId,
          character,
          seat: openSeat,
          ready: false,
          connected: true,
          ws,
          disconnectedAt: null,
        };
        room.members.set(openSeat, member);
        socketToSession.set(ws, { roomCode, playerId, seat: openSeat });
        sendJson(ws, {
          type: 'room:joined',
          roomCode,
          seat: openSeat,
          playerId,
          sessionToken,
          lobby: buildLobbyState(room),
          chatHistory: room.chatHistory,
        });
        broadcastLobby(room);
        return;
      }

      const session = socketToSession.get(ws);
      if (!session) return;
      const room = rooms.get(session.roomCode);
      if (!room) return;
      const member = room.members.get(session.seat);
      if (!member || member.playerId !== session.playerId) return;

      if (type === 'lobby:ready' && !room.engine) {
        member.ready = Boolean(msg.ready);
        broadcastLobby(room);
        return;
      }

      if (type === 'lobby:update_config' && !room.engine) {
        if (member.playerId !== room.hostId) return;
        const nextCfg = msg.config as Partial<GameConfig>;
        if (nextCfg) {
          const allowedDiffs: AIDifficulty[] = ['easy', 'normal', 'hard', 'expert'];
          const nextDifficulty =
            nextCfg.aiDifficulty && allowedDiffs.includes(nextCfg.aiDifficulty)
              ? nextCfg.aiDifficulty
              : room.config.aiDifficulty;
          room.config = {
            ...room.config,
            ...nextCfg,
            aiDifficulty: nextDifficulty,
            targetScore: Math.max(30, Math.min(100, Number(nextCfg.targetScore ?? room.config.targetScore))),
            mode: 'online',
          };
          broadcastLobby(room);
        }
        return;
      }

      if (type === 'lobby:start' && !room.engine) {
        if (member.playerId !== room.hostId) return;
        const presentMembers = Array.from(room.members.values());
        const allReady = presentMembers.every((m) => m.ready && m.connected);
        if (presentMembers.length < 2 || !allReady) {
          sendJson(ws, {
            type: 'room:error',
            message: 'At least 2 human players must be connected and ready (remaining seats fill with AI).',
          });
          return;
        }

        const usedPresetIds = new Set(
          presentMembers.map((m) => m.character?.presetId).filter(Boolean),
        );
        const usedNames = new Set(presentMembers.map((m) => m.name.trim().toLowerCase()));
        let aiPoolCursor = 0;

        const pickAiTemplate = (seat: SeatIndex) => {
          const preferred = AI_COMPANION_TEMPLATES[seat % AI_COMPANION_TEMPLATES.length];
          if (
            !usedPresetIds.has(preferred.character.presetId) &&
            !usedNames.has(preferred.name.toLowerCase())
          ) {
            usedPresetIds.add(preferred.character.presetId);
            usedNames.add(preferred.name.toLowerCase());
            return preferred;
          }
          for (let offset = 0; offset < AI_COMPANION_TEMPLATES.length; offset++) {
            const cand =
              AI_COMPANION_TEMPLATES[(aiPoolCursor + offset) % AI_COMPANION_TEMPLATES.length];
            if (
              !usedPresetIds.has(cand.character.presetId) &&
              !usedNames.has(cand.name.toLowerCase())
            ) {
              aiPoolCursor++;
              usedPresetIds.add(cand.character.presetId);
              usedNames.add(cand.name.toLowerCase());
              return cand;
            }
          }
          const fallback = AI_COMPANION_TEMPLATES[seat % AI_COMPANION_TEMPLATES.length];
          return fallback;
        };

        const slots: PlayerSlot[] = ([0, 1, 2, 3] as SeatIndex[]).map((seat) => {
          const m = room.members.get(seat);
          if (m) {
            return {
              seat,
              id: m.playerId,
              name: m.name,
              avatarId: m.avatarId,
              isAI: false,
              aiDifficulty: 'normal',
              aiPersonality: 'calm',
              character: m.character,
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
            };
          }

          const template = pickAiTemplate(seat);
          return {
            seat,
            id: `ai_seat_${seat}`,
            name: template.name,
            avatarId: template.avatarId,
            isAI: true,
            aiDifficulty: room.config.aiDifficulty || 'normal',
            aiPersonality: template.personality,
            character: { ...template.character },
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
          };
        });

        room.engine = new Dan32Engine(room.config, slots, room.roomCode);
        startReconnectTicker(room);
        broadcastLobby(room);
        broadcastGameSnapshots(room);
        scheduleServerPhaseProgress(room);
        scheduleDoorAskTimer(room);
        return;
      }

      if (type === 'lobby:chat') {
        const text = sanitizeChatText(msg.text, 240);
        if (!text) return;
        pushAndBroadcastChat(room, 'lobby:chat', {
          id: crypto.randomUUID(),
          seat: member.seat,
          senderName: member.name,
          text,
          timestamp: Date.now(),
        });
        return;
      }

      if (type === 'lobby:leave') {
        if (!room.engine) {
          room.members.delete(session.seat);
          if (room.hostId === member.playerId) {
            const nextHost = Array.from(room.members.values())[0];
            if (nextHost) room.hostId = nextHost.playerId;
          }
          broadcastLobby(room);
          cleanupRoomIfEmpty(room);
        } else {
          // Voluntary leave mid-game: character stands up and walks out; AI safely handles remaining tricks
          const p = room.engine.players.find((pl) => pl.seat === session.seat);
          if (p) {
            p.voluntarilyLeft = true;
            p.connected = false;
            p.aiTakeover = true;
          }
          member.connected = false;
          broadcastGameSnapshots(room);
          scheduleServerPhaseProgress(room);
        }
        return;
      }

      // Active game authoritative actions
      const engine = room.engine;
      if (!engine) return;

      if (type === 'game:dealer_pick') {
        const slotIndex = Number(msg.slotIndex);
        const res = engine.pickDealerDrawCard(session.seat, slotIndex);
        if (res.ok) {
          broadcastGameSnapshots(room);
          scheduleServerPhaseProgress(room);
        }
        return;
      }

      if (type === 'game:complete_shuffle') {
        if (engine.phase === 'shuffling' && session.seat === engine.dealerSeat) {
          engine.advanceToCutting();
          broadcastGameSnapshots(room);
          scheduleServerPhaseProgress(room);
        }
        return;
      }

      if (type === 'game:cut_deck') {
        if (session.seat !== nextSeatRight(engine.dealerSeat)) return;
        const rawCut = typeof msg.cutIndex === 'number' ? Math.round(msg.cutIndex) : undefined;
        const ok = engine.performCut(session.seat, rawCut);
        if (ok) {
          broadcastGameSnapshots(room);
          scheduleServerPhaseProgress(room);
        }
        return;
      }

      if (type === 'game:no_high_card_decision') {
        const cancelRound = Boolean(msg.cancelRound);
        const res = engine.decideNoHighCard(session.seat, cancelRound);
        if (res.ok) {
          broadcastGameSnapshots(room);
          scheduleServerPhaseProgress(room);
        }
        return;
      }

      if (type === 'game:submit_bid') {
        const bid = Number(msg.bid);
        const res = engine.submitBid(session.seat, bid);
        if (res.ok) {
          broadcastGameSnapshots(room);
          scheduleServerPhaseProgress(room);
        }
        return;
      }

      if (type === 'game:play_card') {
        const card = Number(msg.card);
        const res = engine.playCard(session.seat, card);
        if (res.ok) {
          broadcastGameSnapshots(room);
          scheduleServerPhaseProgress(room);
        }
        return;
      }

      if (type === 'game:next_round') {
        if (engine.phase === 'round_end') {
          engine.startNextRound();
          broadcastGameSnapshots(room);
          scheduleServerPhaseProgress(room);
        }
        return;
      }

      if (type === 'game:order_tea_snacks') {
        const items = msg.items as Partial<Record<TeaSnackItemId, number>>;
        engine.orderTeaSnacks(session.seat, items || {});
        if (room.doorAskTimer) {
          clearTimeout(room.doorAskTimer);
          room.doorAskTimer = null;
        }
        broadcastGameSnapshots(room);
        scheduleOnlineAiTeaConsumption(room);
        return;
      }

      if (type === 'game:door_ask_respond') {
        const accept = Boolean(msg.accept);
        const items = msg.items as Partial<Record<TeaSnackItemId, number>> | undefined;
        const res = engine.respondToDoorAsk(session.seat, accept, items);
        if (res.ok) {
          broadcastGameSnapshots(room);
          scheduleDoorAskTimer(room);
          if (res.accepted) {
            scheduleOnlineAiTeaConsumption(room);
          }
        }
        return;
      }

      if (type === 'game:consume_tea_snack') {
        const item = msg.item as TeaSnackItemId;
        if (engine.consumeTeaSnack(session.seat, item)) {
          broadcastGameSnapshots(room);
        }
        return;
      }

      if (type === 'game:clear_tea_tray') {
        clearOnlineTeaAiTimers(room);
        if (engine.clearTeaTray()) {
          broadcastGameSnapshots(room);
          scheduleDoorAskTimer(room);
        }
        return;
      }

      if (type === 'game:chat') {
        const text = sanitizeChatText(msg.text, 240);
        if (!text) return;
        pushAndBroadcastChat(room, 'game:chat', {
          id: crypto.randomUUID(),
          seat: member.seat,
          senderName: member.name,
          text,
          timestamp: Date.now(),
          isVoiceTranscript: Boolean(msg.isVoiceTranscript),
        });
        return;
      }

      if (type === 'game:reaction') {
        const raw = String(msg.reaction || '');
        const allowed: ReactionExpression[] = ['happy', 'smile', 'angry', 'crying'];
        if (allowed.includes(raw as ReactionExpression)) {
          engine.setPlayerReaction(session.seat, raw as ReactionExpression);
          broadcastGameSnapshots(room);
        }
        return;
      }

      if (type === 'voice:activity') {
        const p = engine.players.find((pl) => pl.seat === session.seat);
        if (p) {
          p.speaking = Boolean(msg.speaking);
          p.voiceLevel = Math.max(0, Math.min(1, Number(msg.level || 0)));
          for (const other of room.members.values()) {
            if (other.connected && other.ws) {
              sendJson(other.ws, {
                type: 'voice:state',
                seat: session.seat,
                speaking: p.speaking,
                voiceLevel: p.voiceLevel,
              });
            }
          }
        }
        return;
      }

      // WebRTC Peer Signaling Relay
      if (type === 'rtc:signal') {
        const targetSeat = Number(msg.targetSeat) as SeatIndex;
        const target = room.members.get(targetSeat);
        if (target && target.connected && target.ws) {
          sendJson(target.ws, {
            type: 'rtc:signal',
            fromSeat: session.seat,
            signal: msg.signal,
          });
        }
      }
    });

    ws.on('close', () => {
      const session = socketToSession.get(ws);
      if (!session) return;
      const room = rooms.get(session.roomCode);
      if (!room) return;
      const member = room.members.get(session.seat);
      if (!member) return;

      member.connected = false;
      member.ws = null;
      member.disconnectedAt = Date.now();

      if (room.engine) {
        const p = room.engine.players.find((pl) => pl.seat === session.seat);
        if (p && !p.voluntarilyLeft) {
          p.connected = false;
          p.disconnectedAt = Date.now();
          room.engine.reconnectSecondsLeft[p.seat] = 60;
        }
        broadcastGameSnapshots(room);
        cleanupRoomIfEmpty(room);
      } else {
        broadcastLobby(room);
        cleanupRoomIfEmpty(room);
      }
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await import('vite');
    const viteServer = await vite.createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(viteServer.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`DAN 32 server running on http://0.0.0.0:${PORT}`);
  });
}

bootstrap();
