# DAN 32 (দান ৩২) — 3D Social Card Game

**“শুধু কার্ড নয়, এক টুকরো বৈঠক।”**

DAN 32 is a playable 3D four-player Bangladeshi social card game built with **React, TypeScript, Three.js, Tailwind CSS, Express, WebSockets (`ws`), and WebRTC**. Players sit together on a woven *shitalpati* floor mat inside customizable Bangladeshi indoor environments, play 32 numbered cards (1–32), share tea and snacks served by a walking household servant, and optionally use live voice chat in private 4-player rooms.

---

## Scope & Platform Transparency

- **What this implementation is**: A complete, playable **Web-based 3D edition** built with Three.js (WebGL2), React, TypeScript, and an authoritative Node.js/Express + WebSocket server (`server.ts`).
- **Unity / Native Mobile note**: Because Google AI Studio Build runs a web/Node.js workspace rather than the Unity Editor or Android NDK, native Unity C# project binaries are not generated here. The game logic in `src/engine/` (`deck.ts`, `rules.ts`, `ai.ts`, `gameController.ts`) is strictly decoupled from React and Three.js so it can be ported cleanly to C# or wrapped for mobile packaging.
- **Voice Chat & Lip Sync**: Online voice chat uses browser WebRTC peer-to-peer audio (`navigator.mediaDevices.getUserMedia`) plus real-time Web Audio `AnalyserNode` Voice Activity Detection (VAD) to drive jaw movement and speaking indicators when a player speaks. It does not fake full phoneme viseme tracking, and AI opponents never pretend to use microphones.

---

## Implemented Features

1. **Core DAN 32 Rules (`src/engine/`)**:
   - Exact 32-card numbered deck (1 weakest to 32 strongest), no suits, no trump, 8 cards per player.
   - Initial dealer selection with mystery card draw and tie-breaker repeats only among tied players.
   - Shuffling, right-hand neighbor cutting (lower portion placed on upper), one-by-one dealing from dealer's right, and round-end dealer rotation to the right.
   - Sequential bidding (1–8, locked on confirmation). Totals >= 7 (including 9+) are valid; totals < 7 cancel the round with a pre-game toggle determining whether canceled bids affect scores.
   - Private **No Card Above 20** (`<= 20`) self-cancellation rule: visible only to the eligible player without revealing any cue to opponents.
   - 8 tricks per round, +/- bid scoring, configurable target score (30–100), and unique-first-place tie continuation rule.
2. **Strategic AI (`src/engine/ai.ts`)**:
   - Easy, Normal, Hard, and Expert difficulties with 5 personalities (`calm`, `friendly`, `thoughtful`, `confident`, `expressive`). Tracks seen cards, unseen higher cards, and bid progress without peeking at hidden hands.
3. **Immersive 3D Baithak Scene (`src/scene3d/`)**:
   - First-person seated perspective with independent touch-drag camera, mobile gyroscope (`DeviceOrientationEvent`), sensitivity presets, and camera reset.
   - 7 Bangladeshi environments: Simple Rural House, Traditional Village House, Bamboo Room, Modern Living Room, Luxury Living Room, Daytime Veranda, and Nighttime Lantern Room.
   - 6 procedural card themes (`classic_white`, `black_gold`, `modern_blue`, `vintage`, `emerald_green`, `colorful`).
   - Composite multi-part 3D Bangladeshi adult characters with customizable clothing (Panjabi, Lungi & Kurta, Shirt & Pajama, T-shirt, Salwar Kameez, Saree), hair, facial hair, skin tone, and build.
4. **Tea & Snack Interaction System (`src/scene3d/teaSnacks3d.ts`, `src/components/TeaSnackDrawer.tsx`)**:
   - Order Tea, Biscuits, Singara, Nimki, Piyaju, Beguni, and Sweets.
   - Summons a walking 3D servant through the room door carrying a brass tray, places it beside the mat, and leaves.
   - Steaming hot teacups and interactive first-person hand animation for sipping tea and eating snacks without interrupting card play.
5. **Private Online Multiplayer (`server.ts`, `src/multiplayer/`)**:
   - 6-character private room codes + shareable `?room=CODE` invite links.
   - 4 real-player seats (AI never auto-fills lobby seats).
   - Server-controlled deck, shuffle, cut, deal, bidding, tricks, and scoring (private hands never leaked to other clients).
   - 60-second disconnection seat reservation -> temporary AI takeover -> seamless control restoration on reconnect, plus distinct voluntary exit walk-out animation.
6. **Procedural Audio, Music Player, Bilingual UI & Persistence**:
   - Web Audio API procedural sound effects, room-specific ambience, built-in ambient music player + custom local audio upload, and ambient ducking.
   - Full **Bengali (`বাংলা`)** and **English** language switching.
   - Local persistence for Profile, Settings, Statistics, Match History, Achievements, and Daily Challenge.

---

## Setup, Development & Build

### Prerequisites
- Node.js 20+ (verified on Node v22.23.5)

### Install & Run
```bash
npm install
npm run dev
```
The full-stack Express + Vite + WebSocket server runs on `http://localhost:3000`.

### Production Build & Start
```bash
npm run build
NODE_ENV=production npm start
```

### Type Check
```bash
npm run lint
```

---

## Known Limitations
- **Multiplayer Persistence**: Active online rooms are stored in server memory; restarting the Node process clears active rooms.
- **WebRTC NAT Traversal**: Online voice chat uses a public Google STUN server (`stun:stun.l.google.com:19302`); strict symmetric corporate/mobile NATs without a TURN server may block direct peer audio while game state over WebSockets continues normally.
- **Persistent User Accounts**: Player profiles, stats, and match history are persisted in browser `localStorage` rather than a remote database in this edition.
