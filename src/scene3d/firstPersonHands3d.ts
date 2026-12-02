import * as THREE from 'three';
import type {
  AnimationLevel,
  CharacterCustomization,
  GamePhase,
  ReactionExpression,
  SeatIndex,
  TeaSnackItemId,
} from '../types/game.ts';
import type { FirstPersonBodyRig } from './characters2d.ts';

export interface FirstPersonConsumeState {
  active: boolean;
  item: TeaSnackItemId | null;
  progress: number; // 0 -> 1 over ~2.4s
}

export interface FirstPersonCardPlayPose {
  active: boolean;
  stage: 'pickup' | 'place' | 'release' | 'drag';
  progress: number;
  cardPos: THREE.Vector3;
  cardRot: THREE.Euler;
}

export interface FirstPersonUnifiedPoseInput {
  handCount: number;
  handCardSizeScale: number;
  elapsed: number;
  delta: number;
  animMult: number;
  phase: GamePhase;
  isMyDealer: boolean;
  isMyTurn: boolean;
  dealerSeat: SeatIndex;
  mySeat: SeatIndex;
  phaseTime: number;
  localShuffleActive: boolean;
  localShuffleTime: number;
  cutSwapActive: boolean;
  cutSwapTime: number;
  cutStage: 'choosing' | 'dragging_upper' | 'upper_aside' | 'dragging_lower';
  cutDragOffset: THREE.Vector3;
  playPose: FirstPersonCardPlayPose | null;
  consumeState: FirstPersonConsumeState | null;
}

export interface FirstPersonUnifiedHandsRig {
  root: THREE.Group;
  updateUnifiedPose: (input: FirstPersonUnifiedPoseInput) => void;
  dispose: () => void;
}

const SEAT_DEAL_TARGETS: Record<SeatIndex, THREE.Vector3> = {
  0: new THREE.Vector3(0, 1.12, 0.92),
  1: new THREE.Vector3(0.56, 0.77, 0),
  2: new THREE.Vector3(0, 0.77, -0.56),
  3: new THREE.Vector3(-0.56, 0.77, 0),
};

function toVisualSeat(seat: SeatIndex, mySeat: SeatIndex): SeatIndex {
  return (((seat - mySeat + 4) % 4) as SeatIndex);
}

// Reusable module-scope math temporaries (zero per-frame GC allocations)
const _up = new THREE.Vector3(0, 1, 0);
const _tmpDir = new THREE.Vector3();
const _tmpMid = new THREE.Vector3();
const _tmpSide = new THREE.Vector3();
const _tmpDrop = new THREE.Vector3();
const _basisX = new THREE.Vector3();
const _basisY = new THREE.Vector3();
const _basisZ = new THREE.Vector3();
const _basisMat = new THREE.Matrix4();
const _targetQuat = new THREE.Quaternion();
const _auxVecA = new THREE.Vector3();
const _auxVecB = new THREE.Vector3();
const _auxVecC = new THREE.Vector3();

function shadeColorHex(hex: string, delta: number): string {
  const c = new THREE.Color(hex || '#b8825c');
  if (delta >= 0) {
    c.lerp(new THREE.Color('#ffffff'), Math.min(1, delta));
  } else {
    c.lerp(new THREE.Color('#18100c'), Math.min(1, -delta));
  }
  return `#${c.getHexString()}`;
}

function createSkinDetailTexture(skinHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const base = skinHex || '#b8825c';
  const warm = shadeColorHex(base, 0.08);
  const rose = new THREE.Color(base).lerp(new THREE.Color('#d47964'), 0.24);
  const crease = shadeColorHex(base, -0.14);

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, warm);
  grad.addColorStop(0.55, base);
  grad.addColorStop(1, shadeColorHex(base, -0.05));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Soft natural subsurface warmth (knuckle / fingertip flush)
  const rad = ctx.createRadialGradient(128, 128, 18, 128, 128, 120);
  rad.addColorStop(0, `rgba(${Math.round(rose.r * 255)}, ${Math.round(rose.g * 255)}, ${Math.round(rose.b * 255)}, 0.16)`);
  rad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle horizontal joint micro-creases
  ctx.strokeStyle = crease;
  ctx.globalAlpha = 0.08;
  ctx.lineWidth = 1.5;
  for (let y = 32; y < 256; y += 64) {
    ctx.beginPath();
    ctx.moveTo(16, y);
    ctx.quadraticCurveTo(128, y + 4, 240, y);
    ctx.stroke();
  }

  // Ultra-fine skin texture grain (subtle organic feel, no noise blotches)
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 420; i++) {
    const px = ((i * 73) % 251) + 2;
    const py = ((i * 137) % 251) + 2;
    ctx.globalAlpha = 0.025;
    ctx.fillRect(px, py, 1.5, 1.5);
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createFabricWeaveTexture(clothHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const base = clothHex || '#e8e0cf';
  const lighter = shadeColorHex(base, 0.06);
  const darker = shadeColorHex(base, -0.08);

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  // Crisp subtle cotton/linen weave
  ctx.lineWidth = 1;
  for (let i = 0; i < 256; i += 4) {
    ctx.strokeStyle = i % 8 === 0 ? lighter : darker;
    ctx.globalAlpha = 0.14;
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function createTaperedSegmentGeo(
  rBase: number,
  rMid: number,
  rTop: number,
  len: number,
  isTip: boolean,
): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  if (isTip) {
    pts.push(new THREE.Vector2(rBase * 0.96, 0));
    pts.push(new THREE.Vector2(rBase, len * 0.14));
    pts.push(new THREE.Vector2(rMid, len * 0.52));
    pts.push(new THREE.Vector2(rTop, len * 0.78));
    pts.push(new THREE.Vector2(rTop * 0.78, len * 0.91));
    pts.push(new THREE.Vector2(rTop * 0.42, len * 0.98));
    pts.push(new THREE.Vector2(0.0, len));
  } else {
    pts.push(new THREE.Vector2(rBase * 0.92, 0));
    pts.push(new THREE.Vector2(rBase, len * 0.16));
    pts.push(new THREE.Vector2(rMid, len * 0.5));
    pts.push(new THREE.Vector2(rTop, len * 0.88));
    pts.push(new THREE.Vector2(rTop * 0.9, len));
  }
  const geo = new THREE.LatheGeometry(pts, 14);
  geo.computeVertexNormals();
  return geo;
}

function createSculptedForearmGeo(rWrist: number, rMid: number, rElbow: number, len: number): THREE.LatheGeometry {
  // Lathe centered along [-len/2, +len/2] so orientSegment scales cleanly from start -> end
  const h = len * 0.5;
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(rElbow * 0.88, -h),
    new THREE.Vector2(rElbow, -h * 0.72),
    new THREE.Vector2(rMid, -h * 0.25),
    new THREE.Vector2((rMid + rWrist) * 0.52, h * 0.28),
    new THREE.Vector2(rWrist * 1.06, h * 0.76),
    new THREE.Vector2(rWrist, h),
  ];
  const geo = new THREE.LatheGeometry(pts, 18);
  geo.computeVertexNormals();
  return geo;
}

function createSculptedPalmGeo(thumbSign: 1 | -1): THREE.BufferGeometry {
  // Sleek, anatomical beveled palm silhouette: wrist at y=0, metacarpal ridge at y=0.075
  const s = thumbSign;
  const shape = new THREE.Shape();
  shape.moveTo(-s * 0.019, 0.003);
  shape.quadraticCurveTo(-s * 0.027, 0.032, -s * 0.028, 0.065);
  shape.quadraticCurveTo(-s * 0.012, 0.072, s * 0.007, 0.076);
  shape.quadraticCurveTo(s * 0.026, 0.077, s * 0.029, 0.068);
  shape.quadraticCurveTo(s * 0.031, 0.034, s * 0.021, 0.003);
  shape.quadraticCurveTo(0, -0.001, -s * 0.019, 0.003);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.0075,
    bevelEnabled: true,
    bevelThickness: 0.0052,
    bevelSize: 0.004,
    bevelSegments: 4,
    curveSegments: 14,
  });
  // Center Z depth around 0 so +Z is palm, -Z is dorsal hand back
  geo.translate(0, 0, -0.00375);
  geo.computeVertexNormals();
  return geo;
}

function solveArmElbow(
  shoulder: THREE.Vector3,
  wrist: THREE.Vector3,
  upperLen: number,
  foreLen: number,
  sideSign: -1 | 1,
  outElbow: THREE.Vector3,
): void {
  _tmpMid.addVectors(shoulder, wrist).multiplyScalar(0.5);
  const d = shoulder.distanceTo(wrist);
  const maxReach = (upperLen + foreLen) * 0.985;
  const clampedD = Math.min(Math.max(0.08, d), maxReach);
  const midOff = Math.sqrt(Math.max(0.0004, upperLen * upperLen - (clampedD * 0.5) * (clampedD * 0.5)));

  // Outward lateral & downward natural anatomical elbow bend
  _tmpDir.subVectors(wrist, shoulder).normalize();
  _tmpSide.set(sideSign * 0.85, -0.58, 0.22).normalize();
  // Project _tmpSide perpendicular to shoulder->wrist axis
  _tmpDrop.copy(_tmpSide).addScaledVector(_tmpDir, -_tmpSide.dot(_tmpDir));
  if (_tmpDrop.lengthSq() < 0.001) {
    _tmpDrop.set(sideSign, -0.6, 0).normalize();
  } else {
    _tmpDrop.normalize();
  }

  outElbow.copy(_tmpMid).addScaledVector(_tmpDrop, midOff * 0.88);
}

function orientLimbSegment(
  mesh: THREE.Object3D,
  start: THREE.Vector3,
  end: THREE.Vector3,
  baseLength: number,
): void {
  _tmpDir.subVectors(end, start);
  const len = Math.max(0.02, _tmpDir.length());
  _tmpMid.addVectors(start, end).multiplyScalar(0.5);
  mesh.position.copy(_tmpMid);
  _tmpDir.normalize();
  mesh.quaternion.setFromUnitVectors(_up, _tmpDir);
  mesh.scale.set(1, len / baseLength, 1);
}

function setHandOrientationFromAxes(
  quat: THREE.Quaternion,
  fingerDir: THREE.Vector3,
  palmNormal: THREE.Vector3,
): void {
  _basisY.copy(fingerDir).normalize();
  // Ensure palmNormal is orthogonal to fingerDir
  _basisZ.copy(palmNormal).addScaledVector(_basisY, -palmNormal.dot(_basisY));
  if (_basisZ.lengthSq() < 1e-5) {
    _basisZ.set(0, 0, 1);
  } else {
    _basisZ.normalize();
  }
  _basisX.crossVectors(_basisY, _basisZ).normalize();
  _basisMat.makeBasis(_basisX, _basisY, _basisZ);
  quat.setFromRotationMatrix(_basisMat);
}

interface ArticulatedFinger {
  mcp: THREE.Group;
  pip: THREE.Group;
  dip: THREE.Group;
}

interface SculptedHandRig {
  wristPivot: THREE.Group;
  gripSocket: THREE.Object3D;
  thumbCmc: THREE.Group;
  thumbMcp: THREE.Group;
  thumbIp: THREE.Group;
  index: ArticulatedFinger;
  middle: ArticulatedFinger;
  ring: ArticulatedFinger;
  pinky: ArticulatedFinger;
}

interface FingerTargetPose {
  // Curl around +X brings palmar side (+Z) inward into a grip!
  thumbFlex: number;   // 0..1.4
  thumbSweep: number;  // inward abduction across palm (-0.2..1.1)
  thumbIp: number;     // distal thumb flex (0..1.1)
  indexCurl: [number, number, number];
  middleCurl: [number, number, number];
  ringCurl: [number, number, number];
  pinkyCurl: [number, number, number];
  spread: number;      // finger splay (-0.06..0.14)
}

function buildSculpted3DHand(
  thumbSign: 1 | -1,
  skinMat: THREE.Material,
  palmSkinMat: THREE.Material,
  nailMat: THREE.Material,
  track: <T extends { dispose: () => void }>(d: T) => T,
): SculptedHandRig {
  const wristPivot = new THREE.Group();

  // Soft anatomical wrist base bridging forearm into palm
  const wristPad = new THREE.Mesh(track(new THREE.SphereGeometry(0.025, 16, 12)), skinMat);
  wristPad.scale.set(1.06, 0.72, 0.66);
  wristPad.position.set(0, 0.005, 0);
  wristPad.castShadow = true;
  wristPivot.add(wristPad);

  // Sculpted organic beveled palm
  const palmMesh = new THREE.Mesh(track(createSculptedPalmGeo(thumbSign)), skinMat);
  palmMesh.castShadow = true;
  palmMesh.receiveShadow = true;
  wristPivot.add(palmMesh);

  // Anatomical palmar muscle pads (thenar + hypothenar) for natural soft flesh contour
  const thenar = new THREE.Mesh(track(new THREE.SphereGeometry(0.017, 14, 12)), palmSkinMat);
  thenar.scale.set(0.92, 1.48, 0.62);
  thenar.position.set(thumbSign * 0.018, 0.028, 0.0065);
  thenar.rotation.z = thumbSign * -0.22;
  wristPivot.add(thenar);

  const hypothenar = new THREE.Mesh(track(new THREE.SphereGeometry(0.014, 12, 10)), palmSkinMat);
  hypothenar.scale.set(0.75, 1.7, 0.56);
  hypothenar.position.set(-thumbSign * 0.02, 0.032, 0.0055);
  hypothenar.rotation.z = thumbSign * 0.1;
  wristPivot.add(hypothenar);

  // Subtle palmar arch pad across upper palm (below finger bases)
  const metPad = new THREE.Mesh(track(new THREE.SphereGeometry(0.022, 14, 10)), palmSkinMat);
  metPad.scale.set(1.38, 0.52, 0.42);
  metPad.position.set(thumbSign * 0.002, 0.068, 0.005);
  wristPivot.add(metPad);

  // Grip socket inside palm/pinch center for teacup, water glass, snacks, cards
  const gripSocket = new THREE.Object3D();
  gripSocket.position.set(thumbSign * 0.008, 0.056, 0.036);
  wristPivot.add(gripSocket);

  // Helper to attach curved realistic nail plate onto dorsal (-Z) side of rounded fingertip
  const addCurvedNail = (parent: THREE.Object3D, rTip: number, len: number) => {
    const nailGeo = track(new THREE.SphereGeometry(rTip * 0.94, 12, 10));
    const nail = new THREE.Mesh(nailGeo, nailMat);
    nail.scale.set(0.86, (len * 0.56) / (rTip * 0.94), 0.26);
    nail.position.set(0, len * 0.68, -rTip * 0.72);
    nail.rotation.x = 0.06;
    parent.add(nail);
  };

  // Opposable 2-Phalanx Thumb (CMC -> MCP -> IP)
  const thumbCmc = new THREE.Group();
  thumbCmc.position.set(thumbSign * 0.028, 0.02, 0.006);
  // Natural resting abduction outward & forward toward palm side (+Z)
  thumbCmc.rotation.set(0.28, thumbSign * -0.45, thumbSign * -0.42);
  wristPivot.add(thumbCmc);

  const thumbMcp = new THREE.Group();
  thumbCmc.add(thumbMcp);

  const thumbJoint = new THREE.Mesh(track(new THREE.SphereGeometry(0.0092, 12, 10)), skinMat);
  thumbMcp.add(thumbJoint);

  const t1Len = 0.027;
  const thumbProxMesh = new THREE.Mesh(
    track(createTaperedSegmentGeo(0.0092, 0.0084, 0.0082, t1Len, false)),
    skinMat,
  );
  thumbProxMesh.castShadow = true;
  thumbMcp.add(thumbProxMesh);

  const thumbIp = new THREE.Group();
  thumbIp.position.set(0, t1Len, 0);
  thumbMcp.add(thumbIp);

  const thumbIpJoint = new THREE.Mesh(track(new THREE.SphereGeometry(0.0081, 12, 10)), skinMat);
  thumbIp.add(thumbIpJoint);

  const t2Len = 0.023;
  const thumbDistMesh = new THREE.Mesh(
    track(createTaperedSegmentGeo(0.0081, 0.0076, 0.0068, t2Len, true)),
    skinMat,
  );
  thumbDistMesh.castShadow = true;
  thumbIp.add(thumbDistMesh);
  addCurvedNail(thumbIp, 0.0072, t2Len);

  // 4 Articulated 3-Phalanx Fingers (Index, Middle, Ring, Pinky)
  const buildFinger = (
    x: number,
    y: number,
    z: number,
    r: number,
    l1: number,
    l2: number,
    l3: number,
  ): ArticulatedFinger => {
    const mcp = new THREE.Group();
    mcp.position.set(x, y, z);
    wristPivot.add(mcp);

    const k1 = new THREE.Mesh(track(new THREE.SphereGeometry(r * 1.02, 12, 10)), skinMat);
    mcp.add(k1);

    const p1 = new THREE.Mesh(
      track(createTaperedSegmentGeo(r * 0.98, r * 0.9, r * 0.88, l1, false)),
      skinMat,
    );
    p1.castShadow = true;
    mcp.add(p1);

    const pip = new THREE.Group();
    pip.position.set(0, l1, 0);
    mcp.add(pip);

    const k2 = new THREE.Mesh(track(new THREE.SphereGeometry(r * 0.88, 10, 8)), skinMat);
    pip.add(k2);

    const p2 = new THREE.Mesh(
      track(createTaperedSegmentGeo(r * 0.87, r * 0.81, r * 0.78, l2, false)),
      skinMat,
    );
    p2.castShadow = true;
    pip.add(p2);

    const dip = new THREE.Group();
    dip.position.set(0, l2, 0);
    pip.add(dip);

    const k3 = new THREE.Mesh(track(new THREE.SphereGeometry(r * 0.78, 10, 8)), skinMat);
    dip.add(k3);

    const p3 = new THREE.Mesh(
      track(createTaperedSegmentGeo(r * 0.77, r * 0.72, r * 0.64, l3, true)),
      skinMat,
    );
    p3.castShadow = true;
    dip.add(p3);
    addCurvedNail(dip, r * 0.66, l3);

    return { mcp, pip, dip };
  };

  const index = buildFinger(thumbSign * 0.025, 0.079, 0.0, 0.0074, 0.030, 0.021, 0.017);
  const middle = buildFinger(thumbSign * 0.0085, 0.082, 0.0, 0.0077, 0.034, 0.023, 0.018);
  const ring = buildFinger(-thumbSign * 0.0085, 0.079, 0.0, 0.0072, 0.031, 0.021, 0.017);
  const pinky = buildFinger(-thumbSign * 0.024, 0.072, 0.0, 0.0063, 0.024, 0.017, 0.014);

  return {
    wristPivot,
    gripSocket,
    thumbCmc,
    thumbMcp,
    thumbIp,
    index,
    middle,
    ring,
    pinky,
  };
}

function applyFingerPoseSmooth(
  hand: SculptedHandRig,
  thumbSign: 1 | -1,
  pose: FingerTargetPose,
  dampAlpha: number,
): void {
  // Thumb: rotates around X to flex forward (+Z), around Y/Z to sweep across palm
  hand.thumbCmc.rotation.x = THREE.MathUtils.lerp(
    hand.thumbCmc.rotation.x,
    0.22 + pose.thumbFlex * 0.7,
    dampAlpha,
  );
  hand.thumbCmc.rotation.y = THREE.MathUtils.lerp(
    hand.thumbCmc.rotation.y,
    thumbSign * (-0.36 - pose.thumbSweep * 0.68),
    dampAlpha,
  );
  hand.thumbCmc.rotation.z = THREE.MathUtils.lerp(
    hand.thumbCmc.rotation.z,
    thumbSign * (-0.42 + pose.thumbSweep * 0.72),
    dampAlpha,
  );
  hand.thumbMcp.rotation.x = THREE.MathUtils.lerp(
    hand.thumbMcp.rotation.x,
    pose.thumbFlex * 0.35,
    dampAlpha,
  );
  hand.thumbIp.rotation.x = THREE.MathUtils.lerp(
    hand.thumbIp.rotation.x,
    pose.thumbIp,
    dampAlpha,
  );

  const applyOne = (
    f: ArticulatedFinger,
    curls: [number, number, number],
    spreadZ: number,
  ) => {
    f.mcp.rotation.x = THREE.MathUtils.lerp(f.mcp.rotation.x, curls[0], dampAlpha);
    f.mcp.rotation.z = THREE.MathUtils.lerp(f.mcp.rotation.z, spreadZ, dampAlpha);
    f.pip.rotation.x = THREE.MathUtils.lerp(f.pip.rotation.x, curls[1], dampAlpha);
    f.dip.rotation.x = THREE.MathUtils.lerp(f.dip.rotation.x, curls[2], dampAlpha);
  };

  applyOne(hand.index, pose.indexCurl, -thumbSign * pose.spread * 0.9);
  applyOne(hand.middle, pose.middleCurl, -thumbSign * pose.spread * 0.2);
  applyOne(hand.ring, pose.ringCurl, thumbSign * pose.spread * 0.35);
  applyOne(hand.pinky, pose.pinkyCurl, thumbSign * pose.spread * 1.15);
}

/**
 * Builds Seat 0's single unified, anatomically sculpted 3D Two-Arm & 5-Finger Hands Rig.
 * Used continuously across card holding, playing cards, shuffling, cutting, dealing,
 * AND picking up / drinking / eating tea, water, and snacks — zero floating cartoon cutouts.
 */
export function createFirstPersonRealisticHandsRig(
  custom: CharacterCustomization,
): FirstPersonUnifiedHandsRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  const root = new THREE.Group();
  root.visible = true;

  const buildScale =
    custom.bodyBuild === 'broad' ? 1.1 : custom.bodyBuild === 'slim' ? 0.92 : 1.0;
  const clothColor = custom.clothingColor || '#e8e0cf';
  const skinColor = custom.skinTone || '#b8825c';
  const isShortSleeve = custom.clothing === 'tshirt';

  const skinTex = track(createSkinDetailTexture(skinColor));
  const clothTex = track(createFabricWeaveTexture(clothColor));

  const warmSheen = new THREE.Color(skinColor).lerp(new THREE.Color('#ff8e70'), 0.32);
  const skinMat = track(
    new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      map: skinTex,
      roughness: 0.49,
      metalness: 0.0,
      sheen: 0.32,
      sheenColor: warmSheen,
      sheenRoughness: 0.65,
      clearcoat: 0.04,
      clearcoatRoughness: 0.6,
    }),
  );
  const palmSkinMat = track(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(skinColor).lerp(new THREE.Color('#d98472'), 0.14),
      roughness: 0.52,
      metalness: 0.0,
      sheen: 0.35,
      sheenColor: warmSheen,
      sheenRoughness: 0.65,
    }),
  );
  const nailMat = track(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(skinColor).lerp(new THREE.Color('#f7e8e0'), 0.58),
      roughness: 0.24,
      metalness: 0.02,
      clearcoat: 0.45,
      clearcoatRoughness: 0.18,
    }),
  );

  const sleeveMat = track(
    new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      map: clothTex,
      roughness: 0.86,
      metalness: 0.0,
      sheen: 0.2,
      sheenColor: new THREE.Color('#ffffff'),
      sheenRoughness: 0.85,
    }),
  );
  const cuffMat = track(
    new THREE.MeshStandardMaterial({
      color: shadeColorHex(clothColor, -0.14),
      roughness: 0.82,
      metalness: 0.02,
    }),
  );
  const innerSleeveShadowMat = track(
    new THREE.MeshStandardMaterial({
      color: '#181412',
      roughness: 0.95,
    }),
  );
  const buttonMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xf4efe6,
      roughness: 0.24,
      clearcoat: 0.4,
    }),
  );

  const upperLen = 0.285;
  const foreLen = 0.255;
  const upperGeo = track(
    createSculptedForearmGeo(0.039 * buildScale, 0.044 * buildScale, 0.048 * buildScale, upperLen),
  );
  const foreGeo = track(
    createSculptedForearmGeo(
      0.024 * buildScale,
      (isShortSleeve ? 0.035 : 0.038) * buildScale,
      (isShortSleeve ? 0.038 : 0.042) * buildScale,
      foreLen,
    ),
  );
  const bareUpperForeGeo = track(
    createSculptedForearmGeo(0.024 * buildScale, 0.035 * buildScale, 0.037 * buildScale, foreLen),
  );
  const shoulderGeo = track(new THREE.SphereGeometry(0.046 * buildScale, 14, 12));
  const elbowGeo = track(new THREE.SphereGeometry(0.037 * buildScale, 12, 10));
  const sleeveHemGeo = track(
    new THREE.TorusGeometry(0.039 * buildScale, 0.0055 * buildScale, 10, 18),
  );
  const cuffBandGeo = track(
    new THREE.CylinderGeometry(0.031 * buildScale, 0.029 * buildScale, 0.034, 16),
  );
  const cuffTrimRingGeo = track(
    new THREE.TorusGeometry(0.03 * buildScale, 0.004 * buildScale, 8, 16),
  );
  const cuffButtonGeo = track(new THREE.CylinderGeometry(0.0035, 0.0035, 0.0022, 10));
  const wristCoreGeo = track(new THREE.SphereGeometry(0.023 * buildScale, 12, 10));

  interface SideRig {
    group: THREE.Group;
    sideSign: -1 | 1; // -1 left (-X), +1 right (+X)
    thumbSign: 1 | -1; // -1 left, +1 right
    shoulderMesh: THREE.Mesh;
    upperMesh: THREE.Mesh;
    elbowMesh: THREE.Mesh;
    foreMesh: THREE.Mesh;
    cuffGroup: THREE.Group;
    hand: SculptedHandRig;
    curShoulder: THREE.Vector3;
    curElbow: THREE.Vector3;
    curWrist: THREE.Vector3;
    curFingerDir: THREE.Vector3;
    curPalmNorm: THREE.Vector3;
  }

  const buildSide = (sideSign: -1 | 1): SideRig => {
    const thumbSign: 1 | -1 = sideSign; // Left(-1): thumb at -X; Right(+1): thumb at +X when palm faces +Z!
    const group = new THREE.Group();

    const shoulderMesh = new THREE.Mesh(shoulderGeo, sleeveMat);
    shoulderMesh.castShadow = true;

    const upperMesh = new THREE.Mesh(upperGeo, sleeveMat);
    upperMesh.castShadow = true;

    const elbowMesh = new THREE.Mesh(elbowGeo, isShortSleeve ? skinMat : sleeveMat);
    elbowMesh.castShadow = true;

    const foreMesh = new THREE.Mesh(
      isShortSleeve ? bareUpperForeGeo : foreGeo,
      isShortSleeve ? skinMat : sleeveMat,
    );
    foreMesh.castShadow = true;

    const cuffGroup = new THREE.Group();
    if (isShortSleeve) {
      // Crisp short-sleeve hem band right above elbow
      const hem = new THREE.Mesh(sleeveHemGeo, cuffMat);
      hem.rotation.x = Math.PI / 2;
      cuffGroup.add(hem);
    } else {
      // Crisp long-sleeve tailored cuff + inner sleeve shadow + tiny pearl cuff button
      const band = new THREE.Mesh(cuffBandGeo, cuffMat);
      band.castShadow = true;
      const trim = new THREE.Mesh(cuffTrimRingGeo, cuffMat);
      trim.rotation.x = Math.PI / 2;
      trim.position.y = 0.015;
      const innerShadow = new THREE.Mesh(
        track(new THREE.RingGeometry(0.022 * buildScale, 0.029 * buildScale, 16)),
        innerSleeveShadowMat,
      );
      innerShadow.rotation.x = -Math.PI / 2;
      innerShadow.position.y = 0.017;
      const btn = new THREE.Mesh(cuffButtonGeo, buttonMat);
      btn.rotation.z = Math.PI / 2;
      btn.position.set(sideSign * 0.03 * buildScale, 0, -0.008);
      cuffGroup.add(band, trim, innerShadow, btn);
    }

    const wristJoint = new THREE.Mesh(wristCoreGeo, skinMat);
    wristJoint.scale.set(1.05, 0.82, 0.72);
    const hand = buildSculpted3DHand(thumbSign, skinMat, palmSkinMat, nailMat, track);
    hand.wristPivot.add(wristJoint);

    group.add(shoulderMesh, upperMesh, elbowMesh, foreMesh, cuffGroup, hand.wristPivot);
    root.add(group);

    return {
      group,
      sideSign,
      thumbSign,
      shoulderMesh,
      upperMesh,
      elbowMesh,
      foreMesh,
      cuffGroup,
      hand,
      curShoulder: new THREE.Vector3(sideSign * 0.18, 1.01, 1.40),
      curElbow: new THREE.Vector3(sideSign * 0.225, 0.89, 1.15),
      curWrist: new THREE.Vector3(sideSign * 0.11, 1.05, 0.99),
      curFingerDir: new THREE.Vector3(0, 0.82, -0.57),
      curPalmNorm: new THREE.Vector3(-sideSign * 0.2, 0.56, 0.8),
    };
  };

  const leftSide = buildSide(-1);
  const rightSide = buildSide(1);

  // ============================================================================
  // Unified Right-Hand Consumed Props (Tea, Water, Singara, Biscuit, Sweet, Piyaju)
  // Mounted directly inside rightSide.hand.gripSocket so the EXACT same 3D hand
  // reaches down, grips, lifts to mouth, and sets them back down!
  // ============================================================================
  const ceramicMat = track(
    new THREE.MeshPhysicalMaterial({ color: 0xf7f2e8, roughness: 0.2, clearcoat: 0.35 }),
  );
  const teaMat = track(
    new THREE.MeshPhysicalMaterial({ color: 0xb67845, roughness: 0.14, clearcoat: 0.5 }),
  );
  const glassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xd9f1ff,
      roughness: 0.06,
      metalness: 0.02,
      transmission: 0.68,
      transparent: true,
      opacity: 0.76,
    }),
  );
  const waterMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x99d9f5,
      roughness: 0.1,
      transparent: true,
      opacity: 0.78,
    }),
  );
  const pastryMat = track(new THREE.MeshStandardMaterial({ color: 0xc88738, roughness: 0.7 }));
  const darkFryMat = track(new THREE.MeshStandardMaterial({ color: 0x925024, roughness: 0.76 }));
  const sweetMat = track(
    new THREE.MeshPhysicalMaterial({ color: 0x823415, roughness: 0.28, clearcoat: 0.42 }),
  );
  const biscuitMat = track(new THREE.MeshStandardMaterial({ color: 0xdba95c, roughness: 0.66 }));

  const propCup = new THREE.Group();
  const propCupBody = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.033, 0.024, 0.052, 20)),
    ceramicMat,
  );
  const propCupHandle = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.014, 0.0038, 10, 16, Math.PI * 1.1)),
    ceramicMat,
  );
  propCupHandle.rotation.z = -Math.PI * 0.5;
  propCupHandle.position.set(0.03, 0.002, 0);
  const propCupTea = new THREE.Mesh(track(new THREE.CircleGeometry(0.029, 18)), teaMat);
  propCupTea.rotation.x = -Math.PI / 2;
  propCupTea.position.y = 0.024;
  propCup.add(propCupBody, propCupHandle, propCupTea);
  propCup.position.set(-0.006, 0.012, 0.01);
  propCup.visible = false;

  const propGlass = new THREE.Group();
  const propGlassBody = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.028, 0.022, 0.088, 20)),
    glassMat,
  );
  const propGlassWater = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.024, 0.02, 0.064, 16)),
    waterMat,
  );
  propGlassWater.position.y = -0.006;
  propGlass.add(propGlassBody, propGlassWater);
  propGlass.position.set(-0.004, 0.014, 0.014);
  propGlass.visible = false;

  const propSingara = new THREE.Mesh(track(new THREE.ConeGeometry(0.02, 0.032, 3)), pastryMat);
  propSingara.position.set(0.002, 0.026, 0.006);
  propSingara.rotation.set(0.25, 0.4, 0.18);
  propSingara.visible = false;

  const propBiscuit = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.019, 0.019, 0.007, 18)),
    biscuitMat,
  );
  propBiscuit.position.set(0.002, 0.026, 0.004);
  propBiscuit.rotation.set(0.95, 0.15, 0.1);
  propBiscuit.visible = false;

  const propSweet = new THREE.Mesh(track(new THREE.SphereGeometry(0.0155, 16, 14)), sweetMat);
  propSweet.position.set(0.002, 0.026, 0.005);
  propSweet.visible = false;

  const propPiyaju = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.017, 0.019, 0.01, 16)),
    darkFryMat,
  );
  propPiyaju.position.set(0.002, 0.026, 0.004);
  propPiyaju.rotation.set(0.95, 0.2, 0.1);
  propPiyaju.visible = false;

  rightSide.hand.gripSocket.add(
    propCup,
    propGlass,
    propSingara,
    propBiscuit,
    propSweet,
    propPiyaju,
  );

  // Reusable pose targets
  const _lShoulder = new THREE.Vector3();
  const _lElbow = new THREE.Vector3();
  const _lWrist = new THREE.Vector3();
  const _lFingerDir = new THREE.Vector3();
  const _lPalmNorm = new THREE.Vector3();

  const _rShoulder = new THREE.Vector3();
  const _rElbow = new THREE.Vector3();
  const _rWrist = new THREE.Vector3();
  const _rFingerDir = new THREE.Vector3();
  const _rPalmNorm = new THREE.Vector3();

  const updateArmVisuals = (
    side: SideRig,
    targetShoulder: THREE.Vector3,
    targetWrist: THREE.Vector3,
    targetFingerDir: THREE.Vector3,
    targetPalmNorm: THREE.Vector3,
    fingerPose: FingerTargetPose,
    dampSpeed: number,
    delta: number,
  ) => {
    const a = 1 - Math.exp(-dampSpeed * delta);
    side.curShoulder.lerp(targetShoulder, a);
    side.curWrist.lerp(targetWrist, a);

    solveArmElbow(
      side.curShoulder,
      side.curWrist,
      upperLen,
      foreLen,
      side.sideSign,
      _auxVecC,
    );
    side.curElbow.lerp(_auxVecC, a);

    side.curFingerDir.lerp(targetFingerDir, a).normalize();
    side.curPalmNorm.lerp(targetPalmNorm, a).normalize();

    side.shoulderMesh.position.copy(side.curShoulder);
    side.elbowMesh.position.copy(side.curElbow);

    orientLimbSegment(side.upperMesh, side.curShoulder, side.curElbow, upperLen);
    orientLimbSegment(side.foreMesh, side.curElbow, side.curWrist, foreLen);

    _tmpDir.subVectors(side.curWrist, side.curElbow).normalize();
    if (isShortSleeve) {
      // Short sleeve hem stays right above elbow
      _auxVecA.subVectors(side.curElbow, side.curShoulder).normalize();
      side.cuffGroup.position.copy(side.curElbow).addScaledVector(_auxVecA, -0.025);
      side.cuffGroup.quaternion.setFromUnitVectors(_up, _auxVecA);
    } else {
      // Long sleeve cuff wraps just above wrist joint
      side.cuffGroup.position.copy(side.curWrist).addScaledVector(_tmpDir, -0.024);
      side.cuffGroup.quaternion.setFromUnitVectors(_up, _tmpDir);
    }

    side.hand.wristPivot.position.copy(side.curWrist);
    setHandOrientationFromAxes(_targetQuat, side.curFingerDir, side.curPalmNorm);
    side.hand.wristPivot.quaternion.slerp(_targetQuat, a);

    applyFingerPoseSmooth(side.hand, side.thumbSign, fingerPose, a);
  };

  // Pre-allocated finger pose presets
  const POSE_HOLD_CARDS: FingerTargetPose = {
    thumbFlex: 0.56,
    thumbSweep: 0.72,
    thumbIp: 0.24,
    indexCurl: [0.14, 0.16, 0.12],
    middleCurl: [0.12, 0.15, 0.1],
    ringCurl: [0.15, 0.18, 0.12],
    pinkyCurl: [0.18, 0.22, 0.14],
    spread: 0.055,
  };

  const POSE_RELAXED: FingerTargetPose = {
    thumbFlex: 0.22,
    thumbSweep: 0.25,
    thumbIp: 0.18,
    indexCurl: [0.38, 0.45, 0.28],
    middleCurl: [0.44, 0.52, 0.32],
    ringCurl: [0.5, 0.58, 0.35],
    pinkyCurl: [0.55, 0.62, 0.38],
    spread: 0.02,
  };

  const POSE_PINCH_CARD: FingerTargetPose = {
    thumbFlex: 0.72,
    thumbSweep: 0.85,
    thumbIp: 0.38,
    indexCurl: [0.75, 0.68, 0.34],
    middleCurl: [0.58, 0.62, 0.32],
    ringCurl: [0.76, 0.78, 0.44],
    pinkyCurl: [0.85, 0.85, 0.48],
    spread: 0.01,
  };

  const POSE_RELEASE_CARD: FingerTargetPose = {
    thumbFlex: 0.18,
    thumbSweep: 0.28,
    thumbIp: 0.12,
    indexCurl: [0.22, 0.22, 0.14],
    middleCurl: [0.26, 0.26, 0.16],
    ringCurl: [0.34, 0.36, 0.2],
    pinkyCurl: [0.42, 0.44, 0.24],
    spread: 0.045,
  };

  const POSE_SHUFFLE: FingerTargetPose = {
    thumbFlex: 0.58,
    thumbSweep: 0.45,
    thumbIp: 0.32,
    indexCurl: [0.48, 0.52, 0.3],
    middleCurl: [0.5, 0.56, 0.32],
    ringCurl: [0.52, 0.58, 0.34],
    pinkyCurl: [0.56, 0.62, 0.36],
    spread: 0.025,
  };

  const POSE_GRIP_CUP: FingerTargetPose = {
    thumbFlex: 0.54,
    thumbSweep: 0.62,
    thumbIp: 0.35,
    indexCurl: [0.98, 1.05, 0.62],
    middleCurl: [1.02, 1.08, 0.65],
    ringCurl: [1.05, 1.05, 0.62],
    pinkyCurl: [1.02, 0.98, 0.58],
    spread: 0.008,
  };

  const POSE_GRIP_GLASS: FingerTargetPose = {
    thumbFlex: 0.45,
    thumbSweep: 0.48,
    thumbIp: 0.28,
    indexCurl: [0.78, 0.76, 0.42],
    middleCurl: [0.82, 0.8, 0.45],
    ringCurl: [0.84, 0.82, 0.46],
    pinkyCurl: [0.86, 0.82, 0.46],
    spread: 0.02,
  };

  const POSE_PINCH_SNACK: FingerTargetPose = {
    thumbFlex: 0.74,
    thumbSweep: 0.82,
    thumbIp: 0.4,
    indexCurl: [0.78, 0.74, 0.42],
    middleCurl: [0.68, 0.64, 0.36],
    ringCurl: [0.92, 0.95, 0.55],
    pinkyCurl: [0.98, 1.0, 0.58],
    spread: 0.015,
  };

  const POSE_DECK_CRADLE: FingerTargetPose = {
    thumbFlex: 0.42,
    thumbSweep: 0.66,
    thumbIp: 0.22,
    indexCurl: [0.46, 0.48, 0.25],
    middleCurl: [0.52, 0.52, 0.28],
    ringCurl: [0.56, 0.56, 0.3],
    pinkyCurl: [0.6, 0.6, 0.32],
    spread: 0.02,
  };

  const updateUnifiedPose = (input: FirstPersonUnifiedPoseInput): void => {
    const {
      handCount,
      handCardSizeScale,
      elapsed,
      delta,
      animMult,
      phase,
      isMyDealer,
      isMyTurn,
      dealerSeat,
      mySeat,
      phaseTime,
      localShuffleActive,
      localShuffleTime,
      cutSwapActive,
      cutSwapTime,
      cutStage,
      cutDragOffset,
      playPose,
      consumeState,
    } = input;

    const breathY = Math.sin(elapsed * 2.1) * 0.004 * animMult;
    const hasCards = handCount > 0;

    // Exact outer card geometry from cards3d.ts fan formula so palms & thumbs hug cards physically
    const arcRadius = 0.31 * (handCardSizeScale / 0.54);
    const angleStep = handCount > 1 ? Math.min(0.088, 0.54 / (handCount - 1)) : 0;
    const outerTheta = handCount > 1 ? ((handCount - 1) / 2) * angleStep : 0.1;
    const fanPitch = 0.96;
    const sinP = Math.sin(fanPitch);
    const cosP = Math.cos(fanPitch);
    const outerX = Math.sin(outerTheta) * arcRadius;
    const outerUp = (Math.cos(outerTheta) - 1) * arcRadius;
    const cardMidY = 1.18 + outerUp * sinP;
    const cardMidZ = 0.94 - outerUp * cosP;

    // Wrist anchor right below/behind the lower-outer edge of the fanned cards so
    // palm & 4 fingers sit flush behind card backs while thumb presses onto front lower corner
    const holdWristX = Math.max(0.054, outerX + 0.022 * (handCardSizeScale / 0.54));
    const holdWristY = cardMidY - 0.106 + breathY * 0.6;
    const holdWristZ = cardMidZ + 0.030;

    // Default shoulders anchored naturally on Seat 0 torso
    _lShoulder.set(-0.178 * buildScale, 1.008 + breathY, 1.395);
    _rShoulder.set(0.178 * buildScale, 1.008 + breathY, 1.395);

    // =========================================================================
    // LEFT HAND POSE (Cradles hand cards / holds deck during deal / splits shuffle)
    // =========================================================================
    let leftPose: FingerTargetPose = hasCards ? POSE_HOLD_CARDS : POSE_RELAXED;
    let leftDamp = 15;

    const rightActiveBusy =
      Boolean(consumeState?.active) || Boolean(playPose?.active);

    if (phase === 'shuffling' && isMyDealer && localShuffleActive) {
      const t = THREE.MathUtils.clamp(localShuffleTime, 0, 1.9);
      const reachP = THREE.MathUtils.smoothstep(t, 0, 0.24);
      const outP = 1 - THREE.MathUtils.smoothstep(t, 1.65, 1.9);
      const reach = reachP * outP;
      _lShoulder.set(-0.184 * buildScale, 1.015 + breathY + reach * 0.015, THREE.MathUtils.lerp(1.395, 1.24, reach));

      let wx = -0.105;
      let wy = 0.785;
      let wz = 0.51;
      if (t < 0.48) {
        const splitP = THREE.MathUtils.smoothstep(t, 0.06, 0.44);
        wx = THREE.MathUtils.lerp(-0.065, -0.155, splitP);
        wy = 0.782 + Math.sin(splitP * Math.PI) * 0.022;
      } else if (t < 1.48) {
        const mixT = t - 0.48;
        const gatherP = THREE.MathUtils.smoothstep(mixT, 0.12, 0.96);
        wx = THREE.MathUtils.lerp(-0.155, -0.078, gatherP) + Math.sin(mixT * 14) * 0.014;
        wy = 0.79 + Math.max(0, Math.cos(mixT * 14)) * 0.022;
        wz = 0.505 + Math.sin(mixT * 9) * 0.012;
      } else {
        const sqP = THREE.MathUtils.smoothstep(t, 1.48, 1.72);
        wx = THREE.MathUtils.lerp(-0.078, -0.12, sqP);
        wz = THREE.MathUtils.lerp(0.505, 0.62, THREE.MathUtils.smoothstep(t, 1.62, 1.9));
      }
      _lWrist.set(wx, wy + breathY * 0.4, wz);
      _lFingerDir.set(0.32, -0.25, -0.91);
      _lPalmNorm.set(0.55, -0.82, 0.14);
      leftPose = POSE_SHUFFLE;
      leftDamp = 20;
    } else if (phase === 'dealing' && isMyDealer) {
      // Left hand holds the deck near front-center chest while right hand deals cards out
      _lShoulder.set(-0.18 * buildScale, 1.01 + breathY, 1.32);
      _lWrist.set(-0.055, 0.875 + breathY * 0.5, 0.66);
      _lFingerDir.set(0.75, 0.25, -0.61);
      _lPalmNorm.set(0.18, 0.94, -0.28);
      leftPose = POSE_DECK_CRADLE;
      leftDamp = 14;
    } else if (hasCards) {
      // Steady hand cards seamlessly, nudging inward slightly if right hand reaches away
      const inwardShift = rightActiveBusy ? 0.038 : 0;
      _lWrist.set(-holdWristX + inwardShift, holdWristY, holdWristZ);
      _lFingerDir.set(0.26, 0.82, -0.51);
      _lPalmNorm.set(0.32, 0.55, 0.77);
      leftPose = POSE_HOLD_CARDS;
    } else {
      // Relaxed resting posture near table edge
      _lWrist.set(-0.21 * buildScale, 0.775 + breathY * 0.4, 0.90);
      _lFingerDir.set(0.28, -0.22, -0.93);
      _lPalmNorm.set(0.45, -0.84, 0.28);
      leftPose = POSE_RELAXED;
    }

    // =========================================================================
    // RIGHT HAND POSE (Unified for Tea/Water/Snacks, Card Play, Shuffle, Cut, Deal, Cards)
    // =========================================================================
    let rightPose: FingerTargetPose = hasCards ? POSE_HOLD_CARDS : POSE_RELAXED;
    let rightDamp = 15;

    // Reset all right-hand held props first
    propCup.visible = false;
    propGlass.visible = false;
    propSingara.visible = false;
    propBiscuit.visible = false;
    propSweet.visible = false;
    propPiyaju.visible = false;

    if (consumeState && consumeState.active && consumeState.item) {
      const item = consumeState.item;
      const p = THREE.MathUtils.clamp(consumeState.progress, 0, 1);

      const isCup = item === 'tea';
      const isGlass = item === 'water';
      const tableX = isCup || isGlass ? 0.34 : 0.44;
      const tableY = isCup || isGlass ? 0.785 : 0.765;
      const tableZ = isCup || isGlass ? 0.54 : 0.44;
      const mouthX = 0.055;
      const mouthY = isCup || isGlass ? 1.36 : 1.38;
      const mouthZ = 1.18;

      if (p < 0.24) {
        // Phase 1: Reach down from resting/card pose to item on table
        const reachP = THREE.MathUtils.smoothstep(p / 0.24, 0, 1);
        const arc = Math.sin(reachP * Math.PI) * 0.04;
        _rWrist.set(
          THREE.MathUtils.lerp(holdWristX, tableX, reachP),
          THREE.MathUtils.lerp(hasCards ? holdWristY : 0.82, tableY, reachP) + arc,
          THREE.MathUtils.lerp(hasCards ? holdWristZ : 0.88, tableZ, reachP),
        );
        _rFingerDir.set(-0.35, -0.15, -0.92);
        _rPalmNorm.set(-0.88, -0.32, 0.35);
        rightPose = isCup
          ? POSE_GRIP_CUP
          : isGlass
            ? POSE_GRIP_GLASS
            : POSE_PINCH_SNACK;
        // Show held item in hand right as fingers close at table
        const showProp = p >= 0.16;
        propCup.visible = showProp && isCup;
        propGlass.visible = showProp && isGlass;
        propSingara.visible = showProp && (item === 'singara' || item === 'nimki' || item === 'beguni');
        propBiscuit.visible = showProp && item === 'biscuits';
        propSweet.visible = showProp && item === 'sweets';
        propPiyaju.visible = showProp && item === 'piyaju';
      } else if (p < 0.78) {
        // Phase 2: Lift cleanly from table to mouth, sip/eat tilt, hold briefly
        propCup.visible = isCup;
        propGlass.visible = isGlass;
        propSingara.visible = item === 'singara' || item === 'nimki' || item === 'beguni';
        propBiscuit.visible = item === 'biscuits';
        propSweet.visible = item === 'sweets';
        propPiyaju.visible = item === 'piyaju';

        const upPhase = THREE.MathUtils.smoothstep(p, 0.24, 0.44);
        const downPhase = THREE.MathUtils.smoothstep(p, 0.62, 0.78);
        const lift = upPhase * (1 - downPhase);
        const sipTilt = THREE.MathUtils.smoothstep(p, 0.4, 0.52) * (1 - THREE.MathUtils.smoothstep(p, 0.56, 0.68));

        _rShoulder.set(0.18 * buildScale, 1.02 + breathY + lift * 0.03, 1.38);
        _rWrist.set(
          THREE.MathUtils.lerp(tableX, mouthX, lift),
          THREE.MathUtils.lerp(tableY, mouthY, lift),
          THREE.MathUtils.lerp(tableZ, mouthZ, lift),
        );
        _rFingerDir.set(
          THREE.MathUtils.lerp(-0.35, -0.62, lift),
          THREE.MathUtils.lerp(-0.15, 0.42 + sipTilt * 0.25, lift),
          THREE.MathUtils.lerp(-0.92, -0.58 + sipTilt * 0.2, lift),
        );
        _rPalmNorm.set(
          THREE.MathUtils.lerp(-0.88, -0.65, lift),
          THREE.MathUtils.lerp(-0.32, 0.35 + sipTilt * 0.25, lift),
          THREE.MathUtils.lerp(0.35, 0.65, lift),
        );
        rightPose = isCup
          ? POSE_GRIP_CUP
          : isGlass
            ? POSE_GRIP_GLASS
            : POSE_PINCH_SNACK;
      } else {
        // Phase 3: Return smoothly from table edge back to holding cards or idle
        const retP = THREE.MathUtils.smoothstep((p - 0.78) / 0.22, 0, 1);
        const destX = hasCards ? holdWristX : 0.21 * buildScale;
        const destY = hasCards ? holdWristY : 0.775 + breathY * 0.4;
        const destZ = hasCards ? holdWristZ : 0.9;
        _rWrist.set(
          THREE.MathUtils.lerp(tableX, destX, retP),
          THREE.MathUtils.lerp(tableY, destY, retP) + Math.sin(retP * Math.PI) * 0.04,
          THREE.MathUtils.lerp(tableZ, destZ, retP),
        );
        _rFingerDir.set(
          THREE.MathUtils.lerp(-0.35, hasCards ? -0.26 : -0.28, retP),
          THREE.MathUtils.lerp(-0.15, hasCards ? 0.82 : -0.22, retP),
          THREE.MathUtils.lerp(-0.92, hasCards ? -0.51 : -0.93, retP),
        );
        _rPalmNorm.set(
          THREE.MathUtils.lerp(-0.88, hasCards ? -0.32 : -0.45, retP),
          THREE.MathUtils.lerp(-0.32, hasCards ? 0.55 : -0.84, retP),
          THREE.MathUtils.lerp(0.35, hasCards ? 0.77 : 0.28, retP),
        );
        rightPose = hasCards ? POSE_HOLD_CARDS : POSE_RELAXED;
      }
      rightDamp = 18;
    } else if (playPose && playPose.active) {
      const cp = playPose.cardPos;
      if (playPose.stage === 'drag' || playPose.stage === 'pickup') {
        const p = playPose.progress;
        _rShoulder.set(0.18 * buildScale, 1.01 + breathY, 1.36);
        _rWrist.set(cp.x + 0.025, cp.y - 0.042, cp.z + 0.045);
        _rFingerDir.set(-0.18, 0.52 - p * 0.45, -0.84);
        _rPalmNorm.set(-0.35, 0.28 - p * 0.55, 0.89);
        rightPose = POSE_PINCH_CARD;
        rightDamp = 24;
      } else if (playPose.stage === 'place') {
        const ease = playPose.progress;
        _rShoulder.set(0.18 * buildScale, 1.01 + breathY, 1.24);
        _rWrist.set(
          cp.x + 0.028,
          cp.y + 0.038 + Math.sin(ease * Math.PI) * 0.015,
          cp.z + 0.072,
        );
        _rFingerDir.set(-0.22, -0.36, -0.9);
        _rPalmNorm.set(-0.28, -0.86, 0.42);
        rightPose = POSE_PINCH_CARD;
        rightDamp = 26;
      } else {
        // release -> smoothly pull back from felt to card-hold or resting pose
        const p = playPose.progress;
        const destX = hasCards ? holdWristX : 0.21 * buildScale;
        const destY = hasCards ? holdWristY : 0.775 + breathY * 0.4;
        const destZ = hasCards ? holdWristZ : 0.9;
        _rWrist.set(
          THREE.MathUtils.lerp(cp.x + 0.028, destX, p),
          THREE.MathUtils.lerp(cp.y + 0.055, destY, p) + Math.sin(p * Math.PI) * 0.03,
          THREE.MathUtils.lerp(cp.z + 0.072, destZ, p),
        );
        _rFingerDir.set(
          THREE.MathUtils.lerp(-0.22, hasCards ? -0.26 : -0.28, p),
          THREE.MathUtils.lerp(-0.22, hasCards ? 0.82 : -0.22, p),
          THREE.MathUtils.lerp(-0.92, hasCards ? -0.51 : -0.93, p),
        );
        _rPalmNorm.set(
          THREE.MathUtils.lerp(-0.28, hasCards ? -0.32 : -0.45, p),
          THREE.MathUtils.lerp(-0.82, hasCards ? 0.55 : -0.84, p),
          THREE.MathUtils.lerp(0.45, hasCards ? 0.77 : 0.28, p),
        );
        rightPose = p < 0.45 ? POSE_RELEASE_CARD : hasCards ? POSE_HOLD_CARDS : POSE_RELAXED;
        rightDamp = 20;
      }
    } else if (phase === 'shuffling' && isMyDealer && localShuffleActive) {
      const t = THREE.MathUtils.clamp(localShuffleTime, 0, 1.9);
      const reachP = THREE.MathUtils.smoothstep(t, 0, 0.24);
      const outP = 1 - THREE.MathUtils.smoothstep(t, 1.65, 1.9);
      const reach = reachP * outP;
      _rShoulder.set(0.184 * buildScale, 1.015 + breathY + reach * 0.015, THREE.MathUtils.lerp(1.395, 1.24, reach));

      let wx = 0.105;
      let wy = 0.785;
      let wz = 0.51;
      if (t < 0.48) {
        const splitP = THREE.MathUtils.smoothstep(t, 0.06, 0.44);
        wx = THREE.MathUtils.lerp(0.065, 0.155, splitP);
        wy = 0.782 + Math.sin(splitP * Math.PI) * 0.028;
      } else if (t < 1.48) {
        const mixT = t - 0.48;
        const gatherP = THREE.MathUtils.smoothstep(mixT, 0.12, 0.96);
        wx = THREE.MathUtils.lerp(0.155, 0.078, gatherP) + Math.sin(mixT * 14 + Math.PI) * 0.014;
        wy = 0.79 + Math.max(0, Math.cos(mixT * 14 + Math.PI)) * 0.022;
        wz = 0.505 + Math.sin(mixT * 9 - 0.5) * 0.012;
      } else {
        const sqP = THREE.MathUtils.smoothstep(t, 1.48, 1.72);
        wx = THREE.MathUtils.lerp(0.078, 0.12, sqP);
        wz = THREE.MathUtils.lerp(0.505, 0.62, THREE.MathUtils.smoothstep(t, 1.62, 1.9));
      }
      _rWrist.set(wx, wy + breathY * 0.4, wz);
      _rFingerDir.set(-0.32, -0.25, -0.91);
      _rPalmNorm.set(-0.55, -0.82, 0.14);
      rightPose = POSE_SHUFFLE;
      rightDamp = 20;
    } else if (phase === 'dealing' && isMyDealer) {
      // Right hand rhythmically pulls & deals cards from left hand's deck to each seat
      const cycle = (phaseTime * 3.2) % 1.4;
      const dealIdx = Math.floor((phaseTime * 3.2) / 1.4) % 4;
      const targetSeat = ((dealerSeat + 1 + dealIdx) % 4) as SeatIndex;
      const dest = SEAT_DEAL_TARGETS[toVisualSeat(targetSeat, mySeat)];
      const throwP = cycle < 0.72 ? Math.sin((cycle / 0.72) * Math.PI) : 0;

      _rShoulder.set(0.18 * buildScale, 1.01 + breathY, 1.32);
      _rWrist.set(
        THREE.MathUtils.lerp(0.028, dest.x * 0.28 + 0.05, throwP),
        THREE.MathUtils.lerp(0.905, 0.855, throwP) + throwP * 0.03,
        THREE.MathUtils.lerp(0.64, Math.min(0.6, dest.z * 0.3 + 0.5), throwP),
      );
      _rFingerDir.set(-0.42, -0.22, -0.88);
      _rPalmNorm.set(-0.32, -0.88, 0.34);
      rightPose = throwP > 0.45 ? POSE_RELEASE_CARD : POSE_PINCH_CARD;
      rightDamp = 22;
    } else if (phase === 'cutting' && isMyTurn && (cutSwapActive || cutStage === 'dragging_upper' || cutStage === 'dragging_lower')) {
      _rShoulder.set(0.18 * buildScale, 1.01 + breathY, 1.25);
      if (cutSwapActive) {
        const t = THREE.MathUtils.clamp(cutSwapTime / 0.78, 0, 1);
        const swing = Math.sin(t * Math.PI);
        _rWrist.set(
          THREE.MathUtils.lerp(0.05, -0.1, swing),
          0.795 + swing * 0.05,
          0.51,
        );
      } else {
        _rWrist.set(0.05 + cutDragOffset.x, 0.795 + cutDragOffset.y, 0.51 + cutDragOffset.z);
      }
      _rFingerDir.set(-0.22, -0.3, -0.93);
      _rPalmNorm.set(-0.34, -0.86, 0.37);
      rightPose = POSE_PINCH_CARD;
      rightDamp = 22;
    } else if (hasCards) {
      _rWrist.set(holdWristX, holdWristY, holdWristZ);
      _rFingerDir.set(-0.26, 0.82, -0.51);
      _rPalmNorm.set(-0.32, 0.55, 0.77);
      rightPose = POSE_HOLD_CARDS;
    } else {
      _rWrist.set(0.21 * buildScale, 0.775 + breathY * 0.4, 0.90);
      _rFingerDir.set(-0.28, -0.22, -0.93);
      _rPalmNorm.set(-0.45, -0.84, 0.28);
      rightPose = POSE_RELAXED;
    }

    root.visible = true;
    leftSide.group.visible = true;
    rightSide.group.visible = true;

    updateArmVisuals(
      leftSide,
      _lShoulder,
      _lWrist,
      _lFingerDir,
      _lPalmNorm,
      leftPose,
      leftDamp,
      delta,
    );
    updateArmVisuals(
      rightSide,
      _rShoulder,
      _rWrist,
      _rFingerDir,
      _rPalmNorm,
      rightPose,
      rightDamp,
      delta,
    );
  };

  return {
    root,
    updateUnifiedPose,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

/**
 * Clean realistic 3D first-person torso, lap & knees for Seat 0
 * matching the realistic 3D sculpted hands & sleeves (no jarring black cartoon outlines).
 */
export function createFirstPersonRealisticBodyRig(
  custom: CharacterCustomization,
): FirstPersonBodyRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  const root = new THREE.Group();
  root.position.set(0, 0, 1.2);

  const buildScale =
    custom.bodyBuild === 'broad' ? 1.12 : custom.bodyBuild === 'slim' ? 0.9 : 1.0;
  const isFemale = custom.gender === 'female';
  const isTraditional =
    custom.clothing === 'panjabi' ||
    custom.clothing === 'lungi_kurta' ||
    custom.clothing === 'saree' ||
    custom.clothing === 'salwar_kameez';

  const clothBase = custom.clothingColor || '#e8e0cf';
  const legColor =
    custom.clothing === 'lungi_kurta'
      ? '#2d4e43'
      : custom.clothing === 'saree' || custom.clothing === 'salwar_kameez'
        ? shadeColorHex(clothBase, -0.16)
        : custom.clothing === 'tshirt'
          ? '#324254'
          : '#dfd8c8';

  const clothTex = track(createFabricWeaveTexture(clothBase));
  const legTex = track(createFabricWeaveTexture(legColor));

  const clothMat = track(
    new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      map: clothTex,
      roughness: 0.86,
      sheen: 0.2,
      sheenColor: new THREE.Color('#ffffff'),
    }),
  );
  const legMat = track(
    new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      map: legTex,
      roughness: 0.88,
      sheen: 0.14,
      sheenColor: new THREE.Color('#ffffff'),
    }),
  );
  const skinMat = track(
    new THREE.MeshPhysicalMaterial({
      color: custom.skinTone || '#b8825c',
      roughness: 0.5,
      sheen: 0.28,
      sheenColor: new THREE.Color('#e89b82'),
    }),
  );
  const shoeMat = track(
    new THREE.MeshStandardMaterial({
      color: isTraditional ? '#4b2d1d' : '#25282e',
      roughness: 0.58,
      metalness: 0.06,
    }),
  );
  const soleMat = track(
    new THREE.MeshStandardMaterial({ color: '#e6dfd1', roughness: 0.88 }),
  );
  const trimMat = track(
    new THREE.MeshStandardMaterial({
      color: shadeColorHex(clothBase, -0.22),
      roughness: 0.8,
    }),
  );

  // Softly rounded natural torso & shoulder line (sits cleanly below camera y=1.66)
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.56, 0.13);
  torsoGroup.rotation.x = 0.22;
  root.add(torsoGroup);

  const torsoMesh = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.178 * buildScale, 0.155 * buildScale, 0.5, 22)),
    clothMat,
  );
  torsoMesh.scale.set(1.06, 1.0, 0.62);
  torsoMesh.position.set(0, 0.26, 0);
  torsoMesh.castShadow = true;
  torsoGroup.add(torsoMesh);

  // Tailored neckline / collar detail visible when glancing straight down
  const collar = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.072 * buildScale, 0.012, 10, 22)),
    trimMat,
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.505, 0);
  torsoGroup.add(collar);

  const leftFootGroup = new THREE.Group();
  const rightFootGroup = new THREE.Group();

  if (custom.clothing === 'lungi_kurta' || custom.clothing === 'saree') {
    const lap = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.18 * buildScale, 0.17 * buildScale, 0.42, 20)),
      legMat,
    );
    lap.rotation.x = Math.PI / 2;
    lap.scale.set(1.04, 1.0, 0.36);
    lap.position.set(0, 0.525, -0.06);
    lap.castShadow = true;
    root.add(lap);

    const drape = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.17 * buildScale, 0.155 * buildScale, 0.44, 20)),
      legMat,
    );
    drape.scale.set(1.04, 1.0, 0.42);
    drape.position.set(0, 0.31, -0.26);
    drape.rotation.x = -0.14;
    drape.castShadow = true;
    root.add(drape);
  } else {
    ([-1, 1] as const).forEach((side) => {
      const lx = side * (0.104 * buildScale);
      const thighR = (isFemale ? 0.056 : 0.063) * buildScale;
      const shinR = (isFemale ? 0.044 : 0.05) * buildScale;

      const thigh = new THREE.Mesh(
        track(new THREE.CapsuleGeometry(thighR, 0.32, 10, 14)),
        legMat,
      );
      thigh.position.set(lx, 0.535, -0.065);
      thigh.rotation.x = Math.PI / 2;
      thigh.castShadow = true;
      root.add(thigh);

      const knee = new THREE.Mesh(track(new THREE.SphereGeometry(thighR * 0.94, 12, 10)), legMat);
      knee.position.set(lx, 0.525, -0.245);
      root.add(knee);

      const shin = new THREE.Mesh(
        track(new THREE.CapsuleGeometry(shinR, 0.36, 10, 14)),
        legMat,
      );
      shin.position.set(lx, 0.305, -0.282);
      shin.rotation.x = -0.15;
      shin.castShadow = true;
      root.add(shin);
    });
  }

  ([-1, 1] as const).forEach((side) => {
    const lx = side * (0.105 * buildScale);
    const footGroup = side < 0 ? leftFootGroup : rightFootGroup;
    footGroup.position.set(lx, 0.0, -0.32);

    const ankle = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.032, 0.03, 0.08, 12)),
      skinMat,
    );
    ankle.position.set(0, 0.075, 0);
    footGroup.add(ankle);

    const shoeBody = new THREE.Mesh(
      track(new THREE.CapsuleGeometry(0.042, 0.12, 8, 12)),
      shoeMat,
    );
    shoeBody.rotation.x = Math.PI / 2;
    shoeBody.scale.set(1.0, 1.0, 0.58);
    shoeBody.position.set(0, 0.032, -0.052);
    shoeBody.castShadow = true;
    footGroup.add(shoeBody);

    if (!isTraditional) {
      const sole = new THREE.Mesh(
        track(new THREE.CapsuleGeometry(0.044, 0.122, 6, 12)),
        soleMat,
      );
      sole.rotation.x = Math.PI / 2;
      sole.scale.set(1.0, 1.0, 0.25);
      sole.position.set(0, 0.011, -0.052);
      footGroup.add(sole);
    }

    root.add(footGroup);
  });

  return {
    root,
    torsoGroup,
    leftFootGroup,
    rightFootGroup,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

export function updateFirstPersonRealisticBodyRig(
  rig: FirstPersonBodyRig,
  elapsed: number,
  _delta: number,
  animLevel: AnimationLevel,
  reaction: ReactionExpression,
): void {
  const amp = animLevel === 'off' ? 0 : animLevel === 'reduced' ? 0.45 : 1.0;
  const breath = Math.sin(elapsed * 2.1) * 0.004 * amp;
  rig.torsoGroup.position.y = 0.56 + breath;
  rig.torsoGroup.rotation.x = 0.22 + Math.sin(elapsed * 2.1) * 0.012 * amp;

  const tap =
    reaction === 'happy'
      ? Math.abs(Math.sin(elapsed * 8.5)) * 0.08 * amp
      : Math.max(0, Math.sin(elapsed * 2.6)) * 0.025 * amp;
  rig.leftFootGroup.rotation.x = tap;
  rig.rightFootGroup.rotation.x = 0;
}
