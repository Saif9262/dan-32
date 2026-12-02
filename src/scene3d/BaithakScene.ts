import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type {
  GameSettings,
  GameStateSnapshot,
  RoomEnvironmentId,
  SeatIndex,
  TeaSnackItemId,
} from '../types/game.ts';
import { FirstPersonCameraRig } from './cameraRig.ts';
import { Cards3DManager } from './cards3d.ts';
import {
  type FirstPersonArmRig,
  type FirstPersonCardHandsRig,
  type SeatedCharacterRig,
  type ServantRig,
} from './characters.ts';
import {
  type FirstPersonBodyRig,
  createSeated2DCharacter,
  createServant2DCharacter,
  updateSeated2DCharacter,
  updateServant2DCharacter,
} from './characters2d.ts';
import {
  type FirstPersonUnifiedHandsRig,
  createFirstPersonRealisticBodyRig,
  createFirstPersonRealisticHandsRig,
  updateFirstPersonRealisticBodyRig,
} from './firstPersonHands3d.ts';
import { buildBangladeshiRoom, type RoomBuildResult } from './environments.ts';
import { createRoomLifeController, type RoomLifeController } from './roomLife3d.ts';
import { createTeaSnack3DController, type TeaSnack3DController } from './teaSnacks3d.ts';
import { ProceduralTextureBank } from './textures.ts';

export interface SceneInteractionCallbacks {
  onSelectHandCard: (cardNumber: number) => void;
  onPlayCard?: (cardNumber: number) => void;
  onPickDealerCard: (slotIndex: number) => void;
  onCutDeck: (cutIndex?: number, skipAnim?: boolean) => void;
  onCutStageChange?: (stage: 'choosing' | 'upper_aside') => void;
  onCutCountChange?: (topCount: number) => void;
  onConsumeItem?: (item: TeaSnackItemId) => void;
  onServantAsk?: (asking: boolean) => void;
  onServantDoorAsk?: (asking: boolean) => void;
  onTrayServed?: () => void;
  onAutoClearTray?: () => void;
  onPrepStatus?: (preparing: boolean, secondsRemaining: number) => void;
  onHoverItem?: (item: string | null) => void;
  onHoverWonBundle?: (info: { seat: SeatIndex; x: number; y: number } | null) => void;
  onToggleWonBundle?: (info: { seat: SeatIndex; x: number; y: number } | null) => void;
  onOpenScoreboard?: () => void;
  onCatVisit?: () => void;
  onWebGLContextLost?: () => void;
  getHeadLabelElements?: () => Partial<Record<SeatIndex, HTMLDivElement | null>>;
  getSpeechBubbleElements?: () => Partial<Record<SeatIndex, HTMLDivElement | null>>;
  getCutLevelElement?: () => HTMLDivElement | null;
  getCutActionElement?: () => HTMLDivElement | null;
  getShuffleActionElement?: () => HTMLDivElement | null;
}

const _mouse = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();
const _projVec = new THREE.Vector3();
const _camRight = new THREE.Vector3();
_raycaster.layers.set(1);

function toVisualSeat(seat: SeatIndex, mySeat: SeatIndex): SeatIndex {
  return (((seat - mySeat + 4) % 4) as SeatIndex);
}

function detectSoftwareGl(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class BaithakScene {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private cameraRig: FirstPersonCameraRig;
  private textures: ProceduralTextureBank;
  private room: RoomBuildResult | null = null;
  private roomLife: RoomLifeController;
  private cards3D: Cards3DManager;
  private teaSnacks3D: TeaSnack3DController;
  private characters: Partial<Record<SeatIndex, SeatedCharacterRig>> = {};
  private fpArmRig: FirstPersonArmRig | null = null;
  private fpCardHandsRig: FirstPersonCardHandsRig | null = null;
  private fpUnifiedHandsRig: FirstPersonUnifiedHandsRig | null = null;
  private fpBodyRig: FirstPersonBodyRig | null = null;
  private servant: ServantRig;
  private callbacks: SceneInteractionCallbacks;

  private isSoftwareGl: boolean;
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;
  private lastHoverCheck = 0;
  private lastFpsFrameTime = 0;
  private activePointers = new Map<number, { x: number; y: number }>();
  private pinchActive = false;
  private lastPinchDist = 0;
  private draggingCard: {
    cardNumber: number;
    startX: number;
    startY: number;
    active: boolean;
  } | null = null;
  private cuttingDrag: {
    startX: number;
    startY: number;
    slotIndex: number;
    mode: 'pending' | 'split' | 'upper' | 'lower';
    initialSplit: number;
    moved: boolean;
  } | null = null;
  private lastBundleTap: {
    seat: SeatIndex;
    time: number;
    x: number;
    y: number;
  } | null = null;

  private snapshot: GameStateSnapshot;
  private settings: GameSettings;
  private currentEnv: RoomEnvironmentId;
  private lastCharSignature = '';
  private lastOrderSeq = 0;
  private lastClearSeq = 0;
  private lastReactionStamp: Record<number, string> = {};

  private envRT: THREE.WebGLRenderTarget | null = null;

  constructor(
    container: HTMLElement,
    initialSnapshot: GameStateSnapshot,
    initialSettings: GameSettings,
    callbacks: SceneInteractionCallbacks,
  ) {
    this.container = container;
    this.snapshot = initialSnapshot;
    this.settings = initialSettings;
    this.callbacks = callbacks;
    this.currentEnv = initialSnapshot.config.roomEnvironment;
    this.isSoftwareGl = detectSoftwareGl();

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && initialSettings.graphics !== 'low',
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    const pixelCap = initialSettings.graphics === 'high' ? 2 : initialSettings.graphics === 'medium' ? 1.5 : 1;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, pixelCap));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && initialSettings.graphics !== 'low';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.cameraRig = new FirstPersonCameraRig(width / height);
    this.applySettings(initialSettings);

    // Mandatory studio environment reflections via RoomEnvironment + PMREM
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRT = pmrem.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envRT.texture;
    roomEnv.dispose();
    pmrem.dispose();

    this.textures = new ProceduralTextureBank(this.renderer.capabilities.getMaxAnisotropy());
    this.room = buildBangladeshiRoom(
      this.scene,
      this.currentEnv,
      this.textures,
      initialSettings.graphics,
      this.isSoftwareGl,
    );

    this.cards3D = new Cards3DManager(this.scene, this.textures, initialSnapshot.config.cardTheme);
    this.teaSnacks3D = createTeaSnack3DController(this.scene);
    this.teaSnacks3D.setOnServantAsk((asking) => {
      this.callbacks.onServantAsk?.(asking);
    });
    this.teaSnacks3D.setOnServantDoorAsk((asking) => {
      this.callbacks.onServantDoorAsk?.(asking);
    });
    this.teaSnacks3D.setOnTrayServed(() => {
      this.callbacks.onTrayServed?.();
    });
    this.teaSnacks3D.setOnAutoClearTray(() => {
      this.callbacks.onAutoClearTray?.();
    });
    this.teaSnacks3D.setOnPreparationStatus((preparing, sec) => {
      this.callbacks.onPrepStatus?.(preparing, sec);
    });

    this.servant = createServant2DCharacter();
    this.scene.add(this.servant.root);

    this.roomLife = createRoomLifeController(this.scene, this.room, () => {
      this.callbacks.onCatVisit?.();
    });

    this.rebuildCharactersIfNeeded(initialSnapshot);
    this.cards3D.syncState(initialSnapshot, initialSettings.cardSize);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.cameraRig.camera);
    }

    this.bindEvents();
    this.startLoop();
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;

    dom.addEventListener('pointerdown', this.handlePointerDown);
    dom.addEventListener('pointermove', this.handlePointerMove);
    dom.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('pointercancel', this.handlePointerCancel);
    dom.addEventListener('pointerleave', this.handlePointerLeave);
    dom.addEventListener('wheel', this.handleWheel, { passive: false });
    dom.addEventListener('webglcontextlost', this.handleContextLost);
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('deviceorientation', this.handleDeviceOrientation);
  }

  private unbindEvents(): void {
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    dom.removeEventListener('pointermove', this.handlePointerMove);
    dom.removeEventListener('pointerup', this.handlePointerUp);
    dom.removeEventListener('pointercancel', this.handlePointerCancel);
    dom.removeEventListener('pointerleave', this.handlePointerLeave);
    dom.removeEventListener('wheel', this.handleWheel);
    dom.removeEventListener('webglcontextlost', this.handleContextLost);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('deviceorientation', this.handleDeviceOrientation);
  }

  private handleWheel = (e: WheelEvent): void => {
    e.preventDefault();
    this.cameraRig.onWheel(e.deltaY);
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.callbacks.onWebGLContextLost?.();
  };

  private handleResize = (): void => {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.cameraRig.resize(w, h);
    this.renderer.setSize(w, h);
  };

  private handleDeviceOrientation = (e: DeviceOrientationEvent): void => {
    this.cameraRig.handleDeviceOrientation(e);
  };

  private updateMouseFromEvent(clientX: number, clientY: number): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  private handlePointerLeave = (): void => {
    this.cards3D.setHoveredMesh(null);
    this.callbacks.onHoverItem?.(null);
    this.callbacks.onHoverWonBundle?.(null);
  };

  private handlePointerCancel = (e: PointerEvent): void => {
    this.activePointers.delete(e.pointerId);
    if (this.activePointers.size < 2) {
      this.pinchActive = false;
      this.lastPinchDist = 0;
    }
    this.draggingCard = null;
    if (this.cuttingDrag) {
      this.cuttingDrag = null;
      const res = this.cards3D.finishCutDrag();
      this.callbacks.onCutStageChange?.(res.stage);
    }
    this.cards3D.setDraggedCard(null);
    this.cameraRig.onPointerUp();
    this.renderer.domElement.style.cursor = 'grab';
  };

  private getTwoFingerDistance(): number {
    const pts = Array.from(this.activePointers.values());
    if (pts.length < 2) return 0;
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  }

  private handlePointerDown = (e: PointerEvent): void => {
    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Two-finger pinch-to-zoom on mobile / touch screens
    if (this.activePointers.size >= 2) {
      this.draggingCard = null;
      this.cards3D.setDraggedCard(null);
      if (this.cuttingDrag) {
        this.cuttingDrag = null;
        const res = this.cards3D.finishCutDrag();
        this.callbacks.onCutStageChange?.(res.stage);
      }
      this.cameraRig.cancelDrag();
      this.pinchActive = true;
      this.lastPinchDist = this.getTwoFingerDistance();
      return;
    }

    if (
      this.snapshot.phase === 'cutting' &&
      this.snapshot.turnSeat === this.snapshot.mySeat
    ) {
      this.updateMouseFromEvent(e.clientX, e.clientY);
      _raycaster.setFromCamera(_mouse, this.cameraRig.camera);
      const hits = _raycaster.intersectObjects(this.cards3D.getInteractables(), false);
      if (hits.length > 0 && hits[0].object instanceof THREE.Mesh) {
        const data = hits[0].object.userData;
        if (data.action === 'cut_deck') {
          const slotIndex = typeof data.slotIndex === 'number' ? data.slotIndex : 16;
          const stage = this.cards3D.getCutStage();
          if (stage === 'upper_aside') {
            this.cuttingDrag = {
              startX: e.clientX,
              startY: e.clientY,
              slotIndex,
              mode: 'lower',
              initialSplit: this.cards3D.getCutSplitIndex(),
              moved: false,
            };
            this.cards3D.beginCutDrag();
            this.renderer.domElement.style.cursor = 'grabbing';
          } else {
            this.cuttingDrag = {
              startX: e.clientX,
              startY: e.clientY,
              slotIndex,
              mode: 'pending',
              initialSplit: this.cards3D.getCutSplitIndex(),
              moved: false,
            };
          }
          return;
        }
      }
    }

    if (this.snapshot.phase === 'playing' && this.snapshot.turnSeat === this.snapshot.mySeat) {
      this.updateMouseFromEvent(e.clientX, e.clientY);
      _raycaster.setFromCamera(_mouse, this.cameraRig.camera);
      const hits = _raycaster.intersectObjects(this.cards3D.getInteractables(), false);
      if (hits.length > 0 && hits[0].object instanceof THREE.Mesh) {
        const data = hits[0].object.userData;
        if (data.action === 'hand_card' && typeof data.cardNumber === 'number') {
          this.draggingCard = {
            cardNumber: data.cardNumber,
            startX: e.clientX,
            startY: e.clientY,
            active: false,
          };
          return;
        }
      }
    }
    this.cameraRig.onPointerDown(e.clientX, e.clientY);
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (this.activePointers.has(e.pointerId)) {
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (this.pinchActive) {
      if (this.activePointers.size >= 2) {
        const dist = this.getTwoFingerDistance();
        if (this.lastPinchDist > 0) {
          this.cameraRig.onPinchZoom(dist - this.lastPinchDist);
        }
        this.lastPinchDist = dist;
      }
      return;
    }

    if (this.cuttingDrag) {
      const dx = e.clientX - this.cuttingDrag.startX;
      const dy = e.clientY - this.cuttingDrag.startY;
      if (!this.cuttingDrag.moved && Math.hypot(dx, dy) > 6) {
        this.cuttingDrag.moved = true;
        if (this.cuttingDrag.mode === 'pending') {
          if (Math.abs(dy) > Math.abs(dx) * 1.15) {
            this.cuttingDrag.mode = 'split';
          } else {
            this.cuttingDrag.mode = 'upper';
            this.cards3D.beginCutDrag();
          }
        }
      }
      if (this.cuttingDrag.mode === 'split') {
        this.cards3D.setCutSplitIndex(this.cuttingDrag.initialSplit + Math.round(-dy / 8));
        this.callbacks.onCutCountChange?.(32 - this.cards3D.getCutSplitIndex());
        this.renderer.domElement.style.cursor = 'ns-resize';
      } else if (this.cuttingDrag.mode === 'upper' || this.cuttingDrag.mode === 'lower') {
        this.cards3D.updateCutDrag(dx, dy);
        this.renderer.domElement.style.cursor = 'grabbing';
      }
      return;
    }

    if (this.draggingCard) {
      const dx = e.clientX - this.draggingCard.startX;
      const dy = this.draggingCard.startY - e.clientY;
      if (!this.draggingCard.active && Math.hypot(dx, dy) > 8) {
        this.draggingCard.active = true;
        this.callbacks.onHoverItem?.(null);
        this.callbacks.onHoverWonBundle?.(null);
      }
      if (this.draggingCard.active) {
        const progress = THREE.MathUtils.clamp(dy / 130, 0, 1.05);
        const offsetX = THREE.MathUtils.clamp(dx / 380, -0.35, 0.35);
        this.cards3D.setDraggedCard(this.draggingCard.cardNumber, progress, offsetX);
        this.renderer.domElement.style.cursor = 'grabbing';
      }
      return;
    }

    const dragged = this.cameraRig.onPointerMove(e.clientX, e.clientY);
    if (dragged) {
      this.callbacks.onHoverWonBundle?.(null);
      return;
    }

    if (e.pointerType === 'touch') return;

    const now = performance.now();
    if (now - this.lastHoverCheck < 50) return;
    this.lastHoverCheck = now;

    this.updateMouseFromEvent(e.clientX, e.clientY);
    _raycaster.setFromCamera(_mouse, this.cameraRig.camera);
    const interactables = [
      ...this.cards3D.getInteractables(),
      ...this.teaSnacks3D.getInteractables(),
      ...(this.room?.scorebookInteractables ?? []),
    ];
    const hits = _raycaster.intersectObjects(interactables, false);
    if (hits.length > 0 && hits[0].object instanceof THREE.Mesh) {
      const data = hits[0].object.userData;
      if (data.action === 'open_scoreboard') {
        this.cards3D.setHoveredMesh(null);
        this.renderer.domElement.style.cursor = 'pointer';
        this.callbacks.onHoverItem?.('scorebook');
        this.callbacks.onHoverWonBundle?.(null);
      } else if (data.action === 'consume_item') {
        this.cards3D.setHoveredMesh(null);
        this.renderer.domElement.style.cursor = 'pointer';
        this.callbacks.onHoverItem?.(data.item as string);
        this.callbacks.onHoverWonBundle?.(null);
      } else if (data.action === 'inspect_won_bundle' && typeof data.seat === 'number') {
        this.cards3D.setHoveredMesh(null);
        this.renderer.domElement.style.cursor = 'help';
        this.callbacks.onHoverItem?.(null);
        this.callbacks.onHoverWonBundle?.({
          seat: data.seat as SeatIndex,
          x: e.clientX,
          y: e.clientY,
        });
      } else {
        const canCutNow =
          data.action === 'cut_deck' &&
          this.snapshot.phase === 'cutting' &&
          this.snapshot.turnSeat === this.snapshot.mySeat;
        this.cards3D.setHoveredMesh(
          data.action === 'cut_deck' && !canCutNow ? null : hits[0].object,
        );
        this.renderer.domElement.style.cursor =
          data.action === 'hand_card' || canCutNow
            ? 'grab'
            : data.action === 'cut_deck'
              ? 'grab'
              : 'pointer';
        this.callbacks.onHoverItem?.(null);
        this.callbacks.onHoverWonBundle?.(null);
      }
    } else {
      this.cards3D.setHoveredMesh(null);
      this.renderer.domElement.style.cursor = 'grab';
      this.callbacks.onHoverItem?.(null);
      this.callbacks.onHoverWonBundle?.(null);
    }
  };

  private handlePointerUp = (e: PointerEvent): void => {
    this.activePointers.delete(e.pointerId);
    if (this.pinchActive) {
      if (this.activePointers.size < 2) {
        this.pinchActive = false;
        this.lastPinchDist = 0;
      }
      this.cameraRig.cancelDrag();
      return;
    }

    if (this.cuttingDrag) {
      const cd = this.cuttingDrag;
      this.cuttingDrag = null;
      this.renderer.domElement.style.cursor = 'grab';
      if (cd.mode === 'pending' && !cd.moved) {
        if (cd.slotIndex >= 4 && cd.slotIndex <= 28) {
          this.cards3D.setCutSplitIndex(cd.slotIndex);
          this.callbacks.onCutCountChange?.(32 - this.cards3D.getCutSplitIndex());
        }
        this.callbacks.onCutStageChange?.('choosing');
        return;
      }
      if (cd.mode === 'split') {
        this.callbacks.onCutStageChange?.('choosing');
        return;
      }
      const res = this.cards3D.finishCutDrag();
      this.callbacks.onCutStageChange?.(res.stage);
      if (res.completed) {
        this.callbacks.onCutDeck(res.cutIndex, true);
      }
      return;
    }

    if (this.draggingCard) {
      const drag = this.draggingCard;
      this.draggingCard = null;
      this.cards3D.setDraggedCard(null);
      this.renderer.domElement.style.cursor = 'grab';
      if (!drag.active) {
        this.callbacks.onSelectHandCard(drag.cardNumber);
      } else if (drag.startY - e.clientY >= 58) {
        this.callbacks.onPlayCard?.(drag.cardNumber);
      }
      return;
    }

    const wasDrag = this.cameraRig.onPointerUp();
    if (wasDrag) return; // Prevent accidental card selection while rotating camera!

    this.updateMouseFromEvent(e.clientX, e.clientY);
    _raycaster.setFromCamera(_mouse, this.cameraRig.camera);
    const interactables = [
      ...this.cards3D.getInteractables(),
      ...this.teaSnacks3D.getInteractables(),
      ...(this.room?.scorebookInteractables ?? []),
    ];
    const hits = _raycaster.intersectObjects(interactables, false);
    if (hits.length === 0) {
      this.callbacks.onToggleWonBundle?.(null);
      return;
    }

    const data = hits[0].object.userData;
    if (data.action === 'inspect_won_bundle' && typeof data.seat === 'number') {
      const now = performance.now();
      const seat = data.seat as SeatIndex;
      if (
        this.lastBundleTap &&
        this.lastBundleTap.seat === seat &&
        now - this.lastBundleTap.time < 420 &&
        Math.hypot(e.clientX - this.lastBundleTap.x, e.clientY - this.lastBundleTap.y) < 42
      ) {
        this.lastBundleTap = null;
        this.callbacks.onToggleWonBundle?.({
          seat,
          x: e.clientX,
          y: e.clientY,
        });
      } else {
        this.lastBundleTap = { seat, time: now, x: e.clientX, y: e.clientY };
      }
      return;
    }

    this.callbacks.onToggleWonBundle?.(null);
    if (data.action === 'open_scoreboard') {
      this.callbacks.onOpenScoreboard?.();
    } else if (data.action === 'consume_item' && typeof data.item === 'string') {
      this.callbacks.onConsumeItem?.(data.item as TeaSnackItemId);
    } else if (data.action === 'hand_card' && typeof data.cardNumber === 'number') {
      this.callbacks.onSelectHandCard(data.cardNumber);
    } else if (data.action === 'dealer_pick' && typeof data.slotIndex === 'number') {
      this.callbacks.onPickDealerCard(data.slotIndex);
    } else if (
      data.action === 'cut_deck' &&
      this.snapshot.phase === 'cutting' &&
      this.snapshot.turnSeat === this.snapshot.mySeat
    ) {
      this.callbacks.onCutDeck(this.cards3D.getCutSplitIndex());
    }
  };

  private rebuildCharactersIfNeeded(snapshot: GameStateSnapshot): void {
    const sig =
      `my:${snapshot.mySeat}|` +
      snapshot.players
        .map(
          (p) =>
            `${p.seat}:${p.character.presetId}:${p.character.gender}:${p.character.bodyBuild}:${p.character.clothing}:${p.character.clothingColor}:${p.character.hairStyle}:${p.character.facialHair}:${p.character.skinTone}`,
        )
        .join('|');
    if (sig === this.lastCharSignature) return;
    this.lastCharSignature = sig;

    ([0, 1, 2, 3] as SeatIndex[]).forEach((vSeat) => {
      if (this.characters[vSeat]) {
        this.scene.remove(this.characters[vSeat]!.root);
        this.characters[vSeat]!.dispose();
      }
      const p = snapshot.players.find((pl) => toVisualSeat(pl.seat, snapshot.mySeat) === vSeat);
      if (p) {
        const rig = createSeated2DCharacter(vSeat, p.character);
        this.characters[vSeat] = rig;
        this.scene.add(rig.root);
      }
    });

    const myPlayer = snapshot.players.find((pl) => pl.seat === snapshot.mySeat);
    if (myPlayer) {
      if (this.fpArmRig) {
        this.scene.remove(this.fpArmRig.root);
        this.fpArmRig.dispose();
        this.fpArmRig = null;
      }
      if (this.fpCardHandsRig) {
        this.scene.remove(this.fpCardHandsRig.root);
        this.fpCardHandsRig.dispose();
        this.fpCardHandsRig = null;
      }
      if (this.fpUnifiedHandsRig) {
        this.scene.remove(this.fpUnifiedHandsRig.root);
        this.fpUnifiedHandsRig.dispose();
      }
      this.fpUnifiedHandsRig = createFirstPersonRealisticHandsRig(myPlayer.character);
      this.scene.add(this.fpUnifiedHandsRig.root);

      if (this.fpBodyRig) {
        this.scene.remove(this.fpBodyRig.root);
        this.fpBodyRig.dispose();
      }
      this.fpBodyRig = createFirstPersonRealisticBodyRig(myPlayer.character);
      this.scene.add(this.fpBodyRig.root);

      this.teaSnacks3D.setFirstPersonAppearance(myPlayer.character.skinTone, myPlayer.character.clothingColor);
    }

    this.cards3D.setCharacterRigs(this.characters, null, null, this.fpUnifiedHandsRig);
  }

  public syncSnapshot(snapshot: GameStateSnapshot, selectedCard: number | null): void {
    this.snapshot = snapshot;
    this.cards3D.setSelectedHandCard(selectedCard);
    this.cards3D.setTheme(snapshot.config.cardTheme);

    if (snapshot.config.roomEnvironment !== this.currentEnv) {
      this.currentEnv = snapshot.config.roomEnvironment;
      this.roomLife.dispose();
      this.room?.dispose();
      this.room = buildBangladeshiRoom(
        this.scene,
        this.currentEnv,
        this.textures,
        this.settings.graphics,
        this.isSoftwareGl,
      );
      this.roomLife = createRoomLifeController(this.scene, this.room, () => {
        this.callbacks.onCatVisit?.();
      });
    }

    this.rebuildCharactersIfNeeded(snapshot);
    this.cards3D.syncState(snapshot, this.settings.cardSize);

    // Update character states (skeletal reactions, speaking/lip-sync, voluntary departure)
    for (const p of snapshot.players) {
      const vSeat = toVisualSeat(p.seat, snapshot.mySeat);
      const rig = this.characters[vSeat];
      if (!rig) continue;
      rig.speaking = p.speaking;
      rig.voiceLevel = p.voiceLevel;

      if (p.seat !== snapshot.mySeat) {
        if (
          p.speaking &&
          p.reaction !== 'happy' &&
          rig.animController.currentState !== 'talking'
        ) {
          rig.setAnimState('talking', 0.22);
        } else if (!p.speaking && rig.animController.currentState === 'talking') {
          rig.setAnimState('listening', 0.28);
        }

        const isTeaReaction = p.reaction === 'sip_tea' || p.reaction === 'eat_snack';
        const isActorForTea = snapshot.teaSnackTray.lastActorSeat === p.seat;
        const stamp = isTeaReaction
          ? `${p.reaction}:${snapshot.teaSnackTray.lastActionTimestamp}:${snapshot.teaSnackTray.lastActorSeat ?? 'none'}`
          : `${p.reaction}:${p.reactionTimestamp ?? 0}:${snapshot.roundNumber}:${snapshot.trickNumber}`;

        if (
          p.reaction !== 'neutral' &&
          (!isTeaReaction || isActorForTea) &&
          this.lastReactionStamp[p.seat] !== stamp
        ) {
          this.lastReactionStamp[p.seat] = stamp;
          rig.reaction = p.reaction;
          rig.reactionTimer = 2.4;

          if (p.reaction === 'sip_tea') {
            rig.setAnimState('drinking_tea', 0.24, { loopOnce: true, returnTo: 'card_holding' });
          } else if (p.reaction === 'eat_snack') {
            rig.setAnimState('eating_snacks', 0.24, { loopOnce: true, returnTo: 'card_holding' });
          } else if (p.reaction === 'happy') {
            rig.setAnimState('laughing', 0.2, { loopOnce: true, returnTo: 'smiling' });
          } else if (p.reaction === 'smile') {
            rig.setAnimState('smiling', 0.25, { loopOnce: true, returnTo: 'card_holding' });
          } else if (p.reaction === 'angry') {
            rig.setAnimState('angry', 0.2, { loopOnce: true, returnTo: 'card_holding' });
          } else if (p.reaction === 'crying') {
            rig.setAnimState('crying', 0.22, { loopOnce: true, returnTo: 'card_holding' });
          } else if (p.reaction === 'thinking') {
            rig.setAnimState('thinking', 0.28);
          } else if (p.reaction === 'nod') {
            rig.setAnimState('listening', 0.22, { loopOnce: true, returnTo: 'card_holding' });
          }
        }
      }

      if (p.voluntarilyLeft && !rig.exiting) {
        rig.exiting = true;
      }
    }

    this.teaSnacks3D.setGameActiveForIdle(
      snapshot.phase !== 'game_over' && snapshot.config.mode !== 'online',
    );

    // Update Tea & Snack Tray: trigger servant when orderSeq or clearSeq increases
    const seq = snapshot.teaSnackTray.orderSeq ?? 0;
    if (snapshot.teaSnackTray.active && seq > this.lastOrderSeq) {
      this.lastOrderSeq = seq;
      this.teaSnacks3D.triggerServantAnimation();
    }
    const clearSeq = snapshot.teaSnackTray.clearSeq ?? 0;
    if (clearSeq > this.lastClearSeq) {
      this.lastClearSeq = clearSeq;
      this.teaSnacks3D.triggerClearTray();
    }
    this.teaSnacks3D.syncTrayItems(snapshot.teaSnackTray);
  }

  public playFirstPersonConsume(item: TeaSnackItemId): void {
    this.teaSnacks3D.startFirstPersonConsume(item);
  }

  public dropHeldTeaSnack(): void {
    this.teaSnacks3D.cancelFirstPersonHold();
  }

  public respondToServant(needMore: boolean): void {
    this.teaSnacks3D.respondToServant(needMore);
  }

  public respondToDoorAsk(wantSnacks: boolean): void {
    this.teaSnacks3D.respondToDoorAsk(wantSnacks);
  }

  public clearTeaTray(): void {
    this.teaSnacks3D.triggerClearTray();
  }

  public triggerServantOrder(): void {
    this.teaSnacks3D.triggerServantOrder();
  }

  public triggerCatVisit(): void {
    this.roomLife.triggerCatVisit();
  }

  public setCutTopCount(topCount: number): void {
    this.cards3D.setCutSplitIndex(32 - topCount);
  }

  public triggerDealerShuffle(onComplete: () => void): boolean {
    if (this.snapshot.phase !== 'shuffling' || this.snapshot.dealerSeat !== this.snapshot.mySeat) {
      return false;
    }
    return this.cards3D.startLocalDealerShuffle(onComplete);
  }

  public triggerAnimatedCut(cutIndex: number | undefined, onComplete: () => void): boolean {
    if (this.snapshot.phase !== 'cutting' || this.snapshot.turnSeat !== this.snapshot.mySeat) {
      return false;
    }
    return this.cards3D.startAnimatedCutSwap(cutIndex, onComplete);
  }

  public applySettings(settings: GameSettings): void {
    this.settings = settings;
    this.cameraRig.touchEnabled = settings.touchCamera;
    this.cameraRig.gyroEnabled = settings.gyroCamera;
    this.cameraRig.sensitivity = settings.cameraSensitivity;
    const pixelCap = settings.graphics === 'high' ? 2 : settings.graphics === 'medium' ? 1.5 : 1;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, pixelCap));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && settings.graphics !== 'low';
  }

  public resetCamera(): void {
    this.cameraRig.resetView();
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;

      const now = performance.now();
      const targetInterval = this.settings.targetFps === 30 ? 32 : 0;
      if (!this.isSoftwareGl && targetInterval > 0 && now - this.lastFpsFrameTime < targetInterval) {
        this.frameId = requestAnimationFrame(tick);
        return;
      }
      this.lastFpsFrameTime = now;

      const delta = Math.min(0.1, this.clock.getDelta());
      const elapsed = this.clock.getElapsedTime();

      this.cameraRig.update(delta);
      this.cards3D.setFpConsumeBusy(this.teaSnacks3D.isHoldingItem());
      this.cards3D.setFpConsumeState(this.teaSnacks3D.getConsumeState());
      this.cards3D.update(delta, this.snapshot, this.settings.animations);

      const visualTurnSeat = toVisualSeat(this.snapshot.turnSeat, this.snapshot.mySeat);
      ([0, 1, 2, 3] as SeatIndex[]).forEach((vSeat) => {
        const rig = this.characters[vSeat];
        const p = this.snapshot.players.find(
          (pl) => toVisualSeat(pl.seat, this.snapshot.mySeat) === vSeat,
        );
        if (rig && p) {
          updateSeated2DCharacter(
            rig,
            elapsed,
            delta,
            this.settings.animations,
            p.handCount,
            this.cameraRig.camera.position,
            this.snapshot.phase,
            visualTurnSeat,
          );
        }
      });

      if (this.fpBodyRig) {
        const myP = this.snapshot.players.find((pl) => pl.seat === this.snapshot.mySeat);
        updateFirstPersonRealisticBodyRig(
          this.fpBodyRig,
          elapsed,
          delta,
          this.settings.animations,
          myP?.reaction ?? 'neutral',
        );
      }

      if (this.room) {
        const teaBusy = this.teaSnacks3D.isBusy();
        this.roomLife.update(
          elapsed,
          delta,
          this.cameraRig.camera.position,
          this.servant,
          this.room.doorPivot,
          teaBusy,
        );
        this.teaSnacks3D.update(
          elapsed,
          delta,
          this.room.doorPivot,
          this.servant.root,
          { left: this.servant.leftLeg, right: this.servant.rightLeg },
          this.servant.torso,
          this.servant.head,
          this.servant.trayAnchor,
          { left: this.servant.leftArm, right: this.servant.rightArm },
          this.roomLife.isServantBusyForCat(),
        );
        updateServant2DCharacter(this.servant, elapsed, delta, this.cameraRig.camera.position);
      }

      this.renderer.render(this.scene, this.cameraRig.camera);

      // Project overhead anchor positions for Seats 1, 2, 3 onto screen coordinates
      const labelMap = this.callbacks.getHeadLabelElements?.();
      const bubbleMap = this.callbacks.getSpeechBubbleElements?.();
      if (labelMap || bubbleMap) {
        const w = this.container.clientWidth;
        const h = this.container.clientHeight;
        const topBarSafeY = w < 640 ? 86 : 70;
        const bottomSafeY = Math.max(topBarSafeY + 60, h - (w < 640 ? 168 : 148));
        const edgePad = 10;

        const hasTableCards =
          (this.snapshot.phase === 'playing' || this.snapshot.phase === 'trick_end') &&
          (this.snapshot.currentTrick.length > 0 || this.snapshot.lastTrickCards.length > 0);
        const hasCenterCard =
          (this.snapshot.phase === 'cutting' &&
            this.snapshot.turnSeat === this.snapshot.mySeat) ||
          (this.snapshot.phase === 'bidding' &&
            (this.snapshot.turnSeat === this.snapshot.mySeat ||
              this.snapshot.canCancelNoHighCard)) ||
          this.snapshot.phase === 'round_end' ||
          this.snapshot.phase === 'game_over';

        const placedRects: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
        const charExclusionRects: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
        const projectedSeats: Array<{
          seat: SeatIndex;
          vSeat: SeatIndex;
          el: HTMLDivElement | null | undefined;
          bEl: HTMLDivElement | null | undefined;
          inFront: boolean;
          rawX: number;
          rawY: number;
        }> = [];

        this.snapshot.players
          .filter((pl) => pl.seat !== this.snapshot.mySeat)
          .forEach((pl) => {
            const seat = pl.seat;
            const vSeat = toVisualSeat(seat, this.snapshot.mySeat);
            const el = labelMap?.[seat];
            const bEl = bubbleMap?.[seat];
            const rig = this.characters[vSeat];
            if (!rig) return;

            if (!rig.root.visible) {
              if (el) el.style.opacity = '0';
              if (bEl) bEl.style.opacity = '0';
              return;
            }

            rig.overheadAnchor.getWorldPosition(_projVec);
            _projVec.project(this.cameraRig.camera);
            const inFront = _projVec.z >= -1 && _projVec.z <= 1;
            const rawX = (_projVec.x * 0.5 + 0.5) * w;
            const rawY = (-_projVec.y * 0.5 + 0.5) * h;

            if (inFront && w > 0 && h > 0) {
              const rawNameH = el ? el.offsetHeight : 42;
              const nameH = rawNameH > 0 ? Math.max(36, rawNameH) : 0;
              const charHalfW = w < 640 ? 58 : 74;
              // Protect head, face, shoulders, and visible nameplate from ever being covered by speech text
              charExclusionRects.push({
                x1: rawX - charHalfW,
                y1: rawY - nameH - 4,
                x2: rawX + charHalfW,
                y2: rawY + (w < 640 ? 155 : 210),
              });
            }

            projectedSeats.push({ seat, vSeat, el, bEl, inFront, rawX, rawY });
          });

        const rectOverlapArea = (
          ax1: number,
          ay1: number,
          ax2: number,
          ay2: number,
          bx1: number,
          by1: number,
          bx2: number,
          by2: number,
        ): number => {
          const ox = Math.max(0, Math.min(ax2, bx2) - Math.max(ax1, bx1));
          const oy = Math.max(0, Math.min(ay2, by2) - Math.max(ay1, by1));
          return ox * oy;
        };

        projectedSeats.forEach(({ vSeat, el, bEl, inFront, rawX, rawY }) => {
          if (!inFront || w <= 0 || h <= 0) {
            if (el) el.style.opacity = '0';
            if (bEl && w > 0 && h > 0) {
              const bw = Math.max(120, Math.min(w - edgePad * 2, bEl.offsetWidth || 204));
              const bh = Math.max(36, bEl.offsetHeight || 54);
              const fallbackLeft =
                vSeat === 1
                  ? Math.max(edgePad, w - bw - edgePad)
                  : vSeat === 3
                    ? edgePad
                    : Math.max(edgePad, (w - bw) / 2);
              const fallbackTop = Math.min(
                Math.max(topBarSafeY, bottomSafeY - bh),
                topBarSafeY + 6,
              );
              placedRects.push({
                x1: fallbackLeft,
                y1: fallbackTop,
                x2: fallbackLeft + bw,
                y2: fallbackTop + bh,
              });
              bEl.style.transform = `translate3d(${fallbackLeft.toFixed(1)}px, ${fallbackTop.toFixed(1)}px, 0)`;
              bEl.style.opacity = '1';
            } else if (bEl) {
              bEl.style.opacity = '0';
            }
            return;
          }

          // Overhead nameplate tracks strictly above the player's actual 3D head
          if (el) {
            const nameOnScreen =
              rawX >= -180 && rawX <= w + 180 && rawY >= -80 && rawY <= h + 160;
            if (nameOnScreen) {
              el.style.transform = `translate3d(${rawX.toFixed(1)}px, ${rawY.toFixed(1)}px, 0) translate(-50%, -100%)`;
              el.style.opacity = '1';
            } else {
              el.style.opacity = '0';
            }
          }

          // Floating speech text stays safely beside or above character—never overlapping face/torso
          if (bEl) {
            const bw = Math.max(120, Math.min(w - edgePad * 2, bEl.offsetWidth || 208));
            const bh = Math.max(36, bEl.offsetHeight || 56);
            const rawNameH = el ? el.offsetHeight : 42;
            const nameH = rawNameH > 0 ? Math.max(36, rawNameH) : 4;
            const sidePad = w < 640 ? 64 : 84;

            const candidates: Array<{ x: number; y: number }> = [
              // 1. Directly above nameplate if comfortably below top bar
              { x: rawX - bw / 2, y: rawY - nameH - bh - 10 },
              // 2. Beside head/shoulder on the inward-safe side
              ...(vSeat === 1
                ? [
                    { x: rawX - sidePad - bw, y: rawY - 12 },
                    { x: rawX - sidePad - bw, y: topBarSafeY + 6 },
                    { x: rawX + sidePad, y: rawY - 12 },
                  ]
                : vSeat === 3
                  ? [
                      { x: rawX + sidePad, y: rawY - 12 },
                      { x: rawX + sidePad, y: topBarSafeY + 6 },
                      { x: rawX - sidePad - bw, y: rawY - 12 },
                    ]
                  : [
                      { x: rawX - sidePad - bw, y: topBarSafeY + 4 },
                      { x: rawX + sidePad, y: topBarSafeY + 4 },
                      { x: rawX - sidePad - bw, y: rawY + 8 },
                      { x: rawX + sidePad, y: rawY + 8 },
                    ]),
              // 3. Upper viewport corners far from center Seat 2
              { x: edgePad, y: topBarSafeY + 4 },
              { x: Math.max(edgePad, w - bw - edgePad), y: topBarSafeY + 4 },
            ];

            let bestLeft = candidates[0].x;
            let bestTop = candidates[0].y;
            let bestPenalty = Infinity;

            for (let idx = 0; idx < candidates.length; idx++) {
              const cx = THREE.MathUtils.clamp(candidates[idx].x, edgePad, Math.max(edgePad, w - bw - edgePad));
              const cy = THREE.MathUtils.clamp(candidates[idx].y, topBarSafeY, Math.max(topBarSafeY, bottomSafeY - bh));
              const x2 = cx + bw;
              const y2 = cy + bh;

              let penalty = idx * 12; // mild preference for earlier natural positions

              // Heavily penalize overlapping any character face/body/nameplate
              for (const cr of charExclusionRects) {
                penalty += rectOverlapArea(cx, cy, x2, y2, cr.x1, cr.y1, cr.x2, cr.y2) * 10;
              }
              // Penalize overlapping previously placed speech text
              for (const pr of placedRects) {
                penalty += rectOverlapArea(cx, cy, x2, y2, pr.x1 - 6, pr.y1 - 6, pr.x2 + 6, pr.y2 + 6) * 8;
              }
              // Avoid table cards panel (vertical left strip on mobile, top-right on desktop)
              if (hasTableCards) {
                if (w < 640) {
                  penalty += rectOverlapArea(cx, cy, x2, y2, 0, 80, 86, 360) * 6;
                } else {
                  penalty += rectOverlapArea(cx, cy, x2, y2, w - 285, 0, w, 160) * 6;
                }
              }
              // Avoid center modals when visible
              if (hasCenterCard) {
                penalty += rectOverlapArea(cx, cy, x2, y2, w * 0.25, h * 0.30, w * 0.75, h * 0.85) * 6;
              }

              if (penalty < bestPenalty) {
                bestPenalty = penalty;
                bestLeft = cx;
                bestTop = cy;
              }
            }

            placedRects.push({
              x1: bestLeft,
              y1: bestTop,
              x2: bestLeft + bw,
              y2: bestTop + bh,
            });

            bEl.style.transform = `translate3d(${bestLeft.toFixed(1)}px, ${bestTop.toFixed(1)}px, 0)`;
            bEl.style.opacity = '1';
          }
        });
      }

      // Project vertical cut-level bar beside the 3D card bundle & Cut button below it
      const cutEl = this.callbacks.getCutLevelElement?.();
      const cutActionEl = this.callbacks.getCutActionElement?.();
      const w = this.container.clientWidth;
      const h = this.container.clientHeight;
      const isLocalCutting =
        this.snapshot.phase === 'cutting' &&
        this.snapshot.turnSeat === this.snapshot.mySeat &&
        !this.cards3D.isCutSwapActive() &&
        w > 0 &&
        h > 0;

      if (cutEl) {
        if (!isLocalCutting) {
          cutEl.style.opacity = '0';
          cutEl.style.pointerEvents = 'none';
        } else {
          _camRight.setFromMatrixColumn(this.cameraRig.camera.matrixWorld, 0).normalize();
          _projVec.set(0, 0.765, 0.44).addScaledVector(_camRight, 0.145);
          _projVec.project(this.cameraRig.camera);
          if (_projVec.z >= -1 && _projVec.z <= 1) {
            const rawX = (_projVec.x * 0.5 + 0.5) * w;
            const rawY = (-_projVec.y * 0.5 + 0.5) * h;
            const clampedX = THREE.MathUtils.clamp(rawX, 54, Math.max(54, w - 62));
            const clampedY = THREE.MathUtils.clamp(rawY, 128, Math.max(128, h - 140));
            cutEl.style.transform = `translate3d(${clampedX.toFixed(1)}px, ${clampedY.toFixed(1)}px, 0) translate(0, -50%)`;
            cutEl.style.opacity = '1';
            cutEl.style.pointerEvents = 'auto';
          } else {
            cutEl.style.opacity = '0';
            cutEl.style.pointerEvents = 'none';
          }
        }
      }

      if (cutActionEl) {
        if (!isLocalCutting) {
          cutActionEl.style.opacity = '0';
          cutActionEl.style.pointerEvents = 'none';
        } else {
          _projVec.set(0, 0.735, 0.585);
          _projVec.project(this.cameraRig.camera);
          if (_projVec.z >= -1 && _projVec.z <= 1) {
            const rawX = (_projVec.x * 0.5 + 0.5) * w;
            const rawY = (-_projVec.y * 0.5 + 0.5) * h;
            const clampedX = THREE.MathUtils.clamp(rawX, 90, Math.max(90, w - 90));
            const clampedY = THREE.MathUtils.clamp(rawY, 120, Math.max(120, h - 68));
            cutActionEl.style.transform = `translate3d(${clampedX.toFixed(1)}px, ${clampedY.toFixed(1)}px, 0) translate(-50%, -50%)`;
            cutActionEl.style.opacity = '1';
            cutActionEl.style.pointerEvents = 'auto';
          } else {
            cutActionEl.style.opacity = '0';
            cutActionEl.style.pointerEvents = 'none';
          }
        }
      }

      // Project Shuffle / Mix button beside Seat 0's card bundle when local player is dealer
      const shuffleEl = this.callbacks.getShuffleActionElement?.();
      if (shuffleEl) {
        const canLocalShuffle =
          this.snapshot.phase === 'shuffling' &&
          this.snapshot.dealerSeat === this.snapshot.mySeat &&
          !this.cards3D.isLocalShuffleActive() &&
          w > 0 &&
          h > 0;
        if (!canLocalShuffle) {
          shuffleEl.style.opacity = '0';
          shuffleEl.style.pointerEvents = 'none';
        } else {
          _camRight.setFromMatrixColumn(this.cameraRig.camera.matrixWorld, 0).normalize();
          _projVec.set(0, 0.76, 0.44).addScaledVector(_camRight, 0.148);
          _projVec.project(this.cameraRig.camera);
          if (_projVec.z >= -1 && _projVec.z <= 1) {
            const rawX = (_projVec.x * 0.5 + 0.5) * w;
            const rawY = (-_projVec.y * 0.5 + 0.5) * h;
            const clampedX = THREE.MathUtils.clamp(rawX, 60, Math.max(60, w - 125));
            const clampedY = THREE.MathUtils.clamp(rawY, 115, Math.max(115, h - 95));
            shuffleEl.style.transform = `translate3d(${clampedX.toFixed(1)}px, ${clampedY.toFixed(1)}px, 0) translate(0, -50%)`;
            shuffleEl.style.opacity = '1';
            shuffleEl.style.pointerEvents = 'auto';
          } else {
            shuffleEl.style.opacity = '0';
            shuffleEl.style.pointerEvents = 'none';
          }
        }
      }

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.unbindEvents();

    ([0, 1, 2, 3] as SeatIndex[]).forEach((s) => {
      this.characters[s]?.dispose();
    });
    this.fpArmRig?.dispose();
    this.fpCardHandsRig?.dispose();
    this.fpUnifiedHandsRig?.dispose();
    this.fpBodyRig?.dispose();
    this.servant.dispose();
    this.roomLife.dispose();
    this.cards3D.dispose();
    this.teaSnacks3D.dispose();
    this.room?.dispose();
    this.textures.dispose();
    this.envRT?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
