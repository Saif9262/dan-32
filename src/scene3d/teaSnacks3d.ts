import * as THREE from 'three';
import type { SeatIndex, TeaSnackItemId, TeaSnackTrayState } from '../types/game.ts';
import { paint2DHandCanvas } from './characters2d.ts';

export interface TeaSnack3DController {
  trayGroup: THREE.Group;
  firstPersonHandGroup: THREE.Group;
  setFirstPersonAppearance: (skinTone: string, clothingColor: string) => void;
  triggerServantOrder: () => void;
  triggerServantAnimation: () => void;
  triggerClearTray: () => void;
  syncTrayItems: (state: TeaSnackTrayState) => void;
  startFirstPersonConsume: (item: TeaSnackItemId) => void;
  cancelFirstPersonHold: () => void;
  isHoldingItem: () => boolean;
  getInteractables: () => THREE.Object3D[];
  respondToServant: (needMore: boolean) => void;
  respondToDoorAsk: (wantSnacks: boolean) => void;
  setOnServantAsk: (cb: (asking: boolean) => void) => void;
  setOnServantDoorAsk: (cb: (asking: boolean) => void) => void;
  setOnTrayServed: (cb: () => void) => void;
  setOnAutoClearTray: (cb: () => void) => void;
  setOnPreparationStatus: (cb: (preparing: boolean, secondsRemaining: number) => void) => void;
  setGameActiveForIdle: (active: boolean) => void;
  isBusy: () => boolean;
  update: (
    elapsed: number,
    delta: number,
    doorPivot: THREE.Group,
    servantRoot: THREE.Group,
    servantLegs: { left: THREE.Group; right: THREE.Group },
    servantTorso: THREE.Group,
    servantHead: THREE.Group,
    servantTrayAnchor: THREE.Group,
    servantArms?: { left: THREE.Group; right: THREE.Group },
    externalServantActive?: boolean,
  ) => void;
  dispose: () => void;
}

const SEAT_CUP_POSITIONS: Record<SeatIndex, [number, number, number]> = {
  0: [0.34, 0.733, 0.52],
  1: [0.52, 0.733, -0.34],
  2: [-0.34, 0.733, -0.52],
  3: [-0.52, 0.733, 0.34],
};

const SEAT_SNACK_POSITIONS: Record<SeatIndex, [number, number, number]> = {
  0: [0.44, 0.733, 0.42],
  1: [0.42, 0.733, -0.44],
  2: [-0.44, 0.733, -0.42],
  3: [-0.42, 0.733, 0.44],
};

// Clockwise serving loop from the doorway around the BACK of all 4 seated players
const SERVE_ORDER: SeatIndex[] = [1, 0, 3, 2];

const SERVE_STAND_POS: Record<SeatIndex, THREE.Vector3> = {
  0: new THREE.Vector3(0.48, 0, 1.62),
  1: new THREE.Vector3(1.66, 0, -0.34),
  2: new THREE.Vector3(-0.48, 0, -1.62),
  3: new THREE.Vector3(-1.66, 0, 0.34),
};

// Corner waypoints outside the chairs (chairs stop at ±1.43m, walls at ±3.7m)
const CORNER_BEFORE_SEAT: Partial<Record<SeatIndex, THREE.Vector3>> = {
  0: new THREE.Vector3(1.74, 0, 1.66),
  3: new THREE.Vector3(-1.74, 0, 1.66),
  2: new THREE.Vector3(-1.74, 0, -1.66),
};

const DOOR_WAYPOINTS: THREE.Vector3[] = [
  new THREE.Vector3(3.4, 0, -2.0),
  new THREE.Vector3(2.45, 0, -1.6),
  new THREE.Vector3(1.76, 0, -1.55),
];

const _tmpVec = new THREE.Vector3();
const _tmpTarget = new THREE.Vector3();

function computeCornerWalk(
  outPos: THREE.Vector3,
  from: THREE.Vector3,
  corner: THREE.Vector3 | undefined,
  to: THREE.Vector3,
  t: number,
): number {
  const clamped = THREE.MathUtils.clamp(t, 0, 1);
  if (!corner) {
    outPos.lerpVectors(from, to, clamped);
    return Math.atan2(to.x - from.x, to.z - from.z);
  }
  const len1 = from.distanceTo(corner);
  const len2 = corner.distanceTo(to);
  const total = Math.max(0.001, len1 + len2);
  const split = len1 / total;
  if (clamped <= split) {
    const segT = split > 0 ? clamped / split : 1;
    outPos.lerpVectors(from, corner, segT);
    return Math.atan2(corner.x - from.x, corner.z - from.z);
  }
  const segT = split < 1 ? (clamped - split) / (1 - split) : 1;
  outPos.lerpVectors(corner, to, segT);
  return Math.atan2(to.x - corner.x, to.z - corner.z);
}

export function createTeaSnack3DController(scene: THREE.Scene): TeaSnack3DController {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  // Brass serving tray ALWAYS carried by the servant (never left on the card table!)
  const trayGroup = new THREE.Group();
  trayGroup.visible = false;

  const brassMat = track(
    new THREE.MeshStandardMaterial({ color: 0xc99c3c, roughness: 0.28, metalness: 0.85 }),
  );
  const ceramicMat = track(
    new THREE.MeshStandardMaterial({ color: 0xf7f2e8, roughness: 0.22, metalness: 0.04 }),
  );
  const teaMat = track(
    new THREE.MeshStandardMaterial({ color: 0xb67845, roughness: 0.18, metalness: 0.05 }),
  );
  const glassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xd9f1ff,
      roughness: 0.08,
      metalness: 0.02,
      transmission: 0.65,
      transparent: true,
      opacity: 0.72,
    }),
  );
  const waterMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x99d9f5,
      roughness: 0.12,
      transparent: true,
      opacity: 0.78,
    }),
  );
  const pastryMat = track(new THREE.MeshStandardMaterial({ color: 0xc68635, roughness: 0.72 }));
  const darkFryMat = track(new THREE.MeshStandardMaterial({ color: 0x8f4e22, roughness: 0.78 }));
  const sweetMat = track(new THREE.MeshStandardMaterial({ color: 0x7c3416, roughness: 0.38 }));
  const biscuitMat = track(new THREE.MeshStandardMaterial({ color: 0xd9a85b, roughness: 0.68 }));

  // Brass serving tray base + rim
  const trayBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.21, 0.015, 24)), brassMat);
  trayBase.position.y = 0.008;
  trayBase.receiveShadow = true;
  trayBase.castShadow = true;
  const trayRim = new THREE.Mesh(track(new THREE.TorusGeometry(0.235, 0.011, 8, 28)), brassMat);
  trayRim.rotation.x = Math.PI / 2;
  trayRim.position.y = 0.018;
  trayGroup.add(trayBase, trayRim);

  // Decorative items carried ON the servant's tray before being placed at each seat
  const trayTeaCups: THREE.Group[] = [];
  const trayWaterGlasses: THREE.Group[] = [];
  const traySnackBites: THREE.Mesh[] = [];

  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const r = 0.11;

    const tCup = new THREE.Group();
    tCup.position.set(Math.cos(ang) * r, 0.018, Math.sin(ang) * r);
    const tSaucer = new THREE.Mesh(track(new THREE.CylinderGeometry(0.036, 0.024, 0.006, 12)), ceramicMat);
    const tBody = new THREE.Mesh(track(new THREE.CylinderGeometry(0.025, 0.018, 0.042, 12)), ceramicMat);
    tBody.position.y = 0.022;
    const tLiq = new THREE.Mesh(track(new THREE.CircleGeometry(0.022, 10)), teaMat);
    tLiq.rotation.x = -Math.PI / 2;
    tLiq.position.y = 0.04;
    tCup.add(tSaucer, tBody, tLiq);
    trayGroup.add(tCup);
    trayTeaCups.push(tCup);

    const tGlass = new THREE.Group();
    tGlass.position.set(Math.cos(ang) * 0.095, 0.018, Math.sin(ang) * 0.095);
    const tgBody = new THREE.Mesh(track(new THREE.CylinderGeometry(0.028, 0.022, 0.088, 14)), glassMat);
    tgBody.position.y = 0.044;
    const tgWat = new THREE.Mesh(track(new THREE.CylinderGeometry(0.024, 0.02, 0.064, 12)), waterMat);
    tgWat.position.y = 0.034;
    tGlass.add(tgBody, tgWat);
    trayGroup.add(tGlass);
    trayWaterGlasses.push(tGlass);

    const tSnack = new THREE.Mesh(track(new THREE.ConeGeometry(0.022, 0.034, 3)), pastryMat);
    tSnack.position.set(Math.cos(ang + 0.5) * 0.052, 0.034, Math.sin(ang + 0.5) * 0.052);
    trayGroup.add(tSnack);
    traySnackBites.push(tSnack);
  }
  scene.add(trayGroup);

  // Per-seat table settings (each seat gets its own cup+saucer, individual snack saucer, or water glass)
  const seatSpots: Record<
    SeatIndex,
    {
      cupGroup: THREE.Group;
      cupLiquid: THREE.Mesh;
      cupInteractables: THREE.Object3D[];
      snackPlateGroup: THREE.Group;
      snackItems: Array<{ mesh: THREE.Mesh; item: TeaSnackItemId }>;
      waterGlassGroup: THREE.Group;
      waterFill: THREE.Mesh;
      waterInteractables: THREE.Object3D[];
      served: boolean;
    }
  > = {} as never;

  const steamParticles: Array<{
    mesh: THREE.Mesh;
    offset: number;
    baseX: number;
    baseY: number;
    baseZ: number;
    seat: SeatIndex;
  }> = [];
  const steamGeo = track(new THREE.SphereGeometry(0.012, 6, 6));
  const steamMat = track(
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.22, depthWrite: false }),
  );

  ([0, 1, 2, 3] as SeatIndex[]).forEach((seat) => {
    const [cx, cy, cz] = SEAT_CUP_POSITIONS[seat];
    const [sx, sy, sz] = SEAT_SNACK_POSITIONS[seat];

    // 1. Individual Teacup + Saucer
    const cupGroup = new THREE.Group();
    cupGroup.position.set(cx, cy, cz);
    cupGroup.visible = false;

    const saucer = new THREE.Mesh(track(new THREE.CylinderGeometry(0.046, 0.03, 0.008, 16)), ceramicMat);
    saucer.receiveShadow = true;
    saucer.userData = { action: 'consume_item', item: 'tea' };
    saucer.layers.enable(1);

    const body = new THREE.Mesh(track(new THREE.CylinderGeometry(0.031, 0.022, 0.05, 16)), ceramicMat);
    body.position.y = 0.027;
    body.castShadow = true;
    body.userData = { action: 'consume_item', item: 'tea' };
    body.layers.enable(1);

    const handle = new THREE.Mesh(track(new THREE.TorusGeometry(0.013, 0.0036, 6, 10, Math.PI)), ceramicMat);
    handle.rotation.z = -Math.PI * 0.5;
    handle.position.set(0.029, 0.028, 0);

    const cupLiquid = new THREE.Mesh(track(new THREE.CircleGeometry(0.027, 12)), teaMat);
    cupLiquid.rotation.x = -Math.PI / 2;
    cupLiquid.position.y = 0.046;
    cupLiquid.userData = { action: 'consume_item', item: 'tea' };
    cupLiquid.layers.enable(1);

    cupGroup.add(saucer, body, handle, cupLiquid);
    scene.add(cupGroup);

    for (let s = 0; s < 3; s++) {
      const puff = new THREE.Mesh(steamGeo, steamMat);
      puff.position.set(cx, cy + 0.068 + s * 0.035, cz);
      puff.visible = false;
      scene.add(puff);
      steamParticles.push({
        mesh: puff,
        offset: s * 0.8 + seat * 1.1,
        baseX: cx,
        baseY: cy,
        baseZ: cz,
        seat,
      });
    }

    // 2. Individual Snack Saucer (Piroj) with bite-sized Bangladeshi snacks
    const snackPlateGroup = new THREE.Group();
    snackPlateGroup.position.set(sx, sy, sz);
    snackPlateGroup.visible = false;

    const snackPlate = new THREE.Mesh(track(new THREE.CylinderGeometry(0.066, 0.048, 0.008, 18)), ceramicMat);
    snackPlate.receiveShadow = true;
    snackPlate.castShadow = true;
    snackPlateGroup.add(snackPlate);

    const singara = new THREE.Mesh(track(new THREE.ConeGeometry(0.02, 0.032, 3)), pastryMat);
    singara.position.set(-0.018, 0.02, -0.012);
    singara.userData = { action: 'consume_item', item: 'singara' };
    singara.layers.enable(1);

    const biscuit = new THREE.Mesh(track(new THREE.CylinderGeometry(0.016, 0.016, 0.007, 12)), biscuitMat);
    biscuit.position.set(0.022, 0.01, -0.014);
    biscuit.userData = { action: 'consume_item', item: 'biscuits' };
    biscuit.layers.enable(1);

    const sweet = new THREE.Mesh(track(new THREE.SphereGeometry(0.014, 10, 10)), sweetMat);
    sweet.position.set(0.014, 0.016, 0.022);
    sweet.userData = { action: 'consume_item', item: 'sweets' };
    sweet.layers.enable(1);

    const piyaju = new THREE.Mesh(track(new THREE.CylinderGeometry(0.015, 0.017, 0.009, 10)), darkFryMat);
    piyaju.position.set(-0.02, 0.01, 0.02);
    piyaju.userData = { action: 'consume_item', item: 'piyaju' };
    piyaju.layers.enable(1);

    snackPlateGroup.add(singara, biscuit, sweet, piyaju);
    scene.add(snackPlateGroup);

    // 3. Individual Drinking Water Glass
    const waterGlassGroup = new THREE.Group();
    waterGlassGroup.position.set(cx, cy, cz);
    waterGlassGroup.visible = false;

    const coaster = new THREE.Mesh(track(new THREE.CylinderGeometry(0.036, 0.034, 0.005, 14)), brassMat);
    coaster.userData = { action: 'consume_item', item: 'water' };
    coaster.layers.enable(1);

    const glassWall = new THREE.Mesh(track(new THREE.CylinderGeometry(0.029, 0.023, 0.092, 16)), glassMat);
    glassWall.position.y = 0.048;
    glassWall.castShadow = true;
    glassWall.userData = { action: 'consume_item', item: 'water' };
    glassWall.layers.enable(1);

    const waterFill = new THREE.Mesh(track(new THREE.CylinderGeometry(0.025, 0.021, 0.068, 14)), waterMat);
    waterFill.position.y = 0.038;
    waterFill.userData = { action: 'consume_item', item: 'water' };
    waterFill.layers.enable(1);

    waterGlassGroup.add(coaster, glassWall, waterFill);
    scene.add(waterGlassGroup);

    seatSpots[seat] = {
      cupGroup,
      cupLiquid,
      cupInteractables: [saucer, body, cupLiquid],
      snackPlateGroup,
      snackItems: [
        { mesh: singara, item: 'singara' },
        { mesh: biscuit, item: 'biscuits' },
        { mesh: sweet, item: 'sweets' },
        { mesh: piyaju, item: 'piyaju' },
      ],
      waterGlassGroup,
      waterFill,
      waterInteractables: [coaster, glassWall, waterFill],
      served: false,
    };
  });

  // First-person animated 2D illustrated right hand (matching card-playing hand art & outfit)
  const firstPersonHandGroup = new THREE.Group();
  firstPersonHandGroup.visible = false;

  let currentSkinTone = '#b8825c';
  let currentClothingColor = '#244238';
  let fpHandTex = new THREE.CanvasTexture(
    paint2DHandCanvas(-1, currentSkinTone, currentClothingColor, 0.88, true),
  );
  fpHandTex.colorSpace = THREE.SRGBColorSpace;
  fpHandTex.minFilter = THREE.LinearFilter;

  const fpHandMat = track(
    new THREE.MeshBasicMaterial({
      map: fpHandTex,
      transparent: true,
      alphaTest: 0.2,
      side: THREE.DoubleSide,
    }),
  );
  const fpHandPlane = new THREE.Mesh(track(new THREE.PlaneGeometry(0.24, 0.36)), fpHandMat);
  fpHandPlane.position.set(0.024, -0.055, 0.055);
  fpHandPlane.rotation.set(-0.88, -0.14, 0.22);
  fpHandPlane.renderOrder = 2;

  const fpCup = new THREE.Group();
  const fpCupBody = new THREE.Mesh(track(new THREE.CylinderGeometry(0.034, 0.025, 0.052, 14)), ceramicMat);
  const fpCupHandle = new THREE.Mesh(track(new THREE.TorusGeometry(0.013, 0.0036, 6, 10, Math.PI)), ceramicMat);
  fpCupHandle.rotation.z = -Math.PI * 0.5;
  fpCupHandle.position.set(0.029, 0.002, 0);
  const fpCupLiquid = new THREE.Mesh(track(new THREE.CircleGeometry(0.03, 12)), teaMat);
  fpCupLiquid.rotation.x = -Math.PI / 2;
  fpCupLiquid.position.y = 0.024;
  fpCup.add(fpCupBody, fpCupHandle, fpCupLiquid);
  fpCup.position.set(0.0, 0.03, -0.014);

  const fpGlass = new THREE.Group();
  const fpGlassBody = new THREE.Mesh(track(new THREE.CylinderGeometry(0.029, 0.023, 0.088, 14)), glassMat);
  const fpGlassWater = new THREE.Mesh(track(new THREE.CylinderGeometry(0.025, 0.021, 0.064, 12)), waterMat);
  fpGlassWater.position.y = -0.006;
  fpGlass.add(fpGlassBody, fpGlassWater);
  fpGlass.position.set(0.0, 0.036, -0.014);
  fpGlass.visible = false;

  const fpSnack = new THREE.Mesh(track(new THREE.ConeGeometry(0.024, 0.038, 4)), pastryMat);
  fpSnack.position.set(0.002, 0.044, -0.022);
  const fpBiscuit = new THREE.Mesh(track(new THREE.CylinderGeometry(0.022, 0.022, 0.009, 14)), biscuitMat);
  fpBiscuit.position.set(0.002, 0.044, -0.022);
  fpBiscuit.rotation.x = 0.7;
  const fpSweet = new THREE.Mesh(track(new THREE.SphereGeometry(0.018, 12, 12)), sweetMat);
  fpSweet.position.set(0.002, 0.044, -0.022);
  const fpPiyaju = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.022, 0.012, 12)), darkFryMat);
  fpPiyaju.position.set(0.002, 0.044, -0.022);
  fpPiyaju.rotation.x = 0.65;

  firstPersonHandGroup.add(fpHandPlane, fpCup, fpGlass, fpSnack, fpBiscuit, fpSweet, fpPiyaju);
  scene.add(firstPersonHandGroup);

  type FlowStage =
    | 'idle'
    | 'preparing'
    | 'entering'
    | 'serving_seats'
    | 'asking'
    | 'leaving'
    | 'clearing_entering'
    | 'picking_tray'
    | 'clearing_leaving'
    | 'door_asking';
  let flowStage: FlowStage = 'idle';
  let stageTimer = 0;
  let dishesOnTable = false;
  let teaServedMode = false;
  let waterServedMode = false;
  let snacksServedMode = false;
  let trayActiveInState = false;
  let autoClearPending = false;
  let autoClearTimer = 0;
  let noTrayIdleTimer = 0;
  let gameActiveForIdle = true;
  let lastSyncedDoorAskSeq = 0;
  let lastSyncedDoorDismissSeq = 0;
  const PREPARATION_DELAY = 3.6;
  const DOORWAY_IDLE_THRESHOLD = 75.0; // Knock periodically when table has no refreshments

  let onAskCallback: ((asking: boolean) => void) | null = null;
  let onDoorAskCallback: ((asking: boolean) => void) | null = null;
  let onTrayServedCallback: (() => void) | null = null;
  let onAutoClearTrayCallback: (() => void) | null = null;
  let onPrepCallback: ((preparing: boolean, secondsRemaining: number) => void) | null = null;

  let currentCounts: Record<TeaSnackItemId, number> = {
    tea: 0,
    water: 0,
    biscuits: 0,
    singara: 0,
    nimki: 0,
    piyaju: 0,
    beguni: 0,
    sweets: 0,
  };

  let fpConsumeActive = false;
  let fpConsumeTime = 0;

  const getSnacksRemaining = () =>
    (currentCounts.biscuits ?? 0) +
    (currentCounts.singara ?? 0) +
    (currentCounts.nimki ?? 0) +
    (currentCounts.piyaju ?? 0) +
    (currentCounts.beguni ?? 0) +
    (currentCounts.sweets ?? 0);

  const syncVisuals = () => {
    const snacksLeft = getSnacksRemaining();
    const isWaterOrder = currentCounts.water > 0 && currentCounts.tea === 0 && snacksLeft === 0;

    // Update servant tray items depending on whether servant is still carrying unserved dishes
    SERVE_ORDER.forEach((seat, idx) => {
      const spot = seatSpots[seat];
      const onTray = !spot.served && flowStage !== 'clearing_entering' && flowStage !== 'clearing_leaving';
      trayTeaCups[idx].visible = onTray && !isWaterOrder && (teaServedMode || currentCounts.tea > 0);
      traySnackBites[idx].visible = onTray && !isWaterOrder && (snacksServedMode || snacksLeft > 0);
      trayWaterGlasses[idx].visible = onTray && (isWaterOrder || waterServedMode);

      if (spot.served) {
        spot.cupGroup.visible = teaServedMode || currentCounts.tea > 0;
        spot.cupLiquid.visible = currentCounts.tea > seat || (currentCounts.tea > 0 && seat === 0);

        spot.waterGlassGroup.visible = waterServedMode || currentCounts.water > 0;
        spot.waterFill.visible = currentCounts.water > seat || (currentCounts.water > 0 && seat === 0);

        spot.snackPlateGroup.visible = snacksServedMode || snacksLeft > 0;
        spot.snackItems.forEach((entry, sIdx) => {
          const itemCount = currentCounts[entry.item] ?? 0;
          entry.mesh.visible = itemCount > seat || (snacksLeft > seat * 2 + sIdx && itemCount > 0);
        });
      } else {
        spot.cupGroup.visible = false;
        spot.snackPlateGroup.visible = false;
        spot.waterGlassGroup.visible = false;
      }
    });

    steamParticles.forEach((p) => {
      const spot = seatSpots[p.seat];
      p.mesh.visible = spot.served && spot.cupGroup.visible && spot.cupLiquid.visible;
    });
  };

  syncVisuals();

  const _pathPos = new THREE.Vector3();
  const getDoorPath = (t: number, reverse = false): { pos: THREE.Vector3; yaw: number } => {
    const clampedT = THREE.MathUtils.clamp(reverse ? 1 - t : t, 0, 1);
    const totalSegments = DOOR_WAYPOINTS.length - 1;
    const scaled = clampedT * totalSegments;
    const segIdx = Math.min(totalSegments - 1, Math.floor(scaled));
    const segFrac = scaled - segIdx;
    const pA = DOOR_WAYPOINTS[segIdx];
    const pB = DOOR_WAYPOINTS[segIdx + 1];
    _pathPos.lerpVectors(pA, pB, segFrac);
    const dirX = reverse ? pA.x - pB.x : pB.x - pA.x;
    const dirZ = reverse ? pA.z - pB.z : pB.z - pA.z;
    return { pos: _pathPos, yaw: Math.atan2(dirX, dirZ) };
  };

  const resetAllSpots = () => {
    ([0, 1, 2, 3] as SeatIndex[]).forEach((s) => {
      seatSpots[s].served = false;
      seatSpots[s].cupGroup.visible = false;
      seatSpots[s].snackPlateGroup.visible = false;
      seatSpots[s].waterGlassGroup.visible = false;
    });
    dishesOnTable = false;
    teaServedMode = false;
    waterServedMode = false;
    snacksServedMode = false;
    syncVisuals();
  };

  const startClearingFlow = () => {
    if (
      flowStage === 'clearing_entering' ||
      flowStage === 'picking_tray' ||
      flowStage === 'clearing_leaving'
    ) {
      return;
    }
    if (!dishesOnTable && !([0, 1, 2, 3] as SeatIndex[]).some((s) => seatSpots[s].served)) {
      return;
    }
    autoClearPending = false;
    noTrayIdleTimer = 0;
    onAskCallback?.(false);
    onDoorAskCallback?.(false);
    flowStage = 'clearing_entering';
    stageTimer = 0;
  };

  return {
    trayGroup,
    firstPersonHandGroup,
    setFirstPersonAppearance: (skinTone: string, clothingColor: string) => {
      if (currentSkinTone === skinTone && currentClothingColor === clothingColor) return;
      currentSkinTone = skinTone;
      currentClothingColor = clothingColor;
      const nextTex = new THREE.CanvasTexture(
        paint2DHandCanvas(-1, currentSkinTone, currentClothingColor, 0.88, true),
      );
      nextTex.colorSpace = THREE.SRGBColorSpace;
      nextTex.minFilter = THREE.LinearFilter;
      fpHandTex.dispose();
      fpHandTex = nextTex;
      fpHandMat.map = fpHandTex;
      fpHandMat.needsUpdate = true;
    },
    triggerServantOrder: () => {
      autoClearPending = false;
      noTrayIdleTimer = 0;
      onDoorAskCallback?.(false);
      resetAllSpots();
      flowStage = 'preparing';
      stageTimer = 0;
      onPrepCallback?.(true, Math.ceil(PREPARATION_DELAY));
    },
    triggerServantAnimation: () => {
      autoClearPending = false;
      noTrayIdleTimer = 0;
      onDoorAskCallback?.(false);
      resetAllSpots();
      flowStage = 'preparing';
      stageTimer = 0;
      onPrepCallback?.(true, Math.ceil(PREPARATION_DELAY));
    },
    triggerClearTray: () => {
      startClearingFlow();
    },
    syncTrayItems: (state: TeaSnackTrayState) => {
      currentCounts = { ...state.items };
      trayActiveInState = state.active;

      const snacksRemaining = getSnacksRemaining();
      if (state.active) {
        if (currentCounts.tea > 0) teaServedMode = true;
        if (currentCounts.water > 0) waterServedMode = true;
        if (snacksRemaining > 0) snacksServedMode = true;
      }

      const allConsumed =
        state.active &&
        dishesOnTable &&
        flowStage === 'idle' &&
        !autoClearPending &&
        currentCounts.tea === 0 &&
        currentCounts.water === 0 &&
        snacksRemaining === 0;

      if (allConsumed) {
        autoClearPending = true;
        autoClearTimer = 1.6;
      }

      const askSeq = state.doorAskSeq ?? 0;
      if (askSeq > lastSyncedDoorAskSeq) {
        lastSyncedDoorAskSeq = askSeq;
        if (state.doorAsking && flowStage === 'idle' && !dishesOnTable && !state.active) {
          noTrayIdleTimer = 0;
          flowStage = 'door_asking';
          stageTimer = 0;
          onDoorAskCallback?.(true);
        }
      }
      const dismissSeq = state.doorDismissSeq ?? 0;
      if (dismissSeq > lastSyncedDoorDismissSeq) {
        lastSyncedDoorDismissSeq = dismissSeq;
        if (flowStage === 'door_asking') {
          noTrayIdleTimer = 0;
          flowStage = 'idle';
          onDoorAskCallback?.(false);
        }
      }

      syncVisuals();
    },
    startFirstPersonConsume: (item: TeaSnackItemId) => {
      fpConsumeActive = true;
      fpConsumeTime = 0;
      firstPersonHandGroup.visible = true;
      firstPersonHandGroup.position.set(0.32, 0.76, 0.5);
      firstPersonHandGroup.rotation.set(0, -0.22, 0);
      fpCup.visible = item === 'tea';
      fpGlass.visible = item === 'water';
      fpSnack.visible = item === 'singara' || item === 'nimki' || item === 'beguni';
      fpBiscuit.visible = item === 'biscuits';
      fpSweet.visible = item === 'sweets';
      fpPiyaju.visible = item === 'piyaju';
    },
    cancelFirstPersonHold: () => {
      fpConsumeActive = false;
      firstPersonHandGroup.visible = false;
    },
    isHoldingItem: () => fpConsumeActive,
    getInteractables: () => {
      const interactables: THREE.Object3D[] = [];
      const s0 = seatSpots[0];
      if (s0.served) {
        if (s0.cupGroup.visible && currentCounts.tea > 0) {
          interactables.push(...s0.cupInteractables);
        }
        if (s0.waterGlassGroup.visible && currentCounts.water > 0) {
          interactables.push(...s0.waterInteractables);
        }
        if (s0.snackPlateGroup.visible) {
          s0.snackItems.forEach((entry) => {
            if (entry.mesh.visible && (currentCounts[entry.item] ?? 0) > 0) {
              interactables.push(entry.mesh);
            }
          });
        }
      }
      return interactables;
    },
    respondToServant: (needMore: boolean) => {
      if (flowStage !== 'asking') return;
      onAskCallback?.(false);
      flowStage = 'leaving';
      stageTimer = 0;
      if (needMore) {
        setTimeout(() => {
          flowStage = 'preparing';
          stageTimer = 0;
          onPrepCallback?.(true, Math.ceil(PREPARATION_DELAY));
        }, 5600);
      }
    },
    respondToDoorAsk: (wantSnacks: boolean) => {
      if (flowStage !== 'door_asking') return;
      onDoorAskCallback?.(false);
      noTrayIdleTimer = 0;
      flowStage = 'idle';
      if (!wantSnacks) {
        servantRootVisibleOff();
      }
      function servantRootVisibleOff() {
        // Servant visibility clears on next update tick when idle
      }
    },
    setOnServantAsk: (cb) => {
      onAskCallback = cb;
    },
    setOnServantDoorAsk: (cb) => {
      onDoorAskCallback = cb;
    },
    setOnTrayServed: (cb) => {
      onTrayServedCallback = cb;
    },
    setOnAutoClearTray: (cb) => {
      onAutoClearTrayCallback = cb;
    },
    setOnPreparationStatus: (cb) => {
      onPrepCallback = cb;
    },
    setGameActiveForIdle: (active) => {
      gameActiveForIdle = active;
    },
    isBusy: () => flowStage !== 'idle',
    update: (
      elapsed,
      delta,
      doorPivot,
      servantRoot,
      servantLegs,
      servantTorso,
      servantHead,
      servantTrayAnchor,
      servantArms,
      externalServantActive = false,
    ) => {
      // 1. Steam animation above cups that still have hot tea
      for (const p of steamParticles) {
        if (!p.mesh.visible) continue;
        const cycle = (elapsed * 0.45 + p.offset) % 1;
        p.mesh.position.y = p.baseY + 0.065 + cycle * 0.14;
        p.mesh.position.x = p.baseX + Math.sin(elapsed * 2 + p.offset) * 0.012;
        p.mesh.scale.setScalar(0.6 + cycle * 0.9);
      }

      // 2. Servant state machine
      if (flowStage === 'idle') {
        trayGroup.visible = false;
        if (!externalServantActive) {
          servantRoot.visible = false;
          doorPivot.rotation.y = THREE.MathUtils.damp(doorPivot.rotation.y, 0, 6, delta);
          if (servantArms) {
            servantArms.left.rotation.set(0, 0, 0);
            servantArms.right.rotation.set(0, 0, 0);
          }
        }

        if (autoClearPending && dishesOnTable) {
          autoClearTimer -= delta;
          if (autoClearTimer <= 0) {
            autoClearPending = false;
            onAutoClearTrayCallback?.();
            startClearingFlow();
          }
        } else if (
          gameActiveForIdle &&
          !dishesOnTable &&
          !trayActiveInState
        ) {
          // Doorway check once every 5 minutes (300 seconds) when no refreshments are on table
          noTrayIdleTimer += delta;
          if (noTrayIdleTimer >= DOORWAY_IDLE_THRESHOLD) {
            noTrayIdleTimer = 0;
            flowStage = 'door_asking';
            stageTimer = 0;
            servantRoot.visible = true;
            onDoorAskCallback?.(true);
          }
        } else {
          noTrayIdleTimer = 0;
        }
      } else if (flowStage === 'door_asking') {
        stageTimer += delta;
        servantRoot.visible = true;
        trayGroup.visible = false;
        servantRoot.position.set(3.12, 0, -1.68);
        servantRoot.rotation.y = -1.08;
        servantLegs.left.rotation.x = 0;
        servantLegs.right.rotation.x = 0;
        servantTorso.rotation.x = 0.04;
        servantHead.rotation.set(0.05, Math.sin(elapsed * 1.6) * 0.08, 0);
        doorPivot.rotation.y = THREE.MathUtils.damp(doorPivot.rotation.y, 1.12, 6, delta);
        if (servantArms) {
          servantArms.left.rotation.set(0.55, 0, 0);
          servantArms.right.rotation.set(-0.32 + Math.sin(elapsed * 2.6) * 0.06, -0.15, -0.08);
        }
        if (stageTimer > 20.0) {
          onDoorAskCallback?.(false);
          noTrayIdleTimer = 0;
          flowStage = 'idle';
          servantRoot.visible = false;
        }
      } else if (flowStage === 'preparing') {
        stageTimer += delta;
        const remaining = Math.max(0, Math.ceil(PREPARATION_DELAY - stageTimer));
        onPrepCallback?.(true, remaining);
        servantRoot.visible = false;
        trayGroup.visible = false;
        doorPivot.rotation.y = THREE.MathUtils.damp(doorPivot.rotation.y, 0, 6, delta);
        if (servantArms) {
          servantArms.left.rotation.set(0, 0, 0);
          servantArms.right.rotation.set(0, 0, 0);
        }
        if (stageTimer >= PREPARATION_DELAY) {
          flowStage = 'entering';
          stageTimer = 0;
          onPrepCallback?.(false, 0);
          servantRoot.visible = true;
        }
      } else if (flowStage === 'entering') {
        stageTimer += delta;
        servantRoot.visible = true;
        const walkDuration = 3.2;
        const t = Math.min(1, stageTimer / walkDuration);

        if (stageTimer < 1.1) {
          doorPivot.rotation.y = Math.sin((stageTimer / 1.1) * Math.PI * 0.5) * 1.15;
        } else if (stageTimer < 2.2) {
          doorPivot.rotation.y = (1 - (stageTimer - 1.1) / 1.1) * 1.15;
        } else {
          doorPivot.rotation.y = 0;
        }

        const { pos, yaw } = getDoorPath(t, false);
        servantRoot.position.copy(pos);
        servantRoot.rotation.y = yaw;

        const stride = Math.sin(stageTimer * 5.2) * 0.38;
        servantLegs.left.rotation.x = stride;
        servantLegs.right.rotation.x = -stride;
        servantTorso.rotation.x = 0.04;
        servantHead.rotation.set(0, 0, 0);

        trayGroup.visible = true;
        servantTrayAnchor.getWorldPosition(trayGroup.position);

        if (t >= 1) {
          flowStage = 'serving_seats';
          stageTimer = 0;
        }
      } else if (flowStage === 'serving_seats') {
        // Multi-stop walk: servant goes individually to Seats 1 -> 0 -> 3 -> 2 placing cups/plates/glasses
        stageTimer += delta;
        const stopDur = 1.45;
        const totalDur = SERVE_ORDER.length * stopDur;
        const idx = Math.min(SERVE_ORDER.length - 1, Math.floor(stageTimer / stopDur));
        const localT = (stageTimer - idx * stopDur) / stopDur;
        const targetSeat = SERVE_ORDER[idx];
        const prevPos = idx === 0 ? DOOR_WAYPOINTS[DOOR_WAYPOINTS.length - 1] : SERVE_STAND_POS[SERVE_ORDER[idx - 1]];
        const targetPos = SERVE_STAND_POS[targetSeat];

        if (localT < 0.58) {
          // Walk cleanly behind chairs via corner waypoint to next seat
          const moveT = localT / 0.58;
          const corner = CORNER_BEFORE_SEAT[targetSeat];
          servantRoot.rotation.y = computeCornerWalk(
            servantRoot.position,
            prevPos,
            corner,
            targetPos,
            moveT,
          );
          const stride = Math.sin(stageTimer * 5.4) * 0.36;
          servantLegs.left.rotation.x = stride;
          servantLegs.right.rotation.x = -stride;
          servantTorso.rotation.x = 0.04;
        } else {
          // Pause behind player and lean gently past their shoulder to set down cup/plate/glass
          const placeT = (localT - 0.58) / 0.42;
          servantRoot.position.copy(targetPos);
          const [cx, , cz] = SEAT_CUP_POSITIONS[targetSeat];
          servantRoot.rotation.y = Math.atan2(cx - targetPos.x, cz - targetPos.z);
          servantLegs.left.rotation.x = 0;
          servantLegs.right.rotation.x = 0;
          servantTorso.rotation.x = Math.sin(placeT * Math.PI) * 0.28;

          if (placeT >= 0.48 && !seatSpots[targetSeat].served) {
            seatSpots[targetSeat].served = true;
            dishesOnTable = true;
            syncVisuals();
          }
        }

        trayGroup.visible = true;
        servantTrayAnchor.getWorldPosition(trayGroup.position);

        if (stageTimer >= totalDur) {
          dishesOnTable = true;
          autoClearPending = false;
          syncVisuals();
          flowStage = 'asking';
          stageTimer = 0;
          onTrayServedCallback?.();
          onAskCallback?.(true);
        }
      } else if (flowStage === 'asking') {
        stageTimer += delta;
        servantLegs.left.rotation.x = 0;
        servantLegs.right.rotation.x = 0;
        servantTorso.rotation.x = 0;
        servantHead.rotation.y = 0.22;
        servantHead.rotation.x = -0.1;
        trayGroup.visible = true;
        servantTrayAnchor.getWorldPosition(trayGroup.position);

        if (stageTimer > 7.5) {
          onAskCallback?.(false);
          flowStage = 'leaving';
          stageTimer = 0;
        }
      } else if (flowStage === 'leaving') {
        // Servant leaves WITH the empty brass tray (tray never stays sitting on the table!)
        stageTimer += delta;
        const returnToEntryDur = 1.6;
        const doorExitDur = 3.0;
        const lastStand = SERVE_STAND_POS[SERVE_ORDER[SERVE_ORDER.length - 1]];
        const entryPoint = DOOR_WAYPOINTS[DOOR_WAYPOINTS.length - 1];

        if (stageTimer < returnToEntryDur) {
          const walkT = stageTimer / returnToEntryDur;
          servantRoot.position.lerpVectors(lastStand, entryPoint, walkT);
          servantRoot.rotation.y = Math.atan2(entryPoint.x - lastStand.x, entryPoint.z - lastStand.z);
          const stride = Math.sin(stageTimer * 5.0) * 0.36;
          servantLegs.left.rotation.x = stride;
          servantLegs.right.rotation.x = -stride;
          servantTorso.rotation.x = 0.04;
        } else {
          const t = Math.min(1, (stageTimer - returnToEntryDur) / doorExitDur);
          const { pos, yaw } = getDoorPath(t, true);
          servantRoot.position.copy(pos);
          servantRoot.rotation.y = yaw;
          const stride = Math.sin(stageTimer * 5.0) * 0.36;
          servantLegs.left.rotation.x = stride;
          servantLegs.right.rotation.x = -stride;
          servantTorso.rotation.x = 0.03;

          if (t > 0.65) {
            const doorT = (t - 0.65) / 0.35;
            doorPivot.rotation.y = Math.sin(doorT * Math.PI * 0.5) * 1.15;
          }
          if (t >= 1) {
            flowStage = 'idle';
            servantRoot.visible = false;
            trayGroup.visible = false;
            doorPivot.rotation.y = 0;
          }
        }

        trayGroup.visible = servantRoot.visible;
        servantTrayAnchor.getWorldPosition(trayGroup.position);
      } else if (flowStage === 'clearing_entering') {
        // Servant walks back in carrying the empty tray to pick up all dishes
        stageTimer += delta;
        servantRoot.visible = true;
        trayGroup.visible = true;
        const walkDuration = 3.0;
        const t = Math.min(1, stageTimer / walkDuration);

        if (stageTimer < 1.1) {
          doorPivot.rotation.y = Math.sin((stageTimer / 1.1) * Math.PI * 0.5) * 1.15;
        } else if (stageTimer < 2.2) {
          doorPivot.rotation.y = (1 - (stageTimer - 1.1) / 1.1) * 1.15;
        } else {
          doorPivot.rotation.y = 0;
        }

        const { pos, yaw } = getDoorPath(t, false);
        servantRoot.position.copy(pos);
        servantRoot.rotation.y = yaw;
        const stride = Math.sin(stageTimer * 5.2) * 0.38;
        servantLegs.left.rotation.x = stride;
        servantLegs.right.rotation.x = -stride;
        servantTorso.rotation.x = 0.03;
        servantHead.rotation.set(0, 0, 0);

        servantTrayAnchor.getWorldPosition(trayGroup.position);

        if (t >= 1) {
          flowStage = 'picking_tray';
          stageTimer = 0;
        }
      } else if (flowStage === 'picking_tray') {
        // Servant collects dishes from Seats 1 -> 0 -> 3 -> 2 back onto the tray
        stageTimer += delta;
        const stopDur = 1.1;
        const totalDur = SERVE_ORDER.length * stopDur;
        const idx = Math.min(SERVE_ORDER.length - 1, Math.floor(stageTimer / stopDur));
        const localT = (stageTimer - idx * stopDur) / stopDur;
        const targetSeat = SERVE_ORDER[idx];
        const prevPos = idx === 0 ? DOOR_WAYPOINTS[DOOR_WAYPOINTS.length - 1] : SERVE_STAND_POS[SERVE_ORDER[idx - 1]];
        const targetPos = SERVE_STAND_POS[targetSeat];

        if (localT < 0.58) {
          const moveT = localT / 0.58;
          const corner = CORNER_BEFORE_SEAT[targetSeat];
          servantRoot.rotation.y = computeCornerWalk(
            servantRoot.position,
            prevPos,
            corner,
            targetPos,
            moveT,
          );
          const stride = Math.sin(stageTimer * 5.4) * 0.36;
          servantLegs.left.rotation.x = stride;
          servantLegs.right.rotation.x = -stride;
          servantTorso.rotation.x = 0.04;
        } else {
          const pickT = (localT - 0.58) / 0.42;
          servantRoot.position.copy(targetPos);
          const [cx, , cz] = SEAT_CUP_POSITIONS[targetSeat];
          servantRoot.rotation.y = Math.atan2(cx - targetPos.x, cz - targetPos.z);
          servantLegs.left.rotation.x = 0;
          servantLegs.right.rotation.x = 0;
          servantTorso.rotation.x = Math.sin(pickT * Math.PI) * 0.28;

          if (pickT >= 0.45 && seatSpots[targetSeat].served) {
            seatSpots[targetSeat].served = false;
            // Show collected cup/glass back on servant tray
            trayTeaCups[idx].visible = teaServedMode;
            trayWaterGlasses[idx].visible = waterServedMode && !teaServedMode;
            traySnackBites[idx].visible = false;
            seatSpots[targetSeat].cupGroup.visible = false;
            seatSpots[targetSeat].snackPlateGroup.visible = false;
            seatSpots[targetSeat].waterGlassGroup.visible = false;
          }
        }

        trayGroup.visible = true;
        servantTrayAnchor.getWorldPosition(trayGroup.position);

        if (stageTimer >= totalDur) {
          dishesOnTable = false;
          teaServedMode = false;
          waterServedMode = false;
          snacksServedMode = false;
          flowStage = 'clearing_leaving';
          stageTimer = 0;
        }
      } else if (flowStage === 'clearing_leaving') {
        stageTimer += delta;
        const returnToEntryDur = 1.4;
        const doorExitDur = 2.8;
        const lastStand = SERVE_STAND_POS[SERVE_ORDER[SERVE_ORDER.length - 1]];
        const entryPoint = DOOR_WAYPOINTS[DOOR_WAYPOINTS.length - 1];

        if (stageTimer < returnToEntryDur) {
          const walkT = stageTimer / returnToEntryDur;
          servantRoot.position.lerpVectors(lastStand, entryPoint, walkT);
          servantRoot.rotation.y = Math.atan2(entryPoint.x - lastStand.x, entryPoint.z - lastStand.z);
          const stride = Math.sin(stageTimer * 5.0) * 0.36;
          servantLegs.left.rotation.x = stride;
          servantLegs.right.rotation.x = -stride;
          servantTorso.rotation.x = 0.04;
        } else {
          const t = Math.min(1, (stageTimer - returnToEntryDur) / doorExitDur);
          const { pos, yaw } = getDoorPath(t, true);
          servantRoot.position.copy(pos);
          servantRoot.rotation.y = yaw;
          const stride = Math.sin(stageTimer * 5.0) * 0.36;
          servantLegs.left.rotation.x = stride;
          servantLegs.right.rotation.x = -stride;
          servantTorso.rotation.x = 0.04;

          if (t > 0.65) {
            const doorT = (t - 0.65) / 0.35;
            doorPivot.rotation.y = Math.sin(doorT * Math.PI * 0.5) * 1.15;
          }
          if (t >= 1) {
            flowStage = 'idle';
            servantRoot.visible = false;
            trayGroup.visible = false;
            doorPivot.rotation.y = 0;
            noTrayIdleTimer = 0;
          }
        }

        trayGroup.visible = servantRoot.visible;
        servantTrayAnchor.getWorldPosition(trayGroup.position);
      }

      // 3. First-Person 2D Hand Consume Animation
      if (fpConsumeActive) {
        fpConsumeTime += delta;
        const p = fpConsumeTime / 2.4;
        if (p >= 1) {
          fpConsumeActive = false;
          firstPersonHandGroup.visible = false;
        } else {
          const lift = Math.sin(p * Math.PI);
          firstPersonHandGroup.position.set(
            THREE.MathUtils.lerp(0.32, 0.04, lift),
            THREE.MathUtils.lerp(0.76, 1.15, lift),
            THREE.MathUtils.lerp(0.5, 0.94, lift),
          );
          firstPersonHandGroup.rotation.set(-0.24 * lift, -0.22 * (1 - lift * 0.45), 0.1 * lift);
        }
      }
    },
    dispose: () => {
      scene.remove(trayGroup);
      scene.remove(firstPersonHandGroup);
      ([0, 1, 2, 3] as SeatIndex[]).forEach((seat) => {
        const sp = seatSpots[seat];
        scene.remove(sp.cupGroup);
        scene.remove(sp.snackPlateGroup);
        scene.remove(sp.waterGlassGroup);
      });
      steamParticles.forEach((p) => scene.remove(p.mesh));
      fpHandTex.dispose();
      disposables.forEach((d) => d.dispose());
    },
  };
}
