import * as THREE from 'three';
import type { AnimationLevel, ReactionExpression, SeatIndex } from '../types/game.ts';

export type CharacterAnimState =
  | 'idle_sitting'
  | 'armrest_idle'
  | 'looking_at_cards'
  | 'looking_at_player'
  | 'thinking'
  | 'smiling'
  | 'laughing'
  | 'talking'
  | 'listening'
  | 'card_pickup'
  | 'card_holding'
  | 'card_placement'
  | 'card_dealing'
  | 'card_shuffling'
  | 'card_cutting'
  | 'card_collecting'
  | 'drinking_tea'
  | 'eating_snacks'
  | 'angry'
  | 'crying'
  | 'posture_shift';

export const ALL_ANIM_STATES: CharacterAnimState[] = [
  'idle_sitting',
  'armrest_idle',
  'looking_at_cards',
  'looking_at_player',
  'thinking',
  'smiling',
  'laughing',
  'talking',
  'listening',
  'card_pickup',
  'card_holding',
  'card_placement',
  'card_dealing',
  'card_shuffling',
  'card_cutting',
  'card_collecting',
  'drinking_tea',
  'eating_snacks',
  'angry',
  'crying',
  'posture_shift',
];

interface PoseEuler {
  [boneName: string]: [number, number, number];
}

const _euler = new THREE.Euler();
const _quat = new THREE.Quaternion();
const _deltaEuler = new THREE.Euler();
const _deltaQuat = new THREE.Quaternion();

function eulerArrayToQuatFlat(keyframes: Array<{ time: number; euler: [number, number, number] }>): {
  times: number[];
  values: number[];
} {
  const times: number[] = [];
  const values: number[] = [];
  for (const kf of keyframes) {
    times.push(kf.time);
    _euler.set(kf.euler[0], kf.euler[1], kf.euler[2], 'XYZ');
    _quat.setFromEuler(_euler);
    values.push(_quat.x, _quat.y, _quat.z, _quat.w);
  }
  return { times, values };
}

/**
 * Base seated card-player posture matching natural baithak chair ergonomics:
 * - Both arms gently bent forward holding cards comfortably at chest/table level
 * - Slight forward lean and natural relaxed wrist/finger curl
 */
const BASE_SEATED_POSE: PoseEuler = {
  Pelvis: [0, 0, 0],
  Spine: [0.05, 0, 0],
  Chest: [0.04, 0, 0],
  Neck: [0.06, 0, 0],
  Head: [0.12, 0, 0],
  Jaw: [0, 0, 0],

  LeftClavicle: [0, -0.06, 0.04],
  LeftUpperArm: [-0.52, -0.24, -0.08],
  LeftForearm: [-1.34, 0, -0.24],
  LeftHand: [0.02, -1.30, -0.43],

  RightClavicle: [0, 0.06, -0.04],
  RightUpperArm: [-0.52, 0.24, 0.08],
  RightForearm: [-1.34, 0, 0.24],
  RightHand: [0.02, 1.30, 0.43],

  LeftThumb1: [-0.32, 0.25, -0.15],
  LeftIndex1: [-0.55, 0, 0],
  LeftIndex2: [-0.45, 0, 0],
  LeftMiddle1: [-0.62, 0, 0],
  LeftMiddle2: [-0.5, 0, 0],
  LeftRing1: [-0.68, 0, 0],
  LeftRing2: [-0.52, 0, 0],
  LeftPinky1: [-0.72, 0, 0],
  LeftPinky2: [-0.55, 0, 0],

  RightThumb1: [-0.32, -0.25, 0.15],
  RightIndex1: [-0.55, 0, 0],
  RightIndex2: [-0.45, 0, 0],
  RightMiddle1: [-0.62, 0, 0],
  RightMiddle2: [-0.5, 0, 0],
  RightRing1: [-0.68, 0, 0],
  RightRing2: [-0.52, 0, 0],
  RightPinky1: [-0.72, 0, 0],
  RightPinky2: [-0.55, 0, 0],
};

function mergePose(overrides: PoseEuler): PoseEuler {
  return { ...BASE_SEATED_POSE, ...overrides };
}

const ARMREST_IDLE_POSE: PoseEuler = mergePose({
  Spine: [0.02, 0, 0],
  Chest: [0.01, 0, 0],
  Neck: [0.03, 0, 0],
  Head: [0.06, 0, 0],
  LeftClavicle: [0, 0, 0.04],
  LeftUpperArm: [0.02, 0, 0.12],
  LeftForearm: [-1.18, 0, -0.08],
  LeftHand: [0.1, -0.1, -0.08],
  RightClavicle: [0, 0, -0.04],
  RightUpperArm: [0.02, 0, -0.12],
  RightForearm: [-1.18, 0, 0.08],
  RightHand: [0.1, 0.1, 0.08],
  LeftThumb1: [-0.18, 0.15, -0.08],
  LeftIndex1: [-0.32, 0, 0],
  LeftIndex2: [-0.28, 0, 0],
  LeftMiddle1: [-0.36, 0, 0],
  LeftMiddle2: [-0.3, 0, 0],
  LeftRing1: [-0.4, 0, 0],
  LeftRing2: [-0.32, 0, 0],
  LeftPinky1: [-0.42, 0, 0],
  LeftPinky2: [-0.32, 0, 0],
  RightThumb1: [-0.18, -0.15, 0.08],
  RightIndex1: [-0.32, 0, 0],
  RightIndex2: [-0.28, 0, 0],
  RightMiddle1: [-0.36, 0, 0],
  RightMiddle2: [-0.3, 0, 0],
  RightRing1: [-0.4, 0, 0],
  RightRing2: [-0.32, 0, 0],
  RightPinky1: [-0.42, 0, 0],
  RightPinky2: [-0.32, 0, 0],
});

function buildClipFromPoses(
  name: CharacterAnimState,
  duration: number,
  poses: Array<{ time: number; pose: PoseEuler }>,
): THREE.AnimationClip {
  const boneNames = Object.keys(BASE_SEATED_POSE);
  const tracks: THREE.KeyframeTrack[] = [];

  for (const boneName of boneNames) {
    const keyframes = poses.map((step) => ({
      time: step.time,
      euler: step.pose[boneName] ?? BASE_SEATED_POSE[boneName],
    }));
    const { times, values } = eulerArrayToQuatFlat(keyframes);
    const track = new THREE.QuaternionKeyframeTrack(
      `${boneName}.quaternion`,
      times,
      values,
      THREE.InterpolateLinear,
    );
    tracks.push(track);
  }

  return new THREE.AnimationClip(name, duration, tracks);
}

const CLIP_CACHE = new Map<CharacterAnimState, THREE.AnimationClip>();

export function getSharedAnimationClip(state: CharacterAnimState): THREE.AnimationClip {
  const existing = CLIP_CACHE.get(state);
  if (existing) return existing;

  let clip: THREE.AnimationClip;

  switch (state) {
    case 'armrest_idle':
      clip = buildClipFromPoses(state, 4.6, [
        { time: 0, pose: ARMREST_IDLE_POSE },
        {
          time: 2.3,
          pose: {
            ...ARMREST_IDLE_POSE,
            Spine: [0.03, 0.015, 0],
            Chest: [0.02, 0.015, 0],
            Head: [0.07, 0.06, 0.01],
          },
        },
        { time: 4.6, pose: ARMREST_IDLE_POSE },
      ]);
      break;

    case 'idle_sitting':
      clip = buildClipFromPoses(state, 4.4, [
        { time: 0, pose: BASE_SEATED_POSE },
        {
          time: 1.4,
          pose: mergePose({
            Spine: [0.06, 0.01, 0.01],
            Chest: [0.03, 0.012, 0.01],
            Head: [0.13, 0.03, 0.01],
            LeftUpperArm: [-0.53, -0.24, -0.08],
            RightUpperArm: [-0.53, 0.24, 0.08],
          }),
        },
        {
          time: 3.0,
          pose: mergePose({
            Spine: [0.045, -0.012, -0.01],
            Chest: [0.05, -0.012, -0.01],
            Head: [0.11, -0.03, -0.01],
            LeftUpperArm: [-0.51, -0.24, -0.08],
            RightUpperArm: [-0.51, 0.24, 0.08],
          }),
        },
        { time: 4.4, pose: BASE_SEATED_POSE },
      ]);
      break;

    case 'looking_at_cards':
      clip = buildClipFromPoses(state, 2.8, [
        {
          time: 0,
          pose: mergePose({
            Neck: [0.11, 0.02, 0],
            Head: [0.22, -0.03, 0],
            LeftUpperArm: [-0.55, -0.23, -0.07],
            LeftForearm: [-1.38, 0, -0.23],
            RightUpperArm: [-0.55, 0.23, 0.07],
            RightForearm: [-1.38, 0, 0.23],
          }),
        },
        {
          time: 1.4,
          pose: mergePose({
            Neck: [0.12, -0.03, 0],
            Head: [0.24, 0.04, 0.02],
            LeftUpperArm: [-0.56, -0.23, -0.07],
            LeftForearm: [-1.4, 0, -0.23],
            RightUpperArm: [-0.56, 0.23, 0.07],
            RightForearm: [-1.4, 0, 0.23],
          }),
        },
        {
          time: 2.8,
          pose: mergePose({
            Neck: [0.11, 0.02, 0],
            Head: [0.22, -0.03, 0],
            LeftUpperArm: [-0.55, -0.23, -0.07],
            LeftForearm: [-1.38, 0, -0.23],
            RightUpperArm: [-0.55, 0.23, 0.07],
            RightForearm: [-1.38, 0, 0.23],
          }),
        },
      ]);
      break;

    case 'looking_at_player':
      clip = buildClipFromPoses(state, 2.4, [
        {
          time: 0,
          pose: mergePose({
            Spine: [0.02, 0.04, 0],
            Neck: [0.02, 0.08, 0],
            Head: [-0.02, 0.16, 0.02],
          }),
        },
        {
          time: 1.2,
          pose: mergePose({
            Spine: [0.02, 0.05, 0.01],
            Neck: [0.03, 0.09, 0],
            Head: [0.0, 0.18, 0.03],
          }),
        },
        {
          time: 2.4,
          pose: mergePose({
            Spine: [0.02, 0.04, 0],
            Neck: [0.02, 0.08, 0],
            Head: [-0.02, 0.16, 0.02],
          }),
        },
      ]);
      break;

    case 'thinking':
      clip = buildClipFromPoses(state, 3.0, [
        {
          time: 0,
          pose: mergePose({
            Spine: [0.08, -0.04, 0.02],
            Chest: [0.06, -0.03, 0.02],
            Neck: [0.08, 0.04, -0.04],
            Head: [0.12, 0.12, -0.07],
            RightUpperArm: [-0.88, -0.12, -0.08],
            RightForearm: [-1.62, 0.28, 0.06],
            RightHand: [0.22, -0.25, -0.35],
            RightThumb1: [0.45, -0.45, 0.2],
            RightIndex1: [0.75, 0, 0],
          }),
        },
        {
          time: 1.5,
          pose: mergePose({
            Spine: [0.09, -0.05, 0.025],
            Chest: [0.07, -0.03, 0.025],
            Neck: [0.09, 0.05, -0.05],
            Head: [0.15, 0.14, -0.09],
            RightUpperArm: [-0.91, -0.11, -0.08],
            RightForearm: [-1.65, 0.26, 0.08],
            RightHand: [0.25, -0.22, -0.38],
            RightThumb1: [0.48, -0.48, 0.22],
            RightIndex1: [0.8, 0, 0],
          }),
        },
        {
          time: 3.0,
          pose: mergePose({
            Spine: [0.08, -0.04, 0.02],
            Chest: [0.06, -0.03, 0.02],
            Neck: [0.08, 0.04, -0.04],
            Head: [0.12, 0.12, -0.07],
            RightUpperArm: [-0.88, -0.12, -0.08],
            RightForearm: [-1.62, 0.28, 0.06],
            RightHand: [0.22, -0.25, -0.35],
            RightThumb1: [0.45, -0.45, 0.2],
            RightIndex1: [0.75, 0, 0],
          }),
        },
      ]);
      break;

    case 'smiling':
      clip = buildClipFromPoses(state, 2.2, [
        {
          time: 0,
          pose: mergePose({
            Spine: [0.02, 0, 0],
            Chest: [0.01, 0, 0],
            Neck: [0.02, 0, 0],
            Head: [-0.04, 0.04, 0.02],
            Jaw: [0.04, 0, 0],
          }),
        },
        {
          time: 1.1,
          pose: mergePose({
            Spine: [0.01, 0.02, 0.01],
            Chest: [0.0, 0.03, 0.01],
            Neck: [0.01, 0.02, 0],
            Head: [-0.06, -0.04, -0.02],
            Jaw: [0.07, 0, 0],
          }),
        },
        {
          time: 2.2,
          pose: mergePose({
            Spine: [0.02, 0, 0],
            Chest: [0.01, 0, 0],
            Neck: [0.02, 0, 0],
            Head: [-0.04, 0.04, 0.02],
            Jaw: [0.04, 0, 0],
          }),
        },
      ]);
      break;

    case 'laughing':
      clip = buildClipFromPoses(state, 1.4, [
        {
          time: 0,
          pose: mergePose({
            Spine: [-0.02, 0, 0],
            Chest: [-0.03, 0, 0],
            Head: [-0.1, 0.03, 0.02],
            Jaw: [0.16, 0, 0],
            RightUpperArm: [-0.52, -0.08, -0.16],
            RightForearm: [-1.15, 0.35, -0.1],
          }),
        },
        {
          time: 0.35,
          pose: mergePose({
            Spine: [0.02, 0, 0.02],
            Chest: [0.04, 0, 0.02],
            Head: [-0.15, -0.04, -0.03],
            Jaw: [0.24, 0, 0],
            RightUpperArm: [-0.56, -0.06, -0.18],
            RightForearm: [-1.24, 0.38, -0.08],
          }),
        },
        {
          time: 0.7,
          pose: mergePose({
            Spine: [-0.03, 0, -0.02],
            Chest: [-0.04, 0, -0.02],
            Head: [-0.08, 0.04, 0.02],
            Jaw: [0.14, 0, 0],
          }),
        },
        {
          time: 1.05,
          pose: mergePose({
            Spine: [0.01, 0, 0.02],
            Chest: [0.03, 0, 0.02],
            Head: [-0.14, -0.03, -0.02],
            Jaw: [0.22, 0, 0],
          }),
        },
        {
          time: 1.4,
          pose: mergePose({
            Spine: [-0.02, 0, 0],
            Chest: [-0.03, 0, 0],
            Head: [-0.1, 0.03, 0.02],
            Jaw: [0.16, 0, 0],
          }),
        },
      ]);
      break;

    case 'talking':
      clip = buildClipFromPoses(state, 1.8, [
        {
          time: 0,
          pose: mergePose({
            Spine: [0.04, 0.02, 0],
            Head: [0.02, 0.06, 0.01],
            Jaw: [0.08, 0, 0],
            RightUpperArm: [-0.52, -0.12, -0.16],
            RightForearm: [-1.18, 0.24, -0.1],
            RightHand: [0.1, -0.15, -0.18],
          }),
        },
        {
          time: 0.45,
          pose: mergePose({
            Spine: [0.05, -0.02, 0],
            Head: [0.06, -0.03, -0.02],
            Jaw: [0.2, 0, 0],
            RightUpperArm: [-0.62, -0.18, -0.22],
            RightForearm: [-1.04, 0.14, -0.05],
            RightHand: [0.02, -0.05, -0.06],
            RightIndex1: [0.2, 0, 0],
            RightMiddle1: [0.25, 0, 0],
          }),
        },
        {
          time: 0.9,
          pose: mergePose({
            Spine: [0.03, 0.03, 0],
            Head: [-0.01, 0.08, 0.02],
            Jaw: [0.05, 0, 0],
            RightUpperArm: [-0.54, -0.1, -0.18],
            RightForearm: [-1.22, 0.28, -0.1],
            RightHand: [0.14, -0.18, -0.22],
          }),
        },
        {
          time: 1.35,
          pose: mergePose({
            Spine: [0.05, 0, 0],
            Head: [0.04, 0.02, 0],
            Jaw: [0.17, 0, 0],
            RightUpperArm: [-0.58, -0.16, -0.2],
            RightForearm: [-1.1, 0.2, -0.08],
            RightHand: [0.06, -0.1, -0.12],
          }),
        },
        {
          time: 1.8,
          pose: mergePose({
            Spine: [0.04, 0.02, 0],
            Head: [0.02, 0.06, 0.01],
            Jaw: [0.08, 0, 0],
            RightUpperArm: [-0.52, -0.12, -0.16],
            RightForearm: [-1.18, 0.24, -0.1],
            RightHand: [0.1, -0.15, -0.18],
          }),
        },
      ]);
      break;

    case 'listening':
      clip = buildClipFromPoses(state, 2.6, [
        {
          time: 0,
          pose: mergePose({
            Neck: [0.04, 0.04, 0],
            Head: [0.02, 0.08, 0.03],
          }),
        },
        {
          time: 0.7,
          pose: mergePose({
            Neck: [0.07, 0.04, 0],
            Head: [0.1, 0.08, 0.03],
          }),
        },
        {
          time: 1.3,
          pose: mergePose({
            Neck: [0.03, 0.04, 0],
            Head: [0.0, 0.08, 0.04],
          }),
        },
        {
          time: 2.0,
          pose: mergePose({
            Neck: [0.06, 0.03, 0],
            Head: [0.07, 0.07, 0.03],
          }),
        },
        {
          time: 2.6,
          pose: mergePose({
            Neck: [0.04, 0.04, 0],
            Head: [0.02, 0.08, 0.03],
          }),
        },
      ]);
      break;

    case 'card_holding':
      clip = buildClipFromPoses(state, 3.6, [
        {
          time: 0,
          pose: BASE_SEATED_POSE,
        },
        {
          time: 1.8,
          pose: mergePose({
            Chest: [0.055, 0.012, 0],
            Head: [0.16, 0.03, 0],
            LeftUpperArm: [-0.54, -0.24, -0.08],
            LeftForearm: [-1.36, 0, -0.24],
            RightUpperArm: [-0.54, 0.24, 0.08],
            RightForearm: [-1.36, 0, 0.24],
          }),
        },
        {
          time: 3.6,
          pose: BASE_SEATED_POSE,
        },
      ]);
      break;

    case 'card_pickup':
      clip = buildClipFromPoses(state, 0.45, [
        {
          time: 0,
          pose: mergePose({
            Head: [0.18, 0.02, 0],
            RightUpperArm: [-0.5, -0.06, -0.12],
            RightForearm: [-1.24, 0.4, -0.08],
            RightThumb1: [0.2, -0.35, 0.18],
            RightIndex1: [0.22, 0, 0],
            RightMiddle1: [0.24, 0, 0],
          }),
        },
        {
          time: 0.24,
          pose: mergePose({
            Spine: [0.06, 0.04, 0],
            Head: [0.2, 0.06, 0],
            RightUpperArm: [-0.62, 0.04, -0.1],
            RightForearm: [-1.36, 0.56, -0.05],
            RightHand: [0.1, 0.05, -0.18],
            RightThumb1: [0.5, -0.45, 0.22],
            RightIndex1: [0.78, 0, 0],
            RightIndex2: [0.65, 0, 0],
            RightMiddle1: [0.82, 0, 0],
          }),
        },
        {
          time: 0.45,
          pose: mergePose({
            Spine: [0.08, 0.02, 0],
            Head: [0.16, 0.02, 0],
            RightUpperArm: [-0.74, -0.02, -0.1],
            RightForearm: [-1.28, 0.34, -0.04],
            RightHand: [0.24, -0.06, -0.12],
            RightThumb1: [0.58, -0.48, 0.24],
            RightIndex1: [0.86, 0, 0],
            RightIndex2: [0.7, 0, 0],
            RightMiddle1: [0.88, 0, 0],
          }),
        },
      ]);
      break;

    case 'card_placement':
      clip = buildClipFromPoses(state, 0.65, [
        {
          time: 0,
          pose: mergePose({
            Spine: [0.08, 0.02, 0],
            Chest: [0.07, 0.02, 0],
            Head: [0.16, 0.02, 0],
            RightUpperArm: [-0.74, -0.02, -0.1],
            RightForearm: [-1.28, 0.34, -0.04],
            RightHand: [0.24, -0.06, -0.12],
            RightThumb1: [0.58, -0.48, 0.24],
            RightIndex1: [0.86, 0, 0],
            RightMiddle1: [0.88, 0, 0],
          }),
        },
        {
          time: 0.36,
          pose: mergePose({
            Spine: [0.16, 0.02, 0],
            Chest: [0.14, 0.02, 0],
            Neck: [0.08, 0, 0],
            Head: [0.18, 0, 0],
            RightClavicle: [0, 0.08, -0.04],
            RightUpperArm: [-1.08, -0.02, -0.08],
            RightForearm: [-0.52, 0.14, -0.04],
            RightHand: [0.22, 0, -0.06],
            RightThumb1: [0.46, -0.42, 0.2],
            RightIndex1: [0.68, 0, 0],
            RightMiddle1: [0.7, 0, 0],
          }),
        },
        {
          time: 0.5,
          pose: mergePose({
            Spine: [0.15, 0.02, 0],
            Chest: [0.13, 0.02, 0],
            Head: [0.16, 0, 0],
            RightClavicle: [0, 0.06, -0.04],
            RightUpperArm: [-1.02, -0.02, -0.08],
            RightForearm: [-0.58, 0.16, -0.04],
            RightHand: [0.06, 0, -0.06],
            RightThumb1: [0.22, -0.35, 0.12],
            RightIndex1: [0.25, 0, 0],
            RightMiddle1: [0.28, 0, 0],
          }),
        },
        {
          time: 0.65,
          pose: BASE_SEATED_POSE,
        },
      ]);
      break;

    case 'card_dealing':
      clip = buildClipFromPoses(state, 0.55, [
        {
          time: 0,
          pose: mergePose({
            Spine: [0.12, 0.04, 0],
            Chest: [0.1, 0.05, 0],
            LeftUpperArm: [-0.72, 0.08, 0.12],
            LeftForearm: [-1.14, -0.32, 0.06],
            RightUpperArm: [-0.78, -0.04, -0.1],
            RightForearm: [-1.08, 0.34, -0.05],
          }),
        },
        {
          time: 0.25,
          pose: mergePose({
            Spine: [0.15, -0.06, 0],
            Chest: [0.13, -0.08, 0],
            Head: [0.16, -0.08, 0],
            LeftUpperArm: [-0.74, 0.06, 0.12],
            LeftForearm: [-1.16, -0.3, 0.06],
            RightUpperArm: [-1.06, -0.14, -0.08],
            RightForearm: [-0.55, 0.08, -0.04],
            RightHand: [0.12, 0, -0.12],
            RightIndex1: [0.28, 0, 0],
          }),
        },
        {
          time: 0.55,
          pose: mergePose({
            Spine: [0.12, 0.04, 0],
            Chest: [0.1, 0.05, 0],
            LeftUpperArm: [-0.72, 0.08, 0.12],
            LeftForearm: [-1.14, -0.32, 0.06],
            RightUpperArm: [-0.78, -0.04, -0.1],
            RightForearm: [-1.08, 0.34, -0.05],
          }),
        },
      ]);
      break;

    case 'card_shuffling':
      clip = buildClipFromPoses(state, 0.9, [
        {
          time: 0,
          pose: mergePose({
            Spine: [0.14, 0, 0],
            Chest: [0.12, 0, 0],
            Head: [0.2, 0, 0],
            LeftUpperArm: [-0.88, 0.06, 0.12],
            LeftForearm: [-0.92, -0.26, 0.08],
            LeftHand: [0.12, 0.1, 0.16],
            RightUpperArm: [-0.88, -0.06, -0.12],
            RightForearm: [-0.92, 0.26, -0.08],
            RightHand: [0.12, -0.1, -0.16],
          }),
        },
        {
          time: 0.22,
          pose: mergePose({
            Spine: [0.15, 0, 0],
            Chest: [0.13, 0, 0],
            Head: [0.22, 0.02, 0],
            LeftUpperArm: [-0.92, 0.12, 0.14],
            LeftForearm: [-0.84, -0.34, 0.1],
            LeftHand: [0.22, 0.18, 0.24],
            RightUpperArm: [-0.84, -0.02, -0.1],
            RightForearm: [-0.98, 0.22, -0.06],
            RightHand: [0.06, -0.05, -0.1],
          }),
        },
        {
          time: 0.45,
          pose: mergePose({
            Spine: [0.14, 0, 0],
            Chest: [0.12, 0, 0],
            Head: [0.2, -0.02, 0],
            LeftUpperArm: [-0.84, 0.02, 0.1],
            LeftForearm: [-0.98, -0.22, 0.06],
            LeftHand: [0.06, 0.05, 0.1],
            RightUpperArm: [-0.92, -0.12, -0.14],
            RightForearm: [-0.84, 0.34, -0.1],
            RightHand: [0.22, -0.18, -0.24],
          }),
        },
        {
          time: 0.68,
          pose: mergePose({
            Spine: [0.15, 0, 0],
            Chest: [0.13, 0, 0],
            Head: [0.21, 0, 0],
            LeftUpperArm: [-0.9, 0.08, 0.12],
            LeftForearm: [-0.88, -0.3, 0.08],
            RightUpperArm: [-0.9, -0.08, -0.12],
            RightForearm: [-0.88, 0.3, -0.08],
          }),
        },
        {
          time: 0.9,
          pose: mergePose({
            Spine: [0.14, 0, 0],
            Chest: [0.12, 0, 0],
            Head: [0.2, 0, 0],
            LeftUpperArm: [-0.88, 0.06, 0.12],
            LeftForearm: [-0.92, -0.26, 0.08],
            RightUpperArm: [-0.88, -0.06, -0.12],
            RightForearm: [-0.92, 0.26, -0.08],
          }),
        },
      ]);
      break;

    case 'card_cutting':
      clip = buildClipFromPoses(state, 1.0, [
        { time: 0, pose: BASE_SEATED_POSE },
        {
          time: 0.35,
          pose: mergePose({
            Spine: [0.15, 0.05, 0],
            Chest: [0.12, 0.05, 0],
            Head: [0.18, 0.05, 0],
            RightUpperArm: [-1.02, -0.02, -0.1],
            RightForearm: [-0.55, 0.15, -0.05],
            RightHand: [0.18, 0, -0.12],
            RightThumb1: [0.5, -0.45, 0.22],
            RightIndex1: [0.82, 0, 0],
            RightMiddle1: [0.85, 0, 0],
          }),
        },
        {
          time: 0.7,
          pose: mergePose({
            Spine: [0.14, -0.04, 0],
            Chest: [0.1, -0.04, 0],
            Head: [0.16, -0.02, 0],
            RightUpperArm: [-0.96, -0.12, -0.12],
            RightForearm: [-0.62, 0.12, -0.05],
            RightHand: [0.06, -0.05, -0.06],
            RightIndex1: [0.35, 0, 0],
          }),
        },
        { time: 1.0, pose: BASE_SEATED_POSE },
      ]);
      break;

    case 'card_collecting':
      clip = buildClipFromPoses(state, 0.95, [
        { time: 0, pose: BASE_SEATED_POSE },
        {
          time: 0.32,
          pose: mergePose({
            Spine: [0.18, 0, 0],
            Chest: [0.16, 0, 0],
            Head: [0.18, 0, 0],
            RightUpperArm: [-1.14, 0.02, -0.08],
            RightForearm: [-0.42, 0.14, -0.04],
            RightHand: [0.14, 0, -0.08],
            RightIndex1: [0.35, 0, 0],
            RightMiddle1: [0.38, 0, 0],
          }),
        },
        {
          time: 0.65,
          pose: mergePose({
            Spine: [0.1, 0, 0],
            Chest: [0.08, 0, 0],
            Head: [0.15, 0, 0],
            RightUpperArm: [-0.76, -0.06, -0.12],
            RightForearm: [-1.05, 0.3, -0.08],
            RightHand: [0.22, -0.08, -0.18],
            RightThumb1: [0.55, -0.45, 0.22],
            RightIndex1: [0.85, 0, 0],
            RightMiddle1: [0.88, 0, 0],
          }),
        },
        { time: 0.95, pose: BASE_SEATED_POSE },
      ]);
      break;

    case 'drinking_tea':
      clip = buildClipFromPoses(state, 2.2, [
        {
          time: 0,
          pose: mergePose({
            LeftUpperArm: [-0.55, -0.04, -0.04],
            LeftForearm: [-1.32, 0, -0.08],
            LeftHand: [0.04, -1.26, -0.34],
          }),
        },
        {
          time: 0.5,
          pose: mergePose({
            Spine: [0.08, -0.06, 0],
            Head: [0.12, -0.08, 0],
            LeftUpperArm: [-0.55, -0.04, -0.04],
            LeftForearm: [-1.32, 0, -0.08],
            LeftHand: [0.04, -1.26, -0.34],
            RightUpperArm: [-0.92, -0.14, -0.12],
            RightForearm: [-0.72, 0.12, -0.06],
            RightThumb1: [0.58, -0.5, 0.22],
            RightIndex1: [0.95, 0, 0],
            RightMiddle1: [0.98, 0, 0],
          }),
        },
        {
          time: 1.15,
          pose: mergePose({
            Spine: [0.02, 0, 0],
            Neck: [-0.04, 0, 0],
            Head: [-0.14, 0.02, 0],
            Jaw: [0.06, 0, 0],
            LeftUpperArm: [-0.55, -0.04, -0.04],
            LeftForearm: [-1.32, 0, -0.08],
            LeftHand: [0.04, -1.26, -0.34],
            RightUpperArm: [-0.88, 0.04, -0.08],
            RightForearm: [-1.72, 0.34, 0.1],
            RightHand: [0.18, -0.12, -0.25],
            RightThumb1: [0.58, -0.5, 0.22],
            RightIndex1: [0.95, 0, 0],
            RightMiddle1: [0.98, 0, 0],
          }),
        },
        {
          time: 1.75,
          pose: mergePose({
            Spine: [0.08, -0.06, 0],
            Head: [0.1, -0.06, 0],
            LeftUpperArm: [-0.55, -0.04, -0.04],
            LeftForearm: [-1.32, 0, -0.08],
            LeftHand: [0.04, -1.26, -0.34],
            RightUpperArm: [-0.92, -0.14, -0.12],
            RightForearm: [-0.72, 0.12, -0.06],
          }),
        },
        { time: 2.2, pose: BASE_SEATED_POSE },
      ]);
      break;

    case 'eating_snacks':
      clip = buildClipFromPoses(state, 2.0, [
        {
          time: 0,
          pose: mergePose({
            LeftUpperArm: [-0.55, -0.04, -0.04],
            LeftForearm: [-1.32, 0, -0.08],
            LeftHand: [0.04, -1.26, -0.34],
          }),
        },
        {
          time: 0.45,
          pose: mergePose({
            Spine: [0.1, 0.04, 0],
            Head: [0.14, 0.06, 0],
            LeftUpperArm: [-0.55, -0.04, -0.04],
            LeftForearm: [-1.32, 0, -0.08],
            LeftHand: [0.04, -1.26, -0.34],
            RightUpperArm: [-0.95, 0.06, -0.1],
            RightForearm: [-0.68, 0.16, -0.04],
            RightThumb1: [0.55, -0.45, 0.2],
            RightIndex1: [0.85, 0, 0],
          }),
        },
        {
          time: 1.0,
          pose: mergePose({
            Spine: [0.03, 0, 0],
            Head: [-0.05, 0, 0],
            Jaw: [0.2, 0, 0],
            LeftUpperArm: [-0.55, -0.04, -0.04],
            LeftForearm: [-1.32, 0, -0.08],
            LeftHand: [0.04, -1.26, -0.34],
            RightUpperArm: [-0.86, 0.05, -0.08],
            RightForearm: [-1.7, 0.36, 0.08],
            RightHand: [0.22, -0.1, -0.2],
          }),
        },
        {
          time: 1.3,
          pose: mergePose({
            Spine: [0.04, 0, 0],
            Head: [0.02, 0, 0],
            Jaw: [0.05, 0, 0],
            LeftUpperArm: [-0.55, -0.04, -0.04],
            LeftForearm: [-1.32, 0, -0.08],
            LeftHand: [0.04, -1.26, -0.34],
            RightUpperArm: [-0.62, -0.04, -0.1],
            RightForearm: [-1.35, 0.36, -0.08],
          }),
        },
        {
          time: 1.55,
          pose: mergePose({
            Spine: [0.04, 0, 0],
            Head: [0.04, 0, 0],
            Jaw: [0.18, 0, 0],
            LeftUpperArm: [-0.55, -0.04, -0.04],
            LeftForearm: [-1.32, 0, -0.08],
            LeftHand: [0.04, -1.26, -0.34],
          }),
        },
        { time: 2.0, pose: BASE_SEATED_POSE },
      ]);
      break;

    case 'angry':
      clip = buildClipFromPoses(state, 1.6, [
        {
          time: 0,
          pose: mergePose({
            Spine: [0.1, 0, 0],
            Chest: [0.08, 0, 0],
            Head: [0.08, -0.12, -0.04],
            Jaw: [0.03, 0, 0],
            RightUpperArm: [-0.68, 0.1, -0.14],
            RightForearm: [-1.2, 0.2, -0.06],
            RightHand: [0.15, 0.1, -0.2],
            RightIndex1: [-1.1, 0, 0],
            RightMiddle1: [-1.1, 0, 0],
            RightRing1: [-1.1, 0, 0],
            RightPinky1: [-1.1, 0, 0],
          }),
        },
        {
          time: 0.45,
          pose: mergePose({
            Spine: [0.12, 0.04, 0],
            Chest: [0.1, 0.05, 0],
            Head: [0.06, 0.16, 0.05],
            Jaw: [0.05, 0, 0],
            RightUpperArm: [-0.76, -0.02, -0.18],
            RightForearm: [-1.05, 0.24, -0.08],
            RightHand: [0.22, -0.08, -0.25],
            RightIndex1: [-1.15, 0, 0],
            RightMiddle1: [-1.15, 0, 0],
            RightRing1: [-1.15, 0, 0],
            RightPinky1: [-1.15, 0, 0],
          }),
        },
        {
          time: 0.9,
          pose: mergePose({
            Spine: [0.11, -0.04, 0],
            Chest: [0.09, -0.04, 0],
            Head: [0.08, -0.16, -0.05],
            Jaw: [0.04, 0, 0],
            RightUpperArm: [-0.7, 0.12, -0.12],
            RightForearm: [-1.18, 0.2, -0.05],
            RightIndex1: [-1.12, 0, 0],
            RightMiddle1: [-1.12, 0, 0],
            RightRing1: [-1.12, 0, 0],
            RightPinky1: [-1.12, 0, 0],
          }),
        },
        { time: 1.6, pose: BASE_SEATED_POSE },
      ]);
      break;

    case 'crying':
      clip = buildClipFromPoses(state, 2.0, [
        {
          time: 0,
          pose: mergePose({
            Spine: [0.14, 0, 0],
            Chest: [0.12, 0, 0],
            Neck: [0.1, 0, 0],
            Head: [0.22, -0.05, -0.04],
            Jaw: [0.07, 0, 0],
            LeftUpperArm: [-0.54, -0.04, -0.04],
            LeftForearm: [-1.32, 0, -0.08],
            RightUpperArm: [-0.94, 0.08, -0.06],
            RightForearm: [-1.78, 0.34, 0.12],
            RightHand: [0.22, -0.14, -0.2],
          }),
        },
        {
          time: 0.65,
          pose: mergePose({
            Spine: [0.17, 0.02, 0.02],
            Chest: [0.14, 0.02, 0.02],
            Neck: [0.12, 0, 0],
            Head: [0.26, 0.06, 0.05],
            Jaw: [0.1, 0, 0],
            LeftUpperArm: [-0.54, -0.04, -0.04],
            LeftForearm: [-1.32, 0, -0.08],
            RightUpperArm: [-0.98, 0.05, -0.04],
            RightForearm: [-1.84, 0.36, 0.14],
            RightHand: [0.26, -0.1, -0.24],
          }),
        },
        {
          time: 1.35,
          pose: mergePose({
            Spine: [0.15, -0.02, -0.02],
            Chest: [0.13, -0.02, -0.02],
            Neck: [0.11, 0, 0],
            Head: [0.23, -0.06, -0.04],
            Jaw: [0.08, 0, 0],
            LeftUpperArm: [-0.54, -0.04, -0.04],
            LeftForearm: [-1.32, 0, -0.08],
            RightUpperArm: [-0.94, 0.08, -0.06],
            RightForearm: [-1.78, 0.34, 0.12],
          }),
        },
        { time: 2.0, pose: BASE_SEATED_POSE },
      ]);
      break;

    case 'posture_shift':
      clip = buildClipFromPoses(state, 3.2, [
        { time: 0, pose: BASE_SEATED_POSE },
        {
          time: 1.0,
          pose: mergePose({
            Pelvis: [0, 0, 0.03],
            Spine: [0.03, 0.03, -0.03],
            Chest: [0.0, 0.03, -0.02],
            Head: [0.07, 0.07, -0.02],
            LeftUpperArm: [-0.49, -0.24, -0.08],
            RightUpperArm: [-0.49, 0.24, 0.08],
          }),
        },
        {
          time: 2.2,
          pose: mergePose({
            Pelvis: [0, 0, -0.03],
            Spine: [0.06, -0.03, 0.03],
            Chest: [0.05, -0.03, 0.02],
            Head: [0.1, -0.05, 0.02],
          }),
        },
        { time: 3.2, pose: BASE_SEATED_POSE },
      ]);
      break;
  }

  CLIP_CACHE.set(state, clip);
  return clip;
}

export interface CharacterControllerHandles {
  rootBone: THREE.Bone;
  bonesByName: Record<string, THREE.Bone>;
  leftUpperEyelid: THREE.Mesh;
  rightUpperEyelid: THREE.Mesh;
  leftEye: THREE.Group;
  rightEye: THREE.Group;
  leftEyebrow: THREE.Mesh;
  rightEyebrow: THREE.Mesh;
  lipSmileMeshes?: THREE.Mesh[];
}

export class CharacterAnimationController {
  public readonly mixer: THREE.AnimationMixer;
  public currentState: CharacterAnimState = 'idle_sitting';

  private actions = new Map<CharacterAnimState, THREE.AnimationAction>();
  private currentAction: THREE.AnimationAction;
  private handles: CharacterControllerHandles;
  private seat: SeatIndex;
  private phaseOffset: number;

  // Desynchronized per-character timers
  private blinkTimer: number;
  private blinkProgress = 0;
  private gazeTimer: number;
  private gazeYaw = 0;
  private gazePitch = 0.06;
  private idleVariationTimer: number;
  private oneShotReturnState: CharacterAnimState | null = null;
  private oneShotRemaining = 0;

  // Optional procedural aim offset for exact hand-to-card/table reach
  private aimActive = false;
  private aimWeight = 0;
  private aimUpperArmDelta = new THREE.Euler();
  private aimForearmDelta = new THREE.Euler();
  private aimHeadYaw = 0;

  // Lip-sync and facial expression state
  public speaking = false;
  public voiceLevel = 0;
  public reaction: ReactionExpression = 'neutral';
  public holdingCards = false;

  constructor(handles: CharacterControllerHandles, seat: SeatIndex) {
    this.handles = handles;
    this.seat = seat;
    this.phaseOffset = seat * 2.137 + Math.random() * 0.9;
    this.blinkTimer = 1.2 + seat * 0.9 + Math.random() * 2.8;
    this.gazeTimer = 1.5 + seat * 0.7 + Math.random() * 2.5;
    this.idleVariationTimer = 4.0 + seat * 1.9 + Math.random() * 4.5;

    this.mixer = new THREE.AnimationMixer(handles.rootBone);

    const initialClip = getSharedAnimationClip('armrest_idle');
    const initialAction = this.mixer.clipAction(initialClip);
    initialAction.setLoop(THREE.LoopRepeat, Infinity);
    initialAction.time = (seat * 1.15) % initialClip.duration;
    initialAction.play();

    this.actions.set('armrest_idle', initialAction);
    this.currentAction = initialAction;
    this.currentState = 'armrest_idle';
  }

  private getOrCreateAction(state: CharacterAnimState): THREE.AnimationAction {
    let action = this.actions.get(state);
    if (!action) {
      const clip = getSharedAnimationClip(state);
      action = this.mixer.clipAction(clip);
      this.actions.set(state, action);
    }
    return action;
  }

  public transitionTo(
    nextState: CharacterAnimState,
    fadeDuration = 0.26,
    options?: { loopOnce?: boolean; returnTo?: CharacterAnimState; timeScale?: number },
  ): void {
    const resolvedNext =
      !this.holdingCards && (nextState === 'card_holding' || nextState === 'looking_at_cards')
        ? 'armrest_idle'
        : nextState;
    if (this.currentState === resolvedNext && !options?.loopOnce) return;

    const nextAction = this.getOrCreateAction(resolvedNext);
    const loopOnce = Boolean(options?.loopOnce);
    nextAction.enabled = true;
    nextAction.reset();
    nextAction.setEffectiveTimeScale(options?.timeScale ?? 1.0);
    nextAction.setEffectiveWeight(1.0);

    if (loopOnce) {
      nextAction.setLoop(THREE.LoopOnce, 1);
      nextAction.clampWhenFinished = true;
      const desiredReturn = options?.returnTo ?? (this.holdingCards ? 'card_holding' : 'armrest_idle');
      this.oneShotReturnState =
        !this.holdingCards && (desiredReturn === 'card_holding' || desiredReturn === 'looking_at_cards')
          ? 'armrest_idle'
          : desiredReturn;
      this.oneShotRemaining =
        nextAction.getClip().duration / (options?.timeScale ?? 1.0);
    } else {
      nextAction.setLoop(THREE.LoopRepeat, Infinity);
      nextAction.time = (this.phaseOffset * 0.7) % nextAction.getClip().duration;
      this.oneShotReturnState = null;
      this.oneShotRemaining = 0;
    }

    if (this.currentAction !== nextAction) {
      nextAction.play();
      this.currentAction.crossFadeTo(nextAction, Math.max(0.05, fadeDuration), true);
      this.currentAction = nextAction;
    } else {
      nextAction.play();
    }
    this.currentState = resolvedNext;
  }

  /**
   * Smoothly guides the character's right arm & head toward a desired reach angle
   * (used during card pickup, card placement, dealing, and collecting).
   */
  public setReachAim(
    active: boolean,
    upperArmDeltaX = 0,
    upperArmDeltaY = 0,
    forearmDeltaX = 0,
    headYaw = 0,
  ): void {
    this.aimActive = active;
    if (active) {
      this.aimUpperArmDelta.set(upperArmDeltaX, upperArmDeltaY, 0, 'XYZ');
      this.aimForearmDelta.set(forearmDeltaX, 0, 0, 'XYZ');
      this.aimHeadYaw = headYaw;
    }
  }

  public update(elapsed: number, delta: number, animLevel: AnimationLevel): void {
    if (animLevel === 'off') {
      this.mixer.setTime(0);
      this.handles.leftUpperEyelid.rotation.x = -Math.PI * 0.48;
      this.handles.rightUpperEyelid.rotation.x = -Math.PI * 0.48;
      return;
    }

    const amp = animLevel === 'reduced' ? 0.4 : 1.0;

    // 1. Handle one-shot return transition smoothly before clip finishes
    if (this.oneShotReturnState !== null) {
      this.oneShotRemaining -= delta;
      if (this.oneShotRemaining <= 0.14) {
        const ret = this.oneShotReturnState;
        this.oneShotReturnState = null;
        this.transitionTo(ret, 0.24);
      }
    }

    // 2. Desynchronized autonomous idle variations (never synchronized across seats)
    if (
      this.holdingCards &&
      this.oneShotReturnState === null &&
      (this.currentState === 'idle_sitting' ||
        this.currentState === 'card_holding' ||
        this.currentState === 'looking_at_cards' ||
        this.currentState === 'looking_at_player' ||
        this.currentState === 'listening' ||
        this.currentState === 'posture_shift')
    ) {
      this.idleVariationTimer -= delta;
      if (this.idleVariationTimer <= 0) {
        this.idleVariationTimer = 3.2 + Math.random() * 4.8;
        const r = Math.random();
        if (r < 0.34) {
          this.transitionTo('looking_at_cards', 0.42);
        } else if (r < 0.58) {
          this.transitionTo('card_holding', 0.42);
        } else if (r < 0.78) {
          this.transitionTo('looking_at_player', 0.45);
        } else if (r < 0.9) {
          this.transitionTo('listening', 0.45);
        } else {
          this.transitionTo('posture_shift', 0.55);
        }
      }
    }

    // 3. Advance skeletal AnimationMixer
    this.mixer.update(delta * (animLevel === 'reduced' ? 0.65 : 1.0));

    // 4. Post-mixer additive eye blinking (desynchronized per seat)
    this.blinkTimer -= delta;
    if (this.blinkTimer <= 0) {
      this.blinkProgress += delta * 11.5;
      if (this.blinkProgress >= 1.0) {
        this.blinkProgress = 0;
        this.blinkTimer = 2.2 + Math.random() * 4.0;
      }
    }
    const blinkAmt = Math.sin(THREE.MathUtils.clamp(this.blinkProgress, 0, 1) * Math.PI);
    const lidRot = THREE.MathUtils.lerp(-Math.PI * 0.48, 0.02, blinkAmt);
    this.handles.leftUpperEyelid.rotation.x = lidRot;
    this.handles.rightUpperEyelid.rotation.x = lidRot;

    // 5. Post-mixer eye saccades (natural darting between cards, center mat, opponents)
    this.gazeTimer -= delta;
    if (this.gazeTimer <= 0) {
      this.gazeTimer = 1.6 + Math.random() * 2.8;
      const roll = Math.random();
      if (roll < 0.5) {
        this.gazeYaw = (Math.random() - 0.5) * 0.1;
        this.gazePitch = 0.08 + Math.random() * 0.06;
      } else if (roll < 0.8) {
        this.gazeYaw = (Math.random() - 0.5) * 0.22;
        this.gazePitch = 0.0;
      } else {
        this.gazeYaw = (Math.random() > 0.5 ? 1 : -1) * (0.18 + Math.random() * 0.12);
        this.gazePitch = -0.04;
      }
    }
    this.handles.leftEye.rotation.y = THREE.MathUtils.damp(
      this.handles.leftEye.rotation.y,
      this.gazeYaw * amp,
      8,
      delta,
    );
    this.handles.rightEye.rotation.y = THREE.MathUtils.damp(
      this.handles.rightEye.rotation.y,
      this.gazeYaw * amp,
      8,
      delta,
    );
    this.handles.leftEye.rotation.x = THREE.MathUtils.damp(
      this.handles.leftEye.rotation.x,
      this.gazePitch * amp,
      8,
      delta,
    );
    this.handles.rightEye.rotation.x = THREE.MathUtils.damp(
      this.handles.rightEye.rotation.x,
      this.gazePitch * amp,
      8,
      delta,
    );

    // 6. Eyebrow & Facial Expression modulation
    const leftBrow = this.handles.leftEyebrow;
    const rightBrow = this.handles.rightEyebrow;
    if (
      this.currentState === 'smiling' ||
      this.currentState === 'laughing' ||
      this.reaction === 'happy' ||
      this.reaction === 'smile'
    ) {
      leftBrow.position.y = THREE.MathUtils.damp(leftBrow.position.y, 0.102, 8, delta);
      rightBrow.position.y = THREE.MathUtils.damp(rightBrow.position.y, 0.102, 8, delta);
      leftBrow.rotation.z = Math.PI * 0.5 + 0.1;
      rightBrow.rotation.z = Math.PI * 0.5 - 0.1;
    } else if (this.currentState === 'angry' || this.reaction === 'angry') {
      leftBrow.position.y = THREE.MathUtils.damp(leftBrow.position.y, 0.088, 10, delta);
      rightBrow.position.y = THREE.MathUtils.damp(rightBrow.position.y, 0.088, 10, delta);
      leftBrow.rotation.z = Math.PI * 0.5 - 0.24;
      rightBrow.rotation.z = Math.PI * 0.5 + 0.24;
    } else if (this.currentState === 'crying' || this.reaction === 'crying') {
      leftBrow.position.y = THREE.MathUtils.damp(leftBrow.position.y, 0.095, 8, delta);
      rightBrow.position.y = THREE.MathUtils.damp(rightBrow.position.y, 0.095, 8, delta);
      leftBrow.rotation.z = Math.PI * 0.5 + 0.22;
      rightBrow.rotation.z = Math.PI * 0.5 - 0.22;
    } else if (this.currentState === 'thinking' || this.reaction === 'thinking') {
      leftBrow.position.y = THREE.MathUtils.damp(leftBrow.position.y, 0.1, 8, delta);
      rightBrow.position.y = THREE.MathUtils.damp(rightBrow.position.y, 0.092, 8, delta);
      leftBrow.rotation.z = Math.PI * 0.5 + 0.14;
      rightBrow.rotation.z = Math.PI * 0.5 + 0.04;
    } else if (this.reaction === 'mild_disappointment') {
      leftBrow.position.y = THREE.MathUtils.damp(leftBrow.position.y, 0.092, 8, delta);
      rightBrow.position.y = THREE.MathUtils.damp(rightBrow.position.y, 0.092, 8, delta);
      leftBrow.rotation.z = Math.PI * 0.5 - 0.08;
      rightBrow.rotation.z = Math.PI * 0.5 + 0.08;
    } else {
      leftBrow.position.y = THREE.MathUtils.damp(leftBrow.position.y, 0.097, 8, delta);
      rightBrow.position.y = THREE.MathUtils.damp(rightBrow.position.y, 0.097, 8, delta);
      leftBrow.rotation.z = Math.PI * 0.5 + 0.06;
      rightBrow.rotation.z = Math.PI * 0.5 - 0.06;
    }

    // 7. Voice lip-sync additive jaw articulation
    const jawBone = this.handles.bonesByName.Jaw;
    if (jawBone && this.speaking) {
      const openAmt = Math.min(0.32, 0.06 + this.voiceLevel * 0.34 + Math.sin(elapsed * 22 + this.seat) * 0.04);
      _deltaEuler.set(openAmt, 0, 0, 'XYZ');
      _deltaQuat.setFromEuler(_deltaEuler);
      jawBone.quaternion.multiply(_deltaQuat);
    }

    // 8. Smooth additive reach aiming for exact card/table interaction
    this.aimWeight = THREE.MathUtils.damp(this.aimWeight, this.aimActive ? 1 : 0, 12, delta);
    if (this.aimWeight > 0.01) {
      const rArm = this.handles.bonesByName.RightUpperArm;
      const rFore = this.handles.bonesByName.RightForearm;
      const head = this.handles.bonesByName.Head;
      if (rArm) {
        _deltaEuler.set(
          this.aimUpperArmDelta.x * this.aimWeight,
          this.aimUpperArmDelta.y * this.aimWeight,
          0,
          'XYZ',
        );
        _deltaQuat.setFromEuler(_deltaEuler);
        rArm.quaternion.multiply(_deltaQuat);
      }
      if (rFore) {
        _deltaEuler.set(this.aimForearmDelta.x * this.aimWeight, 0, 0, 'XYZ');
        _deltaQuat.setFromEuler(_deltaEuler);
        rFore.quaternion.multiply(_deltaQuat);
      }
      if (head) {
        _deltaEuler.set(0, this.aimHeadYaw * this.aimWeight, 0, 'XYZ');
        _deltaQuat.setFromEuler(_deltaEuler);
        head.quaternion.multiply(_deltaQuat);
      }
    }
  }

  public dispose(): void {
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.handles.rootBone);
  }
}
