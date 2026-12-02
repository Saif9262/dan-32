import * as THREE from 'three';
import type {
  AnimationLevel,
  CardThemeId,
  GameStateSnapshot,
  SeatIndex,
} from '../types/game.ts';
import type {
  FirstPersonArmRig,
  FirstPersonCardHandsRig,
  SeatedCharacterRig,
} from './characters.ts';
import type {
  FirstPersonCardPlayPose,
  FirstPersonConsumeState,
  FirstPersonUnifiedHandsRig,
} from './firstPersonHands3d.ts';
import type { ProceduralTextureBank } from './textures.ts';

interface AnimatedCard {
  mesh: THREE.Mesh;
  targetPos: THREE.Vector3;
  targetRot: THREE.Euler;
  targetScale: number;
  tag: string;
  slotIndex?: number;
  cardNumber?: number;
  fanTheta?: number;
}

interface CardPlayFlight {
  seat: SeatIndex;
  cardNumber: number;
  mesh: THREE.Mesh;
  startPos: THREE.Vector3;
  startRot: THREE.Euler;
  endPos: THREE.Vector3;
  endRot: THREE.Euler;
  elapsed: number;
  pickupDur: number;
  placeDur: number;
  releaseDur: number;
  triggeredPlace: boolean;
}

const TABLE_TOP_Y = 0.73;

const SEAT_DEAL_TARGETS: Record<SeatIndex, THREE.Vector3> = {
  0: new THREE.Vector3(0, 1.12, 0.92),
  1: new THREE.Vector3(0.56, TABLE_TOP_Y + 0.04, 0),
  2: new THREE.Vector3(0, TABLE_TOP_Y + 0.04, -0.56),
  3: new THREE.Vector3(-0.56, TABLE_TOP_Y + 0.04, 0),
};

const SEAT_HAND_ORIGIN: Record<SeatIndex, THREE.Vector3> = {
  0: new THREE.Vector3(0, 1.18, 0.94),
  1: new THREE.Vector3(0.9, TABLE_TOP_Y + 0.1, 0),
  2: new THREE.Vector3(0, TABLE_TOP_Y + 0.1, -0.9),
  3: new THREE.Vector3(-0.9, TABLE_TOP_Y + 0.1, 0),
};

const SEAT_CENTER_PLAY: Record<SeatIndex, { pos: THREE.Vector3; rotY: number }> = {
  0: { pos: new THREE.Vector3(0, TABLE_TOP_Y + 0.004, 0.18), rotY: 0 },
  1: { pos: new THREE.Vector3(0.19, TABLE_TOP_Y + 0.005, 0), rotY: -Math.PI / 2 },
  2: { pos: new THREE.Vector3(0, TABLE_TOP_Y + 0.006, -0.18), rotY: Math.PI },
  3: { pos: new THREE.Vector3(-0.19, TABLE_TOP_Y + 0.007, 0), rotY: Math.PI / 2 },
};

const SEAT_DECK_POS: Record<SeatIndex, THREE.Vector3> = {
  0: new THREE.Vector3(0, TABLE_TOP_Y + 0.005, 0.44),
  1: new THREE.Vector3(0.44, TABLE_TOP_Y + 0.005, 0),
  2: new THREE.Vector3(0, TABLE_TOP_Y + 0.005, -0.44),
  3: new THREE.Vector3(-0.44, TABLE_TOP_Y + 0.005, 0),
};

const SEAT_WON_BUNDLE_POS: Record<SeatIndex, { pos: THREE.Vector3; rotY: number }> = {
  0: { pos: new THREE.Vector3(0.22, TABLE_TOP_Y + 0.004, 0.44), rotY: 0.12 },
  1: { pos: new THREE.Vector3(0.56, TABLE_TOP_Y + 0.004, 0.16), rotY: -Math.PI / 2 + 0.1 },
  2: { pos: new THREE.Vector3(-0.22, TABLE_TOP_Y + 0.004, -0.56), rotY: Math.PI + 0.08 },
  3: { pos: new THREE.Vector3(-0.56, TABLE_TOP_Y + 0.004, -0.14), rotY: Math.PI / 2 - 0.1 },
};

const _tmpVecA = new THREE.Vector3();
const _tmpVecB = new THREE.Vector3();
const _tmpQuatA = new THREE.Quaternion();
const _tmpQuatB = new THREE.Quaternion();
const _tmpEuler = new THREE.Euler();

function toVisualSeat(seat: SeatIndex, mySeat: SeatIndex): SeatIndex {
  return (((seat - mySeat + 4) % 4) as SeatIndex);
}

export class Cards3DManager {
  private group = new THREE.Group();
  private cardGeo: THREE.BoxGeometry;
  private edgeMat: THREE.MeshStandardMaterial;
  private wonHitboxGeo: THREE.BoxGeometry;
  private wonHitboxMat: THREE.MeshBasicMaterial;
  private wonHitboxMeshes: THREE.Mesh[] = [];
  private textures: ProceduralTextureBank;
  private themeId: CardThemeId = 'classic_white';
  private cards: AnimatedCard[] = [];
  private selectedHandCard: number | null = null;
  private hoveredCardMesh: THREE.Mesh | null = null;
  private phaseTime = 0;
  private totalTime = 0;
  private lastPhaseKey = '';

  // Linked character rigs for physical hand-to-card sync
  private characters: Partial<Record<SeatIndex, SeatedCharacterRig>> = {};
  private fpArmRig: FirstPersonArmRig | null = null;
  private fpCardHandsRig: FirstPersonCardHandsRig | null = null;
  private unifiedHandsRig: FirstPersonUnifiedHandsRig | null = null;
  private fpBusyUntil = 0;
  private fpConsumeBusy = false;
  private fpConsumeState: FirstPersonConsumeState | null = null;
  private currentHandCardSizeScale = 0.54;
  private readonly fpPlayPose: FirstPersonCardPlayPose = {
    active: false,
    stage: 'pickup',
    progress: 0,
    cardPos: new THREE.Vector3(),
    cardRot: new THREE.Euler(),
  };
  private draggedCard: { cardNumber: number; progress: number; offsetX: number } | null = null;

  // Physical card flight state
  private activeFlights: CardPlayFlight[] = [];
  private knownTrickCardIds = new Set<string>();
  private lastHandCardPositions = new Map<number, { pos: THREE.Vector3; rot: THREE.Euler }>();
  private lastAnimPhase = '';
  private lastCutDone = false;
  private lastTrickWinnerTriggered: string = '';

  // Interactive 2-step deck cutting state (for Seat 0)
  private cutSplitIndex = 16;
  private cutStage: 'choosing' | 'dragging_upper' | 'upper_aside' | 'dragging_lower' = 'choosing';
  private cutAsideSign: 1 | -1 = -1;
  private cutDragOffset = new THREE.Vector3();
  private cutLowerProgress = 0;

  // Interactive local dealer shuffle & animated cut-swap state
  private localShuffleActive = false;
  private localShuffleTime = 0;
  private localShuffleCallback: (() => void) | null = null;
  private cutSwapActive = false;
  private cutSwapTime = 0;
  private cutSwapCallback: (() => void) | null = null;

  constructor(scene: THREE.Scene, textures: ProceduralTextureBank, themeId: CardThemeId) {
    this.textures = textures;
    this.themeId = themeId;
    // Card base size: 11.5cm x 16.5cm x 2.2mm
    this.cardGeo = new THREE.BoxGeometry(0.115, 0.0022, 0.165);
    this.edgeMat = new THREE.MeshStandardMaterial({ color: 0xebe4d3, roughness: 0.65 });
    this.wonHitboxGeo = new THREE.BoxGeometry(0.18, 0.06, 0.22);
    this.wonHitboxMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    scene.add(this.group);
  }

  public setCharacterRigs(
    characters: Partial<Record<SeatIndex, SeatedCharacterRig>>,
    fpArmRig: FirstPersonArmRig | null,
    fpCardHandsRig: FirstPersonCardHandsRig | null = null,
    unifiedHandsRig: FirstPersonUnifiedHandsRig | null = null,
  ): void {
    this.characters = characters;
    this.fpArmRig = fpArmRig;
    this.fpCardHandsRig = fpCardHandsRig;
    this.unifiedHandsRig = unifiedHandsRig;
  }

  public setFpConsumeBusy(busy: boolean): void {
    this.fpConsumeBusy = busy;
  }

  public setFpConsumeState(state: FirstPersonConsumeState | null): void {
    this.fpConsumeState = state;
  }

  public setTheme(themeId: CardThemeId): void {
    if (this.themeId === themeId) return;
    this.themeId = themeId;
    this.lastPhaseKey = '';
  }

  public setSelectedHandCard(card: number | null): void {
    this.selectedHandCard = card;
  }

  public setHoveredMesh(mesh: THREE.Mesh | null): void {
    this.hoveredCardMesh = mesh;
  }

  public setDraggedCard(cardNumber: number | null, progress = 0, offsetX = 0): void {
    if (cardNumber === null) {
      this.draggedCard = null;
    } else {
      this.draggedCard = {
        cardNumber,
        progress: THREE.MathUtils.clamp(progress, 0, 1.05),
        offsetX,
      };
    }
  }

  public getCutStage(): 'choosing' | 'dragging_upper' | 'upper_aside' | 'dragging_lower' {
    return this.cutStage;
  }

  public getCutSplitIndex(): number {
    return this.cutSplitIndex;
  }

  public adjustCutSplitIndex(deltaSlots: number): void {
    this.cutSplitIndex = THREE.MathUtils.clamp(this.cutSplitIndex + deltaSlots, 4, 28);
  }

  public setCutSplitIndex(slot: number): void {
    this.cutSplitIndex = THREE.MathUtils.clamp(Math.round(slot), 4, 28);
  }

  public isLocalShuffleActive(): boolean {
    return this.localShuffleActive;
  }

  public isCutSwapActive(): boolean {
    return this.cutSwapActive;
  }

  public startLocalDealerShuffle(onComplete: () => void): boolean {
    if (this.localShuffleActive) return false;
    this.localShuffleActive = true;
    this.localShuffleTime = 0;
    this.localShuffleCallback = onComplete;
    return true;
  }

  public startAnimatedCutSwap(cutIndex: number | undefined, onComplete: () => void): boolean {
    if (this.cutSwapActive) return false;
    if (typeof cutIndex === 'number') {
      this.setCutSplitIndex(cutIndex);
    }
    this.cutStage = 'choosing';
    this.cutDragOffset.set(0, 0, 0);
    this.cutLowerProgress = 0;
    this.cutSwapActive = true;
    this.cutSwapTime = 0;
    this.cutSwapCallback = onComplete;
    return true;
  }

  public beginCutDrag(): 'upper' | 'lower' {
    if (this.cutStage === 'choosing') {
      this.cutStage = 'dragging_upper';
      this.cutDragOffset.set(0, 0.035, 0);
      return 'upper';
    }
    this.cutStage = 'dragging_lower';
    this.cutLowerProgress = 0;
    this.cutDragOffset.set(0, 0.035, 0);
    return 'lower';
  }

  public updateCutDrag(dxPx: number, dyPx: number): void {
    if (this.cutStage === 'dragging_upper') {
      const worldX = THREE.MathUtils.clamp(dxPx / 420, -0.34, 0.34);
      const worldY = THREE.MathUtils.clamp(0.03 + Math.abs(worldX) * 0.14, 0.02, 0.08);
      if (Math.abs(worldX) > 0.03) {
        this.cutAsideSign = worldX >= 0 ? 1 : -1;
      }
      this.cutDragOffset.set(worldX, worldY, THREE.MathUtils.clamp(-dyPx / 700, -0.08, 0.08));
    } else if (this.cutStage === 'dragging_lower') {
      const liftUp = THREE.MathUtils.clamp(-dyPx / 120, 0, 1);
      const sideProgress = THREE.MathUtils.clamp((dxPx * this.cutAsideSign) / 140, 0, 1);
      this.cutLowerProgress = THREE.MathUtils.clamp(Math.max(liftUp, sideProgress), 0, 1.05);
    }
  }

  public finishCutDrag(): { completed: boolean; stage: 'choosing' | 'upper_aside'; cutIndex: number } {
    if (this.cutStage === 'dragging_upper') {
      if (Math.abs(this.cutDragOffset.x) >= 0.08) {
        this.cutStage = 'upper_aside';
        this.cutDragOffset.set(0, 0, 0);
        return { completed: false, stage: 'upper_aside', cutIndex: this.cutSplitIndex };
      }
      this.cutStage = 'choosing';
      this.cutDragOffset.set(0, 0, 0);
      return { completed: false, stage: 'choosing', cutIndex: this.cutSplitIndex };
    }
    if (this.cutStage === 'dragging_lower') {
      if (this.cutLowerProgress >= 0.35) {
        const idx = this.cutSplitIndex;
        this.cutStage = 'choosing';
        this.cutLowerProgress = 0;
        this.cutDragOffset.set(0, 0, 0);
        return { completed: true, stage: 'choosing', cutIndex: idx };
      }
      this.cutStage = 'upper_aside';
      this.cutLowerProgress = 0;
      this.cutDragOffset.set(0, 0, 0);
      return { completed: false, stage: 'upper_aside', cutIndex: this.cutSplitIndex };
    }
    return {
      completed: false,
      stage: this.cutStage === 'upper_aside' ? 'upper_aside' : 'choosing',
      cutIndex: this.cutSplitIndex,
    };
  }

  public getInteractables(): THREE.Object3D[] {
    return [
      ...this.cards
        .filter(
          (c) =>
            c.tag === 'dealer_pick' ||
            c.tag === 'cut_deck' ||
            c.tag === 'hand_card' ||
            c.tag === 'won_bundle',
        )
        .map((c) => c.mesh),
      ...this.wonHitboxMeshes,
    ];
  }

  public getActivePlayFlightsCount(): number {
    return this.activeFlights.length;
  }

  private createCardMesh(cardNumber: number | null, faceUp: boolean): THREE.Mesh {
    const backMat = new THREE.MeshStandardMaterial({
      map: this.textures.getCardBackTexture(this.themeId),
      roughness: 0.45,
      metalness: 0.05,
    });
    const frontMat =
      cardNumber !== null
        ? new THREE.MeshStandardMaterial({
            map: this.textures.getCardFrontTexture(cardNumber, this.themeId),
            roughness: 0.42,
            metalness: 0.04,
          })
        : backMat;

    const topMat = faceUp ? frontMat : backMat;
    const bottomMat = faceUp ? backMat : frontMat;
    const mesh = new THREE.Mesh(this.cardGeo, [
      this.edgeMat,
      this.edgeMat,
      topMat,
      bottomMat,
      this.edgeMat,
      this.edgeMat,
    ]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.layers.enable(1);
    return mesh;
  }

  private disposeCardMesh(mesh: THREE.Mesh): void {
    this.group.remove(mesh);
    if (Array.isArray(mesh.material)) {
      mesh.material.forEach((m) => {
        if (m !== this.edgeMat) m.dispose();
      });
    }
  }

  private clearCards(): void {
    for (const c of this.cards) {
      if (c.tag === 'hand_card' && c.cardNumber !== undefined) {
        this.lastHandCardPositions.set(c.cardNumber, {
          pos: c.mesh.position.clone(),
          rot: c.mesh.rotation.clone(),
        });
      }
      this.disposeCardMesh(c.mesh);
    }
    this.cards = [];
    for (const hb of this.wonHitboxMeshes) {
      this.group.remove(hb);
    }
    this.wonHitboxMeshes = [];
  }

  private clearFlights(): void {
    for (const f of this.activeFlights) {
      this.disposeCardMesh(f.mesh);
    }
    this.activeFlights = [];
  }

  public syncState(snapshot: GameStateSnapshot, cardSize: 'compact' | 'normal' | 'large'): void {
    const wonKey = ([0, 1, 2, 3] as SeatIndex[])
      .map((s) => `${s}:${snapshot.wonTricksBySeat?.[s]?.length ?? 0}`)
      .join(',');
    const key = [
      snapshot.phase,
      snapshot.roundNumber,
      snapshot.dealerSeat,
      snapshot.turnSeat,
      snapshot.trickNumber,
      snapshot.myHand.join(','),
      snapshot.currentTrick.map((t) => `${t.seat}:${t.card}`).join(','),
      snapshot.dealerDrawCards.map((d) => `${d.seat}:${d.card}`).join(','),
      snapshot.dealerDrawDeckSlots.join(','),
      snapshot.lastTrickWinner,
      snapshot.cutDone,
      wonKey,
      cardSize,
      this.themeId,
    ].join('|');

    if (key === this.lastPhaseKey) return;
    const prevPhase = this.lastPhaseKey.split('|')[0];
    if (snapshot.phase !== 'shuffling') {
      this.localShuffleActive = false;
      this.localShuffleTime = 0;
      this.localShuffleCallback = null;
    }
    if (snapshot.phase !== 'cutting') {
      this.cutSwapActive = false;
      this.cutSwapTime = 0;
      this.cutSwapCallback = null;
    }
    this.lastPhaseKey = key;
    if (prevPhase !== snapshot.phase) {
      this.phaseTime = 0;
      if (snapshot.phase === 'cutting' || prevPhase === 'cutting') {
        this.cutStage = 'choosing';
        this.cutSplitIndex = 16;
        this.cutAsideSign = -1;
        this.cutDragOffset.set(0, 0, 0);
        this.cutLowerProgress = 0;
      }
    }

    // Trigger character skeletal states for table phases
    if (snapshot.phase !== this.lastAnimPhase) {
      this.lastAnimPhase = snapshot.phase;
      const vDealer = toVisualSeat(snapshot.dealerSeat, snapshot.mySeat);
      const dealerRig = this.characters[vDealer];

      if (snapshot.phase === 'shuffling' && dealerRig && snapshot.dealerSeat !== snapshot.mySeat) {
        dealerRig.setAnimState('card_shuffling', 0.25);
      } else if (snapshot.phase === 'cutting') {
        const cutterSeat = ((snapshot.dealerSeat + 1) % 4) as SeatIndex;
        const vCutter = toVisualSeat(cutterSeat, snapshot.mySeat);
        const cutterRig = this.characters[vCutter];
        if (dealerRig && snapshot.dealerSeat !== snapshot.mySeat) {
          dealerRig.setAnimState('looking_at_player', 0.3);
        }
        if (cutterRig && cutterSeat !== snapshot.mySeat) {
          cutterRig.setAnimState('card_cutting', 0.22, {
            loopOnce: true,
            returnTo: 'armrest_idle',
          });
        }
      } else if (snapshot.phase === 'dealing' && dealerRig && snapshot.dealerSeat !== snapshot.mySeat) {
        dealerRig.setAnimState('card_dealing', 0.2);
      } else if (snapshot.phase === 'bidding') {
        ([1, 2, 3] as SeatIndex[]).forEach((s) => {
          this.characters[s]?.setAnimState('looking_at_cards', 0.35);
        });
      }
    }

    if (snapshot.phase === 'playing' && snapshot.currentTrick.length === 0) {
      this.knownTrickCardIds.clear();
      this.clearFlights();
    }

    // Trigger trick collection animation for winner
    const winnerKey = `${snapshot.roundNumber}-${snapshot.trickNumber}-${snapshot.lastTrickWinner}`;
    if (
      snapshot.phase === 'trick_end' &&
      snapshot.lastTrickWinner !== null &&
      this.lastTrickWinnerTriggered !== winnerKey
    ) {
      this.lastTrickWinnerTriggered = winnerKey;
      const vWin = toVisualSeat(snapshot.lastTrickWinner, snapshot.mySeat);
      const winRig = this.characters[vWin];
      if (winRig && snapshot.lastTrickWinner !== snapshot.mySeat) {
        winRig.setAnimState('card_collecting', 0.24, {
          loopOnce: true,
          returnTo: 'smiling',
        });
      }
    }

    this.clearCards();

    // 1. Dealer Draw Phase
    if (snapshot.phase === 'dealer_draw') {
      this.clearFlights();
      snapshot.dealerDrawDeckSlots.forEach((slotIdx, i) => {
        const mesh = this.createCardMesh(null, false);
        const total = snapshot.dealerDrawDeckSlots.length;
        const offset = (i - (total - 1) / 2) * 0.055;
        mesh.position.set(offset, TABLE_TOP_Y + 0.004 + i * 0.001, Math.abs(offset) * 0.12);
        mesh.rotation.set(0, -offset * 0.65, 0);
        mesh.scale.setScalar(0.85);
        mesh.userData = { action: 'dealer_pick', slotIndex: slotIdx };
        this.group.add(mesh);
        this.cards.push({
          mesh,
          targetPos: mesh.position.clone(),
          targetRot: mesh.rotation.clone(),
          targetScale: 0.85,
          tag: 'dealer_pick',
          slotIndex: slotIdx,
        });
      });

      for (const entry of snapshot.dealerDrawCards) {
        if (entry.card === null) continue;
        const revealed = entry.card > 0;
        const mesh = this.createCardMesh(revealed ? entry.card : null, revealed);
        const p = SEAT_CENTER_PLAY[toVisualSeat(entry.seat, snapshot.mySeat)];
        mesh.position.set(p.pos.x * 1.4, p.pos.y + 0.004, p.pos.z * 1.4);
        mesh.rotation.set(0, p.rotY, 0);
        mesh.scale.setScalar(0.9);
        this.group.add(mesh);
        this.cards.push({
          mesh,
          targetPos: mesh.position.clone(),
          targetRot: mesh.rotation.clone(),
          targetScale: 0.9,
          tag: 'dealer_revealed',
          cardNumber: entry.card,
        });
      }
      return;
    }

    // 2. Shuffling / Cutting / Dealing Deck Visuals
    if (
      snapshot.phase === 'shuffling' ||
      snapshot.phase === 'cutting' ||
      snapshot.phase === 'dealing'
    ) {
      this.clearFlights();
      const deckSeat =
        snapshot.phase === 'cutting'
          ? (((snapshot.dealerSeat + 1) % 4) as SeatIndex)
          : snapshot.dealerSeat;
      const base = SEAT_DECK_POS[toVisualSeat(deckSeat, snapshot.mySeat)];
      const count = snapshot.phase === 'cutting' || snapshot.phase === 'shuffling' ? 32 : 16;
      const stepY = snapshot.phase === 'cutting' || snapshot.phase === 'shuffling' ? 0.0018 : 0.0028;
      const canLocalCut =
        snapshot.phase === 'cutting' && snapshot.turnSeat === snapshot.mySeat;
      for (let i = 0; i < count; i++) {
        const mesh = this.createCardMesh(null, false);
        mesh.position.set(base.x, base.y + i * stepY, base.z);
        mesh.scale.setScalar(0.85);
        mesh.userData = {
          action: canLocalCut ? 'cut_deck' : 'none',
          slotIndex: i,
        };
        this.group.add(mesh);
        this.cards.push({
          mesh,
          targetPos: mesh.position.clone(),
          targetRot: new THREE.Euler(0, 0, 0),
          targetScale: 0.85,
          tag: canLocalCut ? 'cut_deck' : 'deck_stack',
          slotIndex: i,
        });
      }
      return;
    }

    // 3. Center Trick Cards (playing / trick_end) with Physical Pickup -> Placement Flights
    if (snapshot.phase === 'playing' || snapshot.phase === 'trick_end') {
      const trickList =
        snapshot.phase === 'trick_end' && snapshot.currentTrick.length === 0
          ? snapshot.lastTrickCards
          : snapshot.currentTrick;

      for (const entry of trickList) {
        const cardKey = `${snapshot.roundNumber}-${snapshot.trickNumber}-${entry.seat}-${entry.card}`;
        const vSeat = toVisualSeat(entry.seat, snapshot.mySeat);
        const dest = SEAT_CENTER_PLAY[vSeat];
        const finalPos = dest.pos.clone();
        if (snapshot.phase === 'trick_end' && snapshot.lastTrickWinner === entry.seat) {
          finalPos.y += 0.012;
        }
        const finalRot = new THREE.Euler(0, dest.rotY, 0);

        const isAlreadyFlying = this.activeFlights.some(
          (f) => f.seat === entry.seat && f.cardNumber === entry.card,
        );

        if (!this.knownTrickCardIds.has(cardKey) && snapshot.phase === 'playing') {
          this.knownTrickCardIds.add(cardKey);

          // Spawn smooth physical hand-to-mat flight instead of teleporting!
          const flightMesh = this.createCardMesh(entry.card, true);
          let startPos = SEAT_HAND_ORIGIN[vSeat].clone();
          let startRot = new THREE.Euler(0.35, dest.rotY, 0);

          if (entry.seat === snapshot.mySeat) {
            const cached = this.lastHandCardPositions.get(entry.card);
            if (cached) {
              startPos = cached.pos.clone();
              startRot = cached.rot.clone();
            }
          }

          flightMesh.position.copy(startPos);
          flightMesh.rotation.copy(startRot);
          flightMesh.scale.setScalar(0.85);
          this.group.add(flightMesh);

          const rig = this.characters[vSeat];
          if (rig && entry.seat !== snapshot.mySeat) {
            rig.setAnimState('card_pickup', 0.15, {
              loopOnce: true,
              returnTo: 'card_placement',
            });
          } else if (entry.seat === snapshot.mySeat && this.fpArmRig && !this.unifiedHandsRig) {
            this.fpBusyUntil = this.phaseTime + 0.85;
            this.fpArmRig.root.visible = true;
            this.fpArmRig.cupMesh.visible = false;
            this.fpArmRig.snackMesh.visible = false;
          }

          this.activeFlights.push({
            seat: entry.seat,
            cardNumber: entry.card,
            mesh: flightMesh,
            startPos,
            startRot,
            endPos: finalPos,
            endRot: finalRot,
            elapsed: 0,
            pickupDur: 0.22,
            placeDur: 0.4,
            releaseDur: 0.16,
            triggeredPlace: false,
          });
          continue;
        }

        if (isAlreadyFlying) {
          // Still flying; wait until flight finishes before placing static trick card
          continue;
        }

        const mesh = this.createCardMesh(entry.card, true);
        mesh.position.copy(finalPos);
        mesh.rotation.copy(finalRot);
        mesh.scale.setScalar(0.92);
        this.group.add(mesh);
        this.cards.push({
          mesh,
          targetPos: mesh.position.clone(),
          targetRot: mesh.rotation.clone(),
          targetScale: 0.92,
          tag: 'trick_card',
          cardNumber: entry.card,
          slotIndex: entry.seat,
        });
      }
    }

    // 3b. Face-Down Won Trick Bundles in front of each seat (hover to inspect won cards)
    if (
      snapshot.phase === 'playing' ||
      snapshot.phase === 'trick_end' ||
      snapshot.phase === 'round_end'
    ) {
      ([0, 1, 2, 3] as SeatIndex[]).forEach((seat) => {
        const tricks = snapshot.wonTricksBySeat?.[seat] ?? [];
        if (tricks.length === 0) return;
        const base = SEAT_WON_BUNDLE_POS[toVisualSeat(seat, snapshot.mySeat)];
        let stackIdx = 0;
        tricks.forEach((trickCards, trickIdx) => {
          const cardsInBundle = Math.max(1, trickCards.length);
          for (let ci = 0; ci < cardsInBundle; ci++) {
            const mesh = this.createCardMesh(null, false);
            const crossYaw = trickIdx % 2 === 0 ? 0.08 : -0.22;
            const jitterX = (ci - 1.5) * 0.0025;
            const jitterZ = (trickIdx % 2 === 0 ? 1 : -1) * 0.003;
            mesh.position.set(
              base.pos.x + jitterX,
              base.pos.y + stackIdx * 0.0024,
              base.pos.z + jitterZ,
            );
            mesh.rotation.set(0, base.rotY + crossYaw + ci * 0.025, 0);
            mesh.scale.setScalar(0.84);
            mesh.userData = { action: 'inspect_won_bundle', seat };
            this.group.add(mesh);
            this.cards.push({
              mesh,
              targetPos: mesh.position.clone(),
              targetRot: mesh.rotation.clone(),
              targetScale: 0.84,
              tag: 'won_bundle',
              slotIndex: seat,
            });
            stackIdx++;
          }
        });
        const hitbox = new THREE.Mesh(this.wonHitboxGeo, this.wonHitboxMat);
        hitbox.position.set(
          base.pos.x,
          base.pos.y + Math.min(0.03, stackIdx * 0.0012),
          base.pos.z,
        );
        hitbox.rotation.set(0, base.rotY, 0);
        hitbox.layers.enable(1);
        hitbox.userData = { action: 'inspect_won_bundle', seat };
        this.group.add(hitbox);
        this.wonHitboxMeshes.push(hitbox);
      });
    }

    // 4. Curved Overlapping Circular-Arc Hand Fan held in Seat 0's Two Hands
    // Overlapping left-to-right so each card's top-left corner number remains clearly visible
    const hand = snapshot.myHand;
    const sizeScale = cardSize === 'compact' ? 0.48 : cardSize === 'large' ? 0.62 : 0.54;
    this.currentHandCardSizeScale = sizeScale;
    const count = hand.length;
    const fanPitch = 0.96; // Steeply angled toward elevated camera (0, 1.66, 1.46)
    const sinP = Math.sin(fanPitch);
    const cosP = Math.cos(fanPitch);
    const arcRadius = 0.31 * (sizeScale / 0.54);
    const angleStep = count > 1 ? Math.min(0.088, 0.54 / (count - 1)) : 0;

    hand.forEach((cardNum, idx) => {
      const mesh = this.createCardMesh(cardNum, true);
      const spread = count > 1 ? idx - (count - 1) / 2 : 0;
      const theta = spread * angleStep;

      const localX = Math.sin(theta) * arcRadius;
      const localUp = (Math.cos(theta) - 1) * arcRadius;
      const localDepth = idx * 0.0024;

      const x = localX;
      const y = 1.18 + localUp * sinP + localDepth * cosP;
      const z = 0.94 - localUp * cosP + localDepth * sinP;
      const targetPos = new THREE.Vector3(x, y, z);

      // Rotate in card plane around +Y by -theta, then pitch toward camera around +X
      _tmpQuatA.setFromAxisAngle(_tmpVecA.set(1, 0, 0), fanPitch);
      _tmpQuatB.setFromAxisAngle(_tmpVecB.set(0, 1, 0), -theta);
      _tmpQuatA.multiply(_tmpQuatB);
      const targetRot = new THREE.Euler().setFromQuaternion(_tmpQuatA, 'XYZ');

      mesh.position.copy(targetPos);
      mesh.rotation.copy(targetRot);
      mesh.scale.setScalar(sizeScale);
      mesh.userData = { action: 'hand_card', cardNumber: cardNum };
      this.group.add(mesh);
      this.cards.push({
        mesh,
        targetPos,
        targetRot,
        targetScale: sizeScale,
        tag: 'hand_card',
        cardNumber: cardNum,
        fanTheta: theta,
      });
    });
  }

  public update(delta: number, snapshot: GameStateSnapshot, animLevel: AnimationLevel): void {
    this.phaseTime += delta;
    this.totalTime += delta;
    const animMult = animLevel === 'off' ? 0 : animLevel === 'reduced' ? 0.45 : 1.0;

    // Reset local first-person card play pose before inspecting flights & drag
    this.fpPlayPose.active = false;

    // 1. Update Physical Card Play Flights (Reach -> Grip -> Lift -> Move to Felt -> Release)
    const completedFlights: CardPlayFlight[] = [];
    for (const f of this.activeFlights) {
      f.elapsed += delta * (animLevel === 'off' ? 6 : 1);
      const totalDur = f.pickupDur + f.placeDur + f.releaseDur;

      const vSeat = toVisualSeat(f.seat, snapshot.mySeat);
      const rig = this.characters[vSeat];
      const hasGrip = Boolean(rig && f.seat !== snapshot.mySeat && animMult > 0);
      const isMe = f.seat === snapshot.mySeat;

      if (f.elapsed < f.pickupDur) {
        // Stage 1: Hand reaches card & pinches it
        const p = f.elapsed / f.pickupDur;
        const lift = THREE.MathUtils.smoothstep(p, 0, 1);
        f.mesh.position.copy(f.startPos);
        f.mesh.position.y += lift * 0.045;
        f.mesh.scale.setScalar(THREE.MathUtils.lerp(0.65, 0.9, lift));
        if (isMe) {
          this.fpPlayPose.active = true;
          this.fpPlayPose.stage = 'pickup';
          this.fpPlayPose.progress = lift;
          this.fpPlayPose.cardPos.copy(f.mesh.position);
          this.fpPlayPose.cardRot.copy(f.mesh.rotation);
          if (this.fpArmRig && !this.unifiedHandsRig) {
            this.fpArmRig.setFingerGrip(0.25 + lift * 0.65);
            this.fpArmRig.root.position.set(
              THREE.MathUtils.lerp(f.startPos.x + 0.14, f.startPos.x + 0.05, lift),
              THREE.MathUtils.lerp(f.startPos.y + 0.12, f.startPos.y + 0.21, lift),
              THREE.MathUtils.lerp(f.startPos.z + 0.56, f.startPos.z + 0.45, lift),
            );
            this.fpArmRig.upperArmBone.rotation.set(0.88, 0.08, -0.08);
            this.fpArmRig.forearmBone.rotation.set(0.52, 0, 0);
            this.fpArmRig.handBone.rotation.set(0.12, 0, 0);
          }
        }
      } else if (f.elapsed < f.pickupDur + f.placeDur) {
        // Stage 2: Smooth curved transport from hand to exact center felt target
        if (!f.triggeredPlace) {
          f.triggeredPlace = true;
          if (hasGrip && rig) {
            rig.setAnimState('card_placement', 0.12, {
              loopOnce: true,
              returnTo: 'card_holding',
            });
          }
        }
        const p = (f.elapsed - f.pickupDur) / f.placeDur;
        const ease = THREE.MathUtils.smoothstep(p, 0, 1);

        // Blend from hand grip socket / lifted startPos smoothly to exact felt destination
        _tmpVecA.copy(f.startPos);
        _tmpVecA.y += 0.055;
        if (hasGrip && rig && p < 0.72) {
          rig.rightCardGripSocket.getWorldPosition(_tmpVecB);
          // Smoothly guide between socket and trajectory so card stays attached to hand without jumping
          _tmpVecA.lerp(_tmpVecB, 0.45 * (1 - ease));
        }

        f.mesh.position.lerpVectors(_tmpVecA, f.endPos, ease);
        f.mesh.position.y += Math.sin(ease * Math.PI) * 0.085;

        _tmpQuatA.setFromEuler(f.startRot);
        _tmpQuatB.setFromEuler(f.endRot);
        _tmpQuatA.slerp(_tmpQuatB, ease);
        f.mesh.quaternion.copy(_tmpQuatA);
        f.mesh.scale.setScalar(THREE.MathUtils.lerp(0.82, 0.92, ease));

        if (isMe) {
          this.fpPlayPose.active = true;
          this.fpPlayPose.stage = 'place';
          this.fpPlayPose.progress = ease;
          this.fpPlayPose.cardPos.copy(f.mesh.position);
          this.fpPlayPose.cardRot.copy(f.mesh.rotation);
          if (this.fpArmRig && !this.unifiedHandsRig) {
            this.fpArmRig.setFingerGrip(0.9);
            this.fpArmRig.root.position.set(
              f.mesh.position.x + 0.05,
              f.mesh.position.y + 0.21,
              f.mesh.position.z + 0.45,
            );
            this.fpArmRig.upperArmBone.rotation.set(0.88 + ease * 0.1, 0.08, -0.08);
            this.fpArmRig.forearmBone.rotation.set(0.52 - ease * 0.08, 0, 0);
            this.fpArmRig.handBone.rotation.set(0.12, 0, 0);
          }
        }
      } else if (f.elapsed < totalDur) {
        // Stage 3: Fingers release cleanly as card settles flat on table felt
        const p = (f.elapsed - f.pickupDur - f.placeDur) / f.releaseDur;
        f.mesh.position.copy(f.endPos);
        f.mesh.rotation.copy(f.endRot);
        f.mesh.scale.setScalar(0.92);
        if (isMe) {
          this.fpPlayPose.active = true;
          this.fpPlayPose.stage = 'release';
          this.fpPlayPose.progress = p;
          this.fpPlayPose.cardPos.copy(f.endPos);
          this.fpPlayPose.cardRot.copy(f.endRot);
          if (this.fpArmRig && !this.unifiedHandsRig) {
            this.fpArmRig.setFingerGrip(0.9 * (1 - p));
            this.fpArmRig.root.position.set(
              THREE.MathUtils.lerp(f.endPos.x + 0.05, 0.28, p),
              THREE.MathUtils.lerp(f.endPos.y + 0.21, 0.72, p),
              THREE.MathUtils.lerp(f.endPos.z + 0.45, 1.15, p),
            );
            this.fpArmRig.upperArmBone.rotation.set(0.98 - p * 0.25, 0.08, -0.08);
            this.fpArmRig.forearmBone.rotation.set(0.44 + p * 0.15, 0, 0);
            this.fpArmRig.handBone.rotation.set(0.12, 0, 0);
          }
        }
      } else {
        // Flight done -> convert to static trick_card
        f.mesh.position.copy(f.endPos);
        f.mesh.rotation.copy(f.endRot);
        f.mesh.scale.setScalar(0.92);
        this.cards.push({
          mesh: f.mesh,
          targetPos: f.endPos.clone(),
          targetRot: f.endRot.clone(),
          targetScale: 0.92,
          tag: 'trick_card',
          cardNumber: f.cardNumber,
          slotIndex: f.seat,
        });
        completedFlights.push(f);
        if (isMe && this.fpArmRig) {
          this.fpArmRig.root.visible = false;
        }
      }
    }

    if (completedFlights.length > 0) {
      this.activeFlights = this.activeFlights.filter((f) => !completedFlights.includes(f));
    }

    // Advance timed local dealer shuffle & animated cut-swap transitions
    if (this.localShuffleActive) {
      if (snapshot.phase !== 'shuffling') {
        this.localShuffleActive = false;
        this.localShuffleTime = 0;
        this.localShuffleCallback = null;
      } else {
        this.localShuffleTime += delta;
        if (this.localShuffleTime >= 1.9) {
          this.localShuffleActive = false;
          const cb = this.localShuffleCallback;
          this.localShuffleCallback = null;
          cb?.();
        }
      }
    }

    if (this.cutSwapActive) {
      if (snapshot.phase !== 'cutting') {
        this.cutSwapActive = false;
        this.cutSwapTime = 0;
        this.cutSwapCallback = null;
      } else {
        this.cutSwapTime += delta;
        if (this.cutSwapTime >= 0.78) {
          this.cutSwapActive = false;
          const cb = this.cutSwapCallback;
          this.cutSwapCallback = null;
          cb?.();
        }
      }
    }

    // 2. Update other table cards (shuffling, cutting, sequential 1-by-1 dealing, compact hand hover/select)
    for (const c of this.cards) {
      if (c.tag === 'deck_stack' && snapshot.phase === 'shuffling') {
        const idx = c.slotIndex ?? 0;
        const isMyDealer = snapshot.dealerSeat === snapshot.mySeat;
        if (isMyDealer) {
          const base = SEAT_DECK_POS[0];
          if (!this.localShuffleActive) {
            // Calm stationary 32-card bundle in front of Seat 0 awaiting Mix button tap
            c.mesh.position.set(c.targetPos.x, c.targetPos.y, c.targetPos.z);
            c.mesh.rotation.set(0, 0, 0);
          } else {
            // 1.9s two-handed split-and-riffle shuffle -> pass to cutter
            const t = this.localShuffleTime;
            const isRightHalf = idx >= 16;
            const halfSign = isRightHalf ? 1 : -1;
            const inHalfIdx = idx % 16;
            const pileX = halfSign * 0.115;
            const splitPileY = base.y + inHalfIdx * 0.0018;
            const interleaveSlot = inHalfIdx * 2 + (isRightHalf ? 1 : 0);
            const finalCenterY = base.y + interleaveSlot * 0.0018;

            if (t < 0.48) {
              const splitP = THREE.MathUtils.smoothstep(t, 0.06, 0.44);
              c.mesh.position.x = THREE.MathUtils.lerp(base.x, base.x + pileX, splitP);
              c.mesh.position.y =
                THREE.MathUtils.lerp(c.targetPos.y, splitPileY, splitP) +
                Math.sin(splitP * Math.PI) * (isRightHalf ? 0.022 : 0.006);
              c.mesh.position.z = base.z;
              c.mesh.rotation.set(0, halfSign * -0.05 * splitP, 0);
            } else if (t < 1.48) {
              const cardStart = 0.48 + inHalfIdx * 0.044 + (isRightHalf ? 0.02 : 0);
              const cardEnd = cardStart + 0.22;
              if (t < cardStart) {
                const wave = Math.sin((t - 0.48) * 14 + inHalfIdx * 0.4) * 0.004;
                c.mesh.position.set(base.x + pileX, splitPileY + Math.max(0, wave), base.z);
                c.mesh.rotation.set(0, halfSign * -0.05, 0);
              } else if (t < cardEnd) {
                const p = THREE.MathUtils.smoothstep((t - cardStart) / 0.22, 0, 1);
                c.mesh.position.x = THREE.MathUtils.lerp(base.x + pileX, base.x, p);
                c.mesh.position.y =
                  THREE.MathUtils.lerp(splitPileY, finalCenterY, p) +
                  Math.sin(p * Math.PI) * 0.028;
                c.mesh.position.z = base.z;
                c.mesh.rotation.set(0, halfSign * -0.05 * (1 - p), 0);
              } else {
                c.mesh.position.set(base.x, finalCenterY, base.z);
                c.mesh.rotation.set(0, 0, 0);
              }
            } else {
              // Neat square stack, then slide smoothly to cutter's side
              const cutterVisual = toVisualSeat(
                ((snapshot.dealerSeat + 1) % 4) as SeatIndex,
                snapshot.mySeat,
              );
              const cutterBase = SEAT_DECK_POS[cutterVisual];
              const passP = THREE.MathUtils.smoothstep(t, 1.64, 1.88);
              c.mesh.position.x = THREE.MathUtils.lerp(base.x, cutterBase.x, passP);
              c.mesh.position.y =
                finalCenterY + Math.sin(passP * Math.PI) * 0.022;
              c.mesh.position.z = THREE.MathUtils.lerp(base.z, cutterBase.z, passP);
              c.mesh.rotation.set(0, 0, 0);
            }
          }
        } else if (animMult > 0) {
          const half = idx < 16 ? -1 : 1;
          const wave = Math.sin(this.phaseTime * 9 + idx * 0.35);
          const splitX = half * (0.07 * Math.abs(Math.sin(this.phaseTime * 4.5)));
          const liftY = Math.max(0, wave) * 0.032 * animMult;
          c.mesh.position.x = c.targetPos.x + splitX;
          c.mesh.position.y = c.targetPos.y + liftY;
        }
      } else if ((c.tag === 'cut_deck' || c.tag === 'deck_stack') && snapshot.phase === 'cutting') {
        const idx = c.slotIndex ?? 0;
        const isLocalCutter = snapshot.turnSeat === snapshot.mySeat;
        if (!isLocalCutter) {
          if (idx >= 16 && animMult > 0) {
            c.mesh.position.y = c.targetPos.y + 0.018 + Math.sin(this.phaseTime * 3) * 0.012;
          }
        } else if (this.cutSwapActive) {
          // Visible top-to-bottom swap: upper half moves down under, lower half rises onto top
          const base = SEAT_DECK_POS[toVisualSeat(snapshot.turnSeat, snapshot.mySeat)];
          const isUpper = idx >= this.cutSplitIndex;
          const upperCount = 32 - this.cutSplitIndex;
          const upperFinalY = base.y + (idx - this.cutSplitIndex) * 0.0018;
          const lowerFinalY = base.y + (upperCount + idx) * 0.0018;
          const t = THREE.MathUtils.clamp(this.cutSwapTime / 0.78, 0, 1);

          if (t < 0.48) {
            const p1 = THREE.MathUtils.smoothstep(t / 0.48, 0, 1);
            if (isUpper) {
              // Top half lifts off and swings aside while dropping to bottom height
              c.mesh.position.x = THREE.MathUtils.lerp(base.x, base.x - 0.14, p1);
              c.mesh.position.y =
                THREE.MathUtils.lerp(c.targetPos.y + 0.036, upperFinalY, p1) +
                Math.sin(p1 * Math.PI) * 0.04;
              c.mesh.position.z = base.z;
            } else {
              // Bottom half lifts cleanly upward to clear space underneath
              c.mesh.position.x = base.x;
              c.mesh.position.y = THREE.MathUtils.lerp(c.targetPos.y, lowerFinalY + 0.045, p1);
              c.mesh.position.z = base.z;
            }
          } else {
            const p2 = THREE.MathUtils.smoothstep((t - 0.48) / 0.52, 0, 1);
            if (isUpper) {
              // Top half slides straight underneath into the bottom position
              c.mesh.position.x = THREE.MathUtils.lerp(base.x - 0.14, base.x, p2);
              c.mesh.position.y = upperFinalY;
              c.mesh.position.z = base.z;
            } else {
              // Bottom half settles neatly onto the top of the deck
              c.mesh.position.x = base.x;
              c.mesh.position.y = THREE.MathUtils.lerp(lowerFinalY + 0.045, lowerFinalY, p2);
              c.mesh.position.z = base.z;
            }
          }
        } else {
          const isUpper = idx >= this.cutSplitIndex;
          const base = SEAT_DECK_POS[toVisualSeat(snapshot.turnSeat, snapshot.mySeat)];
          const asideX = this.cutAsideSign * 0.21;
          if (this.cutStage === 'choosing') {
            const lift = isUpper ? 0.038 : 0;
            c.mesh.position.x = THREE.MathUtils.damp(c.mesh.position.x, c.targetPos.x, 18, delta);
            c.mesh.position.y = THREE.MathUtils.damp(c.mesh.position.y, c.targetPos.y + lift, 18, delta);
            c.mesh.position.z = THREE.MathUtils.damp(c.mesh.position.z, c.targetPos.z, 18, delta);
          } else if (this.cutStage === 'dragging_upper') {
            if (isUpper) {
              const stackY = base.y + (idx - this.cutSplitIndex) * 0.0018 + this.cutDragOffset.y;
              c.mesh.position.x = THREE.MathUtils.damp(c.mesh.position.x, base.x + this.cutDragOffset.x, 24, delta);
              c.mesh.position.y = THREE.MathUtils.damp(c.mesh.position.y, stackY, 24, delta);
              c.mesh.position.z = THREE.MathUtils.damp(c.mesh.position.z, base.z + this.cutDragOffset.z, 24, delta);
            } else {
              c.mesh.position.y = THREE.MathUtils.damp(c.mesh.position.y, c.targetPos.y, 18, delta);
            }
          } else if (this.cutStage === 'upper_aside') {
            if (isUpper) {
              const stackY = base.y + (idx - this.cutSplitIndex) * 0.0018;
              c.mesh.position.x = THREE.MathUtils.damp(c.mesh.position.x, base.x + asideX, 18, delta);
              c.mesh.position.y = THREE.MathUtils.damp(c.mesh.position.y, stackY, 18, delta);
              c.mesh.position.z = THREE.MathUtils.damp(c.mesh.position.z, base.z, 18, delta);
            } else {
              c.mesh.position.x = THREE.MathUtils.damp(c.mesh.position.x, base.x, 18, delta);
              c.mesh.position.y = THREE.MathUtils.damp(c.mesh.position.y, c.targetPos.y, 18, delta);
              c.mesh.position.z = THREE.MathUtils.damp(c.mesh.position.z, base.z, 18, delta);
            }
          } else if (this.cutStage === 'dragging_lower') {
            if (isUpper) {
              const stackY = base.y + (idx - this.cutSplitIndex) * 0.0018;
              c.mesh.position.x = THREE.MathUtils.damp(c.mesh.position.x, base.x + asideX, 18, delta);
              c.mesh.position.y = THREE.MathUtils.damp(c.mesh.position.y, stackY, 18, delta);
              c.mesh.position.z = THREE.MathUtils.damp(c.mesh.position.z, base.z, 18, delta);
            } else {
              const p = THREE.MathUtils.clamp(this.cutLowerProgress, 0, 1);
              const upperCount = 32 - this.cutSplitIndex;
              const destY = base.y + (upperCount + idx) * 0.0018;
              const arcY = Math.sin(p * Math.PI) * 0.095 + (1 - p) * 0.035;
              c.mesh.position.x = THREE.MathUtils.damp(
                c.mesh.position.x,
                THREE.MathUtils.lerp(base.x, base.x + asideX, p),
                22,
                delta,
              );
              c.mesh.position.y = THREE.MathUtils.damp(
                c.mesh.position.y,
                THREE.MathUtils.lerp(c.targetPos.y, destY, p) + arcY,
                22,
                delta,
              );
              c.mesh.position.z = THREE.MathUtils.damp(c.mesh.position.z, base.z, 22, delta);
            }
          }
        }
      } else if (c.tag === 'deck_stack' && snapshot.phase === 'dealing' && animMult > 0) {
        // Sequential 1-by-1 dealing starting from dealer's right (anti-clockwise)
        const idx = c.slotIndex ?? 0;
        const orderFromDealer = ((snapshot.dealerSeat + 1 + idx) % 4) as SeatIndex;
        const cycle = (this.phaseTime * 3.2 - idx * 0.14) % 1.4;
        const dest = SEAT_DEAL_TARGETS[toVisualSeat(orderFromDealer, snapshot.mySeat)];
        if (cycle > 0 && cycle < 0.72) {
          const p = THREE.MathUtils.smoothstep(cycle / 0.72, 0, 1);
          c.mesh.position.lerpVectors(c.targetPos, dest, p);
          c.mesh.position.y += Math.sin(p * Math.PI) * 0.11;
          c.mesh.rotation.y = p * Math.PI * 0.5;
        } else {
          c.mesh.position.copy(c.targetPos);
          c.mesh.rotation.set(0, 0, 0);
        }
      } else if (c.tag === 'hand_card') {
        if (this.draggedCard && this.draggedCard.cardNumber === c.cardNumber) {
          const p = THREE.MathUtils.clamp(this.draggedCard.progress, 0, 1);
          const playDest = SEAT_CENTER_PLAY[0].pos;
          const destX = playDest.x + this.draggedCard.offsetX * 0.38;
          const destY = playDest.y + 0.08 * Math.sin(p * Math.PI * 0.75) + 0.025;
          const destZ = playDest.z;
          c.mesh.position.x = THREE.MathUtils.damp(
            c.mesh.position.x,
            THREE.MathUtils.lerp(c.targetPos.x, destX, p),
            24,
            delta,
          );
          c.mesh.position.y = THREE.MathUtils.damp(
            c.mesh.position.y,
            THREE.MathUtils.lerp(c.targetPos.y, destY, p),
            24,
            delta,
          );
          c.mesh.position.z = THREE.MathUtils.damp(
            c.mesh.position.z,
            THREE.MathUtils.lerp(c.targetPos.z, destZ, p),
            24,
            delta,
          );
          _tmpQuatA.setFromEuler(c.targetRot);
          _tmpQuatB.setFromEuler(_tmpEuler.set(0, 0, 0));
          _tmpQuatA.slerp(_tmpQuatB, p);
          c.mesh.quaternion.slerp(_tmpQuatA, Math.min(1, delta * 20));
          const s = THREE.MathUtils.lerp(c.targetScale * 1.12, 0.88, p);
          c.mesh.scale.setScalar(THREE.MathUtils.damp(c.mesh.scale.x, s, 20, delta));

          if (!this.fpPlayPose.active) {
            this.fpPlayPose.active = true;
            this.fpPlayPose.stage = 'drag';
            this.fpPlayPose.progress = p;
            this.fpPlayPose.cardPos.copy(c.mesh.position);
            this.fpPlayPose.cardRot.copy(c.mesh.rotation);
          }
        } else {
          const isSelected = this.selectedHandCard === c.cardNumber;
          const isHovered = this.hoveredCardMesh === c.mesh;
          const radial = isSelected ? 0.088 : isHovered ? 0.022 : 0;
          const theta = c.fanTheta ?? 0;
          const dx = Math.sin(theta) * radial;
          const dy = Math.cos(theta) * radial * 0.78 + (isSelected ? 0.032 : 0);
          const dz = -Math.cos(theta) * radial * 0.65 + (isSelected ? 0.022 : 0);
          c.mesh.position.x = THREE.MathUtils.damp(c.mesh.position.x, c.targetPos.x + dx, 14, delta);
          c.mesh.position.y = THREE.MathUtils.damp(c.mesh.position.y, c.targetPos.y + dy, 14, delta);
          c.mesh.position.z = THREE.MathUtils.damp(c.mesh.position.z, c.targetPos.z + dz, 14, delta);
          _tmpQuatA.setFromEuler(c.targetRot);
          c.mesh.quaternion.slerp(_tmpQuatA, Math.min(1, delta * 14));
          const s = c.targetScale * (isSelected ? 1.2 : isHovered ? 1.07 : 1.0);
          c.mesh.scale.setScalar(THREE.MathUtils.damp(c.mesh.scale.x, s, 14, delta));
        }
      } else if (
        c.tag === 'trick_card' &&
        snapshot.phase === 'trick_end' &&
        snapshot.lastTrickWinner !== null &&
        animMult > 0
      ) {
        if (this.phaseTime > 0.65) {
          const vWin = toVisualSeat(snapshot.lastTrickWinner, snapshot.mySeat);
          const winTarget = SEAT_WON_BUNDLE_POS[vWin].pos;
          c.mesh.position.lerp(winTarget, Math.min(1, delta * 6.2));
          _tmpEuler.set(0, SEAT_WON_BUNDLE_POS[vWin].rotY, 0);
          c.mesh.rotation.y = THREE.MathUtils.damp(c.mesh.rotation.y, _tmpEuler.y, 6, delta);
        }
      }
    }

    // Drive unified realistic 3D two-arm/hand rig across EVERY Seat 0 activity
    if (this.unifiedHandsRig) {
      this.unifiedHandsRig.updateUnifiedPose({
        handCount: snapshot.myHand.length,
        handCardSizeScale: this.currentHandCardSizeScale,
        elapsed: this.totalTime,
        delta,
        animMult,
        phase: snapshot.phase,
        isMyDealer: snapshot.dealerSeat === snapshot.mySeat,
        isMyTurn: snapshot.turnSeat === snapshot.mySeat,
        dealerSeat: snapshot.dealerSeat,
        mySeat: snapshot.mySeat,
        phaseTime: this.phaseTime,
        localShuffleActive: this.localShuffleActive,
        localShuffleTime: this.localShuffleTime,
        cutSwapActive: this.cutSwapActive,
        cutSwapTime: this.cutSwapTime,
        cutStage: this.cutStage,
        cutDragOffset: this.cutDragOffset,
        playPose: this.fpPlayPose.active ? this.fpPlayPose : null,
        consumeState: this.fpConsumeState,
      });
    } else {
      // Legacy fallback if unifiedHandsRig is absent
      if (
        this.fpArmRig &&
        this.phaseTime > this.fpBusyUntil &&
        this.activeFlights.every((f) => f.seat !== snapshot.mySeat)
      ) {
        if (!this.fpArmRig.cupMesh.visible && !this.fpArmRig.snackMesh.visible) {
          this.fpArmRig.root.visible = false;
        }
      }

      if (this.fpCardHandsRig) {
        const rightArmBusy = Boolean(this.fpArmRig?.root.visible) || this.fpConsumeBusy;
        const poseMode = this.localShuffleActive ? 'shuffle_table' : 'cards';
        if (this.fpCardHandsRig.updatePose) {
          this.fpCardHandsRig.updatePose(
            snapshot.myHand.length,
            rightArmBusy,
            this.phaseTime,
            delta,
            animMult,
            poseMode,
            this.localShuffleTime,
          );
        } else {
          const hasHand = snapshot.myHand.length > 0;
          this.fpCardHandsRig.root.visible = hasHand || this.localShuffleActive;
          if (hasHand) {
            this.fpCardHandsRig.leftGroup.visible = true;
            this.fpCardHandsRig.rightGroup.visible = !rightArmBusy;
            this.fpCardHandsRig.leftGroup.position.x = THREE.MathUtils.damp(
              this.fpCardHandsRig.leftGroup.position.x,
              this.fpConsumeBusy ? -0.062 : -0.104,
              12,
              delta,
            );
          }
        }
      }
    }
  }

  public dispose(): void {
    this.clearCards();
    this.clearFlights();
    this.cardGeo.dispose();
    this.edgeMat.dispose();
    this.wonHitboxGeo.dispose();
    this.wonHitboxMat.dispose();
    this.group.parent?.remove(this.group);
  }
}
