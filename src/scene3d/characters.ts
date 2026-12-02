import * as THREE from 'three';
import type {
  AnimationLevel,
  CharacterCustomization,
  ReactionExpression,
  SeatIndex,
} from '../types/game.ts';
import {
  CharacterAnimationController,
  type CharacterAnimState,
} from './animationController.ts';

export interface FingerJoints {
  mcp: THREE.Bone | THREE.Group;
  pip?: THREE.Bone | THREE.Group;
  dip?: THREE.Bone | THREE.Group;
}

export interface HandRig {
  handGroup: THREE.Bone | THREE.Group;
  palmMesh: THREE.Mesh;
  gripSocket: THREE.Object3D;
  thumb: FingerJoints;
  index: FingerJoints;
  middle: FingerJoints;
  ring: FingerJoints;
  pinky: FingerJoints;
}

export interface SeatedCharacterRig {
  seat: SeatIndex;
  root: THREE.Group;
  skeleton: THREE.Skeleton;
  bones: Record<string, THREE.Bone>;
  skinnedMeshes: THREE.SkinnedMesh[];
  animController: CharacterAnimationController;
  pelvisGroup: THREE.Bone;
  chestGroup: THREE.Bone;
  neckGroup: THREE.Bone;
  headGroup: THREE.Bone;
  jawGroup: THREE.Bone;
  leftUpperEyelid: THREE.Mesh;
  rightUpperEyelid: THREE.Mesh;
  leftEye: THREE.Group;
  rightEye: THREE.Group;
  leftEyebrow: THREE.Mesh;
  rightEyebrow: THREE.Mesh;
  leftArmGroup: THREE.Bone;
  rightArmGroup: THREE.Bone;
  leftForearmGroup: THREE.Bone;
  rightForearmGroup: THREE.Bone;
  leftHandRig: HandRig;
  rightHandRig: HandRig;
  rightCardGripSocket: THREE.Object3D;
  handCardFan: THREE.Group;
  overheadAnchor: THREE.Object3D;
  miniCup: THREE.Group;
  exiting: boolean;
  exitProgress: number;
  basePosition: THREE.Vector3;
  baseYaw: number;
  phaseOffset: number;
  reaction: ReactionExpression;
  reactionTimer: number;
  speaking: boolean;
  voiceLevel: number;
  setAnimState: (
    state: CharacterAnimState,
    fadeDuration?: number,
    options?: { loopOnce?: boolean; returnTo?: CharacterAnimState; timeScale?: number },
  ) => void;
  dispose: () => void;
}

export interface FirstPersonArmRig {
  root: THREE.Group;
  skeleton: THREE.Skeleton;
  upperArmBone: THREE.Bone;
  forearmBone: THREE.Bone;
  handBone: THREE.Bone;
  gripSocket: THREE.Object3D;
  thumbBone: THREE.Bone;
  fingerBones: THREE.Bone[];
  cupMesh: THREE.Group;
  snackMesh: THREE.Mesh;
  setFingerGrip: (gripAmount: number) => void;
  dispose: () => void;
}

export interface FirstPersonCardHandsRig {
  root: THREE.Group;
  leftGroup: THREE.Group;
  rightGroup: THREE.Group;
  updatePose?: (
    handCount: number,
    rightBusy: boolean,
    elapsed: number,
    delta: number,
    animMult: number,
    mode?: 'cards' | 'shuffle_table',
    modeTime?: number,
  ) => void;
  dispose: () => void;
}

export interface ServantRig {
  root: THREE.Group;
  torso: THREE.Group;
  chest: THREE.Group;
  head: THREE.Group;
  leftUpperEyelid: THREE.Mesh;
  rightUpperEyelid: THREE.Mesh;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftShin: THREE.Group;
  rightShin: THREE.Group;
  leftFoot: THREE.Group;
  rightFoot: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftForearm: THREE.Group;
  rightForearm: THREE.Group;
  leftHandRig: HandRig;
  rightHandRig: HandRig;
  trayAnchor: THREE.Group;
  blinkTimer: number;
  blinkProgress: number;
  dispose: () => void;
}

export const SEAT_POSITIONS: Record<SeatIndex, { pos: [number, number, number]; yaw: number }> = {
  0: { pos: [0, 0, 1.2], yaw: Math.PI },
  1: { pos: [1.2, 0, 0.0], yaw: -Math.PI / 2 },
  2: { pos: [0.0, 0, -1.2], yaw: 0 },
  3: { pos: [-1.2, 0, 0.0], yaw: Math.PI / 2 },
};

interface RingSpec {
  center: [number, number, number];
  rx: number;
  rz: number;
  weights: Array<[number, number]>; // [boneIdx, weight]
}

/**
 * Generates a smooth, seamless SkinnedMesh from elliptical cross-section rings
 * with per-ring bone weights (eliminates sharp seams across waist, shoulders, elbows, knees).
 */
function buildSkinnedTubeFromRings(
  rings: RingSpec[],
  radialSegments: number,
  capBottom = true,
  capTop = true,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const skinIndices: number[] = [];
  const skinWeights: number[] = [];
  const indices: number[] = [];

  const ringCount = rings.length;
  const stride = radialSegments + 1;

  for (let r = 0; r < ringCount; r++) {
    const ring = rings[r];
    const v = ringCount > 1 ? r / (ringCount - 1) : 0;

    // Normalize up to 4 bone weights
    const sorted = [...ring.weights].sort((a, b) => b[1] - a[1]).slice(0, 4);
    let sum = sorted.reduce((acc, w) => acc + w[1], 0);
    if (sum <= 0) sum = 1;
    const bIdx = [0, 0, 0, 0];
    const bWgt = [0, 0, 0, 0];
    for (let k = 0; k < sorted.length; k++) {
      bIdx[k] = sorted[k][0];
      bWgt[k] = sorted[k][1] / sum;
    }

    for (let s = 0; s <= radialSegments; s++) {
      const u = s / radialSegments;
      const theta = u * Math.PI * 2;
      const cos = Math.cos(theta);
      const sin = Math.sin(theta);

      const x = ring.center[0] + cos * ring.rx;
      const y = ring.center[1];
      const z = ring.center[2] + sin * ring.rz;

      positions.push(x, y, z);
      const nx = cos / Math.max(0.001, ring.rx);
      const nz = sin / Math.max(0.001, ring.rz);
      const nLen = Math.hypot(nx, nz) || 1;
      normals.push(nx / nLen, 0, nz / nLen);
      uvs.push(u, v);
      skinIndices.push(bIdx[0], bIdx[1], bIdx[2], bIdx[3]);
      skinWeights.push(bWgt[0], bWgt[1], bWgt[2], bWgt[3]);
    }
  }

  for (let r = 0; r < ringCount - 1; r++) {
    for (let s = 0; s < radialSegments; s++) {
      const a = r * stride + s;
      const b = a + 1;
      const c = (r + 1) * stride + s;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  if (capBottom && ringCount > 0) {
    const first = rings[0];
    const centerIdx = positions.length / 3;
    const sorted = [...first.weights].sort((a, b) => b[1] - a[1]).slice(0, 4);
    let sum = sorted.reduce((acc, w) => acc + w[1], 0) || 1;
    const bIdx = [0, 0, 0, 0];
    const bWgt = [0, 0, 0, 0];
    for (let k = 0; k < sorted.length; k++) {
      bIdx[k] = sorted[k][0];
      bWgt[k] = sorted[k][1] / sum;
    }
    positions.push(first.center[0], first.center[1], first.center[2]);
    normals.push(0, -1, 0);
    uvs.push(0.5, 0);
    skinIndices.push(bIdx[0], bIdx[1], bIdx[2], bIdx[3]);
    skinWeights.push(bWgt[0], bWgt[1], bWgt[2], bWgt[3]);
    for (let s = 0; s < radialSegments; s++) {
      indices.push(centerIdx, s, s + 1);
    }
  }

  if (capTop && ringCount > 0) {
    const last = rings[ringCount - 1];
    const lastStart = (ringCount - 1) * stride;
    const centerIdx = positions.length / 3;
    const sorted = [...last.weights].sort((a, b) => b[1] - a[1]).slice(0, 4);
    let sum = sorted.reduce((acc, w) => acc + w[1], 0) || 1;
    const bIdx = [0, 0, 0, 0];
    const bWgt = [0, 0, 0, 0];
    for (let k = 0; k < sorted.length; k++) {
      bIdx[k] = sorted[k][0];
      bWgt[k] = sorted[k][1] / sum;
    }
    positions.push(last.center[0], last.center[1], last.center[2]);
    normals.push(0, 1, 0);
    uvs.push(0.5, 1);
    skinIndices.push(bIdx[0], bIdx[1], bIdx[2], bIdx[3]);
    skinWeights.push(bWgt[0], bWgt[1], bWgt[2], bWgt[3]);
    for (let s = 0; s < radialSegments; s++) {
      indices.push(centerIdx, lastStart + s + 1, lastStart + s);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a continuous seated leg SkinnedMesh (hip -> knee -> ankle) in rest pose
 * where thigh extends forward along +Z (y=0.45) and shin descends vertically along -Y to y=0.06.
 */
function buildSkinnedSeatedLeg(
  hipX: number,
  thighBoneIdx: number,
  shinBoneIdx: number,
  pelvisBoneIdx: number,
): THREE.BufferGeometry {
  const segs = 14;
  const positions: number[] = [];
  const uvs: number[] = [];
  const skinIndices: number[] = [];
  const skinWeights: number[] = [];
  const indices: number[] = [];

  // Path points along the seated leg centerline + cross section radii + bone weights
  const samples: Array<{
    cx: number;
    cy: number;
    cz: number;
    tx: number;
    ty: number;
    tz: number;
    rx: number;
    ry: number;
    weights: Array<[number, number]>;
  }> = [
    // Hip socket resting cleanly on top of y=0.47 cushion
    { cx: hipX, cy: 0.518, cz: 0.01, tx: 0, ty: 0, tz: 1, rx: 0.072, ry: 0.048, weights: [[pelvisBoneIdx, 0.55], [thighBoneIdx, 0.45]] },
    { cx: hipX, cy: 0.515, cz: 0.14, tx: 0, ty: 0, tz: 1, rx: 0.068, ry: 0.046, weights: [[thighBoneIdx, 1.0]] },
    { cx: hipX, cy: 0.51, cz: 0.27, tx: 0, ty: 0, tz: 1, rx: 0.064, ry: 0.044, weights: [[thighBoneIdx, 0.9], [shinBoneIdx, 0.1]] },
    // Knee bend smoothly curving from +Z to -Y ahead of cushion front edge (z=0.22)
    { cx: hipX, cy: 0.485, cz: 0.33, tx: 0, ty: -0.45, tz: 0.89, rx: 0.062, ry: 0.056, weights: [[thighBoneIdx, 0.6], [shinBoneIdx, 0.4]] },
    { cx: hipX, cy: 0.425, cz: 0.36, tx: 0, ty: -0.88, tz: 0.47, rx: 0.06, ry: 0.06, weights: [[thighBoneIdx, 0.25], [shinBoneIdx, 0.75]] },
    // Calf & lower leg
    { cx: hipX, cy: 0.28, cz: 0.36, tx: 0, ty: -1, tz: 0, rx: 0.058, ry: 0.058, weights: [[shinBoneIdx, 1.0]] },
    { cx: hipX, cy: 0.14, cz: 0.36, tx: 0, ty: -1, tz: 0, rx: 0.052, ry: 0.052, weights: [[shinBoneIdx, 1.0]] },
    { cx: hipX, cy: 0.07, cz: 0.36, tx: 0, ty: -1, tz: 0, rx: 0.05, ry: 0.05, weights: [[shinBoneIdx, 1.0]] },
  ];

  const stride = segs + 1;
  const _t = new THREE.Vector3();
  const _right = new THREE.Vector3(1, 0, 0);
  const _normal = new THREE.Vector3();

  for (let r = 0; r < samples.length; r++) {
    const sp = samples[r];
    _t.set(sp.tx, sp.ty, sp.tz).normalize();
    _normal.crossVectors(_right, _t).normalize();

    const sorted = [...sp.weights].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const sum = sorted.reduce((acc, w) => acc + w[1], 0) || 1;
    const bIdx = [0, 0, 0, 0];
    const bWgt = [0, 0, 0, 0];
    for (let k = 0; k < sorted.length; k++) {
      bIdx[k] = sorted[k][0];
      bWgt[k] = sorted[k][1] / sum;
    }

    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      const ang = u * Math.PI * 2;
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);

      const x = sp.cx + _right.x * cos * sp.rx + _normal.x * sin * sp.ry;
      const y = sp.cy + _right.y * cos * sp.rx + _normal.y * sin * sp.ry;
      const z = sp.cz + _right.z * cos * sp.rx + _normal.z * sin * sp.ry;

      positions.push(x, y, z);
      uvs.push(u, r / (samples.length - 1));
      skinIndices.push(bIdx[0], bIdx[1], bIdx[2], bIdx[3]);
      skinWeights.push(bWgt[0], bWgt[1], bWgt[2], bWgt[3]);
    }
  }

  for (let r = 0; r < samples.length - 1; r++) {
    for (let s = 0; s < segs; s++) {
      const a = r * stride + s;
      const b = a + 1;
      const c = (r + 1) * stride + s;
      const d = c + 1;
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an articulated 5-finger hand attached to a Hand bone, with real Bone joints for
 * Thumb, Index, Middle, Ring, Pinky so AnimationMixer & physical card grip can curl fingers.
 */
function buildRiggedHand(
  side: 1 | -1,
  handBone: THREE.Bone,
  boneNamePrefix: string,
  bonesByName: Record<string, THREE.Bone>,
  allBones: THREE.Bone[],
  skinMat: THREE.Material,
  nailMat: THREE.Material,
  track: <T extends { dispose: () => void }>(d: T) => T,
): HandRig {
  // Anatomical Palm extending down (-Y in arm rest pose, with palm facing inward -side*X / +Z)
  const palmMesh = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.068, 0.022)), skinMat);
  palmMesh.position.set(0, -0.034, 0);
  palmMesh.castShadow = true;
  handBone.add(palmMesh);

  // Thenar thumb pad
  const thenar = new THREE.Mesh(track(new THREE.SphereGeometry(0.014, 8, 8)), skinMat);
  thenar.scale.set(1.1, 1.3, 0.85);
  thenar.position.set(side * 0.02, -0.022, 0.006);
  handBone.add(thenar);

  // Grip socket positioned inside thumb+index pinch zone
  const gripSocket = new THREE.Object3D();
  gripSocket.name = `${boneNamePrefix}CardGripSocket`;
  gripSocket.position.set(0, -0.072, 0.018);
  handBone.add(gripSocket);

  const buildPhalanxMesh = (r: number, len: number, hasNail = false) => {
    const mesh = new THREE.Mesh(
      track(new THREE.CylinderGeometry(r * 0.88, r, len, 8)),
      skinMat,
    );
    mesh.position.y = -len * 0.5;
    mesh.castShadow = true;
    if (hasNail) {
      const nail = new THREE.Mesh(
        track(new THREE.BoxGeometry(r * 1.25, len * 0.42, 0.0016)),
        nailMat,
      );
      nail.position.set(0, -len * 0.25, -r * 0.85);
      mesh.add(nail);
    }
    return mesh;
  };

  // Thumb
  const thumb1 = new THREE.Bone();
  thumb1.name = `${boneNamePrefix}Thumb1`;
  thumb1.position.set(side * 0.024, -0.016, 0.008);
  thumb1.add(buildPhalanxMesh(0.0082, 0.022));

  const thumb2 = new THREE.Bone();
  thumb2.name = `${boneNamePrefix}Thumb2`;
  thumb2.position.set(0, -0.022, 0);
  thumb2.add(buildPhalanxMesh(0.0074, 0.018, true));
  thumb1.add(thumb2);
  handBone.add(thumb1);

  bonesByName[thumb1.name] = thumb1;
  bonesByName[thumb2.name] = thumb2;
  allBones.push(thumb1, thumb2);

  // Fingers: Index, Middle, Ring, Pinky
  const specs = [
    { key: 'Index', x: side * 0.017, l1: 0.025, l2: 0.018, l3: 0.014, r: 0.0074 },
    { key: 'Middle', x: side * 0.0055, l1: 0.027, l2: 0.02, l3: 0.015, r: 0.0077 },
    { key: 'Ring', x: -side * 0.006, l1: 0.025, l2: 0.018, l3: 0.014, r: 0.0072 },
    { key: 'Pinky', x: -side * 0.017, l1: 0.02, l2: 0.014, l3: 0.011, r: 0.0064 },
  ];

  const fingerRigs: Record<string, FingerJoints> = {};

  for (const sp of specs) {
    const b1 = new THREE.Bone();
    b1.name = `${boneNamePrefix}${sp.key}1`;
    b1.position.set(sp.x, -0.068, 0.002);
    const knuckle = new THREE.Mesh(track(new THREE.SphereGeometry(sp.r * 1.05, 6, 6)), skinMat);
    b1.add(knuckle, buildPhalanxMesh(sp.r, sp.l1));

    const b2 = new THREE.Bone();
    b2.name = `${boneNamePrefix}${sp.key}2`;
    b2.position.set(0, -sp.l1, 0);
    b2.add(buildPhalanxMesh(sp.r * 0.9, sp.l2));

    const b3 = new THREE.Bone();
    b3.name = `${boneNamePrefix}${sp.key}3`;
    b3.position.set(0, -sp.l2, 0);
    b3.add(buildPhalanxMesh(sp.r * 0.82, sp.l3, true));

    b2.add(b3);
    b1.add(b2);
    handBone.add(b1);

    bonesByName[b1.name] = b1;
    bonesByName[b2.name] = b2;
    bonesByName[b3.name] = b3;
    allBones.push(b1, b2, b3);

    fingerRigs[sp.key.toLowerCase()] = { mcp: b1, pip: b2, dip: b3 };
  }

  return {
    handGroup: handBone,
    palmMesh,
    gripSocket,
    thumb: { mcp: thumb1, pip: thumb2 },
    index: fingerRigs.index,
    middle: fingerRigs.middle,
    ring: fingerRigs.ring,
    pinky: fingerRigs.pinky,
  };
}

/**
 * Builds sculpted realistic multi-part shoes/sandals resting flat on the floor (y = 0)
 * matching the detailed footwear aesthetic from reference image_8c308d4a.
 */
function buildSculptedShoe(
  side: 1 | -1,
  shoeColor: number,
  soleColor: number,
  skinMat: THREE.Material,
  track: <T extends { dispose: () => void }>(d: T) => T,
): THREE.Group {
  const shoeGroup = new THREE.Group();

  const shoeMat = track(new THREE.MeshStandardMaterial({ color: shoeColor, roughness: 0.56, metalness: 0.04 }));
  const soleMat = track(new THREE.MeshStandardMaterial({ color: soleColor, roughness: 0.82 }));
  const accentMat = track(new THREE.MeshStandardMaterial({ color: 0x2a1c14, roughness: 0.65 }));

  // Exposed ankle skin cuff above shoe collar
  const ankle = new THREE.Mesh(track(new THREE.CylinderGeometry(0.036, 0.034, 0.045, 12)), skinMat);
  ankle.position.set(0, 0.068, 0);
  shoeGroup.add(ankle);

  // Cream/rubber midsole & outsole flat on y = 0
  const sole = new THREE.Mesh(track(new THREE.BoxGeometry(0.088, 0.016, 0.215)), soleMat);
  sole.position.set(0, 0.008, 0.065);
  sole.castShadow = true;
  shoeGroup.add(sole);

  const toeCap = new THREE.Mesh(track(new THREE.SphereGeometry(0.044, 12, 8)), shoeMat);
  toeCap.scale.set(1.0, 0.65, 1.38);
  toeCap.position.set(0, 0.028, 0.125);
  toeCap.castShadow = true;
  shoeGroup.add(toeCap);

  // Leather upper body & heel counter
  const upper = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.044, 0.145)), shoeMat);
  upper.position.set(0, 0.038, 0.045);
  upper.castShadow = true;
  shoeGroup.add(upper);

  // Padded shoe collar around ankle
  const collar = new THREE.Mesh(track(new THREE.TorusGeometry(0.038, 0.011, 8, 14)), accentMat);
  collar.rotation.x = Math.PI * 0.5;
  collar.position.set(0, 0.06, 0.008);
  shoeGroup.add(collar);

  // Laces across vamp
  for (let i = 0; i < 3; i++) {
    const lace = new THREE.Mesh(track(new THREE.BoxGeometry(0.046, 0.005, 0.008)), accentMat);
    lace.position.set(0, 0.061 - i * 0.006, 0.055 + i * 0.022);
    lace.rotation.y = side * 0.04;
    shoeGroup.add(lace);
  }

  return shoeGroup;
}

export function createSeatedCharacter(
  seat: SeatIndex,
  custom: CharacterCustomization,
): SeatedCharacterRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  const root = new THREE.Group();
  const placement = SEAT_POSITIONS[seat];
  const basePosition = new THREE.Vector3(...placement.pos);
  root.position.copy(basePosition);
  root.rotation.y = placement.yaw;

  const widthScale =
    custom.bodyBuild === 'broad' ? 1.13 : custom.bodyBuild === 'slim' ? 0.91 : 1.0;

  // Materials
  const skinColor = new THREE.Color(custom.skinTone);
  const skinMat = track(
    new THREE.MeshStandardMaterial({
      color: skinColor,
      roughness: 0.56,
      metalness: 0.02,
    }),
  );
  const nailMat = track(
    new THREE.MeshStandardMaterial({
      color: skinColor.clone().offsetHSL(0, -0.05, 0.16),
      roughness: 0.35,
      metalness: 0.06,
    }),
  );
  const clothMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(custom.clothingColor),
      roughness: 0.84,
      metalness: 0.02,
    }),
  );
  const lowerClothColor =
    custom.clothing === 'lungi_kurta'
      ? 0x223843
      : custom.clothing === 'saree'
        ? new THREE.Color(custom.clothingColor).multiplyScalar(0.84).getHex()
        : custom.clothing === 'tshirt'
          ? 0x24344d
          : 0xebe5d7;
  const lowerClothMat = track(
    new THREE.MeshStandardMaterial({
      color: lowerClothColor,
      roughness: 0.88,
      metalness: 0.02,
    }),
  );
  const hairMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(custom.hairColor),
      roughness: 0.74,
      metalness: 0.05,
    }),
  );
  const eyeWhiteMat = track(
    new THREE.MeshStandardMaterial({ color: 0xfbf9f4, roughness: 0.24, metalness: 0.04 }),
  );
  const irisMat = track(
    new THREE.MeshStandardMaterial({ color: 0x3b2412, roughness: 0.28, metalness: 0.08 }),
  );
  const pupilMat = track(
    new THREE.MeshStandardMaterial({ color: 0x0e0a07, roughness: 0.15 }),
  );
  const lipMat = track(
    new THREE.MeshStandardMaterial({
      color: skinColor.clone().lerp(new THREE.Color(0x9b4b45), custom.gender === 'female' ? 0.52 : 0.26),
      roughness: 0.42,
    }),
  );
  const cheekMat = track(
    new THREE.MeshStandardMaterial({
      color: skinColor.clone().lerp(new THREE.Color(0xd26a5c), custom.gender === 'female' ? 0.28 : 0.14),
      roughness: 0.56,
    }),
  );
  const teethMat = track(new THREE.MeshStandardMaterial({ color: 0xfdfbf7, roughness: 0.28 }));

  // ============================================================================
  // 1. REAL HIERARCHICAL SKELETON (THREE.Bone[])
  // ============================================================================
  const allBones: THREE.Bone[] = [];
  const bonesByName: Record<string, THREE.Bone> = {};
  const addBone = (
    name: string,
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
  ): THREE.Bone => {
    const bone = new THREE.Bone();
    bone.name = name;
    bone.position.set(x, y, z);
    parent.add(bone);
    const idx = allBones.length;
    allBones.push(bone);
    bonesByName[name] = bone;
    bone.userData.boneIndex = idx;
    return bone;
  };

  // Spine chain in exact world-aligned rest coordinates
  const pelvisBone = addBone('Pelvis', root, 0, 0.47, 0);
  const spineBone = addBone('Spine', pelvisBone, 0, 0.11, 0); // y = 0.58
  const chestBone = addBone('Chest', spineBone, 0, 0.2, 0); // y = 0.78
  const neckBone = addBone('Neck', chestBone, 0, 0.22, 0.01); // y = 1.00
  const headBone = addBone('Head', neckBone, 0, 0.09, 0); // y = 1.09
  const jawBone = addBone('Jaw', headBone, 0, 0.02, 0.04);

  // Arms chain (hanging along -Y in bind pose)
  const shoulderX = 0.2 * widthScale;
  const leftClavicle = addBone('LeftClavicle', chestBone, 0.06 * widthScale, 0.18, 0);
  const leftUpperArm = addBone('LeftUpperArm', leftClavicle, shoulderX - 0.06 * widthScale, 0, 0); // y = 0.96
  const leftForearm = addBone('LeftForearm', leftUpperArm, 0, -0.23, 0); // y = 0.73
  const leftHand = addBone('LeftHand', leftForearm, 0, -0.22, 0); // y = 0.51

  const rightClavicle = addBone('RightClavicle', chestBone, -0.06 * widthScale, 0.18, 0);
  const rightUpperArm = addBone('RightUpperArm', rightClavicle, -(shoulderX - 0.06 * widthScale), 0, 0); // y = 0.96
  const rightForearm = addBone('RightForearm', rightUpperArm, 0, -0.23, 0); // y = 0.73
  const rightHand = addBone('RightHand', rightForearm, 0, -0.22, 0); // y = 0.51

  // Legs chain (seated rest pose sitting cleanly atop y=0.47 cushion)
  const hipX = 0.112 * widthScale;
  const leftThigh = addBone('LeftThigh', pelvisBone, hipX, 0.045, 0.01);
  const leftShin = addBone('LeftShin', leftThigh, 0, -0.025, 0.35);
  const leftFoot = addBone('LeftFoot', leftShin, 0, -0.49, 0);

  const rightThigh = addBone('RightThigh', pelvisBone, -hipX, 0.045, 0.01);
  const rightShin = addBone('RightShin', rightThigh, 0, -0.025, 0.35);
  const rightFoot = addBone('RightFoot', rightShin, 0, -0.49, 0);

  // Build articulated 5-finger bones & meshes on Left and Right Hands
  const leftHandRig = buildRiggedHand(
    1,
    leftHand,
    'Left',
    bonesByName,
    allBones,
    skinMat,
    nailMat,
    track,
  );
  const rightHandRig = buildRiggedHand(
    -1,
    rightHand,
    'Right',
    bonesByName,
    allBones,
    skinMat,
    nailMat,
    track,
  );

  // ============================================================================
  // 2. SEAMLESS SKINNED MESHES (Torso, Neck, Arms/Sleeves, Seated Trousers)
  // ============================================================================
  const bIdx = (b: THREE.Bone) => b.userData.boneIndex as number;
  const skinnedMeshes: THREE.SkinnedMesh[] = [];
  const upperBodyMeshes: THREE.Mesh[] = [];

  // A. Continuous Sculpted Draped Torso + Collar/Neck (Pelvis -> Spine -> Chest -> Neck)
  const torsoGeo = track(
    buildSkinnedTubeFromRings(
      [
        { center: [0, 0.475, 0.01], rx: 0.174 * widthScale, rz: 0.136, weights: [[bIdx(pelvisBone), 1.0]] },
        { center: [0, 0.515, 0.01], rx: 0.184 * widthScale, rz: 0.145, weights: [[bIdx(pelvisBone), 0.75], [bIdx(spineBone), 0.25]] },
        { center: [0, 0.59, 0.01], rx: 0.18 * widthScale, rz: 0.145, weights: [[bIdx(pelvisBone), 0.25], [bIdx(spineBone), 0.75]] },
        { center: [0, 0.68, 0.01], rx: 0.186 * widthScale, rz: 0.148, weights: [[bIdx(spineBone), 0.55], [bIdx(chestBone), 0.45]] },
        { center: [0, 0.79, 0.01], rx: 0.196 * widthScale, rz: 0.15, weights: [[bIdx(chestBone), 1.0]] },
        { center: [0, 0.9, 0.01], rx: 0.194 * widthScale, rz: 0.143, weights: [[bIdx(chestBone), 1.0]] },
        { center: [0, 0.98, 0.01], rx: 0.144 * widthScale, rz: 0.114, weights: [[bIdx(chestBone), 0.85], [bIdx(neckBone), 0.15]] },
        { center: [0, 1.01, 0.01], rx: 0.072, rz: 0.072, weights: [[bIdx(chestBone), 0.4], [bIdx(neckBone), 0.6]] },
      ],
      20,
      true,
      true,
    ),
  );
  const torsoSkinned = new THREE.SkinnedMesh(torsoGeo, clothMat);
  torsoSkinned.castShadow = true;
  torsoSkinned.receiveShadow = true;
  root.add(torsoSkinned);
  skinnedMeshes.push(torsoSkinned);
  upperBodyMeshes.push(torsoSkinned);

  // B. Continuous Skin Neck Cylinder (Chest -> Neck -> Head)
  const neckGeo = track(
    buildSkinnedTubeFromRings(
      [
        { center: [0, 0.99, 0.01], rx: 0.06, rz: 0.06, weights: [[bIdx(chestBone), 0.5], [bIdx(neckBone), 0.5]] },
        { center: [0, 1.045, 0.01], rx: 0.055, rz: 0.056, weights: [[bIdx(neckBone), 0.85], [bIdx(headBone), 0.15]] },
        { center: [0, 1.1, 0.01], rx: 0.053, rz: 0.055, weights: [[bIdx(headBone), 1.0]] },
      ],
      14,
      false,
      false,
    ),
  );
  const neckSkinned = new THREE.SkinnedMesh(neckGeo, skinMat);
  neckSkinned.castShadow = true;
  root.add(neckSkinned);
  skinnedMeshes.push(neckSkinned);
  upperBodyMeshes.push(neckSkinned);

  // C. Continuous Arm Sleeves + Bare Forearms (Clavicle -> UpperArm -> Forearm -> Hand)
  const buildSkinnedArm = (
    sx: 1 | -1,
    clavicle: THREE.Bone,
    upperArm: THREE.Bone,
    forearm: THREE.Bone,
    hand: THREE.Bone,
  ) => {
    const ax = sx * shoulderX;
    // Upper sleeve (from deltoid shoulder down to 3/4 sleeve cuff above/around elbow)
    const sleeveGeo = track(
      buildSkinnedTubeFromRings(
        [
          { center: [ax * 0.86, 0.985, 0.005], rx: 0.066, rz: 0.068, weights: [[bIdx(chestBone), 0.55], [bIdx(clavicle), 0.45]] },
          { center: [ax, 0.96, 0], rx: 0.062, rz: 0.062, weights: [[bIdx(clavicle), 0.3], [bIdx(upperArm), 0.7]] },
          { center: [ax, 0.86, 0], rx: 0.056, rz: 0.056, weights: [[bIdx(upperArm), 1.0]] },
          { center: [ax, 0.75, 0], rx: 0.052, rz: 0.052, weights: [[bIdx(upperArm), 0.65], [bIdx(forearm), 0.35]] },
          { center: [ax, 0.69, 0], rx: 0.05, rz: 0.05, weights: [[bIdx(upperArm), 0.2], [bIdx(forearm), 0.8]] },
        ],
        14,
        true,
        true,
      ),
    );
    const sleeveMesh = new THREE.SkinnedMesh(sleeveGeo, clothMat);
    sleeveMesh.castShadow = true;
    root.add(sleeveMesh);
    skinnedMeshes.push(sleeveMesh);
    upperBodyMeshes.push(sleeveMesh);

    // Bare forearm smoothly continuing from rolled cuff down to wrist (UpperArm -> Forearm -> Hand)
    const foreGeo = track(
      buildSkinnedTubeFromRings(
        [
          { center: [ax, 0.72, 0], rx: 0.041, rz: 0.041, weights: [[bIdx(upperArm), 0.35], [bIdx(forearm), 0.65]] },
          { center: [ax, 0.64, 0], rx: 0.039, rz: 0.039, weights: [[bIdx(forearm), 1.0]] },
          { center: [ax, 0.56, 0], rx: 0.033, rz: 0.031, weights: [[bIdx(forearm), 0.85], [bIdx(hand), 0.15]] },
          { center: [ax, 0.51, 0], rx: 0.028, rz: 0.022, weights: [[bIdx(forearm), 0.3], [bIdx(hand), 0.7]] },
        ],
        14,
        true,
        true,
      ),
    );
    const foreMesh = new THREE.SkinnedMesh(foreGeo, skinMat);
    foreMesh.castShadow = true;
    root.add(foreMesh);
    skinnedMeshes.push(foreMesh);
    upperBodyMeshes.push(foreMesh);
  };

  buildSkinnedArm(1, leftClavicle, leftUpperArm, leftForearm, leftHand);
  buildSkinnedArm(-1, rightClavicle, rightUpperArm, rightForearm, rightHand);

  // D. Continuous Seated Legs / Trousers (Pelvis -> Thigh -> Shin)
  const leftLegGeo = track(
    buildSkinnedSeatedLeg(hipX, bIdx(leftThigh), bIdx(leftShin), bIdx(pelvisBone)),
  );
  const leftLegSkinned = new THREE.SkinnedMesh(leftLegGeo, lowerClothMat);
  leftLegSkinned.castShadow = true;
  root.add(leftLegSkinned);
  skinnedMeshes.push(leftLegSkinned);

  const rightLegGeo = track(
    buildSkinnedSeatedLeg(-hipX, bIdx(rightThigh), bIdx(rightShin), bIdx(pelvisBone)),
  );
  const rightLegSkinned = new THREE.SkinnedMesh(rightLegGeo, lowerClothMat);
  rightLegSkinned.castShadow = true;
  root.add(rightLegSkinned);
  skinnedMeshes.push(rightLegSkinned);

  // ============================================================================
  // 3. BIND SKELETON WHILE ALL BONES ARE IN REST POSE
  // ============================================================================
  root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(allBones);
  for (const sm of skinnedMeshes) {
    sm.bind(skeleton);
  }

  // ============================================================================
  // 4. CLOTHING DETAILS, HEAD, FACE, EYES, JAW, HAIR & SCULPTED SHOES
  // ============================================================================
  // Chest clothing details (Mandarin collar + placket / Hoodie / Saree pallu)
  if (custom.clothing === 'panjabi' || custom.clothing === 'shirt_pajama') {
    const collar = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.08, 0.084, 0.042, 16, 1, true)),
      clothMat,
    );
    collar.position.set(0, 0.22, 0.01);
    const placket = new THREE.Mesh(track(new THREE.BoxGeometry(0.036, 0.2, 0.016)), clothMat);
    placket.position.set(0, 0.1, 0.148);

    const buttonMat = track(
      new THREE.MeshStandardMaterial({ color: 0xd4a843, roughness: 0.3, metalness: 0.8 }),
    );
    for (let b = 0; b < 4; b++) {
      const btn = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.0055, 0.0055, 0.004, 8)),
        buttonMat,
      );
      btn.rotation.x = Math.PI * 0.5;
      btn.position.set(0, 0.03 + b * 0.044, 0.156);
      chestBone.add(btn);
    }
    chestBone.add(collar, placket);
  } else if (custom.clothing === 'saree') {
    const palluDrape = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.4, 0.03)), clothMat);
    palluDrape.position.set(0.085, 0.08, 0.145);
    palluDrape.rotation.z = -0.32;
    chestBone.add(palluDrape);
  } else {
    // Cozy drawstring collar & kangaroo pocket fold
    const hoodCollar = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.095, 0.028, 10, 18)),
      clothMat,
    );
    hoodCollar.rotation.x = Math.PI * 0.46;
    hoodCollar.position.set(0, 0.21, -0.01);
    chestBone.add(hoodCollar);
  }

  // Sculpted Shoes on Foot Bones (touching floor at y = 0)
  const shoeColor = custom.clothing === 'saree' ? 0x542c1a : 0x452b1b;
  const leftShoe = buildSculptedShoe(1, shoeColor, 0xe8dfd1, skinMat, track);
  leftFoot.add(leftShoe);
  const rightShoe = buildSculptedShoe(-1, shoeColor, 0xe8dfd1, skinMat, track);
  rightFoot.add(rightShoe);

  // Refined Stylized Head & Face attached to HeadBone
  const cranium = new THREE.Mesh(track(new THREE.SphereGeometry(0.112, 24, 20)), skinMat);
  cranium.scale.set(0.9, 1.08, 0.96);
  cranium.position.set(0, 0.068, 0);
  cranium.castShadow = true;
  headBone.add(cranium);

  // Subtle flush cheek contour (no ballooning spheres)
  for (const sx of [-1, 1] as const) {
    const cheek = new THREE.Mesh(track(new THREE.SphereGeometry(0.024, 10, 10)), cheekMat);
    cheek.scale.set(1.12, 0.72, 0.55);
    cheek.position.set(sx * 0.048, 0.046, 0.082);
    headBone.add(cheek);
  }

  // Soft sculpted nose
  const noseGroup = new THREE.Group();
  noseGroup.position.set(0, 0.056, 0.096);
  const noseBridge = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.007, 0.02, 6, 8)), skinMat);
  noseBridge.rotation.x = 0.22;
  noseBridge.position.set(0, 0.01, 0.006);
  const noseTip = new THREE.Mesh(track(new THREE.SphereGeometry(0.0108, 10, 8)), skinMat);
  noseTip.scale.set(1.0, 0.85, 1.1);
  noseTip.position.set(0, -0.006, 0.015);
  const leftNostril = new THREE.Mesh(track(new THREE.SphereGeometry(0.006, 6, 6)), skinMat);
  leftNostril.position.set(0.009, -0.009, 0.01);
  const rightNostril = leftNostril.clone();
  rightNostril.position.x = -0.009;
  noseGroup.add(noseBridge, noseTip, leftNostril, rightNostril);
  headBone.add(noseGroup);

  // Expressive Eyes with Sclera, Iris, Pupil, Wet Glint, Lash Accent, and Blinking Eyelids
  const buildEye = (side: 1 | -1) => {
    const eyePivot = new THREE.Group();
    eyePivot.position.set(side * 0.038, 0.076, 0.088);

    const eyeball = new THREE.Mesh(track(new THREE.SphereGeometry(0.0158, 12, 12)), eyeWhiteMat);
    eyeball.scale.set(1.06, 0.98, 1.02);

    const iris = new THREE.Mesh(track(new THREE.CircleGeometry(0.0086, 14)), irisMat);
    iris.position.set(0, 0, 0.0155);

    const pupil = new THREE.Mesh(track(new THREE.CircleGeometry(0.0044, 10)), pupilMat);
    pupil.position.set(0, 0, 0.0158);

    const glint = new THREE.Mesh(
      track(new THREE.CircleGeometry(0.0022, 8)),
      track(new THREE.MeshBasicMaterial({ color: 0xffffff })),
    );
    glint.position.set(0.003, 0.003, 0.0161);

    eyeball.add(iris, pupil, glint);
    eyePivot.add(eyeball);

    const lashRim = new THREE.Mesh(
      track(new THREE.CapsuleGeometry(0.0021, 0.02, 4, 8)),
      hairMat,
    );
    lashRim.rotation.z = Math.PI * 0.5;
    lashRim.position.set(0, 0.01, 0.013);
    eyePivot.add(lashRim);

    const upperEyelid = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.0172, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.54)),
      skinMat,
    );
    upperEyelid.rotation.x = -Math.PI * 0.48;
    upperEyelid.position.set(0, 0.002, 0);

    const lowerEyelid = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.0168, 12, 6, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.4)),
      skinMat,
    );
    lowerEyelid.position.set(0, -0.003, 0);

    eyePivot.add(upperEyelid, lowerEyelid);
    return { eyePivot, upperEyelid };
  };

  const leftEyeData = buildEye(1);
  const rightEyeData = buildEye(-1);
  headBone.add(leftEyeData.eyePivot, rightEyeData.eyePivot);

  const leftEyebrow = new THREE.Mesh(
    track(new THREE.CapsuleGeometry(0.0038, 0.026, 4, 8)),
    hairMat,
  );
  leftEyebrow.rotation.z = Math.PI * 0.5 + 0.06;
  leftEyebrow.position.set(0.039, 0.097, 0.094);

  const rightEyebrow = new THREE.Mesh(
    track(new THREE.CapsuleGeometry(0.0038, 0.026, 4, 8)),
    hairMat,
  );
  rightEyebrow.rotation.z = Math.PI * 0.5 - 0.06;
  rightEyebrow.position.set(-0.039, 0.097, 0.094);
  headBone.add(leftEyebrow, rightEyebrow);

  // Smooth sculpted jaw, chin, capsule lips & subtle teeth
  const chin = new THREE.Mesh(track(new THREE.SphereGeometry(0.038, 14, 12)), skinMat);
  chin.scale.set(1.0, 0.85, 1.05);
  chin.position.set(0, -0.016, 0.044);

  const upperLip = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.0044, 0.022, 6, 8)), lipMat);
  upperLip.rotation.z = Math.PI * 0.5;
  upperLip.position.set(0, 0.009, 0.065);

  const lowerLip = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.0048, 0.02, 6, 8)), lipMat);
  lowerLip.rotation.z = Math.PI * 0.5;
  lowerLip.position.set(0, -0.003, 0.064);

  const teethRow = new THREE.Mesh(track(new THREE.BoxGeometry(0.024, 0.0045, 0.005)), teethMat);
  teethRow.position.set(0, 0.002, 0.059);

  jawBone.add(chin, lowerLip, teethRow);
  headBone.add(upperLip);

  if (custom.facialHair === 'full_beard') {
    const beard = new THREE.Mesh(track(new THREE.SphereGeometry(0.044, 14, 12)), hairMat);
    beard.scale.set(1.02, 0.88, 0.96);
    beard.position.set(0, -0.028, 0.036);
    jawBone.add(beard);
  } else if (custom.facialHair === 'goatee') {
    const goatee = new THREE.Mesh(track(new THREE.SphereGeometry(0.021, 10, 8)), hairMat);
    goatee.scale.set(0.92, 1.12, 1.0);
    goatee.position.set(0, -0.026, 0.056);
    jawBone.add(goatee);
  } else if (custom.facialHair === 'stubble') {
    const stubbleMat = track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(custom.hairColor),
        roughness: 0.9,
        transparent: true,
        opacity: 0.34,
      }),
    );
    const stubble = new THREE.Mesh(track(new THREE.SphereGeometry(0.042, 12, 10)), stubbleMat);
    stubble.scale.set(1.02, 0.86, 1.02);
    stubble.position.set(0, -0.022, 0.042);
    jawBone.add(stubble);
  }

  if (custom.facialHair === 'moustache' || custom.facialHair === 'full_beard') {
    for (const sx of [-1, 1] as const) {
      const wing = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.0044, 0.017, 4, 8)), hairMat);
      wing.rotation.z = Math.PI * 0.5 + sx * 0.2;
      wing.position.set(sx * 0.012, 0.016, 0.098);
      headBone.add(wing);
    }
  }

  for (const sx of [-1, 1] as const) {
    const ear = new THREE.Mesh(track(new THREE.SphereGeometry(0.023, 8, 8)), skinMat);
    ear.scale.set(0.42, 1.05, 0.82);
    ear.position.set(sx * 0.1, 0.06, -0.005);
    headBone.add(ear);
  }

  // Hair Cap & Styling
  const hairCap = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.116, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.6)),
    hairMat,
  );
  hairCap.scale.set(0.95, 1.08, 1.03);
  hairCap.position.set(0, 0.084, -0.008);
  headBone.add(hairCap);

  if (custom.hairStyle === 'bun_classic') {
    const bun = new THREE.Mesh(track(new THREE.SphereGeometry(0.052, 12, 12)), hairMat);
    bun.position.set(0, 0.095, -0.115);
    headBone.add(bun);
  } else if (custom.hairStyle === 'long_braid') {
    const braid = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.03, 0.26, 6, 8)), hairMat);
    braid.position.set(0.03, -0.1, -0.105);
    braid.rotation.x = 0.22;
    headBone.add(braid);
  } else if (custom.hairStyle === 'curly') {
    for (let i = 0; i < 7; i++) {
      const puff = new THREE.Mesh(track(new THREE.SphereGeometry(0.042, 8, 8)), hairMat);
      const ang = (i / 7) * Math.PI * 2;
      puff.position.set(Math.cos(ang) * 0.076, 0.145, Math.sin(ang) * 0.076);
      headBone.add(puff);
    }
  }

  if (custom.gender === 'female') {
    for (const sx of [-1, 1] as const) {
      const sideLock = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.016, 0.055, 6, 8)), hairMat);
      sideLock.rotation.z = sx * 0.35;
      sideLock.rotation.x = 0.24;
      sideLock.position.set(sx * 0.068, 0.125, 0.056);
      headBone.add(sideLock);
    }
  }

  // Opponent's Fanned Cards held cleanly between both hands
  const handCardFan = new THREE.Group();
  handCardFan.position.set(0.029, -0.059, 0.039);
  handCardFan.rotation.set(2.18, -0.017, -1.596);
  const cardBackMat = track(new THREE.MeshStandardMaterial({ color: 0x16422c, roughness: 0.48 }));
  const cardTrimMat = track(new THREE.MeshStandardMaterial({ color: 0xebe4d3, roughness: 0.52 }));
  for (let i = 0; i < 8; i++) {
    const c = new THREE.Mesh(track(new THREE.BoxGeometry(0.062, 0.09, 0.002)), cardBackMat);
    const trim = new THREE.Mesh(track(new THREE.BoxGeometry(0.065, 0.093, 0.0014)), cardTrimMat);
    c.add(trim);
    const offset = (i - 3.5) * 0.0135;
    c.position.set(offset, Math.abs(offset) * -0.06, i * 0.0014);
    c.rotation.z = -offset * 2.0;
    handCardFan.add(c);
  }
  leftHand.add(handCardFan);

  // Overhead world-space anchor above player's head for crisp HUD name/bid/tricks labels
  const overheadAnchor = new THREE.Object3D();
  overheadAnchor.position.set(0, 1.48, 0);
  root.add(overheadAnchor);

  // Small Teacup held during drinking_tea
  const miniCup = new THREE.Group();
  miniCup.position.set(0, -0.065, 0.022);
  miniCup.rotation.x = Math.PI * 0.45;
  const cupMesh = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.03, 0.024, 0.052, 14)),
    track(new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.25 })),
  );
  miniCup.add(cupMesh);
  miniCup.visible = false;
  rightHand.add(miniCup);

  // ============================================================================
  // 5. ANIMATION CONTROLLER (THREE.AnimationMixer + 18 states)
  // ============================================================================
  const animController = new CharacterAnimationController(
    {
      rootBone: pelvisBone,
      bonesByName,
      leftUpperEyelid: leftEyeData.upperEyelid,
      rightUpperEyelid: rightEyeData.upperEyelid,
      leftEye: leftEyeData.eyePivot,
      rightEye: rightEyeData.eyePivot,
      leftEyebrow,
      rightEyebrow,
    },
    seat,
  );
  // Start calmly resting arms on armrests until cards are dealt
  animController.transitionTo('armrest_idle', 0.05);

  if (seat === 0) {
    // Keep Seat 0's own seated legs & shoes visible when looking down,
    // while hiding torso/neck/arms/head so the first-person camera view is clear.
    upperBodyMeshes.forEach((m) => {
      m.visible = false;
    });
    chestBone.visible = false;
    handCardFan.visible = false;
  }

  return {
    seat,
    root,
    skeleton,
    bones: bonesByName,
    skinnedMeshes,
    animController,
    pelvisGroup: pelvisBone,
    chestGroup: chestBone,
    neckGroup: neckBone,
    headGroup: headBone,
    jawGroup: jawBone,
    leftUpperEyelid: leftEyeData.upperEyelid,
    rightUpperEyelid: rightEyeData.upperEyelid,
    leftEye: leftEyeData.eyePivot,
    rightEye: rightEyeData.eyePivot,
    leftEyebrow,
    rightEyebrow,
    leftArmGroup: leftUpperArm,
    rightArmGroup: rightUpperArm,
    leftForearmGroup: leftForearm,
    rightForearmGroup: rightForearm,
    leftHandRig,
    rightHandRig,
    rightCardGripSocket: rightHandRig.gripSocket,
    handCardFan,
    overheadAnchor,
    miniCup,
    exiting: false,
    exitProgress: 0,
    basePosition,
    baseYaw: placement.yaw,
    phaseOffset: seat * 1.73,
    reaction: 'neutral',
    reactionTimer: 0,
    speaking: false,
    voiceLevel: 0,
    setAnimState: (state, fadeDuration, options) => {
      animController.transitionTo(state, fadeDuration, options);
    },
    dispose: () => {
      animController.dispose();
      skeleton.dispose();
      disposables.forEach((d) => d.dispose());
    },
  };
}

export function updateSeatedCharacter(
  rig: SeatedCharacterRig,
  elapsed: number,
  delta: number,
  animLevel: AnimationLevel,
  handCount: number,
): void {
  if (rig.seat === 0) return;

  // Sync opponent card fan visibility & count; switch between armrest idle and two-handed card holding
  const hasCards = handCount > 0;
  rig.handCardFan.visible = hasCards;
  rig.handCardFan.children.forEach((child, idx) => {
    child.visible = idx < handCount;
  });

  rig.animController.holdingCards = hasCards;
  const st = rig.animController.currentState;
  if (!hasCards && (st === 'card_holding' || st === 'looking_at_cards' || st === 'idle_sitting' || st === 'posture_shift')) {
    rig.setAnimState('armrest_idle', 0.28);
  } else if (hasCards && st === 'armrest_idle') {
    rig.setAnimState('card_holding', 0.3);
  }

  // Voluntary exit walk animation
  if (rig.exiting) {
    rig.exitProgress = Math.min(1, rig.exitProgress + delta * 0.35);
    const t = rig.exitProgress;
    rig.root.position.y = 0.02 + Math.sin(Math.min(1, t * 4) * Math.PI * 0.5) * 0.45;
    rig.root.position.x = THREE.MathUtils.lerp(rig.basePosition.x, 3.6, t);
    rig.root.position.z = THREE.MathUtils.lerp(rig.basePosition.z, -1.7, t);
    rig.root.rotation.y = Math.atan2(3.6 - rig.basePosition.x, -1.7 - rig.basePosition.z);
    if (t >= 1) rig.root.visible = false;
    return;
  }

  // Sync speaking / contextual reactions into AnimationController
  rig.animController.speaking = rig.speaking;
  rig.animController.voiceLevel = rig.voiceLevel;
  rig.animController.reaction = rig.reaction;

  if (rig.reactionTimer > 0) {
    rig.reactionTimer = Math.max(0, rig.reactionTimer - delta);
    if (rig.reactionTimer === 0) {
      rig.reaction = 'neutral';
    }
  }

  // Show teacup only during drinking_tea animation
  rig.miniCup.visible =
    rig.animController.currentState === 'drinking_tea' || rig.reaction === 'sip_tea';

  rig.animController.update(elapsed, delta, animLevel);
}

/**
 * Builds a rigged First-Person Right Arm & 5-Finger Hand for Seat 0
 * using THREE.Bone + SkinnedMesh so local player card pickup, placement,
 * deck cutting, and tea sipping show physical hand interaction.
 */
export function createFirstPersonArmRig(custom: CharacterCustomization): FirstPersonArmRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  const root = new THREE.Group();
  root.visible = false;

  const skinColor = new THREE.Color(custom.skinTone);
  const skinMat = track(new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.56 }));
  const nailMat = track(
    new THREE.MeshStandardMaterial({
      color: skinColor.clone().offsetHSL(0, -0.05, 0.16),
      roughness: 0.35,
    }),
  );
  const sleeveMat = track(
    new THREE.MeshStandardMaterial({ color: new THREE.Color(custom.clothingColor), roughness: 0.84 }),
  );

  const allBones: THREE.Bone[] = [];
  const bonesByName: Record<string, THREE.Bone> = {};

  const upperArmBone = new THREE.Bone();
  upperArmBone.name = 'FPUpperArm';
  upperArmBone.position.set(0, 0, 0);
  allBones.push(upperArmBone);

  const forearmBone = new THREE.Bone();
  forearmBone.name = 'FPForearm';
  forearmBone.position.set(0, -0.22, 0);
  upperArmBone.add(forearmBone);
  allBones.push(forearmBone);

  const handBone = new THREE.Bone();
  handBone.name = 'FPHand';
  handBone.position.set(0, -0.22, 0);
  forearmBone.add(handBone);
  allBones.push(handBone);

  root.add(upperArmBone);

  // Skinned sleeve + forearm mesh
  const sleeveGeo = track(
    buildSkinnedTubeFromRings(
      [
        { center: [0, 0.0, 0], rx: 0.054, rz: 0.054, weights: [[0, 1.0]] },
        { center: [0, -0.14, 0], rx: 0.048, rz: 0.048, weights: [[0, 0.85], [1, 0.15]] },
        { center: [0, -0.23, 0], rx: 0.045, rz: 0.045, weights: [[0, 0.35], [1, 0.65]] },
      ],
      14,
      true,
      true,
    ),
  );
  const sleeveMesh = new THREE.SkinnedMesh(sleeveGeo, sleeveMat);
  sleeveMesh.castShadow = true;
  root.add(sleeveMesh);

  const foreGeo = track(
    buildSkinnedTubeFromRings(
      [
        { center: [0, -0.2, 0], rx: 0.039, rz: 0.039, weights: [[0, 0.2], [1, 0.8]] },
        { center: [0, -0.32, 0], rx: 0.035, rz: 0.035, weights: [[1, 1.0]] },
        { center: [0, -0.44, 0], rx: 0.026, rz: 0.02, weights: [[1, 0.35], [2, 0.65]] },
      ],
      14,
      true,
      true,
    ),
  );
  const foreMesh = new THREE.SkinnedMesh(foreGeo, skinMat);
  foreMesh.castShadow = true;
  root.add(foreMesh);

  const handRig = buildRiggedHand(-1, handBone, 'FPRight', bonesByName, allBones, skinMat, nailMat, track);

  // Cup & snack props for first-person tea/snack consume
  const ceramicMat = track(new THREE.MeshStandardMaterial({ color: 0xf7f2e8, roughness: 0.22 }));
  const teaMat = track(new THREE.MeshStandardMaterial({ color: 0xb67845, roughness: 0.18 }));
  const pastryMat = track(new THREE.MeshStandardMaterial({ color: 0xc68635, roughness: 0.72 }));

  const cupMesh = new THREE.Group();
  const cupBody = new THREE.Mesh(track(new THREE.CylinderGeometry(0.032, 0.024, 0.05, 14)), ceramicMat);
  const cupTea = new THREE.Mesh(track(new THREE.CircleGeometry(0.028, 12)), teaMat);
  cupTea.rotation.x = -Math.PI / 2;
  cupTea.position.y = 0.023;
  cupMesh.add(cupBody, cupTea);
  cupMesh.position.set(0, -0.068, 0.022);
  cupMesh.rotation.x = Math.PI * 0.45;
  cupMesh.visible = false;
  handBone.add(cupMesh);

  const snackMesh = new THREE.Mesh(track(new THREE.ConeGeometry(0.02, 0.034, 4)), pastryMat);
  snackMesh.position.set(0, -0.068, 0.022);
  snackMesh.visible = false;
  handBone.add(snackMesh);

  root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(allBones);
  sleeveMesh.bind(skeleton);
  foreMesh.bind(skeleton);

  const fingerBones = [
    handRig.index.mcp as THREE.Bone,
    handRig.middle.mcp as THREE.Bone,
    handRig.ring.mcp as THREE.Bone,
    handRig.pinky.mcp as THREE.Bone,
  ];
  const thumbBone = handRig.thumb.mcp as THREE.Bone;

  const setFingerGrip = (gripAmount: number) => {
    const g = THREE.MathUtils.clamp(gripAmount, 0, 1);
    thumbBone.rotation.set(0.25 + g * 0.35, -0.38 - g * 0.18, 0.15);
    fingerBones.forEach((fb, idx) => {
      fb.rotation.x = 0.2 + g * (0.62 + idx * 0.06);
      const pip = fb.children.find((c) => c instanceof THREE.Bone) as THREE.Bone | undefined;
      if (pip) pip.rotation.x = 0.15 + g * 0.65;
    });
  };
  setFingerGrip(0.35);

  return {
    root,
    skeleton,
    upperArmBone,
    forearmBone,
    handBone,
    gripSocket: handRig.gripSocket,
    thumbBone,
    fingerBones,
    cupMesh,
    snackMesh,
    setFingerGrip,
    dispose: () => {
      skeleton.dispose();
      disposables.forEach((d) => d.dispose());
    },
  };
}

/**
 * Builds a persistent first-person two-handed card-holding rig for Seat 0
 * so the local player's own cards rest cleanly inside their left and right hands.
 */
export function createFirstPersonCardHandsRig(
  custom: CharacterCustomization,
): FirstPersonCardHandsRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  const root = new THREE.Group();
  root.visible = false;

  const skinColor = new THREE.Color(custom.skinTone);
  const skinMat = track(new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.56 }));
  const nailMat = track(
    new THREE.MeshStandardMaterial({
      color: skinColor.clone().offsetHSL(0, -0.05, 0.16),
      roughness: 0.35,
    }),
  );
  const sleeveMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(custom.clothingColor),
      roughness: 0.84,
    }),
  );

  const buildHoldingSide = (side: 1 | -1): THREE.Group => {
    const sideGroup = new THREE.Group();
    const isLeft = side === 1;
    // Wrists placed cleanly BEHIND the outer lower corners of Seat 0's curved card fan
    // so palms & 4 fingers never intersect or poke through any cards.
    sideGroup.position.set(isLeft ? -0.104 : 0.104, isLeft ? 1.11 : 1.116, isLeft ? 0.952 : 0.962);
    // Oriented so palm (+Z) faces forward onto card backs and fingers (-Y) point up-inward behind the fan
    sideGroup.rotation.set(-0.595, isLeft ? 0.178 : -0.178, isLeft ? 2.896 : -2.896);

    // Forearm & sleeve extending along +Y back toward the lower corner of the viewport
    const foreMesh = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.036, 0.025, 0.22, 14)),
      skinMat,
    );
    foreMesh.position.set(0, 0.11, 0);
    foreMesh.castShadow = true;
    sideGroup.add(foreMesh);

    const sleeveMesh = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.052, 0.041, 0.22, 14)),
      sleeveMat,
    );
    sleeveMesh.position.set(0, 0.3, 0);
    sleeveMesh.castShadow = true;
    sideGroup.add(sleeveMesh);

    const dummyBones: THREE.Bone[] = [];
    const dummyMap: Record<string, THREE.Bone> = {};
    const handBone = new THREE.Bone();
    sideGroup.add(handBone);

    const handRig = buildRiggedHand(
      side,
      handBone,
      isLeft ? 'FPHoldLeft' : 'FPHoldRight',
      dummyMap,
      dummyBones,
      skinMat,
      nailMat,
      track,
    );

    // Thumb lightly steadies the outer edge; 4 fingers stay gently flat behind the card backs
    handRig.thumb.mcp.rotation.set(-0.32, isLeft ? 0.42 : -0.42, isLeft ? -0.32 : 0.32);
    if (handRig.thumb.pip) handRig.thumb.pip.rotation.x = 0.18;
    [handRig.index, handRig.middle, handRig.ring, handRig.pinky].forEach((f) => {
      f.mcp.rotation.x = 0.08;
      if (f.pip) f.pip.rotation.x = 0.1;
      if (f.dip) f.dip.rotation.x = 0.08;
    });

    root.add(sideGroup);
    return sideGroup;
  };

  const leftGroup = buildHoldingSide(1);
  const rightGroup = buildHoldingSide(-1);

  return {
    root,
    leftGroup,
    rightGroup,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

export function createServantCharacter(): ServantRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  const root = new THREE.Group();
  root.visible = false;

  const skinColor = new THREE.Color(0xa67350);
  const skinMat = track(new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.56 }));
  const nailMat = track(new THREE.MeshStandardMaterial({ color: 0xc8987b, roughness: 0.35 }));
  const shirtMat = track(new THREE.MeshStandardMaterial({ color: 0xe6e1d5, roughness: 0.84 }));
  const trouserMat = track(new THREE.MeshStandardMaterial({ color: 0x2e353b, roughness: 0.88 }));
  const hairMat = track(new THREE.MeshStandardMaterial({ color: 0x181412, roughness: 0.78 }));

  const buildWalkingLeg = (x: number) => {
    const hip = new THREE.Group();
    hip.position.set(x, 0.78, 0);

    const thigh = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.068, 0.34, 8, 12)), trouserMat);
    thigh.position.y = -0.17;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.34, 0);

    const calf = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.062, 0.34, 8, 12)), trouserMat);
    calf.position.y = -0.17;
    calf.castShadow = true;
    knee.add(calf);

    const foot = buildSculptedShoe(x > 0 ? 1 : -1, 0x241a14, 0xd8cfc0, skinMat, track);
    foot.position.set(0, -0.43, -0.02);
    knee.add(foot);

    hip.add(knee);
    return { hip, knee, foot };
  };

  const leftLegData = buildWalkingLeg(0.11);
  const rightLegData = buildWalkingLeg(-0.11);
  root.add(leftLegData.hip, rightLegData.hip);

  const torso = new THREE.Group();
  torso.position.set(0, 0.78, 0);
  const body = new THREE.Mesh(track(new THREE.CylinderGeometry(0.165, 0.145, 0.34, 16)), shirtMat);
  body.position.y = 0.17;
  body.castShadow = true;
  torso.add(body);

  const chest = new THREE.Group();
  chest.position.set(0, 0.34, 0);
  const upperBody = new THREE.Mesh(track(new THREE.CylinderGeometry(0.178, 0.165, 0.22, 16)), shirtMat);
  upperBody.position.y = 0.11;
  upperBody.castShadow = true;
  chest.add(upperBody);

  const head = new THREE.Group();
  head.position.set(0, 0.34, 0.01);
  const cranium = new THREE.Mesh(track(new THREE.SphereGeometry(0.108, 16, 14)), skinMat);
  cranium.position.y = 0.06;
  cranium.castShadow = true;

  const nose = new THREE.Mesh(track(new THREE.SphereGeometry(0.014, 8, 8)), skinMat);
  nose.scale.set(0.9, 1.3, 1.2);
  nose.position.set(0, 0.052, 0.104);

  const hair = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.112, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58)),
    hairMat,
  );
  hair.position.y = 0.075;

  const eyeWhiteMat = track(new THREE.MeshStandardMaterial({ color: 0xf6f4ee, roughness: 0.28 }));
  const buildServantEye = (sx: number) => {
    const eye = new THREE.Mesh(track(new THREE.SphereGeometry(0.013, 8, 8)), eyeWhiteMat);
    eye.position.set(sx * 0.038, 0.065, 0.088);
    const pupil = new THREE.Mesh(track(new THREE.SphereGeometry(0.006, 6, 6)), hairMat);
    pupil.position.set(0, 0, 0.012);
    eye.add(pupil);

    const lid = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.015, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.52)),
      skinMat,
    );
    lid.rotation.x = -Math.PI * 0.48;
    eye.add(lid);
    return { eye, lid };
  };

  const leftEyeData = buildServantEye(1);
  const rightEyeData = buildServantEye(-1);
  head.add(cranium, nose, hair, leftEyeData.eye, rightEyeData.eye);
  chest.add(head);

  const servantBones: THREE.Bone[] = [];
  const servantBoneMap: Record<string, THREE.Bone> = {};
  const buildServantArm = (side: 1 | -1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.19, 0.18, 0.0);

    const upper = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.044, 0.22, 6, 10)), shirtMat);
    upper.position.set(0, -0.11, 0.06);
    upper.rotation.x = -0.58;
    shoulder.add(upper);

    const forearm = new THREE.Group();
    forearm.position.set(0, -0.22, 0.12);
    const foreMesh = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.038, 0.22, 6, 10)), skinMat);
    foreMesh.position.set(0, -0.1, 0.14);
    foreMesh.rotation.x = 1.38;
    forearm.add(foreMesh);

    const handBone = new THREE.Bone();
    handBone.position.set(0, -0.16, 0.28);
    handBone.rotation.x = Math.PI * 0.5;
    const handRig = buildRiggedHand(
      side,
      handBone,
      side > 0 ? 'ServantLeft' : 'ServantRight',
      servantBoneMap,
      servantBones,
      skinMat,
      nailMat,
      track,
    );
    handRig.thumb.mcp.rotation.x = 0.55;
    handRig.index.mcp.rotation.x = 0.95;
    handRig.middle.mcp.rotation.x = 1.05;
    handRig.ring.mcp.rotation.x = 1.05;
    handRig.pinky.mcp.rotation.x = 1.05;

    forearm.add(handBone);
    shoulder.add(forearm);
    return { shoulder, forearm, handRig };
  };

  const leftArmData = buildServantArm(1);
  const rightArmData = buildServantArm(-1);
  chest.add(leftArmData.shoulder, rightArmData.shoulder);

  const trayAnchor = new THREE.Group();
  trayAnchor.position.set(0, 0.06, 0.44);
  chest.add(trayAnchor);

  torso.add(chest);
  root.add(torso);

  return {
    root,
    torso,
    chest,
    head,
    leftUpperEyelid: leftEyeData.lid,
    rightUpperEyelid: rightEyeData.lid,
    leftLeg: leftLegData.hip,
    rightLeg: rightLegData.hip,
    leftShin: leftLegData.knee,
    rightShin: rightLegData.knee,
    leftFoot: leftLegData.foot,
    rightFoot: rightLegData.foot,
    leftArm: leftArmData.shoulder,
    rightArm: rightArmData.shoulder,
    leftForearm: leftArmData.forearm,
    rightForearm: rightArmData.forearm,
    leftHandRig: leftArmData.handRig,
    rightHandRig: rightArmData.handRig,
    trayAnchor,
    blinkTimer: 2.0,
    blinkProgress: 0,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
