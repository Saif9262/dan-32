import * as THREE from 'three';
import type {
  AnimationLevel,
  CharacterCustomization,
  ReactionExpression,
  SeatIndex,
} from '../types/game.ts';
import type { CharacterAnimState } from './animationController.ts';
import {
  type FirstPersonArmRig,
  type FirstPersonCardHandsRig,
  type SeatedCharacterRig,
  type ServantRig,
  SEAT_POSITIONS,
} from './characters.ts';

function shadeHex(hex: string, amount: number): string {
  const c = new THREE.Color(hex || '#b8825c');
  if (amount > 0) {
    c.lerp(new THREE.Color(0xffffff), Math.min(1, amount));
  } else {
    c.lerp(new THREE.Color(0x1b120e), Math.min(1, -amount));
  }
  return '#' + c.getHexString();
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, Math.max(0, w / 2), Math.max(0, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawCard2D(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  angle: number,
  backColor = '#144c33',
  accentColor = '#d8b04c',
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  drawRoundedRect(ctx, -w / 2, -h / 2, w, h, 4.5);
  ctx.fillStyle = '#f8f2e4';
  ctx.fill();
  ctx.lineWidth = 1.9;
  ctx.strokeStyle = '#231712';
  ctx.stroke();

  drawRoundedRect(ctx, -w / 2 + 3.5, -h / 2 + 3.5, w - 7, h - 7, 2.5);
  ctx.fillStyle = backColor;
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = accentColor;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0, -h * 0.16);
  ctx.lineTo(w * 0.18, 0);
  ctx.lineTo(0, h * 0.16);
  ctx.lineTo(-w * 0.18, 0);
  ctx.closePath();
  ctx.fillStyle = accentColor;
  ctx.fill();
  ctx.restore();
}

interface LimbPose2D {
  shoulderX: number;
  shoulderY: number;
  elbowX: number;
  elbowY: number;
  handX: number;
  handY: number;
  handAngle: number;
  grip: number;
  fingerSpread: number;
  palmScale: number;
}

function solve2BoneElbow(
  sx: number,
  sy: number,
  hx: number,
  hy: number,
  l1: number,
  l2: number,
  bendSign: 1 | -1,
): { ex: number; ey: number; clampedHx: number; clampedHy: number } {
  let dx = hx - sx;
  let dy = hy - sy;
  const maxReach = Math.max(22, l1 + l2 - 3);
  const minReach = Math.abs(l1 - l2) + 8;
  let dist = Math.hypot(dx, dy) || 1;
  if (dist > maxReach) {
    dx = (dx / dist) * maxReach;
    dy = (dy / dist) * maxReach;
    dist = maxReach;
  } else if (dist < minReach) {
    dx = (dx / dist) * minReach;
    dy = (dy / dist) * minReach;
    dist = minReach;
  }
  const cosA = THREE.MathUtils.clamp((l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist), -1, 1);
  const baseAngle = Math.atan2(dy, dx);
  const elbowAngle = baseAngle + bendSign * Math.acos(cosA);
  return {
    ex: sx + Math.cos(elbowAngle) * l1,
    ey: sy + Math.sin(elbowAngle) * l1,
    clampedHx: sx + dx,
    clampedHy: sy + dy,
  };
}

function drawArm2D(
  ctx: CanvasRenderingContext2D,
  pose: LimbPose2D,
  custom: CharacterCustomization,
  sleeveLen: 'long' | 'short',
  shadeBoost = 0,
): void {
  const outline = '#241712';
  const skinBase = shadeHex(custom.skinTone || '#b8825c', shadeBoost);
  const skinShadow = shadeHex(skinBase, -0.2);
  const clothBase = shadeHex(custom.clothingColor || '#e8e0cf', shadeBoost);
  const clothShadow = shadeHex(clothBase, -0.2);
  const isBroad = custom.bodyBuild === 'broad';
  const isSlim = custom.bodyBuild === 'slim';
  const rShoulder = isBroad ? 17.5 : isSlim ? 12.5 : 15;
  const rElbow = isBroad ? 13.5 : isSlim ? 10 : 11.8;
  const rWrist = isBroad ? 10 : isSlim ? 7.5 : 8.6;

  const { shoulderX: sx, shoulderY: sy, elbowX: ex, elbowY: ey, handX: hx, handY: hy } = pose;

  const udx = ex - sx;
  const udy = ey - sy;
  const uLen = Math.hypot(udx, udy) || 1;
  const ux = udx / uLen;
  const uy = udy / uLen;
  const unx = -uy;
  const uny = ux;

  const fdx = hx - ex;
  const fdy = hy - ey;
  const fLen = Math.hypot(fdx, fdy) || 1;
  const fx = fdx / fLen;
  const fy = fdy / fLen;
  const fnx = -fy;
  const fny = fx;

  // Bisector normal at elbow for smooth continuous sleeve/arm bending without joint cuts
  let bnx = unx + fnx;
  let bny = uny + fny;
  const bLen = Math.hypot(bnx, bny) || 1;
  bnx /= bLen;
  bny /= bLen;

  const traceContinuousLimb = (
    p0x: number,
    p0y: number,
    p1x: number,
    p1y: number,
    p2x: number,
    p2y: number,
    r0: number,
    r1: number,
    r2: number,
  ) => {
    const a1 = Math.atan2(p1y - p0y, p1x - p0x);
    const a2 = Math.atan2(p2y - p1y, p2x - p1x);
    ctx.beginPath();
    // Rounded shoulder cap
    ctx.arc(p0x, p0y, r0, a1 + Math.PI * 0.5, a1 + Math.PI * 1.5);
    // Outer contour through elbow to wrist
    ctx.quadraticCurveTo(
      p1x - bnx * r1 * 1.05,
      p1y - bny * r1 * 1.05,
      p2x - fnx * r2,
      p2y - fny * r2,
    );
    // Rounded wrist cap
    ctx.arc(p2x, p2y, r2, a2 - Math.PI * 0.5, a2 + Math.PI * 0.5);
    // Inner contour back through elbow to shoulder
    ctx.quadraticCurveTo(
      p1x + bnx * r1 * 0.95,
      p1y + bny * r1 * 0.95,
      p0x + unx * r0,
      p0y + uny * r0,
    );
    ctx.closePath();
  };

  if (sleeveLen === 'short') {
    // 1. Continuous skin arm from mid-upper-arm through elbow to wrist
    const cuffT = 0.62;
    const cuffX = sx + udx * cuffT;
    const cuffY = sy + udy * cuffT;
    const rMid = rShoulder * (1 - cuffT) + rElbow * cuffT;

    ctx.save();
    traceContinuousLimb(cuffX, cuffY, ex, ey, hx, hy, rMid * 0.94, rElbow, rWrist);
    const skinGrad = ctx.createLinearGradient(ex - fnx * 16, ey - fny * 16, ex + fnx * 16, ey + fny * 16);
    skinGrad.addColorStop(0, shadeHex(skinBase, 0.08));
    skinGrad.addColorStop(0.65, skinBase);
    skinGrad.addColorStop(1, skinShadow);
    ctx.fillStyle = skinGrad;
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = outline;
    ctx.stroke();

    // Subtle elbow crease
    ctx.beginPath();
    ctx.moveTo(ex + bnx * (rElbow * 0.35), ey + bny * (rElbow * 0.35));
    ctx.lineTo(ex - bnx * (rElbow * 0.25), ey - bny * (rElbow * 0.25));
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = 'rgba(36, 23, 18, 0.35)';
    ctx.stroke();

    // 2. Short sleeve cap blended from shoulder down to mid-bicep
    ctx.beginPath();
    ctx.arc(sx, sy, rShoulder, Math.atan2(udy, udx) + Math.PI * 0.5, Math.atan2(udy, udx) + Math.PI * 1.5);
    ctx.lineTo(cuffX - unx * (rMid * 1.08), cuffY - uny * (rMid * 1.08));
    ctx.lineTo(cuffX + unx * (rMid * 1.08), cuffY + uny * (rMid * 1.08));
    ctx.closePath();
    ctx.fillStyle = clothBase;
    ctx.fill();
    // Sleeve shadow edge
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(cuffX, cuffY);
    ctx.lineTo(cuffX + unx * (rMid * 1.06), cuffY + uny * (rMid * 1.06));
    ctx.lineTo(sx + unx * rShoulder, sy + uny * rShoulder);
    ctx.closePath();
    ctx.fillStyle = clothShadow;
    ctx.fill();
    // Sleeve hem & outline (open at shoulder join inside torso)
    ctx.beginPath();
    ctx.moveTo(sx - unx * rShoulder, sy - uny * rShoulder);
    ctx.lineTo(cuffX - unx * (rMid * 1.08), cuffY - uny * (rMid * 1.08));
    ctx.lineTo(cuffX + unx * (rMid * 1.08), cuffY + uny * (rMid * 1.08));
    ctx.lineTo(sx + unx * rShoulder, sy + uny * rShoulder);
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = outline;
    ctx.stroke();
    ctx.restore();
  } else {
    // Long continuous sleeve seamlessly connecting shoulder -> elbow -> wrist cuff
    ctx.save();
    traceContinuousLimb(sx, sy, ex, ey, hx, hy, rShoulder, rElbow * 1.06, rWrist * 1.08);
    const clothGrad = ctx.createLinearGradient(sx - unx * 16, sy - uny * 16, ex + fnx * 16, ey + fny * 16);
    clothGrad.addColorStop(0, shadeHex(clothBase, 0.08));
    clothGrad.addColorStop(0.65, clothBase);
    clothGrad.addColorStop(1, clothShadow);
    ctx.fillStyle = clothGrad;
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = outline;
    ctx.stroke();

    // Subtle wrist cuff band (keeps elbow continuous without cut line)
    const cuffX = hx - fx * 11;
    const cuffY = hy - fy * 11;
    ctx.beginPath();
    ctx.moveTo(cuffX - fnx * (rWrist * 1.06), cuffY - fny * (rWrist * 1.06));
    ctx.lineTo(cuffX + fnx * (rWrist * 1.06), cuffY + fny * (rWrist * 1.06));
    ctx.lineWidth = 2.0;
    ctx.strokeStyle = 'rgba(36, 23, 18, 0.45)';
    ctx.stroke();

    // Soft elbow cloth fold crease
    ctx.beginPath();
    ctx.moveTo(ex - bnx * (rElbow * 0.2), ey - bny * (rElbow * 0.2));
    ctx.quadraticCurveTo(ex, ey, ex + bnx * (rElbow * 0.72), ey + bny * (rElbow * 0.72));
    ctx.lineWidth = 1.7;
    ctx.strokeStyle = 'rgba(36, 23, 18, 0.32)';
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * Draws palm + 4 fingers BEHIND the held card fan so cards sit tucked inside the hand.
 */
function drawHandBehindCards2D(
  ctx: CanvasRenderingContext2D,
  _thumbSide: 1 | -1,
  pose: LimbPose2D,
  skinTone: string,
  shadeBoost = 0,
): void {
  const outline = '#241712';
  const skin = shadeHex(skinTone || '#b8825c', shadeBoost);
  const skinDark = shadeHex(skin, -0.2);
  const skinLight = shadeHex(skin, 0.08);
  const sc = pose.palmScale;

  ctx.save();
  ctx.translate(pose.handX, pose.handY);
  ctx.rotate(pose.handAngle);
  ctx.scale(sc, sc);

  // Palm & back support cradle behind cards
  drawRoundedRect(ctx, -11.5, -13, 23, 25, 8.5);
  ctx.fillStyle = skinDark;
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = outline;
  ctx.stroke();

  // 4 fingers tucked behind cards supporting them vertically
  const curl = THREE.MathUtils.clamp(pose.grip, 0, 1);
  const spread = pose.fingerSpread;
  const fingerOffsets = [-7.8, -2.6, 2.6, 7.6];
  const fingerLengths = [16, 19, 17, 14];

  fingerOffsets.forEach((fx, i) => {
    const fl = fingerLengths[i] * (1 - curl * 0.25);
    const fanAng = (i - 1.5) * 0.1 * spread;
    ctx.save();
    ctx.translate(fx, -10);
    ctx.rotate(fanAng);
    drawRoundedRect(ctx, -2.7, -fl, 5.4, fl + 3, 2.6);
    ctx.fillStyle = i % 2 === 0 ? skin : skinLight;
    ctx.fill();
    ctx.lineWidth = 1.9;
    ctx.strokeStyle = outline;
    ctx.stroke();
    ctx.restore();
  });

  ctx.restore();
}

/**
 * Draws ONLY the front-pressing thumb over the lower front corner of the held cards.
 */
function drawThumbFront2D(
  ctx: CanvasRenderingContext2D,
  thumbSide: 1 | -1,
  pose: LimbPose2D,
  skinTone: string,
  shadeBoost = 0,
): void {
  const outline = '#241712';
  const skin = shadeHex(skinTone || '#b8825c', shadeBoost);
  const skinLight = shadeHex(skin, 0.14);
  const sc = pose.palmScale;

  ctx.save();
  ctx.translate(pose.handX, pose.handY);
  ctx.rotate(pose.handAngle);
  ctx.scale(sc, sc);

  // Soft wrist/lower-palm base gripping bottom outer edge of card fan
  ctx.beginPath();
  ctx.ellipse(thumbSide * -5, 4, 8.5, 8.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = skin;
  ctx.fill();
  ctx.lineWidth = 2.0;
  ctx.strokeStyle = outline;
  ctx.stroke();

  // Articulated thumb pressing inward & upward onto lower front corner of cards
  ctx.save();
  ctx.translate(thumbSide * -7.5, -1);
  ctx.rotate(thumbSide * 0.42);
  drawRoundedRect(ctx, -3.5, -15, 7, 17, 3.5);
  ctx.fillStyle = skin;
  ctx.fill();
  ctx.lineWidth = 2.1;
  ctx.strokeStyle = outline;
  ctx.stroke();

  // Thumbnail highlight
  drawRoundedRect(ctx, -2.1, -13.6, 4.2, 4.6, 1.8);
  ctx.fillStyle = skinLight;
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function drawHand2D(
  ctx: CanvasRenderingContext2D,
  thumbSide: 1 | -1,
  pose: LimbPose2D,
  skinTone: string,
  heldProp: 'none' | 'cup' | 'singara' | 'single_card',
  shadeBoost = 0,
): void {
  const outline = '#241712';
  const skin = shadeHex(skinTone || '#b8825c', shadeBoost);
  const skinDark = shadeHex(skin, -0.18);
  const skinLight = shadeHex(skin, 0.12);
  const sc = pose.palmScale;

  ctx.save();
  ctx.translate(pose.handX, pose.handY);
  ctx.rotate(pose.handAngle);
  ctx.scale(sc, sc);

  if (heldProp === 'cup') {
    ctx.save();
    ctx.translate(thumbSide * -5, -16);
    drawRoundedRect(ctx, -15, -14, 30, 27, 7);
    ctx.fillStyle = '#f9f3e7';
    ctx.fill();
    ctx.lineWidth = 2.3;
    ctx.strokeStyle = outline;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, -12, 12, 4.2, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#b97742';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(thumbSide * -16, -1, 6.5, -Math.PI * 0.5, Math.PI * 0.5, thumbSide > 0);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#f9f3e7';
    ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = outline;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-4, -21);
    ctx.quadraticCurveTo(-9, -29, -2, -36);
    ctx.moveTo(5, -23);
    ctx.quadraticCurveTo(10, -31, 4, -39);
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2.1;
    ctx.stroke();
    ctx.restore();
  } else if (heldProp === 'singara') {
    ctx.save();
    ctx.translate(0, -14);
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(13, 9);
    ctx.quadraticCurveTo(0, 13, -13, 9);
    ctx.closePath();
    ctx.fillStyle = '#d48d39';
    ctx.fill();
    ctx.lineWidth = 2.3;
    ctx.strokeStyle = outline;
    ctx.stroke();
    ctx.restore();
  } else if (heldProp === 'single_card') {
    drawCard2D(ctx, thumbSide * -3, -18, 28, 40, thumbSide * 0.16);
  }

  // Palm
  drawRoundedRect(ctx, -12, -14, 24, 26, 9);
  ctx.fillStyle = skin;
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = outline;
  ctx.stroke();

  // Articulated 4 fingers
  const curl = THREE.MathUtils.clamp(pose.grip, 0, 1);
  const spread = pose.fingerSpread;
  const fingerOffsets = [-8, -2.8, 2.6, 7.8];
  const fingerLengths = [15, 18, 16.5, 13.5];

  fingerOffsets.forEach((fx, i) => {
    const fl = fingerLengths[i] * (1 - curl * 0.44);
    const fanAng = (i - 1.5) * 0.12 * spread;
    ctx.save();
    ctx.translate(fx, -11);
    ctx.rotate(fanAng);
    drawRoundedRect(ctx, -2.7, -fl, 5.4, fl + 3, 2.6);
    ctx.fillStyle = i % 2 === 0 ? skin : skinLight;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = outline;
    ctx.stroke();
    ctx.restore();
  });

  // Thumb
  ctx.save();
  ctx.translate(thumbSide * -9.5, -2);
  ctx.rotate(thumbSide * (-0.55 + curl * 0.35));
  drawRoundedRect(ctx, -3.2, -13, 6.4, 15, 3.2);
  ctx.fillStyle = skinDark;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = outline;
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

interface SmoothJoints2D {
  rHandX: number;
  rHandY: number;
  rHandAng: number;
  rGrip: number;
  rSpread: number;
  lHandX: number;
  lHandY: number;
  lHandAng: number;
  lGrip: number;
  lSpread: number;
  bodyLean: number;
  headNod: number;
  headTilt: number;
  headGlance: number;
  laughAmount: number;
  mouthOpen: number;
  footLift: number;
}

interface Character2DInternalState {
  seat: SeatIndex;
  custom: CharacterCustomization;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  texture: THREE.CanvasTexture;
  plane: THREE.Mesh;
  currentState: CharacterAnimState;
  oneShotReturnState: CharacterAnimState | null;
  oneShotRemaining: number;
  stateTime: number;
  blinkTimer: number;
  blinkProgress: number;
  gazeTimer: number;
  gazeX: number;
  gazeY: number;
  idleVarTimer: number;
  holdingCards: boolean;
  handCount: number;
  texAccum: number;
  dirty: boolean;
  smooth: SmoothJoints2D;
}

function drawShoe2D(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dir: 1 | -1,
  isFemale: boolean,
  isTraditional: boolean,
  shadeBoost = 0,
): void {
  const outline = '#241712';
  const shoeBase = shadeHex(isTraditional ? '#59331d' : '#2c2725', shadeBoost);
  const soleBase = shadeHex('#1c1512', shadeBoost);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);

  if (isTraditional) {
    // Traditional Bangladeshi leather sandal / Nagra
    ctx.beginPath();
    ctx.moveTo(-16, 6);
    ctx.quadraticCurveTo(8, 8, 28, 4);
    ctx.quadraticCurveTo(32, -3, 21, -7);
    ctx.quadraticCurveTo(6, -11, -13, -4);
    ctx.closePath();
    ctx.fillStyle = isFemale ? '#7a2c29' : shoeBase;
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = outline;
    ctx.stroke();

    // Sandal strap
    ctx.beginPath();
    ctx.moveTo(-3, -6);
    ctx.quadraticCurveTo(6, 0, 14, -6);
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = '#d4aa4f';
    ctx.stroke();
  } else {
    // Neat casual loafer
    ctx.beginPath();
    ctx.moveTo(-16, 7);
    ctx.lineTo(28, 7);
    ctx.quadraticCurveTo(34, 1, 24, -6);
    ctx.quadraticCurveTo(5, -11, -14, -5);
    ctx.closePath();
    ctx.fillStyle = shoeBase;
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = outline;
    ctx.stroke();

    ctx.fillStyle = soleBase;
    ctx.fillRect(-15, 4, 42, 4);
  }
  ctx.restore();
}

/**
 * 3/4 Side-Profile Seated Renderer for Seats 1 (facing left toward table) & 3 (facing right toward table)
 */
function renderSideSeatedCharacterFrame(
  st: Character2DInternalState,
  rig: SeatedCharacterRig,
  elapsed: number,
  delta: number,
  animLevel: AnimationLevel,
  activeTurnSeat: SeatIndex,
): void {
  const { ctx, canvas, custom, smooth } = st;
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  const t = elapsed + rig.phaseOffset;
  const stTime = st.stateTime;
  const amp = animLevel === 'off' ? 0 : animLevel === 'reduced' ? 0.45 : 1.0;

  const state = st.currentState;
  const reaction = rig.reaction;
  const isSpeaking = rig.speaking || state === 'talking';
  const isLaughing = state === 'laughing' || reaction === 'happy';
  const isSmiling = state === 'smiling' || reaction === 'smile' || isLaughing;
  const isAngry = state === 'angry' || reaction === 'angry';
  const isCrying = state === 'crying' || reaction === 'crying';
  const isThinking = state === 'thinking' || reaction === 'thinking';
  const isTea = state === 'drinking_tea' || reaction === 'sip_tea';
  const isSnack = state === 'eating_snacks' || reaction === 'eat_snack';

  const outline = '#241712';
  const skin = custom.skinTone || '#b8825c';
  const skinShadow = shadeHex(skin, -0.18);
  const cloth = custom.clothingColor || '#e8e0cf';
  const clothShadow = shadeHex(cloth, -0.18);
  const clothHighlight = shadeHex(cloth, 0.14);
  const hair = custom.hairColor || '#1d1917';
  const isFemale = custom.gender === 'female';
  const buildScale = custom.bodyBuild === 'broad' ? 1.1 : custom.bodyBuild === 'slim' ? 0.9 : 1.0;
  const hasCards = st.holdingCards || st.handCount > 0;
  const isTraditional =
    custom.clothing === 'panjabi' ||
    custom.clothing === 'lungi_kurta' ||
    custom.clothing === 'saree' ||
    custom.clothing === 'salwar_kameez';

  // Target organic motion values (smoothed via THREE.MathUtils.damp for silky animation)
  const breath = Math.sin(t * 2.15) * 3.0 * amp;
  const targetLean =
    state === 'card_pickup' ||
    state === 'card_placement' ||
    state === 'card_cutting' ||
    state === 'card_collecting' ||
    state === 'card_dealing'
      ? 14 * amp
      : state === 'looking_at_cards'
        ? 6 * amp
        : isLaughing
          ? -10 * amp
          : Math.sin(t * 1.1) * 2.5 * amp;

  const targetLaugh = isLaughing ? 1 : 0;
  const targetHeadNod =
    state === 'looking_at_cards'
      ? 0.16
      : isCrying
        ? 0.22
        : isThinking
          ? -0.06
          : isSpeaking
            ? Math.sin(t * 4.5) * 0.065 * amp
            : state === 'listening'
              ? Math.sin(t * 3.1) * 0.055 * amp
              : 0;
  const targetHeadTilt = isLaughing
    ? -0.14 + Math.sin(t * 11) * 0.06 * amp
    : isSpeaking
      ? Math.sin(t * 3.2) * 0.04 * amp
      : 0;
  const targetGlance =
    activeTurnSeat === 0 && !isLaughing && state !== 'looking_at_cards'
      ? 0.28
      : activeTurnSeat === st.seat
        ? -0.08
        : 0.08;
  const targetFootLift =
    (isLaughing ? Math.abs(Math.sin(t * 10)) * 7 : Math.max(0, Math.sin(t * 3.4)) * 3.2) * amp;

  const dampRate = animLevel === 'off' ? 60 : 11;
  smooth.bodyLean = THREE.MathUtils.damp(smooth.bodyLean, targetLean, 9, delta);
  smooth.laughAmount = THREE.MathUtils.damp(smooth.laughAmount, targetLaugh, 10, delta);
  smooth.headNod = THREE.MathUtils.damp(smooth.headNod, targetHeadNod, 10, delta);
  smooth.headTilt = THREE.MathUtils.damp(smooth.headTilt, targetHeadTilt, 10, delta);
  smooth.headGlance = THREE.MathUtils.damp(smooth.headGlance, targetGlance, 6, delta);
  smooth.footLift = THREE.MathUtils.damp(smooth.footLift, targetFootLift, 12, delta);

  const laughBounce = smooth.laughAmount * Math.abs(Math.sin(t * 13.5)) * -7 * amp;

  // Canonical side coordinates:
  // Origin X = center of plane (chair center); +X = TOWARD TABLE; -X = TOWARD BACKREST
  // Ground Y = 662px (y=0.02m), Cushion Top Y = 476px (y=0.47m)
  const hipX = -10 + smooth.bodyLean * 0.35;
  const hipY = 468 + breath * 0.3;
  const shoulderCenterX = hipX + 12 + smooth.bodyLean;
  const shoulderCenterY = 238 + breath + laughBounce * 0.8;

  // Target hands in canonical (+X = toward table) space
  // Far arm (left arm) & Near arm (right arm)
  let rTargetX = shoulderCenterX + 76;
  let rTargetY = shoulderCenterY + 114;
  let rAng = -0.35;
  let rGrip = 0.25;
  let rSpread = 0.8;
  let rProp: 'none' | 'cup' | 'singara' | 'single_card' = 'none';

  let lTargetX = shoulderCenterX + 94;
  let lTargetY = shoulderCenterY + 106;
  let lAng = -0.3;
  let lGrip = 0.25;
  let lSpread = 0.8;

  let showFanInHands = false;
  let showDeckInFar = false;
  let showShufflingCards = false;
  let showDealingFlyCard: { x: number; y: number; rot: number } | null = null;
  let showTablePile = false;

  if (state === 'card_dealing') {
    showDeckInFar = true;
    lTargetX = shoulderCenterX + 86;
    lTargetY = shoulderCenterY + 102;
    lAng = -0.3;
    lGrip = 0.88;

    const dealCycle = (stTime * 2.4) % 1;
    const reachOut = Math.sin(dealCycle * Math.PI);
    rTargetX = shoulderCenterX + 74 + reachOut * 78;
    rTargetY = shoulderCenterY + 98 + reachOut * 34;
    rAng = -0.25 + reachOut * 0.45;
    rGrip = reachOut < 0.55 ? 0.9 : 0.2;
    if (reachOut > 0.32 && reachOut < 0.92) {
      showDealingFlyCard = {
        x: rTargetX + reachOut * 34,
        y: rTargetY + reachOut * 16,
        rot: stTime * 4.5,
      };
    }
  } else if (state === 'card_shuffling') {
    showShufflingCards = true;
    const bob = Math.sin(stTime * 14) * 14 * amp;
    lTargetX = shoulderCenterX + 96;
    lTargetY = shoulderCenterY + 108 + bob;
    lAng = -0.45;
    lGrip = 0.9;

    rTargetX = shoulderCenterX + 82;
    rTargetY = shoulderCenterY + 108 - bob;
    rAng = -0.35;
    rGrip = 0.9;
  } else if (state === 'card_cutting') {
    const p = THREE.MathUtils.clamp(stTime / 0.95, 0, 1);
    const lift = Math.sin(p * Math.PI);
    showTablePile = true;
    lTargetX = shoulderCenterX + 36;
    lTargetY = shoulderCenterY + 152;
    rTargetX = shoulderCenterX + 126 + (p > 0.5 ? 24 * Math.sin((p - 0.5) * Math.PI * 2) : 0);
    rTargetY = shoulderCenterY + 148 - lift * 36;
    rAng = -0.15;
    rGrip = lift > 0.2 ? 0.92 : 0.25;
    if (lift > 0.25) rProp = 'single_card';
  } else if (state === 'card_pickup') {
    showFanInHands = hasCards;
    const p = THREE.MathUtils.clamp(stTime / 0.45, 0, 1);
    lTargetX = shoulderCenterX + 94;
    lTargetY = shoulderCenterY + 98;
    lAng = -0.32;
    lGrip = 0.85;

    rTargetX = THREE.MathUtils.lerp(shoulderCenterX + 84, shoulderCenterX + 104, p);
    rTargetY = THREE.MathUtils.lerp(shoulderCenterY + 100, shoulderCenterY + 74, p);
    rAng = THREE.MathUtils.lerp(-0.28, -0.05, p);
    rGrip = 0.92;
    if (p > 0.3) rProp = 'single_card';
  } else if (state === 'card_placement') {
    showFanInHands = hasCards;
    const p = THREE.MathUtils.clamp(stTime / 0.62, 0, 1);
    const reach = Math.sin(Math.min(1, p * 1.25) * Math.PI * 0.65);
    lTargetX = shoulderCenterX + 94;
    lTargetY = shoulderCenterY + 98;
    lAng = -0.32;
    lGrip = 0.85;

    rTargetX = THREE.MathUtils.lerp(shoulderCenterX + 94, shoulderCenterX + 148, reach);
    rTargetY = THREE.MathUtils.lerp(shoulderCenterY + 78, shoulderCenterY + 144, reach);
    rAng = THREE.MathUtils.lerp(-0.08, 0.22, reach);
    rGrip = p < 0.72 ? 0.92 : 0.15;
    if (p < 0.68) rProp = 'single_card';
  } else if (state === 'card_collecting') {
    showFanInHands = hasCards;
    const p = THREE.MathUtils.clamp(stTime / 0.9, 0, 1);
    const reach = Math.sin(p * Math.PI);
    lTargetX = shoulderCenterX + 90;
    lTargetY = shoulderCenterY + 102;
    lAng = -0.32;
    lGrip = 0.85;

    rTargetX = shoulderCenterX + 96 + reach * 48;
    rTargetY = shoulderCenterY + 114 + reach * 34;
    rAng = 0.15;
    rGrip = p > 0.4 ? 0.86 : 0.2;
    if (p > 0.45) rProp = 'single_card';
  } else if (isTea) {
    showFanInHands = hasCards;
    lTargetX = shoulderCenterX + 88;
    lTargetY = shoulderCenterY + 104;
    lAng = -0.34;
    lGrip = 0.86;

    const sipLift = Math.sin(THREE.MathUtils.clamp(stTime / 2.1, 0, 1) * Math.PI);
    rTargetX = THREE.MathUtils.lerp(shoulderCenterX + 76, shoulderCenterX + 42, sipLift);
    rTargetY = THREE.MathUtils.lerp(shoulderCenterY + 126, shoulderCenterY - 40, sipLift);
    rAng = THREE.MathUtils.lerp(-0.1, 0.25, sipLift);
    rGrip = 0.92;
    rProp = 'cup';
  } else if (isSnack) {
    showFanInHands = hasCards;
    lTargetX = shoulderCenterX + 88;
    lTargetY = shoulderCenterY + 104;
    lAng = -0.34;
    lGrip = 0.86;

    const eatLift = Math.sin(THREE.MathUtils.clamp(stTime / 1.9, 0, 1) * Math.PI);
    rTargetX = THREE.MathUtils.lerp(shoulderCenterX + 74, shoulderCenterX + 40, eatLift);
    rTargetY = THREE.MathUtils.lerp(shoulderCenterY + 126, shoulderCenterY - 44, eatLift);
    rAng = THREE.MathUtils.lerp(-0.1, 0.28, eatLift);
    rGrip = 0.9;
    rProp = 'singara';
  } else if (isThinking) {
    showFanInHands = hasCards;
    lTargetX = shoulderCenterX + 88;
    lTargetY = shoulderCenterY + 102;
    lAng = -0.35;
    lGrip = 0.86;

    rTargetX = shoulderCenterX + 36;
    rTargetY = shoulderCenterY - 38;
    rAng = 0.28;
    rGrip = 0.65;
  } else if (isCrying) {
    showFanInHands = hasCards;
    lTargetX = shoulderCenterX + 84;
    lTargetY = shoulderCenterY + 108;
    lAng = -0.35;
    lGrip = 0.82;

    rTargetX = shoulderCenterX + 34;
    rTargetY = shoulderCenterY - 58 + Math.sin(t * 7) * 5;
    rAng = 0.15;
    rGrip = 0.45;
  } else if (isAngry) {
    showFanInHands = hasCards;
    lTargetX = shoulderCenterX + 88;
    lTargetY = shoulderCenterY + 104;
    lAng = -0.35;
    lGrip = 0.86;

    rTargetX = shoulderCenterX + 94;
    rTargetY = shoulderCenterY + 62 + Math.sin(t * 14) * 14 * amp;
    rAng = -0.22;
    rGrip = 0.95;
  } else if (isLaughing) {
    showFanInHands = hasCards;
    lTargetX = shoulderCenterX + 84;
    lTargetY = shoulderCenterY + 100 + laughBounce * 0.5;
    lAng = -0.34;
    lGrip = 0.86;

    rTargetX = shoulderCenterX + 72 + Math.sin(t * 10) * 10 * amp;
    rTargetY = shoulderCenterY + 72 + Math.sin(t * 14) * 10 * amp;
    rAng = -0.45 + Math.sin(t * 12) * 0.22;
    rGrip = 0.22;
    rSpread = 1.25;
  } else if (isSpeaking) {
    showFanInHands = hasCards;
    lTargetX = shoulderCenterX + 90;
    lTargetY = shoulderCenterY + 100;
    lAng = -0.34;
    lGrip = 0.86;

    // Animated Bengali storytelling hand gesture toward table/friends
    rTargetX = shoulderCenterX + 92 + Math.sin(t * 4.2) * 20 * amp;
    rTargetY = shoulderCenterY + 72 + Math.cos(t * 5.6) * 15 * amp;
    rAng = -0.35 + Math.sin(t * 5.2) * 0.34 * amp;
    rGrip = 0.14;
    rSpread = 1.3;
  } else if (hasCards) {
    showFanInHands = true;
    const sway = Math.sin(t * 1.55) * 3 * amp;
    lTargetX = shoulderCenterX + 96;
    lTargetY = shoulderCenterY + 98 + sway;
    lAng = -0.34;
    lGrip = 0.86;

    rTargetX = shoulderCenterX + 86;
    rTargetY = shoulderCenterY + 102 + sway;
    rAng = -0.28;
    rGrip = 0.86;
  } else {
    // Relaxed seated hands resting near knees/chair armrest
    lTargetX = shoulderCenterX + 68;
    lTargetY = shoulderCenterY + 156;
    lAng = 0.08;
    lGrip = 0.22;

    rTargetX = shoulderCenterX + 52;
    rTargetY = shoulderCenterY + 162;
    rAng = 0.14;
    rGrip = 0.2;
  }

  // Smoothly damp arm & hand joints so movements flow naturally
  smooth.rHandX = THREE.MathUtils.damp(smooth.rHandX, rTargetX, dampRate, delta);
  smooth.rHandY = THREE.MathUtils.damp(smooth.rHandY, rTargetY, dampRate, delta);
  smooth.rHandAng = THREE.MathUtils.damp(smooth.rHandAng, rAng, dampRate, delta);
  smooth.rGrip = THREE.MathUtils.damp(smooth.rGrip, rGrip, dampRate, delta);
  smooth.rSpread = THREE.MathUtils.damp(smooth.rSpread, rSpread, dampRate, delta);

  smooth.lHandX = THREE.MathUtils.damp(smooth.lHandX, lTargetX, dampRate, delta);
  smooth.lHandY = THREE.MathUtils.damp(smooth.lHandY, lTargetY, dampRate, delta);
  smooth.lHandAng = THREE.MathUtils.damp(smooth.lHandAng, lAng, dampRate, delta);
  smooth.lGrip = THREE.MathUtils.damp(smooth.lGrip, lGrip, dampRate, delta);
  smooth.lSpread = THREE.MathUtils.damp(smooth.lSpread, lSpread, dampRate, delta);

  // Transform canvas so Seat 1 faces LEFT (-X -> table) and Seat 3 faces RIGHT (+X -> table)
  const tableDir: 1 | -1 = st.seat === 1 ? -1 : 1;
  ctx.save();
  ctx.translate(W / 2, 0);
  ctx.scale(tableDir, 1);

  // 1. Subtle Floor Ground Shadow under Feet (on mat y=664)
  ctx.save();
  ctx.fillStyle = 'rgba(10, 14, 11, 0.34)';
  ctx.beginPath();
  ctx.ellipse(98, 663, 46, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Helper to draw seated leg (thigh on cushion + knee + shin down to ankle + shoe on floor)
  const legColor =
    custom.clothing === 'lungi_kurta'
      ? '#2d4e43'
      : custom.clothing === 'saree' || custom.clothing === 'salwar_kameez'
        ? clothShadow
        : custom.clothing === 'tshirt'
          ? '#324254'
          : '#dfd8c8';

  const drawSideLeg = (isFar: boolean) => {
    const ox = isFar ? 14 : 0;
    const oy = isFar ? -10 : 0;
    const lift = isFar ? 0 : -smooth.footLift;
    const col = isFar ? shadeHex(legColor, -0.22) : legColor;
    const thighW = Math.round(36 * buildScale);
    const calfW = Math.round(28 * buildScale);

    const kX = hipX + 104 + ox;
    const kY = hipY - 4 + oy;
    const ankleX = hipX + 112 + ox;
    const ankleY = 640 + oy * 0.5 + lift;

    ctx.save();
    // Thigh
    ctx.beginPath();
    ctx.moveTo(hipX - 18 + ox, hipY - thighW * 0.42 + oy);
    ctx.lineTo(kX, kY - thighW * 0.45);
    ctx.quadraticCurveTo(kX + 16, kY, kX + 10, kY + thighW * 0.46);
    ctx.lineTo(hipX - 18 + ox, hipY + thighW * 0.48 + oy);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = outline;
    ctx.stroke();

    // Calf / Shin down to ankle
    ctx.beginPath();
    ctx.moveTo(kX - calfW * 0.44, kY + 4);
    ctx.lineTo(kX + calfW * 0.52, kY + 4);
    ctx.lineTo(ankleX + calfW * 0.34, ankleY);
    ctx.lineTo(ankleX - calfW * 0.42, ankleY);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
    ctx.stroke();

    // Lungi / Saree hem pattern on leg
    if (custom.clothing === 'lungi_kurta') {
      ctx.strokeStyle = 'rgba(235, 220, 175, 0.34)';
      ctx.lineWidth = 2.5;
      for (let ly = kY + 26; ly < ankleY - 10; ly += 22) {
        ctx.beginPath();
        ctx.moveTo(ankleX - 12, ly);
        ctx.lineTo(ankleX + 13, ly);
        ctx.stroke();
      }
    } else if (custom.clothing === 'saree') {
      ctx.fillStyle = '#e0b852';
      ctx.fillRect(ankleX - calfW * 0.4, ankleY - 12, calfW * 0.72, 7);
    }

    // Bare ankle skin strip above shoe
    drawRoundedRect(ctx, ankleX - 7, ankleY - 2, 15, 14, 5);
    ctx.fillStyle = isFar ? shadeHex(skin, -0.18) : skin;
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = outline;
    ctx.stroke();

    // Shoe / Sandal resting on floor
    drawShoe2D(ctx, ankleX + 8, ankleY + 13, 1, isFemale, isTraditional, isFar ? -0.18 : 0);
    ctx.restore();
  };

  // 2. Far Leg (behind torso/near leg)
  drawSideLeg(true);

  // 3. Far Arm (left arm in 3/4 view, drawn behind torso)
  const sleeveLen: 'long' | 'short' = custom.clothing === 'tshirt' ? 'short' : 'long';
  const farSx = shoulderCenterX + 18;
  const farSy = shoulderCenterY + 24;
  const lSolve = solve2BoneElbow(farSx, farSy, smooth.lHandX, smooth.lHandY, 82, 78, 1);
  const farPose: LimbPose2D = {
    shoulderX: farSx,
    shoulderY: farSy,
    elbowX: lSolve.ex,
    elbowY: lSolve.ey,
    handX: lSolve.clampedHx,
    handY: lSolve.clampedHy,
    handAngle: smooth.lHandAng,
    grip: smooth.lGrip,
    fingerSpread: smooth.lSpread,
    palmScale: 0.94,
  };
  drawArm2D(ctx, farPose, custom, sleeveLen, -0.14);

  // 4. Back Hair layer (behind head & neck)
  const headX = shoulderCenterX + 8 + smooth.bodyLean * 0.35;
  const headY =
    shoulderCenterY -
    86 +
    breath * 0.9 +
    laughBounce * 1.15 +
    (state === 'looking_at_cards' ? 7 : isLaughing ? -5 : isCrying ? 8 : 0);

  if (custom.hairStyle === 'long_braid') {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(headX - 38, headY + 58, 14, 58, 0.25, 0, Math.PI * 2);
    ctx.fillStyle = hair;
    ctx.fill();
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = outline;
    ctx.stroke();
    ctx.restore();
  } else if (custom.hairStyle === 'bun_classic') {
    ctx.save();
    ctx.beginPath();
    ctx.arc(headX - 42, headY - 10, 20, 0, Math.PI * 2);
    ctx.fillStyle = hair;
    ctx.fill();
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = outline;
    ctx.stroke();
    ctx.restore();
  }

  // 5. Seated Torso & Hips (3/4 profile seated on cushion)
  const torsoBackW = Math.round((isFemale ? 38 : 44) * buildScale);
  const torsoFrontW = Math.round((isFemale ? 42 : 48) * buildScale);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(shoulderCenterX - torsoBackW, shoulderCenterY + 12);
  ctx.quadraticCurveTo(shoulderCenterX + 4, shoulderCenterY - 12, shoulderCenterX + torsoFrontW, shoulderCenterY + 14);
  ctx.lineTo(hipX + torsoFrontW + 10, hipY + 18);
  ctx.quadraticCurveTo(hipX + 4, hipY + 34, hipX - torsoBackW - 4, hipY + 16);
  ctx.closePath();
  ctx.fillStyle = cloth;
  ctx.fill();

  // Cel shading on backrest side
  ctx.beginPath();
  ctx.moveTo(shoulderCenterX - torsoBackW, shoulderCenterY + 12);
  ctx.lineTo(shoulderCenterX - 6, shoulderCenterY + 4);
  ctx.lineTo(hipX - 4, hipY + 24);
  ctx.lineTo(hipX - torsoBackW - 4, hipY + 16);
  ctx.closePath();
  ctx.fillStyle = clothShadow;
  ctx.fill();

  // Outfit collar / saree / placket in 3/4 view
  if (custom.clothing === 'panjabi' || custom.clothing === 'lungi_kurta') {
    drawRoundedRect(ctx, shoulderCenterX + 8, shoulderCenterY + 8, 16, 86, 4);
    ctx.fillStyle = clothHighlight;
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = outline;
    ctx.stroke();
    for (let b = 0; b < 4; b++) {
      ctx.beginPath();
      ctx.arc(shoulderCenterX + 16, shoulderCenterY + 22 + b * 18, 2.8, 0, Math.PI * 2);
      ctx.fillStyle = '#d8b04c';
      ctx.fill();
    }
  } else if (custom.clothing === 'saree') {
    ctx.beginPath();
    ctx.moveTo(shoulderCenterX - 18, shoulderCenterY + 8);
    ctx.lineTo(shoulderCenterX + 16, shoulderCenterY + 4);
    ctx.lineTo(hipX + 38, hipY + 14);
    ctx.lineTo(hipX - 12, hipY + 18);
    ctx.closePath();
    ctx.fillStyle = clothHighlight;
    ctx.fill();
    ctx.lineWidth = 4.2;
    ctx.strokeStyle = '#e0b852';
    ctx.stroke();
  } else if (custom.clothing === 'salwar_kameez') {
    ctx.beginPath();
    ctx.moveTo(shoulderCenterX - 24, shoulderCenterY + 14);
    ctx.quadraticCurveTo(shoulderCenterX + 26, shoulderCenterY + 90, shoulderCenterX + 38, shoulderCenterY + 18);
    ctx.lineTo(shoulderCenterX + 24, shoulderCenterY + 42);
    ctx.quadraticCurveTo(shoulderCenterX + 16, shoulderCenterY + 108, shoulderCenterX - 12, shoulderCenterY + 38);
    ctx.closePath();
    ctx.fillStyle = '#e8c56e';
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = outline;
    ctx.stroke();
  }

  // Torso outline
  ctx.beginPath();
  ctx.moveTo(shoulderCenterX - torsoBackW, shoulderCenterY + 12);
  ctx.quadraticCurveTo(shoulderCenterX + 4, shoulderCenterY - 12, shoulderCenterX + torsoFrontW, shoulderCenterY + 14);
  ctx.lineTo(hipX + torsoFrontW + 10, hipY + 18);
  ctx.quadraticCurveTo(hipX + 4, hipY + 34, hipX - torsoBackW - 4, hipY + 16);
  ctx.closePath();
  ctx.lineWidth = 3;
  ctx.strokeStyle = outline;
  ctx.stroke();
  ctx.restore();

  // 6. Near Leg (foreground thigh, knee, calf & shoe clearly visible!)
  drawSideLeg(false);

  // 7. Neck
  ctx.save();
  drawRoundedRect(ctx, headX - 18, headY + 28, 36, 56, 12);
  ctx.fillStyle = skin;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(headX, headY + 46, 16, 10, 0, 0, Math.PI);
  ctx.fillStyle = skinShadow;
  ctx.fill();
  drawRoundedRect(ctx, headX - 18, headY + 28, 36, 56, 12);
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = outline;
  ctx.stroke();
  ctx.restore();

  // 8. 3/4 Profile Head & Face looking directly toward the table (+X)
  ctx.save();
  ctx.translate(headX, headY);
  ctx.rotate(smooth.headTilt + smooth.headNod);

  const faceW = isFemale ? 42 : 45;
  const faceH = isFemale ? 52 : 54;

  // Head silhouette (slightly forward-facing 3/4 oval)
  ctx.beginPath();
  ctx.ellipse(4, 0, faceW, faceH, 0, 0, Math.PI * 2);
  ctx.fillStyle = skin;
  ctx.fill();

  // Cheek warmth
  ctx.fillStyle = isAngry ? 'rgba(210, 60, 50, 0.25)' : 'rgba(218, 115, 96, 0.17)';
  ctx.beginPath();
  ctx.ellipse(14, 12, 11, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(4, 0, faceW, faceH, 0, 0, Math.PI * 2);
  ctx.lineWidth = 3;
  ctx.strokeStyle = outline;
  ctx.stroke();

  // Ear on near-back side
  ctx.beginPath();
  ctx.ellipse(-28, 6, 9, 13, 0, 0, Math.PI * 2);
  ctx.fillStyle = skin;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = outline;
  ctx.stroke();
  if (isFemale) {
    ctx.beginPath();
    ctx.arc(-28, 19, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = '#e8c56e';
    ctx.fill();
  }

  // Facial hair (3/4 profile jaw)
  if (!isFemale && custom.facialHair !== 'none') {
    ctx.fillStyle = hair;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    if (custom.facialHair === 'full_beard') {
      ctx.beginPath();
      ctx.moveTo(-22, 10);
      ctx.quadraticCurveTo(0, faceH + 10, 44, 18);
      ctx.quadraticCurveTo(46, 40, 14, faceH + 8);
      ctx.quadraticCurveTo(-18, faceH + 4, -22, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (custom.facialHair === 'stubble') {
      ctx.fillStyle = 'rgba(28, 22, 20, 0.28)';
      ctx.beginPath();
      ctx.ellipse(18, 32, 22, 16, -0.1, 0, Math.PI);
      ctx.fill();
    } else if (custom.facialHair === 'goatee') {
      ctx.beginPath();
      ctx.ellipse(26, 38, 12, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // 3/4 Profile Eyes (far eye slightly smaller, near eye clear)
  const blink = st.blinkProgress > 0 ? Math.sin(st.blinkProgress * Math.PI) : 0;
  const gx = 2.4 + st.gazeX * 2.5;
  const gy = state === 'looking_at_cards' ? 2.5 : st.gazeY * 2.2;
  const eyeSpecs = [
    { ex: 34, ey: -5, sc: 0.78, side: 1 },
    { ex: 10, ey: -4, sc: 1.0, side: -1 },
  ];
  eyeSpecs.forEach(({ ex, ey, sc, side }) => {
    ctx.save();
    ctx.translate(ex, ey);
    ctx.scale(sc, 1);
    if (isLaughing) {
      ctx.beginPath();
      ctx.arc(0, 3, 8, Math.PI * 1.15, Math.PI * 1.85);
      ctx.lineWidth = 3.1;
      ctx.strokeStyle = outline;
      ctx.stroke();
    } else if (blink > 0.65) {
      ctx.beginPath();
      ctx.moveTo(-7.5, 0);
      ctx.quadraticCurveTo(0, 4, 7.5, 0);
      ctx.lineWidth = 2.8;
      ctx.strokeStyle = outline;
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.ellipse(0, 0, 8, 6.8 * (1 - blink * 0.7), 0, 0, Math.PI * 2);
      ctx.fillStyle = '#fcfaf4';
      ctx.fill();
      ctx.lineWidth = 2.1;
      ctx.strokeStyle = outline;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(gx, gy, 3.8, 0, Math.PI * 2);
      ctx.fillStyle = '#1b1411';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(gx - 1.2, gy - 1.4, 1.4, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }

    // Eyebrow
    const browY = -12 + (isAngry ? 3 : isSmiling ? -2 : 0);
    const browTilt = isAngry ? side * -0.3 : isCrying ? side * 0.25 : 0;
    ctx.save();
    ctx.translate(0, browY);
    ctx.rotate(browTilt);
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.quadraticCurveTo(0, -3, 8, 0);
    ctx.lineWidth = 3.3;
    ctx.lineCap = 'round';
    ctx.strokeStyle = hair;
    ctx.stroke();
    ctx.restore();
    ctx.restore();
  });

  // Bindi
  if (isFemale && custom.clothing === 'saree') {
    ctx.beginPath();
    ctx.arc(24, -17, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#a81c28';
    ctx.fill();
  }

  // 3/4 Nose facing toward table (+X)
  ctx.beginPath();
  ctx.moveTo(26, -1);
  ctx.quadraticCurveTo(36, 9, 25, 14);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.strokeStyle = skinShadow;
  ctx.stroke();

  // Moustache
  if (!isFemale && (custom.facialHair === 'moustache' || custom.facialHair === 'full_beard')) {
    ctx.beginPath();
    ctx.moveTo(25, 18);
    ctx.quadraticCurveTo(14, 17, 7, 23);
    ctx.quadraticCurveTo(17, 23, 25, 21);
    ctx.quadraticCurveTo(32, 23, 39, 22);
    ctx.quadraticCurveTo(33, 17, 25, 18);
    ctx.fillStyle = hair;
    ctx.fill();
  }

  // Tears
  if (isCrying) {
    const dropOffset = (t * 28) % 18;
    [12, 33].forEach((tx) => {
      ctx.beginPath();
      ctx.arc(tx, 6 + dropOffset, 3.1, 0, Math.PI * 2);
      ctx.fillStyle = '#7cd2ff';
      ctx.fill();
    });
  }

  // Mouth (3/4 profile toward +X)
  const my = 27;
  const mx = 23;
  if (isLaughing) {
    const laughOpen = 10 + Math.abs(Math.sin(t * 16)) * 5 * amp;
    ctx.beginPath();
    ctx.moveTo(mx - 14, my - 2);
    ctx.lineTo(mx + 14, my - 2);
    ctx.quadraticCurveTo(mx + 12, my + laughOpen, mx, my + laughOpen);
    ctx.quadraticCurveTo(mx - 12, my + laughOpen, mx - 14, my - 2);
    ctx.closePath();
    ctx.fillStyle = '#7e2027';
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = outline;
    ctx.stroke();
    ctx.fillStyle = '#faf6ef';
    ctx.fillRect(mx - 9, my - 1, 18, 4);
  } else if (isSpeaking) {
    const syllable = Math.max(0.16, Math.abs(Math.sin(t * 13.5)) * 0.65 + rig.voiceLevel * 0.55);
    const mw = 8.5 + Math.sin(t * 8) * 2.5;
    const mh = 3.2 + syllable * 8;
    ctx.beginPath();
    ctx.ellipse(mx, my + 2, mw, mh, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#7a2228';
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = outline;
    ctx.stroke();
  } else if (isTea) {
    ctx.beginPath();
    ctx.ellipse(mx, my + 2, 5, 3.8, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#8b3a3a';
    ctx.fill();
  } else if (isAngry) {
    ctx.beginPath();
    ctx.moveTo(mx - 10, my + 5);
    ctx.quadraticCurveTo(mx, my - 2, mx + 10, my + 5);
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = outline;
    ctx.stroke();
  } else if (isSmiling) {
    ctx.beginPath();
    ctx.moveTo(mx - 11, my - 1);
    ctx.quadraticCurveTo(mx, my + 9, mx + 12, my - 1);
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = outline;
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(mx - 8, my + 1);
    ctx.quadraticCurveTo(mx + 2, my + 4, mx + 10, my + 1);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = outline;
    ctx.stroke();
  }

  // Hair cap on 3/4 profile
  ctx.fillStyle = hair;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  if (custom.hairStyle === 'curly') {
    ctx.arc(-22, -32, 16, 0, Math.PI * 2);
    ctx.arc(-4, -44, 18, 0, Math.PI * 2);
    ctx.arc(16, -42, 17, 0, Math.PI * 2);
    ctx.arc(32, -30, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (custom.hairStyle === 'buzz') {
    ctx.ellipse(2, -32, faceW - 1, 22, -0.08, Math.PI * 0.92, Math.PI * 2.02);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.moveTo(-faceW + 4, 8);
    ctx.quadraticCurveTo(-faceW - 2, -52, 6, -56);
    ctx.quadraticCurveTo(faceW + 6, -52, faceW + 2, -14);
    ctx.quadraticCurveTo(18, -32, -4, -22);
    ctx.quadraticCurveTo(-24, -14, -22, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  if (isLaughing) {
    ctx.fillStyle = '#f5cd5e';
    [
      [-34, -22],
      [54, -22],
    ].forEach(([sx, sy]) => {
      ctx.beginPath();
      ctx.arc(sx, sy + Math.sin(t * 10) * 3, 4, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  ctx.restore(); // end head

  // 9. Far hand behind fan, card fan held inside hands, and near arm/thumb in front
  const nearSx = shoulderCenterX - 6;
  const nearSy = shoulderCenterY + 28;
  const bothHoldingFan =
    showFanInHands &&
    rProp === 'none' &&
    !isSpeaking &&
    !isLaughing &&
    !isThinking &&
    !isCrying &&
    !isAngry;

  if (bothHoldingFan) {
    // Move near hand cleanly to outer-lower side of the card fan so both hands cradle it
    smooth.rHandX = THREE.MathUtils.damp(smooth.rHandX, farPose.handX - 18, dampRate, delta);
    smooth.rHandY = THREE.MathUtils.damp(smooth.rHandY, farPose.handY + 6, dampRate, delta);
  }

  const rSolve = solve2BoneElbow(nearSx, nearSy, smooth.rHandX, smooth.rHandY, 84, 80, 1);
  const nearPose: LimbPose2D = {
    shoulderX: nearSx,
    shoulderY: nearSy,
    elbowX: rSolve.ex,
    elbowY: rSolve.ey,
    handX: rSolve.clampedHx,
    handY: rSolve.clampedHy,
    handAngle: smooth.rHandAng,
    grip: smooth.rGrip,
    fingerSpread: smooth.rSpread,
    palmScale: 1.0,
  };

  if (showFanInHands) {
    drawHandBehindCards2D(ctx, -1, farPose, skin, -0.14);
    if (bothHoldingFan) {
      drawArm2D(ctx, nearPose, custom, sleeveLen, 0);
      drawHandBehindCards2D(ctx, 1, nearPose, skin, 0);
    }

    const visibleCards = Math.min(8, Math.max(1, st.handCount || 6));
    const fanCx = farPose.handX + 6;
    const fanCy = farPose.handY - 12;
    for (let i = 0; i < visibleCards; i++) {
      const spread = visibleCards > 1 ? i - (visibleCards - 1) / 2 : 0;
      const ang = -0.3 + spread * 0.125;
      const fx = fanCx + Math.sin(ang) * 20;
      const fy = fanCy - Math.cos(ang) * 14 + spread * 1.4;
      drawCard2D(ctx, fx, fy, 26, 38, ang);
    }

    drawThumbFront2D(ctx, -1, farPose, skin, -0.14);
    if (bothHoldingFan) {
      drawThumbFront2D(ctx, -1, nearPose, skin, 0);
    } else {
      drawArm2D(ctx, nearPose, custom, sleeveLen, 0);
      drawHand2D(ctx, -1, nearPose, skin, rProp, 0);
    }
  } else {
    if (showDeckInFar) {
      for (let d = 0; d < 5; d++) {
        drawCard2D(ctx, farPose.handX + 4 - d * 1.5, farPose.handY - 12 - d * 2, 28, 40, -0.2);
      }
    } else if (showShufflingCards) {
      for (let s = 0; s < 4; s++) {
        const arcX = shoulderCenterX + 94 + Math.sin(stTime * 16 + s * 1.4) * 20;
        const arcY = shoulderCenterY + 86 - Math.abs(Math.cos(stTime * 16 + s * 1.4)) * 20;
        drawCard2D(ctx, arcX, arcY, 26, 36, Math.sin(stTime * 10 + s) * 0.35);
      }
    } else if (showTablePile) {
      for (let k = 0; k < 4; k++) {
        drawCard2D(ctx, shoulderCenterX + 126, shoulderCenterY + 150 - k * 3, 28, 40, 0.04 * k);
      }
    }

    if (showDealingFlyCard) {
      drawCard2D(ctx, showDealingFlyCard.x, showDealingFlyCard.y, 24, 34, showDealingFlyCard.rot);
    }

    drawHand2D(ctx, -1, farPose, skin, 'none', -0.14);
    drawArm2D(ctx, nearPose, custom, sleeveLen, 0);
    drawHand2D(ctx, -1, nearPose, skin, rProp, 0);
  }

  ctx.restore(); // end tableDir mirror

  // Update 3D card grip socket in local coordinates of rig.root
  const localGripX = tableDir * (nearPose.handX / W) * 1.38;
  const localGripY = 1.61 - (nearPose.handY / H) * 1.61;
  rig.rightCardGripSocket.position.set(localGripX, localGripY, 0.16);
}

/**
 * Front / 3-Quarter Seated Renderer for Seat 2 (sitting across the table facing south toward table)
 */
function renderFrontSeatedCharacterFrame(
  st: Character2DInternalState,
  rig: SeatedCharacterRig,
  elapsed: number,
  delta: number,
  animLevel: AnimationLevel,
  activeTurnSeat: SeatIndex,
): void {
  const { ctx, canvas, custom, smooth } = st;
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  const t = elapsed + rig.phaseOffset;
  const stTime = st.stateTime;
  const amp = animLevel === 'off' ? 0 : animLevel === 'reduced' ? 0.45 : 1.0;

  const state = st.currentState;
  const reaction = rig.reaction;
  const isSpeaking = rig.speaking || state === 'talking';
  const isLaughing = state === 'laughing' || reaction === 'happy';
  const isSmiling = state === 'smiling' || reaction === 'smile' || isLaughing;
  const isAngry = state === 'angry' || reaction === 'angry';
  const isCrying = state === 'crying' || reaction === 'crying';
  const isThinking = state === 'thinking' || reaction === 'thinking';
  const isTea = state === 'drinking_tea' || reaction === 'sip_tea';
  const isSnack = state === 'eating_snacks' || reaction === 'eat_snack';

  const outline = '#241712';
  const skin = custom.skinTone || '#b8825c';
  const skinShadow = shadeHex(skin, -0.18);
  const cloth = custom.clothingColor || '#e8e0cf';
  const clothShadow = shadeHex(cloth, -0.18);
  const clothHighlight = shadeHex(cloth, 0.14);
  const hair = custom.hairColor || '#1d1917';
  const isFemale = custom.gender === 'female';
  const buildScale = custom.bodyBuild === 'broad' ? 1.12 : custom.bodyBuild === 'slim' ? 0.89 : 1.0;
  const hasCards = st.holdingCards || st.handCount > 0;
  const isTraditional =
    custom.clothing === 'panjabi' ||
    custom.clothing === 'lungi_kurta' ||
    custom.clothing === 'saree' ||
    custom.clothing === 'salwar_kameez';

  const dampRate = animLevel === 'off' ? 60 : 11;
  const breath = Math.sin(t * 2.1) * 3.2 * amp;
  const targetLaugh = isLaughing ? 1 : 0;
  const targetLean =
    state === 'card_pickup' ||
    state === 'card_placement' ||
    state === 'card_cutting' ||
    state === 'card_collecting' ||
    state === 'card_dealing'
      ? 7 * amp
      : 0;
  const targetHeadNod =
    state === 'looking_at_cards' ? 7 : isLaughing ? -5 : isCrying ? 9 : 0;
  const targetHeadTilt = isLaughing
    ? Math.sin(t * 11) * 0.06 * amp
    : isThinking
      ? -0.09
      : isSpeaking
        ? Math.sin(t * 3.4) * 0.05 * amp
        : state === 'listening'
          ? Math.sin(t * 2.6) * 0.04 * amp
          : 0;
  const targetGlance =
    activeTurnSeat === 1 ? -4 : activeTurnSeat === 3 ? 4 : 0;
  const targetFootLift =
    (isLaughing ? Math.abs(Math.sin(t * 10)) * 7 : Math.max(0, Math.sin(t * 3.2)) * 3) * amp;

  smooth.laughAmount = THREE.MathUtils.damp(smooth.laughAmount, targetLaugh, 10, delta);
  smooth.bodyLean = THREE.MathUtils.damp(smooth.bodyLean, targetLean, 9, delta);
  smooth.headNod = THREE.MathUtils.damp(smooth.headNod, targetHeadNod, 10, delta);
  smooth.headTilt = THREE.MathUtils.damp(smooth.headTilt, targetHeadTilt, 10, delta);
  smooth.headGlance = THREE.MathUtils.damp(smooth.headGlance, targetGlance, 7, delta);
  smooth.footLift = THREE.MathUtils.damp(smooth.footLift, targetFootLift, 12, delta);

  const laughBounce = smooth.laughAmount * Math.abs(Math.sin(t * 14)) * -8.5 * amp;
  const talkSway = isSpeaking ? Math.sin(t * 5.0) * 3.0 * amp : 0;

  const cx = W / 2 + talkSway;
  const bodyTopY = 238 + breath + laughBounce + smooth.bodyLean * 0.5;
  const shoulderW = Math.round((isFemale ? 84 : 98) * buildScale);
  const waistW = Math.round((isFemale ? 72 : 84) * buildScale);

  // Floor shadow under feet
  ctx.save();
  ctx.fillStyle = 'rgba(10, 14, 11, 0.34)';
  ctx.beginPath();
  ctx.ellipse(cx, 663, 72, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Visible Seated Legs & Shoes resting cleanly on mat (y = 468..662)
  const legColor =
    custom.clothing === 'lungi_kurta'
      ? '#2d4e43'
      : custom.clothing === 'saree' || custom.clothing === 'salwar_kameez'
        ? clothShadow
        : custom.clothing === 'tshirt'
          ? '#324254'
          : '#dfd8c8';

  const hipY = bodyTopY + 216;
  const kneeY = 486;
  const ankleY = 638;

  if (custom.clothing === 'lungi_kurta' || custom.clothing === 'saree') {
    // Flowing wrapped lower garment down to ankles
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - waistW - 10, hipY - 12);
    ctx.lineTo(cx + waistW + 10, hipY - 12);
    ctx.lineTo(cx + 68, ankleY + 6);
    ctx.lineTo(cx - 68, ankleY + 6);
    ctx.closePath();
    ctx.fillStyle = legColor;
    ctx.fill();
    if (custom.clothing === 'lungi_kurta') {
      ctx.strokeStyle = 'rgba(235, 220, 175, 0.35)';
      ctx.lineWidth = 3;
      for (let lx = cx - 64; lx <= cx + 64; lx += 22) {
        ctx.beginPath();
        ctx.moveTo(lx, hipY + 4);
        ctx.lineTo(lx * 0.96 + cx * 0.04, ankleY + 2);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = '#e0b852';
      ctx.fillRect(cx - 66, ankleY - 8, 132, 8);
    }
    ctx.lineWidth = 3;
    ctx.strokeStyle = outline;
    ctx.stroke();
    ctx.restore();

    // Two ankles & shoes peeking from beneath hem
    [-1, 1].forEach((side) => {
      const fx = cx + side * 44;
      const lift = side < 0 ? -smooth.footLift : 0;
      drawRoundedRect(ctx, fx - 10, ankleY + lift, 20, 14, 5);
      ctx.fillStyle = skin;
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = outline;
      ctx.stroke();
      drawShoe2D(ctx, fx + side * 4, ankleY + 16 + lift, side === 1 ? 1 : -1, isFemale, isTraditional);
    });
  } else {
    // Two distinct thighs, knees, calves & shoes
    [-1, 1].forEach((side) => {
      const lx = cx + side * 44;
      const lift = side < 0 ? -smooth.footLift : 0;
      const legW = Math.round(36 * buildScale);
      ctx.save();
      drawRoundedRect(ctx, lx - legW * 0.56, hipY - 8, legW * 1.12, kneeY - hipY + 28, 14);
      ctx.fillStyle = shadeHex(legColor, -0.06);
      ctx.fill();
      ctx.lineWidth = 2.8;
      ctx.strokeStyle = outline;
      ctx.stroke();

      drawRoundedRect(ctx, lx - legW * 0.44, kneeY - 4, legW * 0.88, ankleY - kneeY + 8 + lift, 12);
      ctx.fillStyle = legColor;
      ctx.fill();
      ctx.stroke();

      drawRoundedRect(ctx, lx - 9, ankleY + lift, 18, 13, 5);
      ctx.fillStyle = skin;
      ctx.fill();
      ctx.stroke();

      drawShoe2D(ctx, lx + side * 4, ankleY + 16 + lift, side === 1 ? 1 : -1, isFemale, isTraditional);
      ctx.restore();
    });
  }

  // Back hair layer
  const headX = cx + (isThinking ? 6 : talkSway * 0.5) + smooth.headGlance * 0.6;
  const headY = 144 + breath * 1.1 + laughBounce * 1.2 + smooth.headNod;

  if (custom.hairStyle === 'long_braid') {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(headX - 42, headY + 62, 14, 58, 0.12, 0, Math.PI * 2);
    ctx.fillStyle = hair;
    ctx.fill();
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = outline;
    ctx.stroke();
    ctx.restore();
  } else if (custom.hairStyle === 'bun_classic') {
    ctx.save();
    ctx.beginPath();
    ctx.arc(headX, headY - 48, 22, 0, Math.PI * 2);
    ctx.fillStyle = hair;
    ctx.fill();
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = outline;
    ctx.stroke();
    ctx.restore();
  }

  // Upper Torso
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - shoulderW, bodyTopY + 18);
  ctx.quadraticCurveTo(cx, bodyTopY - 6, cx + shoulderW, bodyTopY + 18);
  ctx.lineTo(cx + waistW + 6, bodyTopY + 215);
  ctx.quadraticCurveTo(cx, bodyTopY + 228, cx - waistW - 6, bodyTopY + 215);
  ctx.closePath();
  ctx.fillStyle = cloth;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx + shoulderW * 0.42, bodyTopY + 8);
  ctx.lineTo(cx + shoulderW, bodyTopY + 18);
  ctx.lineTo(cx + waistW + 6, bodyTopY + 215);
  ctx.lineTo(cx + waistW * 0.36, bodyTopY + 220);
  ctx.closePath();
  ctx.fillStyle = clothShadow;
  ctx.fill();

  if (custom.clothing === 'panjabi' || custom.clothing === 'lungi_kurta') {
    drawRoundedRect(ctx, cx - 24, bodyTopY - 2, 48, 16, 6);
    ctx.fillStyle = clothHighlight;
    ctx.fill();
    ctx.lineWidth = 2.3;
    ctx.strokeStyle = outline;
    ctx.stroke();

    drawRoundedRect(ctx, cx - 9, bodyTopY + 14, 18, 92, 4);
    ctx.fillStyle = clothHighlight;
    ctx.fill();
    ctx.stroke();

    for (let b = 0; b < 4; b++) {
      ctx.beginPath();
      ctx.arc(cx, bodyTopY + 28 + b * 20, 3, 0, Math.PI * 2);
      ctx.fillStyle = '#d8b04c';
      ctx.fill();
    }
  } else if (custom.clothing === 'shirt_pajama') {
    ctx.beginPath();
    ctx.moveTo(cx - 26, bodyTopY + 2);
    ctx.lineTo(cx, bodyTopY + 30);
    ctx.lineTo(cx + 26, bodyTopY + 2);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = outline;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, bodyTopY + 30);
    ctx.lineTo(cx, bodyTopY + 210);
    ctx.stroke();
  } else if (custom.clothing === 'saree') {
    ctx.beginPath();
    ctx.moveTo(cx - shoulderW * 0.85, bodyTopY + 12);
    ctx.lineTo(cx - shoulderW * 0.25, bodyTopY + 8);
    ctx.lineTo(cx + waistW * 0.85, bodyTopY + 212);
    ctx.lineTo(cx + waistW * 0.18, bodyTopY + 218);
    ctx.closePath();
    ctx.fillStyle = clothHighlight;
    ctx.fill();
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = '#e0b852';
    ctx.stroke();
  } else if (custom.clothing === 'salwar_kameez') {
    ctx.beginPath();
    ctx.moveTo(cx - shoulderW * 0.78, bodyTopY + 14);
    ctx.quadraticCurveTo(cx, bodyTopY + 95, cx + shoulderW * 0.78, bodyTopY + 14);
    ctx.lineTo(cx + shoulderW * 0.62, bodyTopY + 42);
    ctx.quadraticCurveTo(cx, bodyTopY + 122, cx - shoulderW * 0.62, bodyTopY + 42);
    ctx.closePath();
    ctx.fillStyle = '#e8c56e';
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = outline;
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(cx, bodyTopY + 10, 26, 0, Math.PI);
    ctx.lineWidth = 4;
    ctx.strokeStyle = clothShadow;
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.moveTo(cx - shoulderW, bodyTopY + 18);
  ctx.quadraticCurveTo(cx, bodyTopY - 6, cx + shoulderW, bodyTopY + 18);
  ctx.lineTo(cx + waistW + 6, bodyTopY + 215);
  ctx.quadraticCurveTo(cx, bodyTopY + 228, cx - waistW - 6, bodyTopY + 215);
  ctx.closePath();
  ctx.lineWidth = 3;
  ctx.strokeStyle = outline;
  ctx.stroke();
  ctx.restore();

  // Neck
  ctx.save();
  drawRoundedRect(ctx, cx - 21, headY + 34, 42, 62, 14);
  ctx.fillStyle = skin;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx, headY + 52, 20, 12, 0, 0, Math.PI);
  ctx.fillStyle = skinShadow;
  ctx.fill();
  drawRoundedRect(ctx, cx - 21, headY + 34, 42, 62, 14);
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = outline;
  ctx.stroke();
  ctx.restore();

  // Head & Expressive Face
  ctx.save();
  ctx.translate(headX, headY);
  ctx.rotate(smooth.headTilt);

  const faceW = isFemale ? 45 : 48;
  const faceH = isFemale ? 54 : 56;

  [-1, 1].forEach((side) => {
    ctx.beginPath();
    ctx.ellipse(side * (faceW + 2), 4, 9, 13, 0, 0, Math.PI * 2);
    ctx.fillStyle = skin;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = outline;
    ctx.stroke();
    if (isFemale) {
      ctx.beginPath();
      ctx.arc(side * (faceW + 2), 16, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = '#e8c56e';
      ctx.fill();
    }
  });

  ctx.beginPath();
  ctx.ellipse(0, 0, faceW, faceH, 0, 0, Math.PI * 2);
  ctx.fillStyle = skin;
  ctx.fill();
  ctx.fillStyle = isAngry ? 'rgba(210, 60, 50, 0.25)' : 'rgba(218, 115, 96, 0.16)';
  ctx.beginPath();
  ctx.ellipse(-22, 12, 10, 6, 0, 0, Math.PI * 2);
  ctx.ellipse(22, 12, 10, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(0, 0, faceW, faceH, 0, 0, Math.PI * 2);
  ctx.lineWidth = 3;
  ctx.strokeStyle = outline;
  ctx.stroke();

  if (!isFemale && custom.facialHair !== 'none') {
    ctx.fillStyle = hair;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    if (custom.facialHair === 'full_beard') {
      ctx.beginPath();
      ctx.moveTo(-faceW + 4, 8);
      ctx.quadraticCurveTo(-faceW + 6, faceH + 8, 0, faceH + 10);
      ctx.quadraticCurveTo(faceW - 6, faceH + 8, faceW - 4, 8);
      ctx.quadraticCurveTo(22, 24, 0, 22);
      ctx.quadraticCurveTo(-22, 24, -faceW + 4, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (custom.facialHair === 'stubble') {
      ctx.fillStyle = 'rgba(28, 22, 20, 0.28)';
      ctx.beginPath();
      ctx.ellipse(0, 32, 26, 18, 0, 0, Math.PI);
      ctx.fill();
    } else if (custom.facialHair === 'goatee') {
      ctx.beginPath();
      ctx.ellipse(0, 40, 13, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  const blink = st.blinkProgress > 0 ? Math.sin(st.blinkProgress * Math.PI) : 0;
  const gx = st.gazeX * 3.5 + smooth.headGlance * 0.45;
  const gy = state === 'looking_at_cards' ? 2.5 : st.gazeY * 2.5;

  [-1, 1].forEach((side) => {
    const ex = side * 17;
    const ey = -4;
    if (isLaughing) {
      ctx.beginPath();
      ctx.arc(ex, ey + 3, 8.5, Math.PI * 1.15, Math.PI * 1.85);
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = outline;
      ctx.stroke();
    } else if (blink > 0.65) {
      ctx.beginPath();
      ctx.moveTo(ex - 8, ey);
      ctx.quadraticCurveTo(ex, ey + 4, ex + 8, ey);
      ctx.lineWidth = 3;
      ctx.strokeStyle = outline;
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.ellipse(ex, ey, 8.5, 7.2 * (1 - blink * 0.7), 0, 0, Math.PI * 2);
      ctx.fillStyle = '#fcfaf4';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = outline;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(ex + gx, ey + gy, 4.1, 0, Math.PI * 2);
      ctx.fillStyle = '#1b1411';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(ex + gx - 1.4, ey + gy - 1.5, 1.5, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }

    const browY = ey - 13 + (isAngry ? 3 : isSmiling ? -2 : 0);
    const browTilt = isAngry ? side * -0.32 : isCrying ? side * 0.28 : isThinking && side < 0 ? -0.18 : 0;
    ctx.save();
    ctx.translate(ex, browY);
    ctx.rotate(browTilt);
    ctx.beginPath();
    ctx.moveTo(-9, 0);
    ctx.quadraticCurveTo(0, -3, 9, 0);
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = hair;
    ctx.stroke();
    ctx.restore();
  });

  if (isFemale && custom.clothing === 'saree') {
    ctx.beginPath();
    ctx.arc(0, -16, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = '#a81c28';
    ctx.fill();
  }

  ctx.beginPath();
  ctx.moveTo(0, 1);
  ctx.quadraticCurveTo(4, 12, -1, 14);
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.strokeStyle = skinShadow;
  ctx.stroke();

  if (!isFemale && (custom.facialHair === 'moustache' || custom.facialHair === 'full_beard')) {
    ctx.beginPath();
    ctx.moveTo(0, 18);
    ctx.quadraticCurveTo(-11, 16, -18, 22);
    ctx.quadraticCurveTo(-8, 23, 0, 21);
    ctx.quadraticCurveTo(8, 23, 18, 22);
    ctx.quadraticCurveTo(11, 16, 0, 18);
    ctx.fillStyle = hair;
    ctx.fill();
  }

  if (isCrying) {
    const dropOffset = (t * 28) % 18;
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.arc(side * 19, 6 + dropOffset, 3.3, 0, Math.PI * 2);
      ctx.fillStyle = '#7cd2ff';
      ctx.fill();
    });
  }

  const my = 27;
  if (isLaughing) {
    const laughOpen = 11 + Math.abs(Math.sin(t * 16)) * 5 * amp;
    ctx.beginPath();
    ctx.moveTo(-16, my - 3);
    ctx.lineTo(16, my - 3);
    ctx.quadraticCurveTo(14, my + laughOpen, 0, my + laughOpen);
    ctx.quadraticCurveTo(-14, my + laughOpen, -16, my - 3);
    ctx.closePath();
    ctx.fillStyle = '#7e2027';
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = outline;
    ctx.stroke();
    ctx.fillStyle = '#faf6ef';
    ctx.fillRect(-11, my - 2, 22, 4.5);
  } else if (isSpeaking) {
    const syllable = Math.max(0.15, Math.abs(Math.sin(t * 13.5)) * 0.65 + rig.voiceLevel * 0.55);
    const mw = 9 + Math.sin(t * 8) * 3;
    const mh = 3.5 + syllable * 8.5;
    ctx.beginPath();
    ctx.ellipse(0, my + 2, mw, mh, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#7a2228';
    ctx.fill();
    ctx.lineWidth = 2.3;
    ctx.strokeStyle = outline;
    ctx.stroke();
  } else if (isTea) {
    ctx.beginPath();
    ctx.ellipse(0, my + 2, 5.5, 4, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#8b3a3a';
    ctx.fill();
  } else if (isAngry) {
    ctx.beginPath();
    ctx.moveTo(-12, my + 6);
    ctx.quadraticCurveTo(0, my - 2, 12, my + 6);
    ctx.lineWidth = 3;
    ctx.strokeStyle = outline;
    ctx.stroke();
  } else if (isCrying) {
    ctx.beginPath();
    ctx.ellipse(0, my + 4, 9, 5, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#7d282e';
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.2;
    ctx.stroke();
  } else if (isSmiling) {
    ctx.beginPath();
    ctx.moveTo(-13, my - 1);
    ctx.quadraticCurveTo(0, my + 10, 13, my - 1);
    ctx.lineWidth = 3;
    ctx.strokeStyle = outline;
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-10, my + 1);
    ctx.quadraticCurveTo(0, my + 5, 10, my + 1);
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = outline;
    ctx.stroke();
  }

  ctx.fillStyle = hair;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  if (custom.hairStyle === 'curly') {
    ctx.arc(-26, -34, 16, 0, Math.PI * 2);
    ctx.arc(-8, -44, 18, 0, Math.PI * 2);
    ctx.arc(12, -43, 18, 0, Math.PI * 2);
    ctx.arc(28, -33, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (custom.hairStyle === 'buzz') {
    ctx.ellipse(0, -34, faceW - 1, 22, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (custom.hairStyle === 'swept_back') {
    ctx.moveTo(-faceW + 2, -16);
    ctx.quadraticCurveTo(-faceW + 4, -56, 0, -58);
    ctx.quadraticCurveTo(faceW - 4, -56, faceW - 2, -16);
    ctx.quadraticCurveTo(18, -38, 0, -34);
    ctx.quadraticCurveTo(-18, -38, -faceW + 2, -16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.moveTo(-faceW + 1, -12);
    ctx.quadraticCurveTo(-faceW + 2, -56, 0, -56);
    ctx.quadraticCurveTo(faceW - 2, -56, faceW - 1, -12);
    ctx.quadraticCurveTo(18, -32, -4, -24);
    ctx.quadraticCurveTo(-24, -28, -faceW + 1, -12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  if (isLaughing) {
    ctx.fillStyle = '#f5cd5e';
    [
      [-58, -18],
      [58, -22],
    ].forEach(([sx, sy]) => {
      ctx.beginPath();
      ctx.arc(sx, sy + Math.sin(t * 10) * 3, 4, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  ctx.restore(); // end head

  // Articulated Front Arms & Hands
  const lsx = cx + shoulderW - 10;
  const lsy = bodyTopY + 26;
  const rsx = cx - shoulderW + 10;
  const rsy = bodyTopY + 26;

  let rightTargetX = rsx - 16;
  let rightTargetY = bodyTopY + 186;
  let rightHandAng = -0.25;
  let rightGrip = 0.2;
  let rightSpread = 0.8;
  let rightProp: 'none' | 'cup' | 'singara' | 'single_card' = 'none';

  let leftTargetX = lsx + 16;
  let leftTargetY = bodyTopY + 186;
  let leftHandAng = 0.25;
  let leftGrip = 0.2;
  let leftSpread = 0.8;

  let showFanInHands = false;
  let showDeckInLeft = false;
  let showShufflingCards = false;
  let showDealingFlyCard: { x: number; y: number; rot: number } | null = null;
  let showTablePile = false;

  if (state === 'card_dealing') {
    showDeckInLeft = true;
    leftTargetX = cx + 28;
    leftTargetY = bodyTopY + 130;
    leftHandAng = -0.35;
    leftGrip = 0.85;

    const dealCycle = (stTime * 2.4) % 1;
    const sweepDir = Math.sin(stTime * 3.1) * 58;
    const reachOut = Math.sin(dealCycle * Math.PI);
    rightTargetX = cx - 22 - reachOut * 65 + sweepDir * reachOut;
    rightTargetY = bodyTopY + 132 + reachOut * 58;
    rightHandAng = -0.45 + reachOut * 0.55;
    rightGrip = reachOut < 0.55 ? 0.9 : 0.2;
    if (reachOut > 0.35 && reachOut < 0.92) {
      showDealingFlyCard = {
        x: rightTargetX - reachOut * 28,
        y: rightTargetY + reachOut * 24,
        rot: stTime * 4,
      };
    }
  } else if (state === 'card_shuffling') {
    showShufflingCards = true;
    const bob = Math.sin(stTime * 14) * 14 * amp;
    leftTargetX = cx + 38;
    leftTargetY = bodyTopY + 150 + bob;
    leftHandAng = -0.45;
    leftGrip = 0.9;

    rightTargetX = cx - 38;
    rightTargetY = bodyTopY + 150 - bob;
    rightHandAng = 0.45;
    rightGrip = 0.9;
  } else if (state === 'card_cutting') {
    const p = THREE.MathUtils.clamp(stTime / 0.95, 0, 1);
    const lift = Math.sin(p * Math.PI);
    showTablePile = true;
    leftTargetX = lsx + 12;
    leftTargetY = bodyTopY + 186;
    rightTargetX = cx - 8 + (p > 0.5 ? -44 * Math.sin((p - 0.5) * Math.PI * 2) : 0);
    rightTargetY = bodyTopY + 196 - lift * 38;
    rightHandAng = -0.2;
    rightGrip = lift > 0.2 ? 0.92 : 0.25;
    if (lift > 0.28) rightProp = 'single_card';
  } else if (state === 'card_pickup') {
    showFanInHands = hasCards;
    const p = THREE.MathUtils.clamp(stTime / 0.45, 0, 1);
    leftTargetX = cx + 44;
    leftTargetY = bodyTopY + 132;
    leftHandAng = -0.52;
    leftGrip = 0.85;

    rightTargetX = THREE.MathUtils.lerp(cx - 42, cx - 18, p);
    rightTargetY = THREE.MathUtils.lerp(bodyTopY + 134, bodyTopY + 102, p);
    rightHandAng = THREE.MathUtils.lerp(0.5, 0.12, p);
    rightGrip = 0.92;
    if (p > 0.35) rightProp = 'single_card';
  } else if (state === 'card_placement') {
    showFanInHands = hasCards;
    const p = THREE.MathUtils.clamp(stTime / 0.62, 0, 1);
    const reach = Math.sin(Math.min(1, p * 1.25) * Math.PI * 0.65);
    leftTargetX = cx + 44;
    leftTargetY = bodyTopY + 132;
    leftHandAng = -0.52;
    leftGrip = 0.85;

    rightTargetX = THREE.MathUtils.lerp(cx - 18, cx - 8, reach);
    rightTargetY = THREE.MathUtils.lerp(bodyTopY + 102, bodyTopY + 216, reach);
    rightHandAng = THREE.MathUtils.lerp(0.12, -0.35, reach);
    rightGrip = p < 0.72 ? 0.92 : 0.15;
    if (p < 0.68) rightProp = 'single_card';
  } else if (state === 'card_collecting') {
    showFanInHands = hasCards;
    const p = THREE.MathUtils.clamp(stTime / 0.9, 0, 1);
    const reach = Math.sin(p * Math.PI);
    leftTargetX = cx + 44;
    leftTargetY = bodyTopY + 136;
    leftHandAng = -0.5;
    leftGrip = 0.82;

    rightTargetX = cx - 32 - reach * 12;
    rightTargetY = bodyTopY + 162 + reach * 68;
    rightHandAng = -0.25;
    rightGrip = p > 0.45 ? 0.85 : 0.18;
    if (p > 0.5) rightProp = 'single_card';
  } else if (isTea) {
    showFanInHands = hasCards;
    leftTargetX = cx + 40;
    leftTargetY = bodyTopY + 136;
    leftHandAng = -0.5;
    leftGrip = 0.85;

    const sipLift = Math.sin(THREE.MathUtils.clamp(stTime / 2.1, 0, 1) * Math.PI);
    rightTargetX = THREE.MathUtils.lerp(cx - 72, cx - 18, sipLift);
    rightTargetY = THREE.MathUtils.lerp(bodyTopY + 190, headY + 42, sipLift);
    rightHandAng = THREE.MathUtils.lerp(0.1, 0.38, sipLift);
    rightGrip = 0.92;
    rightProp = 'cup';
  } else if (isSnack) {
    showFanInHands = hasCards;
    leftTargetX = cx + 40;
    leftTargetY = bodyTopY + 136;
    leftHandAng = -0.5;
    leftGrip = 0.85;

    const eatLift = Math.sin(THREE.MathUtils.clamp(stTime / 1.9, 0, 1) * Math.PI);
    rightTargetX = THREE.MathUtils.lerp(cx - 78, cx - 12, eatLift);
    rightTargetY = THREE.MathUtils.lerp(bodyTopY + 192, headY + 38, eatLift);
    rightHandAng = THREE.MathUtils.lerp(0.15, 0.4, eatLift);
    rightGrip = 0.9;
    rightProp = 'singara';
  } else if (isThinking) {
    showFanInHands = hasCards;
    leftTargetX = cx + 38;
    leftTargetY = bodyTopY + 136;
    leftHandAng = -0.5;
    leftGrip = 0.85;

    rightTargetX = headX - 18;
    rightTargetY = headY + 46;
    rightHandAng = 0.35;
    rightGrip = 0.65;
  } else if (isCrying) {
    showFanInHands = hasCards;
    leftTargetX = cx + 40;
    leftTargetY = bodyTopY + 142;
    leftHandAng = -0.45;
    leftGrip = 0.82;

    rightTargetX = headX - 24;
    rightTargetY = headY + 18 + Math.sin(t * 7) * 5;
    rightHandAng = 0.25;
    rightGrip = 0.45;
  } else if (isAngry) {
    showFanInHands = hasCards;
    leftTargetX = cx + 42;
    leftTargetY = bodyTopY + 140;
    leftHandAng = -0.48;
    leftGrip = 0.85;

    rightTargetX = cx - 86;
    rightTargetY = bodyTopY + 95 + Math.sin(t * 14) * 14 * amp;
    rightHandAng = -0.25;
    rightGrip = 0.95;
  } else if (isLaughing) {
    showFanInHands = hasCards;
    leftTargetX = cx + 42;
    leftTargetY = bodyTopY + 136 + laughBounce * 0.6;
    leftHandAng = -0.48;
    leftGrip = 0.85;

    rightTargetX = cx - 64;
    rightTargetY = bodyTopY + 104 + Math.sin(t * 14) * 10 * amp;
    rightHandAng = 0.35;
    rightGrip = 0.25;
    rightSpread = 1.25;
  } else if (isSpeaking) {
    showFanInHands = hasCards;
    leftTargetX = cx + 42;
    leftTargetY = bodyTopY + 134;
    leftHandAng = -0.48;
    leftGrip = 0.85;

    rightTargetX = cx - 78 + Math.sin(t * 4.5) * 18 * amp;
    rightTargetY = bodyTopY + 104 + Math.cos(t * 6.2) * 14 * amp;
    rightHandAng = -0.3 + Math.sin(t * 5.8) * 0.35 * amp;
    rightGrip = 0.15;
    rightSpread = 1.3;
  } else if (hasCards) {
    showFanInHands = true;
    const sway = Math.sin(t * 1.6) * 2.5 * amp;
    leftTargetX = cx + 44;
    leftTargetY = bodyTopY + 132 + sway;
    leftHandAng = -0.52;
    leftGrip = 0.86;

    rightTargetX = cx - 44;
    rightTargetY = bodyTopY + 132 + sway;
    rightHandAng = 0.52;
    rightGrip = 0.86;
  } else {
    leftTargetX = lsx + 18;
    leftTargetY = bodyTopY + 182;
    leftHandAng = -0.15;
    leftGrip = 0.22;

    rightTargetX = rsx - 18;
    rightTargetY = bodyTopY + 182;
    rightHandAng = 0.15;
    rightGrip = 0.22;
  }

  smooth.rHandX = THREE.MathUtils.damp(smooth.rHandX, rightTargetX, dampRate, delta);
  smooth.rHandY = THREE.MathUtils.damp(smooth.rHandY, rightTargetY, dampRate, delta);
  smooth.rHandAng = THREE.MathUtils.damp(smooth.rHandAng, rightHandAng, dampRate, delta);
  smooth.rGrip = THREE.MathUtils.damp(smooth.rGrip, rightGrip, dampRate, delta);
  smooth.rSpread = THREE.MathUtils.damp(smooth.rSpread, rightSpread, dampRate, delta);

  smooth.lHandX = THREE.MathUtils.damp(smooth.lHandX, leftTargetX, dampRate, delta);
  smooth.lHandY = THREE.MathUtils.damp(smooth.lHandY, leftTargetY, dampRate, delta);
  smooth.lHandAng = THREE.MathUtils.damp(smooth.lHandAng, leftHandAng, dampRate, delta);
  smooth.lGrip = THREE.MathUtils.damp(smooth.lGrip, leftGrip, dampRate, delta);
  smooth.lSpread = THREE.MathUtils.damp(smooth.lSpread, leftSpread, dampRate, delta);

  const rSolve = solve2BoneElbow(rsx, rsy, smooth.rHandX, smooth.rHandY, 82, 78, 1);
  const lSolve = solve2BoneElbow(lsx, lsy, smooth.lHandX, smooth.lHandY, 82, 78, -1);

  const rightPose: LimbPose2D = {
    shoulderX: rsx,
    shoulderY: rsy,
    elbowX: rSolve.ex,
    elbowY: rSolve.ey,
    handX: rSolve.clampedHx,
    handY: rSolve.clampedHy,
    handAngle: smooth.rHandAng,
    grip: smooth.rGrip,
    fingerSpread: smooth.rSpread,
    palmScale: 1.0,
  };
  const leftPose: LimbPose2D = {
    shoulderX: lsx,
    shoulderY: lsy,
    elbowX: lSolve.ex,
    elbowY: lSolve.ey,
    handX: lSolve.clampedHx,
    handY: lSolve.clampedHy,
    handAngle: smooth.lHandAng,
    grip: smooth.lGrip,
    fingerSpread: smooth.lSpread,
    palmScale: 1.0,
  };

  const sleeveLen: 'long' | 'short' = custom.clothing === 'tshirt' ? 'short' : 'long';
  const bothHoldingFront =
    showFanInHands &&
    rightProp === 'none' &&
    !isSpeaking &&
    !isLaughing &&
    !isThinking &&
    !isCrying &&
    !isAngry;

  drawArm2D(ctx, leftPose, custom, sleeveLen, 0);
  drawArm2D(ctx, rightPose, custom, sleeveLen, 0);

  if (showFanInHands) {
    // Palms & 4 fingers sit BEHIND the held card fan
    drawHandBehindCards2D(ctx, 1, leftPose, skin, 0);
    if (bothHoldingFront) {
      drawHandBehindCards2D(ctx, -1, rightPose, skin, 0);
    }

    const visibleCards = Math.min(8, Math.max(1, st.handCount || 6));
    const fanCy = bodyTopY + 136;
    const fanCenterX = bothHoldingFront ? cx : leftPose.handX - 24;
    for (let i = 0; i < visibleCards; i++) {
      const spread = visibleCards > 1 ? i - (visibleCards - 1) / 2 : 0;
      const ang = spread * 0.135;
      const fx = fanCenterX + Math.sin(ang) * 30;
      const fy = fanCy - Math.cos(ang) * 18;
      drawCard2D(ctx, fx, fy, 30, 44, ang);
    }

    // ONLY thumbs press on the lower outer FRONT corners of the card fan
    drawThumbFront2D(ctx, 1, leftPose, skin, 0);
    if (bothHoldingFront) {
      drawThumbFront2D(ctx, -1, rightPose, skin, 0);
    } else {
      drawHand2D(ctx, -1, rightPose, skin, rightProp);
    }
  } else {
    if (showDeckInLeft) {
      for (let d = 0; d < 5; d++) {
        drawCard2D(ctx, leftPose.handX - d * 1.5, leftPose.handY - 12 - d * 2, 32, 44, -0.15);
      }
    } else if (showShufflingCards) {
      for (let s = 0; s < 4; s++) {
        const arcX = cx + Math.sin(stTime * 16 + s * 1.4) * 26;
        const arcY = bodyTopY + 122 - Math.abs(Math.cos(stTime * 16 + s * 1.4)) * 22;
        drawCard2D(ctx, arcX, arcY, 28, 40, Math.sin(stTime * 10 + s) * 0.35);
      }
    } else if (showTablePile) {
      for (let k = 0; k < 4; k++) {
        drawCard2D(ctx, cx - 10, bodyTopY + 216 - k * 3, 32, 44, 0.04 * k);
      }
    }

    if (showDealingFlyCard) {
      drawCard2D(ctx, showDealingFlyCard.x, showDealingFlyCard.y, 26, 38, showDealingFlyCard.rot);
    }

    drawHand2D(ctx, 1, leftPose, skin, 'none');
    drawHand2D(ctx, -1, rightPose, skin, rightProp);
  }

  const normX = ((rightPose.handX - W / 2) / W) * 1.38;
  const worldY = 1.61 - (rightPose.handY / H) * 1.61;
  rig.rightCardGripSocket.position.set(normX, worldY, 0.22);
}

function getTableFacingYaw(seat: SeatIndex): number {
  if (seat === 1) return -0.34;
  if (seat === 3) return 0.34;
  return 0;
}

export function createSeated2DCharacter(
  seat: SeatIndex,
  custom: CharacterCustomization,
): SeatedCharacterRig {
  const seatInfo = SEAT_POSITIONS[seat];
  const root = new THREE.Group();
  root.position.set(seatInfo.pos[0], seatInfo.pos[1], seatInfo.pos[2]);
  root.rotation.y = getTableFacingYaw(seat);
  if (seat === 0) {
    root.visible = false;
  }

  const canvas = document.createElement('canvas');
  canvas.width = 576;
  canvas.height = 672;
  const ctx = canvas.getContext('2d')!;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;

  const planeGeo = new THREE.PlaneGeometry(1.38, 1.61);
  const planeMat = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    alphaTest: 0.25,
    side: THREE.DoubleSide,
  });
  const plane = new THREE.Mesh(planeGeo, planeMat);
  plane.position.set(0, 0.805, 0.02);
  root.add(plane);

  const overheadAnchor = new THREE.Object3D();
  overheadAnchor.position.set(0, 1.48, 0.02);
  root.add(overheadAnchor);

  const rightCardGripSocket = new THREE.Object3D();
  rightCardGripSocket.position.set(seat === 1 ? -0.22 : seat === 3 ? 0.22 : -0.18, 0.9, 0.18);
  root.add(rightCardGripSocket);

  const handCardFan = new THREE.Group();
  handCardFan.visible = false;
  root.add(handCardFan);

  const miniCup = new THREE.Group();
  miniCup.visible = false;
  root.add(miniCup);

  const dummyBone = new THREE.Bone();
  const dummyMesh = new THREE.Mesh();
  const dummyGroup = new THREE.Group();

  const isSide = seat === 1 || seat === 3;
  const internal: Character2DInternalState = {
    seat,
    custom,
    canvas,
    ctx,
    texture,
    plane,
    currentState: 'armrest_idle',
    oneShotReturnState: null,
    oneShotRemaining: 0,
    stateTime: 0,
    blinkTimer: 1.4 + seat * 0.8 + Math.random() * 2.0,
    blinkProgress: 0,
    gazeTimer: 1.2 + seat * 0.6,
    gazeX: 0,
    gazeY: 0,
    idleVarTimer: 3.5 + seat * 1.4,
    holdingCards: false,
    handCount: 0,
    texAccum: 1,
    dirty: true,
    smooth: {
      rHandX: isSide ? 54 : 206,
      rHandY: isSide ? 400 : 420,
      rHandAng: isSide ? -0.1 : 0.15,
      rGrip: 0.2,
      rSpread: 0.8,
      lHandX: isSide ? 70 : 370,
      lHandY: isSide ? 394 : 420,
      lHandAng: isSide ? -0.1 : -0.15,
      lGrip: 0.2,
      lSpread: 0.8,
      bodyLean: 0,
      headNod: 0,
      headTilt: 0,
      headGlance: 0,
      laughAmount: 0,
      mouthOpen: 0,
      footLift: 0,
    },
  };

  const animController = {
    currentState: 'armrest_idle' as CharacterAnimState,
    speaking: false,
    voiceLevel: 0,
    reaction: 'neutral' as ReactionExpression,
    holdingCards: false,
    transitionTo: (
      nextState: CharacterAnimState,
      _fadeDuration?: number,
      options?: { loopOnce?: boolean; returnTo?: CharacterAnimState; timeScale?: number },
    ) => {
      const resolvedNext =
        !internal.holdingCards &&
        (nextState === 'card_holding' || nextState === 'looking_at_cards')
          ? 'armrest_idle'
          : nextState;
      if (internal.currentState === resolvedNext && !options?.loopOnce) return;

      internal.currentState = resolvedNext;
      animController.currentState = resolvedNext;
      internal.stateTime = 0;
      internal.dirty = true;

      if (options?.loopOnce) {
        const desiredReturn =
          options.returnTo ?? (internal.holdingCards ? 'card_holding' : 'armrest_idle');
        internal.oneShotReturnState =
          !internal.holdingCards &&
          (desiredReturn === 'card_holding' || desiredReturn === 'looking_at_cards')
            ? 'armrest_idle'
            : desiredReturn;
        const durations: Partial<Record<CharacterAnimState, number>> = {
          card_pickup: 0.45,
          card_placement: 0.62,
          card_cutting: 0.95,
          card_collecting: 0.92,
          drinking_tea: 2.1,
          eating_snacks: 1.9,
          laughing: 1.65,
          smiling: 2.0,
          angry: 1.5,
          crying: 1.85,
          listening: 1.8,
        };
        internal.oneShotRemaining =
          (durations[resolvedNext] ?? 1.2) / (options.timeScale ?? 1.0);
      } else {
        internal.oneShotReturnState = null;
        internal.oneShotRemaining = 0;
      }
    },
    setReachAim: () => {},
    update: () => {},
  };

  const rig: SeatedCharacterRig = {
    seat,
    root,
    skeleton: new THREE.Skeleton([dummyBone]),
    bones: {},
    skinnedMeshes: [],
    animController: animController as unknown as SeatedCharacterRig['animController'],
    pelvisGroup: dummyBone,
    chestGroup: dummyBone,
    neckGroup: dummyBone,
    headGroup: dummyBone,
    jawGroup: dummyBone,
    leftUpperEyelid: dummyMesh,
    rightUpperEyelid: dummyMesh,
    leftEye: dummyGroup,
    rightEye: dummyGroup,
    leftEyebrow: dummyMesh,
    rightEyebrow: dummyMesh,
    leftArmGroup: dummyBone,
    rightArmGroup: dummyBone,
    leftForearmGroup: dummyBone,
    rightForearmGroup: dummyBone,
    leftHandRig: {
      handGroup: dummyGroup,
      palmMesh: dummyMesh,
      gripSocket: dummyGroup,
      thumb: { mcp: dummyGroup },
      index: { mcp: dummyGroup },
      middle: { mcp: dummyGroup },
      ring: { mcp: dummyGroup },
      pinky: { mcp: dummyGroup },
    },
    rightHandRig: {
      handGroup: dummyGroup,
      palmMesh: dummyMesh,
      gripSocket: rightCardGripSocket,
      thumb: { mcp: dummyGroup },
      index: { mcp: dummyGroup },
      middle: { mcp: dummyGroup },
      ring: { mcp: dummyGroup },
      pinky: { mcp: dummyGroup },
    },
    rightCardGripSocket,
    handCardFan,
    overheadAnchor,
    miniCup,
    exiting: false,
    exitProgress: 0,
    basePosition: new THREE.Vector3(...seatInfo.pos),
    baseYaw: getTableFacingYaw(seat),
    phaseOffset: seat * 2.17,
    reaction: 'neutral',
    reactionTimer: 0,
    speaking: false,
    voiceLevel: 0,
    setAnimState: (state, fadeDuration, options) => {
      animController.transitionTo(state, fadeDuration, options);
    },
    dispose: () => {
      planeGeo.dispose();
      planeMat.dispose();
      texture.dispose();
    },
  };

  (rig as SeatedCharacterRig & { __c2d?: Character2DInternalState }).__c2d = internal;
  if (isSide) {
    renderSideSeatedCharacterFrame(internal, rig, 0, 0.016, 'full', 0);
  } else {
    renderFrontSeatedCharacterFrame(internal, rig, 0, 0.016, 'full', 0);
  }
  texture.needsUpdate = true;

  return rig;
}

export function updateSeated2DCharacter(
  rig: SeatedCharacterRig,
  elapsed: number,
  delta: number,
  animLevel: AnimationLevel,
  handCount: number,
  _cameraPosition?: THREE.Vector3,
  _phase = 'playing',
  activeTurnSeat: SeatIndex = 0,
): void {
  const internal = (rig as SeatedCharacterRig & { __c2d?: Character2DInternalState }).__c2d;
  if (!internal) return;

  const hasCards = handCount > 0;
  internal.handCount = handCount;
  if (internal.holdingCards !== hasCards) {
    internal.holdingCards = hasCards;
    rig.animController.holdingCards = hasCards;
    if (
      !hasCards &&
      (internal.currentState === 'card_holding' || internal.currentState === 'looking_at_cards')
    ) {
      rig.setAnimState('armrest_idle', 0.25);
    } else if (hasCards && internal.currentState === 'armrest_idle') {
      rig.setAnimState('card_holding', 0.25);
    }
  }

  // Voluntary exit walk animation
  if (rig.exiting) {
    rig.exitProgress = Math.min(1, rig.exitProgress + delta * 0.35);
    const t = rig.exitProgress;
    rig.root.position.y = 0.02 + Math.sin(Math.min(1, t * 4) * Math.PI * 0.5) * 0.45;
    rig.root.position.x = THREE.MathUtils.lerp(rig.basePosition.x, 3.6, t);
    rig.root.position.z = THREE.MathUtils.lerp(rig.basePosition.z, -1.7, t);
    if (t >= 1) rig.root.visible = false;
    return;
  }

  // Keep every seated character oriented cleanly TOWARD THE TABLE (not toward the player camera!)
  rig.root.rotation.y = getTableFacingYaw(rig.seat);

  if (rig.reactionTimer > 0) {
    rig.reactionTimer = Math.max(0, rig.reactionTimer - delta);
    if (rig.reactionTimer === 0) {
      rig.reaction = 'neutral';
      internal.dirty = true;
    }
  }

  internal.stateTime += delta;

  if (internal.oneShotReturnState !== null) {
    internal.oneShotRemaining -= delta;
    if (internal.oneShotRemaining <= 0) {
      const ret = internal.oneShotReturnState;
      internal.oneShotReturnState = null;
      rig.setAnimState(ret, 0.2);
    }
  }

  if (
    animLevel !== 'off' &&
    internal.holdingCards &&
    internal.oneShotReturnState === null &&
    !rig.speaking &&
    (internal.currentState === 'card_holding' ||
      internal.currentState === 'looking_at_cards' ||
      internal.currentState === 'looking_at_player' ||
      internal.currentState === 'listening')
  ) {
    internal.idleVarTimer -= delta;
    if (internal.idleVarTimer <= 0) {
      internal.idleVarTimer = 3.0 + Math.random() * 4.0;
      const roll = Math.random();
      if (roll < 0.42) rig.setAnimState('looking_at_cards');
      else if (roll < 0.72) rig.setAnimState('card_holding');
      else if (roll < 0.88) rig.setAnimState('looking_at_player');
      else rig.setAnimState('listening');
    }
  }

  // Eye blink & gaze
  internal.blinkTimer -= delta;
  if (internal.blinkTimer <= 0) {
    internal.blinkProgress += delta * 11;
    if (internal.blinkProgress >= 1) {
      internal.blinkProgress = 0;
      internal.blinkTimer = 2.0 + Math.random() * 3.6;
    }
  }
  internal.gazeTimer -= delta;
  if (internal.gazeTimer <= 0) {
    internal.gazeTimer = 1.4 + Math.random() * 2.5;
    internal.gazeX = (Math.random() - 0.5) * 1.4;
    internal.gazeY = (Math.random() - 0.3) * 1.1;
  }

  if (!rig.root.visible) return;

  // Render at smooth 36fps for fluid damped limb motion
  internal.texAccum += delta;
  const targetRate = animLevel === 'off' ? 0.5 : animLevel === 'reduced' ? 1 / 18 : 1 / 36;
  if (internal.dirty || internal.texAccum >= targetRate) {
    const dtRender = Math.max(0.016, internal.texAccum);
    internal.texAccum = 0;
    internal.dirty = false;
    if (rig.seat === 1 || rig.seat === 3) {
      renderSideSeatedCharacterFrame(internal, rig, elapsed, dtRender, animLevel, activeTurnSeat);
    } else {
      renderFrontSeatedCharacterFrame(internal, rig, elapsed, dtRender, animLevel, activeTurnSeat);
    }
    internal.texture.needsUpdate = true;
  }
}

/**
 * 2D Illustrated First-Person Hand Texture Generator (Seat 0 playing/cutting & holding)
 */
export function paint2DHandCanvas(
  side: 1 | -1,
  skinTone: string,
  clothingColor: string,
  grip: number,
  includeForearm: boolean,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;
  const outline = '#241712';
  const skin = skinTone || '#b8825c';
  const skinDark = shadeHex(skin, -0.16);
  const skinLight = shadeHex(skin, 0.12);
  const cuff = clothingColor || '#244238';
  const cuffDark = shadeHex(cuff, -0.18);

  const cx = 128;

  if (includeForearm) {
    drawRoundedRect(ctx, cx - 34, 270, 68, 108, 16);
    ctx.fillStyle = cuff;
    ctx.fill();
    ctx.fillStyle = cuffDark;
    ctx.fillRect(cx + 8, 274, 24, 98);
    ctx.lineWidth = 4;
    ctx.strokeStyle = outline;
    ctx.stroke();

    drawRoundedRect(ctx, cx - 24, 178, 48, 100, 14);
    ctx.fillStyle = skin;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = outline;
    ctx.stroke();
  }

  const palmY = includeForearm ? 105 : 148;
  drawRoundedRect(ctx, cx - 34, palmY, 68, 86, 24);
  ctx.fillStyle = skin;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = outline;
  ctx.stroke();

  const curl = THREE.MathUtils.clamp(grip, 0, 1);
  const fXs = [-23, -8, 8, 23];
  const fLs = [56, 66, 60, 48];
  fXs.forEach((fx, i) => {
    const fl = fLs[i] * (1 - curl * 0.42);
    ctx.save();
    ctx.translate(cx + fx * side, palmY + 8);
    ctx.rotate((i - 1.5) * 0.08 * side);
    drawRoundedRect(ctx, -7, -fl, 14, fl + 8, 7);
    ctx.fillStyle = i % 2 === 0 ? skin : skinLight;
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = outline;
    ctx.stroke();
    drawRoundedRect(ctx, -4.5, -fl + 3, 9, 9, 3);
    ctx.fillStyle = skinLight;
    ctx.fill();
    ctx.restore();
  });

  ctx.save();
  ctx.translate(cx - 32 * side, palmY + 46);
  ctx.rotate(side * (-0.58 + curl * 0.28));
  drawRoundedRect(ctx, -9, -46, 18, 52, 9);
  ctx.fillStyle = skinDark;
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = outline;
  ctx.stroke();
  ctx.restore();

  return canvas;
}

export function createFirstPerson2DArmRig(custom: CharacterCustomization): FirstPersonArmRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  const root = new THREE.Group();
  root.visible = false;

  const upperArmBone = new THREE.Bone();
  const forearmBone = new THREE.Bone();
  const handBone = new THREE.Bone();
  upperArmBone.add(forearmBone);
  forearmBone.add(handBone);
  root.add(upperArmBone);

  const gripSocket = new THREE.Object3D();
  handBone.add(gripSocket);

  const openCanvas = paint2DHandCanvas(-1, custom.skinTone, custom.clothingColor, 0.25, true);
  const gripCanvas = paint2DHandCanvas(-1, custom.skinTone, custom.clothingColor, 0.88, true);

  const openTex = track(new THREE.CanvasTexture(openCanvas));
  openTex.colorSpace = THREE.SRGBColorSpace;
  const gripTex = track(new THREE.CanvasTexture(gripCanvas));
  gripTex.colorSpace = THREE.SRGBColorSpace;

  const mat = track(
    new THREE.MeshBasicMaterial({
      map: gripTex,
      transparent: true,
      alphaTest: 0.2,
      side: THREE.DoubleSide,
    }),
  );
  const handPlane = new THREE.Mesh(track(new THREE.PlaneGeometry(0.24, 0.36)), mat);
  handPlane.position.set(-0.02, -0.17, -0.35);
  handPlane.rotation.set(-0.68, 0.08, -0.14);
  root.add(handPlane);

  const dummyMesh = new THREE.Mesh();
  const dummyGroup = new THREE.Group();

  return {
    root,
    skeleton: new THREE.Skeleton([upperArmBone, forearmBone, handBone]),
    upperArmBone,
    forearmBone,
    handBone,
    gripSocket,
    thumbBone: new THREE.Bone(),
    fingerBones: [],
    cupMesh: dummyGroup,
    snackMesh: dummyMesh,
    setFingerGrip: (gripAmount: number) => {
      mat.map = gripAmount > 0.55 ? gripTex : openTex;
      mat.needsUpdate = true;
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

function paint2DBackHandCanvas(
  side: 1 | -1,
  skinTone: string,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 240;
  const ctx = canvas.getContext('2d')!;
  const outline = '#241712';
  const skin = skinTone || '#b8825c';
  const skinDark = shadeHex(skin, -0.2);
  const skinLight = shadeHex(skin, 0.1);

  const cx = 96;
  const palmY = 126;

  // Shaded palm behind cards
  drawRoundedRect(ctx, cx - 32, palmY, 64, 78, 22);
  const palmGrad = ctx.createLinearGradient(cx - 32, palmY, cx + 32, palmY + 78);
  palmGrad.addColorStop(0, skin);
  palmGrad.addColorStop(1, skinDark);
  ctx.fillStyle = palmGrad;
  ctx.fill();
  ctx.lineWidth = 3.8;
  ctx.strokeStyle = outline;
  ctx.stroke();

  // 4 fingers extending upward behind the cards
  const fXs = [-21, -7, 7, 21];
  const fLs = [68, 82, 74, 58];
  fXs.forEach((fx, i) => {
    const fl = fLs[i];
    ctx.save();
    ctx.translate(cx + fx * side, palmY + 8);
    ctx.rotate((i - 1.5) * 0.095 * side);
    drawRoundedRect(ctx, -6.5, -fl, 13, fl + 8, 6.5);
    ctx.fillStyle = i % 2 === 0 ? skin : skinLight;
    ctx.fill();
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = outline;
    ctx.stroke();
    ctx.restore();
  });

  return canvas;
}

function paint2DFrontThumbCanvas(
  side: 1 | -1,
  skinTone: string,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 180;
  const ctx = canvas.getContext('2d')!;
  const outline = '#241712';
  const skin = skinTone || '#b8825c';
  const skinDark = shadeHex(skin, -0.16);
  const skinLight = shadeHex(skin, 0.16);

  const cx = 80;
  const baseY = 132;

  // Rounded thenar base gripping lower outer edge
  ctx.beginPath();
  ctx.ellipse(cx - 14 * side, baseY, 26, 22, side * 0.25, 0, Math.PI * 2);
  ctx.fillStyle = skinDark;
  ctx.fill();
  ctx.lineWidth = 3.4;
  ctx.strokeStyle = outline;
  ctx.stroke();

  // Articulated thumb pressing inward & upward onto lower front corner of cards
  ctx.save();
  ctx.translate(cx - 6 * side, baseY - 12);
  ctx.rotate(side * 0.44);
  drawRoundedRect(ctx, -13, -68, 26, 76, 13);
  const thumbGrad = ctx.createLinearGradient(-13, -68, 13, 0);
  thumbGrad.addColorStop(0, skinLight);
  thumbGrad.addColorStop(0.65, skin);
  thumbGrad.addColorStop(1, skinDark);
  ctx.fillStyle = thumbGrad;
  ctx.fill();
  ctx.lineWidth = 3.6;
  ctx.strokeStyle = outline;
  ctx.stroke();

  // Subtle knuckle crease
  ctx.beginPath();
  ctx.moveTo(-7, -30);
  ctx.quadraticCurveTo(0, -27, 7, -30);
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = 'rgba(36, 23, 18, 0.38)';
  ctx.stroke();

  // Natural thumbnail
  drawRoundedRect(ctx, -7.5, -62, 15, 16, 6);
  ctx.fillStyle = shadeHex(skin, 0.28);
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = 'rgba(36, 23, 18, 0.35)';
  ctx.stroke();
  ctx.restore();

  return canvas;
}

const _segUp = new THREE.Vector3(0, 1, 0);
const _segDir = new THREE.Vector3();
const _segMid = new THREE.Vector3();

function orientLimbSegment(
  mesh: THREE.Mesh,
  start: THREE.Vector3,
  end: THREE.Vector3,
  baseLength: number,
): void {
  _segDir.subVectors(end, start);
  const len = Math.max(0.02, _segDir.length());
  _segMid.addVectors(start, end).multiplyScalar(0.5);
  mesh.position.copy(_segMid);
  _segDir.normalize();
  mesh.quaternion.setFromUnitVectors(_segUp, _segDir);
  mesh.scale.set(1, len / baseLength, 1);
}

export function createFirstPerson2DCardHandsRig(
  custom: CharacterCustomization,
): FirstPersonCardHandsRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  const root = new THREE.Group();
  root.visible = false;

  const buildScale =
    custom.bodyBuild === 'broad' ? 1.12 : custom.bodyBuild === 'slim' ? 0.9 : 1.0;
  const clothColor = custom.clothingColor || '#e8e0cf';
  const skinColor = custom.skinTone || '#b8825c';
  const isShortSleeve = custom.clothing === 'tshirt';

  const sleeveMat = track(
    new THREE.MeshStandardMaterial({ color: clothColor, roughness: 0.85, metalness: 0.02 }),
  );
  const forearmMat = track(
    new THREE.MeshStandardMaterial({
      color: isShortSleeve ? skinColor : clothColor,
      roughness: 0.8,
      metalness: 0.02,
    }),
  );
  const cuffMat = track(
    new THREE.MeshStandardMaterial({
      color: shadeHex(clothColor, -0.18),
      roughness: 0.86,
    }),
  );
  const skinMat = track(
    new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.78, metalness: 0.02 }),
  );

  const upperLen = 0.28;
  const foreLen = 0.25;
  const upperGeo = track(new THREE.CylinderGeometry(0.044 * buildScale, 0.039 * buildScale, upperLen, 12));
  const foreGeo = track(new THREE.CylinderGeometry(0.037 * buildScale, 0.027 * buildScale, foreLen, 12));
  const jointGeo = track(new THREE.SphereGeometry(0.043 * buildScale, 12, 10));
  const elbowGeo = track(new THREE.SphereGeometry(0.036 * buildScale, 10, 8));
  const wristGeo = track(new THREE.CylinderGeometry(0.029 * buildScale, 0.027 * buildScale, 0.028, 10));

  interface SideArmBundle {
    group: THREE.Group;
    side: 1 | -1;
    shoulderMesh: THREE.Mesh;
    upperMesh: THREE.Mesh;
    elbowMesh: THREE.Mesh;
    foreMesh: THREE.Mesh;
    wristMesh: THREE.Mesh;
    handPivot: THREE.Group;
    backHandPlane: THREE.Mesh;
    frontThumbPlane: THREE.Mesh;
    curWrist: THREE.Vector3;
    curElbow: THREE.Vector3;
  }

  const buildSideArm = (side: 1 | -1): SideArmBundle => {
    const group = new THREE.Group();

    const shoulderMesh = new THREE.Mesh(jointGeo, sleeveMat);
    shoulderMesh.castShadow = true;
    const upperMesh = new THREE.Mesh(upperGeo, sleeveMat);
    upperMesh.castShadow = true;
    const elbowMesh = new THREE.Mesh(elbowGeo, isShortSleeve ? skinMat : sleeveMat);
    elbowMesh.castShadow = true;
    const foreMesh = new THREE.Mesh(foreGeo, forearmMat);
    foreMesh.castShadow = true;
    const wristMesh = new THREE.Mesh(wristGeo, isShortSleeve ? skinMat : cuffMat);

    const handPivot = new THREE.Group();

    // 1. Rear palm & 4 fingers positioned behind the card fan
    const backTex = track(new THREE.CanvasTexture(paint2DBackHandCanvas(side, skinColor)));
    backTex.colorSpace = THREE.SRGBColorSpace;
    const backHandPlane = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.115, 0.145)),
      track(
        new THREE.MeshBasicMaterial({
          map: backTex,
          transparent: true,
          alphaTest: 0.2,
          side: THREE.DoubleSide,
        }),
      ),
    );
    // Offset slightly on -cardNormal side (behind cards, toward table)
    backHandPlane.position.set(0, 0.022, -0.026);
    backHandPlane.rotation.set(-0.56, side * -0.14, side * 0.24);
    handPivot.add(backHandPlane);

    // 2. Front articulated thumb pressing onto the lower outer front corners of the cards
    const thumbTex = track(new THREE.CanvasTexture(paint2DFrontThumbCanvas(side, skinColor)));
    thumbTex.colorSpace = THREE.SRGBColorSpace;
    const frontThumbPlane = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.088, 0.098)),
      track(
        new THREE.MeshBasicMaterial({
          map: thumbTex,
          transparent: true,
          alphaTest: 0.2,
          side: THREE.DoubleSide,
        }),
      ),
    );
    // Offset slightly on +cardNormal side (front of outer cards facing player's eyes!)
    frontThumbPlane.position.set(side * 0.008, 0.024, 0.016);
    frontThumbPlane.rotation.set(-0.58, side * -0.14, side * 0.18);
    handPivot.add(frontThumbPlane);

    group.add(shoulderMesh, upperMesh, elbowMesh, foreMesh, wristMesh, handPivot);
    root.add(group);

    return {
      group,
      side,
      shoulderMesh,
      upperMesh,
      elbowMesh,
      foreMesh,
      wristMesh,
      handPivot,
      backHandPlane,
      frontThumbPlane,
      curWrist: new THREE.Vector3(-side * 0.11, 1.07, 0.97),
      curElbow: new THREE.Vector3(-side * 0.21, 0.9, 1.15),
    };
  };

  // side = 1 -> screen left (-X), side = -1 -> screen right (+X)
  const leftBundle = buildSideArm(1);
  const rightBundle = buildSideArm(-1);

  const _tmpShoulder = new THREE.Vector3();
  const _tmpElbow = new THREE.Vector3();
  const _tmpWrist = new THREE.Vector3();
  const _tmpWristDir = new THREE.Vector3();

  const updatePose = (
    handCount: number,
    rightBusy: boolean,
    elapsed: number,
    delta: number,
    animMult: number,
    mode: 'cards' | 'shuffle_table' = 'cards',
    modeTime = 0,
  ): void => {
    const isShufflingTable = mode === 'shuffle_table';
    const hasCards = handCount > 0;
    const breathY = Math.sin(elapsed * 2.1) * 0.004 * animMult;
    const cardSpreadX = hasCards
      ? THREE.MathUtils.clamp(0.068 + Math.min(8, handCount) * 0.0065, 0.075, 0.12)
      : 0.155;

    const updateOneSide = (b: SideArmBundle, holding: boolean, isLeft: boolean) => {
      const sideSign = isLeft ? -1 : 1;

      if (isShufflingTable) {
        // Dealer leans slightly forward, two hands reach onto the table deck halves
        const t = THREE.MathUtils.clamp(modeTime, 0, 1.9);
        const reachP = THREE.MathUtils.smoothstep(t, 0, 0.25);
        const settleOut = 1 - THREE.MathUtils.smoothstep(t, 1.65, 1.9);
        const activeReach = reachP * settleOut;

        _tmpShoulder.set(
          sideSign * (0.18 * buildScale),
          1.015 + breathY + activeReach * 0.02,
          THREE.MathUtils.lerp(1.405, 1.24, activeReach),
        );

        let wristOffsetX = 0.138;
        let wristLiftY = 0;
        let wristZ = 0.49;

        if (t < 0.48) {
          // Stage 1: Hands grasp deck and split halves apart to left and right
          const splitP = THREE.MathUtils.smoothstep(t, 0.08, 0.44);
          wristOffsetX = THREE.MathUtils.lerp(0.075, 0.165, splitP);
          wristLiftY = Math.sin(splitP * Math.PI) * 0.025;
          wristZ = 0.485;
        } else if (t < 1.48) {
          // Stage 2: Two hands riffle and interleave both halves back together
          const mixT = t - 0.48;
          const gatherP = THREE.MathUtils.smoothstep(mixT, 0.12, 0.96);
          const wavePhase = mixT * 14 + (isLeft ? 0 : Math.PI);
          wristOffsetX = THREE.MathUtils.lerp(0.165, 0.082, gatherP) + Math.sin(wavePhase) * 0.016;
          wristLiftY = 0.014 + Math.max(0, Math.cos(wavePhase)) * 0.022;
          wristZ = 0.485 + Math.sin(mixT * 9 + (isLeft ? 0.5 : -0.5)) * 0.012;
        } else {
          // Stage 3: Square up the neat shuffled stack and pull hands slightly back
          const sqP = THREE.MathUtils.smoothstep(t, 1.48, 1.72);
          wristOffsetX = THREE.MathUtils.lerp(0.082, 0.095, sqP);
          wristLiftY = Math.sin(sqP * Math.PI) * 0.015;
          wristZ = THREE.MathUtils.lerp(0.49, 0.56, THREE.MathUtils.smoothstep(t, 1.65, 1.9));
        }

        _tmpWrist.set(
          sideSign * wristOffsetX,
          0.785 + wristLiftY + breathY * 0.4,
          wristZ,
        );
        _tmpElbow.set(
          sideSign * (0.255 * buildScale),
          0.895 + breathY * 0.4,
          0.89,
        );
      } else {
        // Shoulder anchored right onto Seat 0's torso top sides
        const sx = sideSign * (0.174 * buildScale);
        const sy = 1.005 + breathY;
        const sz = 1.405;
        _tmpShoulder.set(sx, sy, sz);

        if (holding) {
          const shiftToCenter = isLeft && rightBusy ? 0.048 : 0;
          const wx = isLeft ? -cardSpreadX + shiftToCenter : cardSpreadX;
          const wy = 1.068 + breathY * 0.6;
          const wz = 0.968;
          _tmpWrist.set(wx, wy, wz);
          _tmpElbow.set(sideSign * (0.215 * buildScale), 0.9 + breathY * 0.5, 1.155);
        } else {
          // Empty-hand natural relaxed resting posture on lap / armrest
          _tmpWrist.set(sideSign * (0.16 * buildScale), 0.64 + breathY * 0.4, 1.02);
          _tmpElbow.set(sideSign * (0.22 * buildScale), 0.8 + breathY * 0.5, 1.24);
        }
      }

      const dampK = Math.min(1, delta * (isShufflingTable ? 18 : 14));
      b.curElbow.lerp(_tmpElbow, dampK);
      b.curWrist.lerp(_tmpWrist, dampK);

      b.shoulderMesh.position.copy(_tmpShoulder);
      b.elbowMesh.position.copy(b.curElbow);

      orientLimbSegment(b.upperMesh, _tmpShoulder, b.curElbow, upperLen);
      orientLimbSegment(b.foreMesh, b.curElbow, b.curWrist, foreLen);

      _tmpWristDir.subVectors(b.curWrist, b.curElbow).normalize();
      b.wristMesh.position.copy(b.curWrist).addScaledVector(_tmpWristDir, -0.01);
      b.wristMesh.quaternion.setFromUnitVectors(_segUp, _tmpWristDir);

      b.handPivot.position.copy(b.curWrist);
      if (isShufflingTable) {
        b.handPivot.rotation.set(-0.88, sideSign * 0.25, sideSign * -0.45);
        b.backHandPlane.visible = true;
        b.frontThumbPlane.visible = false;
      } else {
        b.handPivot.rotation.set(0, 0, 0);
        b.backHandPlane.visible = holding;
        b.frontThumbPlane.visible = holding;
      }
    };

    root.visible = true;
    leftBundle.group.visible = true;
    rightBundle.group.visible = isShufflingTable || !rightBusy;

    updateOneSide(leftBundle, hasCards, true);
    updateOneSide(rightBundle, isShufflingTable || (hasCards && !rightBusy), false);
  };

  return {
    root,
    leftGroup: leftBundle.group,
    rightGroup: rightBundle.group,
    updatePose,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

/**
 * Crisp 2D Animated Servant Character for Tea & Snack Delivery
 */
interface Servant2DState {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  texture: THREE.CanvasTexture;
  plane: THREE.Mesh;
  texAccum: number;
}

export function createServant2DCharacter(): ServantRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  const root = new THREE.Group();
  root.visible = false;

  const torso = new THREE.Group();
  const chest = new THREE.Group();
  const head = new THREE.Group();
  const leftLeg = new THREE.Group();
  const rightLeg = new THREE.Group();
  const leftArm = new THREE.Group();
  const rightArm = new THREE.Group();
  const trayAnchor = new THREE.Group();
  trayAnchor.position.set(0, 1.02, 0.42);
  root.add(torso, chest, head, leftLeg, rightLeg, leftArm, rightArm, trayAnchor);

  const canvas = document.createElement('canvas');
  canvas.width = 400;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;
  const texture = track(new THREE.CanvasTexture(canvas));
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;

  const plane = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.95, 1.56)),
    track(
      new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        alphaTest: 0.25,
        side: THREE.DoubleSide,
      }),
    ),
  );
  plane.position.set(0, 0.78, 0);
  root.add(plane);

  const dummyMesh = new THREE.Mesh();
  const dummyGroup = new THREE.Group();

  const rig: ServantRig & { __s2d?: Servant2DState } = {
    root,
    torso,
    chest,
    head,
    leftUpperEyelid: dummyMesh,
    rightUpperEyelid: dummyMesh,
    leftLeg,
    rightLeg,
    leftShin: dummyGroup,
    rightShin: dummyGroup,
    leftFoot: dummyGroup,
    rightFoot: dummyGroup,
    leftArm,
    rightArm,
    leftForearm: dummyGroup,
    rightForearm: dummyGroup,
    leftHandRig: {
      handGroup: dummyGroup,
      palmMesh: dummyMesh,
      gripSocket: dummyGroup,
      thumb: { mcp: dummyGroup },
      index: { mcp: dummyGroup },
      middle: { mcp: dummyGroup },
      ring: { mcp: dummyGroup },
      pinky: { mcp: dummyGroup },
    },
    rightHandRig: {
      handGroup: dummyGroup,
      palmMesh: dummyMesh,
      gripSocket: dummyGroup,
      thumb: { mcp: dummyGroup },
      index: { mcp: dummyGroup },
      middle: { mcp: dummyGroup },
      ring: { mcp: dummyGroup },
      pinky: { mcp: dummyGroup },
    },
    trayAnchor,
    blinkTimer: 2.0,
    blinkProgress: 0,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };

  rig.__s2d = { canvas, ctx, texture, plane, texAccum: 1 };
  return rig;
}

export function updateServant2DCharacter(
  servant: ServantRig,
  elapsed: number,
  delta: number,
  cameraPosition: THREE.Vector3,
): void {
  const s2d = (servant as ServantRig & { __s2d?: Servant2DState }).__s2d;
  if (!s2d || !servant.root.visible) return;

  const dx = cameraPosition.x - servant.root.position.x;
  const dz = cameraPosition.z - servant.root.position.z;
  const worldYaw = Math.atan2(dx, dz);
  s2d.plane.rotation.y = worldYaw - servant.root.rotation.y;

  // Eye blink progression
  servant.blinkTimer -= delta;
  if (servant.blinkTimer <= 0) {
    servant.blinkProgress += delta * 10;
    if (servant.blinkProgress >= 1) {
      servant.blinkProgress = 0;
      servant.blinkTimer = 2.4 + Math.random() * 3.0;
    }
  }

  s2d.texAccum += delta;
  if (s2d.texAccum < 1 / 30) return;
  s2d.texAccum = 0;

  const { ctx, canvas } = s2d;
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  const mode = (servant.root.userData.servantMode as 'tray' | 'shoo_cat' | 'carry_cat' | 'door_peek' | undefined) ?? 'tray';

  const outline = '#241712';
  const skin = '#a97450';
  const skinShadow = '#875739';
  const skinLight = '#c4916c';
  const shirt = '#f0eadb';
  const shirtShadow = '#d6cdb8';
  const vest = '#224938';
  const vestShadow = '#163326';
  const pant = '#2b343b';
  const hair = '#1b1614';

  const stride = servant.leftLeg.rotation.x;
  const lean = servant.torso.rotation.x;
  const bob = Math.abs(stride) * 14;
  const cx = W / 2;
  const topY = 174 + lean * 24 - bob * 0.35;

  // Floor contact shadow
  ctx.save();
  ctx.fillStyle = 'rgba(10, 14, 11, 0.3)';
  ctx.beginPath();
  ctx.ellipse(cx, topY + 394, 56, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Articulated trousers + knees + leather shoes
  [-1, 1].forEach((side) => {
    const legSwing = (side < 0 ? stride : -stride) * 34;
    const kneeX = cx + side * 24 + legSwing * 0.25;
    const footX = cx + side * 26 + legSwing * 0.55;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx + side * 12, topY + 206);
    ctx.lineTo(cx + side * 40, topY + 206);
    ctx.lineTo(footX + 12, topY + 378);
    ctx.lineTo(footX - 12, topY + 378);
    ctx.closePath();
    ctx.fillStyle = side < 0 ? shadeHex(pant, -0.1) : pant;
    ctx.fill();
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = outline;
    ctx.stroke();

    // Subtle knee fold crease
    ctx.beginPath();
    ctx.moveTo(kneeX - 8, topY + 292);
    ctx.quadraticCurveTo(kneeX, topY + 296, kneeX + 8, topY + 292);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(20, 24, 28, 0.45)';
    ctx.stroke();

    // Shoe
    drawRoundedRect(ctx, footX - 18, topY + 374, 38, 19, 8);
    ctx.fillStyle = '#3a261a';
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1b120d';
    ctx.fillRect(footX - 17, topY + 388, 36, 4);
    ctx.restore();
  });

  // Kurta + Neat Bangladeshi Baithak Vest & Waist Sash
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - 56, topY + 14);
  ctx.quadraticCurveTo(cx, topY - 4, cx + 56, topY + 14);
  ctx.lineTo(cx + 58, topY + 218);
  ctx.quadraticCurveTo(cx, topY + 228, cx - 58, topY + 218);
  ctx.closePath();
  ctx.fillStyle = shirt;
  ctx.fill();

  // Shirt shadow side
  ctx.beginPath();
  ctx.moveTo(cx + 22, topY + 6);
  ctx.lineTo(cx + 56, topY + 14);
  ctx.lineTo(cx + 58, topY + 218);
  ctx.lineTo(cx + 24, topY + 222);
  ctx.closePath();
  ctx.fillStyle = shirtShadow;
  ctx.fill();

  // Open green/gold trimmed servant waistcoat over kurta
  [-1, 1].forEach((side) => {
    ctx.beginPath();
    ctx.moveTo(cx + side * 12, topY + 8);
    ctx.lineTo(cx + side * 48, topY + 16);
    ctx.lineTo(cx + side * 52, topY + 190);
    ctx.lineTo(cx + side * 10, topY + 190);
    ctx.closePath();
    ctx.fillStyle = side > 0 ? vestShadow : vest;
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = outline;
    ctx.stroke();
  });

  // Collar + center buttons
  drawRoundedRect(ctx, cx - 18, topY - 2, 36, 14, 5);
  ctx.fillStyle = '#faf5ea';
  ctx.fill();
  ctx.stroke();
  for (let b = 0; b < 3; b++) {
    ctx.beginPath();
    ctx.arc(cx, topY + 28 + b * 24, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#d4a843';
    ctx.fill();
  }

  // Waist sash
  drawRoundedRect(ctx, cx - 57, topY + 184, 114, 22, 6);
  ctx.fillStyle = '#7a2f22';
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = outline;
  ctx.stroke();

  // Outer torso contour
  ctx.beginPath();
  ctx.moveTo(cx - 56, topY + 14);
  ctx.quadraticCurveTo(cx, topY - 4, cx + 56, topY + 14);
  ctx.lineTo(cx + 58, topY + 218);
  ctx.quadraticCurveTo(cx, topY + 228, cx - 58, topY + 218);
  ctx.closePath();
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = outline;
  ctx.stroke();
  ctx.restore();

  // Neck
  ctx.save();
  drawRoundedRect(ctx, cx - 15, topY - 30, 30, 38, 10);
  ctx.fillStyle = skin;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx, topY - 14, 14, 8, 0, 0, Math.PI);
  ctx.fillStyle = skinShadow;
  ctx.fill();
  drawRoundedRect(ctx, cx - 15, topY - 30, 30, 38, 10);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = outline;
  ctx.stroke();
  ctx.restore();

  // Detailed Expressive Head
  const headY = topY - 64;
  ctx.save();
  ctx.translate(cx, headY);
  ctx.rotate(servant.head.rotation.y * 0.14);

  // Ears
  [-1, 1].forEach((side) => {
    ctx.beginPath();
    ctx.ellipse(side * 38, 3, 7, 11, 0, 0, Math.PI * 2);
    ctx.fillStyle = skin;
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = outline;
    ctx.stroke();
  });

  // Shaded face
  const faceGrad = ctx.createRadialGradient(-10, -10, 6, 0, 4, 48);
  faceGrad.addColorStop(0, skinLight);
  faceGrad.addColorStop(0.65, skin);
  faceGrad.addColorStop(1, skinShadow);
  ctx.beginPath();
  ctx.ellipse(0, 0, 37, 44, 0, 0, Math.PI * 2);
  ctx.fillStyle = faceGrad;
  ctx.fill();
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = outline;
  ctx.stroke();

  // Hair cap + parting
  ctx.beginPath();
  ctx.moveTo(-36, -12);
  ctx.quadraticCurveTo(-36, -46, 0, -47);
  ctx.quadraticCurveTo(36, -46, 36, -12);
  ctx.quadraticCurveTo(16, -28, -4, -22);
  ctx.quadraticCurveTo(-20, -24, -36, -12);
  ctx.closePath();
  ctx.fillStyle = hair;
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = outline;
  ctx.stroke();

  // Eyes with blinking, sclera & specular dot
  const blink = servant.blinkProgress > 0 ? Math.sin(servant.blinkProgress * Math.PI) : 0;
  [-13.5, 13.5].forEach((ex) => {
    const ey = -4;
    if (blink > 0.65) {
      ctx.beginPath();
      ctx.moveTo(ex - 6, ey);
      ctx.quadraticCurveTo(ex, ey + 3, ex + 6, ey);
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = outline;
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.ellipse(ex, ey, 6.8, 5.4 * (1 - blink * 0.7), 0, 0, Math.PI * 2);
      ctx.fillStyle = '#fcfaf4';
      ctx.fill();
      ctx.lineWidth = 1.9;
      ctx.strokeStyle = outline;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(ex, ey + 0.4, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = '#1b1411';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(ex - 1.1, ey - 1, 1.1, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }
    // Eyebrow
    ctx.beginPath();
    ctx.moveTo(ex - 7, ey - 10);
    ctx.quadraticCurveTo(ex, ey - 12.5, ex + 7, ey - 10);
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = hair;
    ctx.stroke();
  });

  // Nose & neat mustache + warm smile
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(3, 9, -1, 11);
  ctx.lineWidth = 2.1;
  ctx.strokeStyle = skinShadow;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0, 14);
  ctx.quadraticCurveTo(-9, 13, -14, 18);
  ctx.quadraticCurveTo(-6, 18, 0, 16.5);
  ctx.quadraticCurveTo(6, 18, 14, 18);
  ctx.quadraticCurveTo(9, 13, 0, 14);
  ctx.fillStyle = hair;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-10, 23);
  ctx.quadraticCurveTo(0, 29 + Math.abs(Math.sin(elapsed * 3.5)) * 1.5, 10, 23);
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = outline;
  ctx.stroke();
  ctx.restore();

  // Continuous seamless 2-bone bent arms tailored to servant task mode
  [-1, 1].forEach((side) => {
    const sx = cx + side * 50;
    const sy = topY + 24;
    let ex = cx + side * 66;
    let ey = topY + 86;
    let hx = cx + side * 42;
    let hy = topY + 124 + lean * 24;

    if (mode === 'shoo_cat' && side > 0) {
      const wave = Math.sin(elapsed * 11) * 28;
      ex = cx + 76;
      ey = topY + 56;
      hx = cx + 92 + wave;
      hy = topY + 46 - Math.abs(wave) * 0.4;
    } else if (mode === 'carry_cat') {
      ex = cx + side * 56;
      ey = topY + 88;
      hx = cx + side * 24;
      hy = topY + 108;
    } else if (mode === 'door_peek') {
      ex = cx + side * 58;
      ey = topY + 94;
      hx = side < 0 ? cx - 44 : cx + 62;
      hy = side < 0 ? topY + 148 : topY + 82;
    }

    const armPose: LimbPose2D = {
      shoulderX: sx,
      shoulderY: sy,
      elbowX: ex,
      elbowY: ey,
      handX: hx,
      handY: hy,
      handAngle: mode === 'shoo_cat' && side > 0 ? 0.35 : -side * 0.25,
      grip: mode === 'shoo_cat' && side > 0 ? 0.2 : 0.85,
      fingerSpread: 0.9,
      palmScale: 0.86,
    };
    drawArm2D(
      ctx,
      armPose,
      {
        gender: 'male',
        presetId: 'dhaka_uncle',
        clothing: 'shirt_pajama',
        clothingColor: shirt,
        hairStyle: 'short_parted',
        hairColor: hair,
        facialHair: 'moustache',
        skinTone: skin,
        bodyBuild: 'average',
      },
      'long',
      0,
    );
    drawHand2D(ctx, side > 0 ? 1 : -1, armPose, skin, 'none', 0);
  });

  s2d.texture.needsUpdate = true;
}

export interface FirstPersonBodyRig {
  root: THREE.Group;
  torsoGroup: THREE.Group;
  leftFootGroup: THREE.Group;
  rightFootGroup: THREE.Group;
  dispose: () => void;
}

function createTorsoFront2DTexture(custom: CharacterCustomization): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  const outline = '#241712';
  const cloth = custom.clothingColor || '#e8e0cf';
  const clothDark = shadeHex(cloth, -0.18);
  const clothLight = shadeHex(cloth, 0.14);
  const skin = custom.skinTone || '#b8825c';

  ctx.fillStyle = cloth;
  ctx.fillRect(0, 0, 256, 320);

  // Subtle side shading & bold comic seam
  ctx.fillStyle = clothDark;
  ctx.fillRect(0, 0, 24, 320);
  ctx.fillRect(232, 0, 24, 320);

  // Neck opening at top
  ctx.beginPath();
  ctx.ellipse(128, 12, 42, 22, 0, 0, Math.PI);
  ctx.fillStyle = skin;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = outline;
  ctx.stroke();

  if (custom.clothing === 'panjabi' || custom.clothing === 'lungi_kurta') {
    drawRoundedRect(ctx, 114, 18, 28, 138, 6);
    ctx.fillStyle = clothLight;
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = outline;
    ctx.stroke();

    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(128, 42 + i * 28, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#d8b04c';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = outline;
      ctx.stroke();
    }
  } else if (custom.clothing === 'shirt_pajama') {
    ctx.beginPath();
    ctx.moveTo(86, 12);
    ctx.lineTo(128, 56);
    ctx.lineTo(170, 12);
    ctx.lineWidth = 4;
    ctx.strokeStyle = outline;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(128, 56);
    ctx.lineTo(128, 310);
    ctx.lineWidth = 3;
    ctx.strokeStyle = outline;
    ctx.stroke();
  } else if (custom.clothing === 'saree' || custom.clothing === 'salwar_kameez') {
    ctx.beginPath();
    ctx.moveTo(32, 16);
    ctx.lineTo(185, 310);
    ctx.lineTo(230, 310);
    ctx.lineTo(82, 16);
    ctx.closePath();
    ctx.fillStyle = clothLight;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#d8b04c';
    ctx.stroke();
  }

  // Natural cloth fold creases
  ctx.strokeStyle = 'rgba(36, 23, 18, 0.25)';
  ctx.lineWidth = 3;
  [
    [54, 145, 92, 195],
    [198, 165, 162, 220],
    [76, 250, 122, 275],
  ].forEach(([x1, y1, x2, y2]) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) / 2, y1 + 18, x2, y2);
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLungiOrSareeLapTexture(custom: CharacterCustomization): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const isLungi = custom.clothing === 'lungi_kurta';
  const base = isLungi ? '#2d4e43' : shadeHex(custom.clothingColor || '#d46a6a', -0.14);

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  if (isLungi) {
    ctx.strokeStyle = 'rgba(235, 220, 175, 0.36)';
    ctx.lineWidth = 4;
    for (let x = 16; x < 256; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(20, 36, 30, 0.35)';
    ctx.lineWidth = 3;
    for (let y = 20; y < 256; y += 34) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#e0b852';
    ctx.fillRect(0, 226, 256, 20);
    ctx.strokeStyle = '#241712';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 252, 252);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * First-person seated body, lap, legs, and feet for Seat 0 so looking down
 * reveals the player sitting naturally on the Baithak chair.
 */
export function createFirstPerson2DBodyRig(
  custom: CharacterCustomization,
): FirstPersonBodyRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  const root = new THREE.Group();
  // Positioned cleanly on Seat 0 chair center (0, 0, 1.2)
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
        ? shadeHex(clothBase, -0.16)
        : custom.clothing === 'tshirt'
          ? '#324254'
          : '#dfd8c8';

  const torsoTex = track(createTorsoFront2DTexture(custom));
  const clothMat = track(
    new THREE.MeshStandardMaterial({
      color: clothBase,
      roughness: 0.88,
      metalness: 0.02,
    }),
  );
  const torsoFrontMat = track(
    new THREE.MeshStandardMaterial({
      map: torsoTex,
      roughness: 0.85,
      metalness: 0.02,
    }),
  );
  const legMat = track(
    new THREE.MeshStandardMaterial({
      color: legColor,
      roughness: 0.86,
      metalness: 0.02,
    }),
  );
  const skinMat = track(
    new THREE.MeshStandardMaterial({
      color: custom.skinTone || '#b8825c',
      roughness: 0.78,
      metalness: 0.02,
    }),
  );
  const shoeMat = track(
    new THREE.MeshStandardMaterial({
      color: isTraditional ? '#4b2d1d' : '#25282e',
      roughness: 0.65,
      metalness: 0.06,
    }),
  );
  const outlineMat = track(
    new THREE.MeshBasicMaterial({
      color: '#241712',
      side: THREE.BackSide,
    }),
  );

  // 1. Seated Torso / Chest leaning comfortably forward above lap (completely below camera y=1.66)
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.56, 0.13);
  torsoGroup.rotation.x = 0.22; // leans slightly forward (-Z) for natural card-table posture
  root.add(torsoGroup);

  const torsoW = 0.34 * buildScale;
  const torsoH = 0.54;
  const torsoD = 0.18 * buildScale;
  const torsoGeo = track(new THREE.BoxGeometry(torsoW, torsoH, torsoD));
  const torsoMesh = new THREE.Mesh(torsoGeo, [
    clothMat,
    clothMat,
    clothMat,
    clothMat,
    clothMat,
    torsoFrontMat, // -Z front facing table & visible from above
  ]);
  torsoMesh.position.set(0, torsoH * 0.5, 0);
  torsoMesh.castShadow = true;
  torsoGroup.add(torsoMesh);

  // Subtle ink outline shell for torso
  const torsoOutline = new THREE.Mesh(torsoGeo, outlineMat);
  torsoOutline.position.copy(torsoMesh.position);
  torsoOutline.scale.set(1.035, 1.02, 1.045);
  torsoGroup.add(torsoOutline);

  // 2. Seated Legs, Knees, Shins & Shoes resting on floor mat
  const leftFootGroup = new THREE.Group();
  const rightFootGroup = new THREE.Group();

  if (custom.clothing === 'lungi_kurta' || custom.clothing === 'saree') {
    const lapTex = track(createLungiOrSareeLapTexture(custom));
    const lapMat = track(
      new THREE.MeshStandardMaterial({
        map: lapTex,
        roughness: 0.88,
        metalness: 0.02,
      }),
    );

    // Horizontal lap section over thighs on chair seat
    const lapGeo = track(new THREE.BoxGeometry(0.35 * buildScale, 0.11, 0.41));
    const lapMesh = new THREE.Mesh(lapGeo, lapMat);
    lapMesh.position.set(0, 0.525, -0.06);
    lapMesh.castShadow = true;
    root.add(lapMesh);

    const lapOutline = new THREE.Mesh(lapGeo, outlineMat);
    lapOutline.position.copy(lapMesh.position);
    lapOutline.scale.set(1.03, 1.08, 1.025);
    root.add(lapOutline);

    // Front drape down toward ankles
    const drapeGeo = track(new THREE.BoxGeometry(0.33 * buildScale, 0.43, 0.12));
    const drapeMesh = new THREE.Mesh(drapeGeo, lapMat);
    drapeMesh.position.set(0, 0.31, -0.26);
    drapeMesh.rotation.x = -0.14; // tilts slightly forward so visible when looking straight down
    drapeMesh.castShadow = true;
    root.add(drapeMesh);

    const drapeOutline = new THREE.Mesh(drapeGeo, outlineMat);
    drapeOutline.position.copy(drapeMesh.position);
    drapeOutline.rotation.copy(drapeMesh.rotation);
    drapeOutline.scale.set(1.035, 1.02, 1.06);
    root.add(drapeOutline);
  } else {
    // Two distinct thighs, knees, and calves/shins
    [-1, 1].forEach((side) => {
      const lx = side * (0.102 * buildScale);
      const thighR = (isFemale ? 0.056 : 0.063) * buildScale;
      const shinR = (isFemale ? 0.044 : 0.05) * buildScale;

      // Thigh resting horizontally on cushion (z = +0.13 to -0.24)
      const thighGeo = track(new THREE.CapsuleGeometry(thighR, 0.32, 6, 10));
      const thighMesh = new THREE.Mesh(thighGeo, legMat);
      thighMesh.position.set(lx, 0.535, -0.065);
      thighMesh.rotation.x = Math.PI / 2;
      thighMesh.castShadow = true;
      root.add(thighMesh);

      const thighOut = new THREE.Mesh(thighGeo, outlineMat);
      thighOut.position.copy(thighMesh.position);
      thighOut.rotation.copy(thighMesh.rotation);
      thighOut.scale.setScalar(1.055);
      root.add(thighOut);

      // Knee cap sphere
      const kneeGeo = track(new THREE.SphereGeometry(thighR * 0.94, 10, 8));
      const kneeMesh = new THREE.Mesh(kneeGeo, legMat);
      kneeMesh.position.set(lx, 0.525, -0.245);
      root.add(kneeMesh);

      // Shin dropping downward and slightly forward (-Z) so visible looking down
      const shinGeo = track(new THREE.CapsuleGeometry(shinR, 0.36, 6, 10));
      const shinMesh = new THREE.Mesh(shinGeo, legMat);
      shinMesh.position.set(lx, 0.305, -0.282);
      shinMesh.rotation.x = -0.15;
      shinMesh.castShadow = true;
      root.add(shinMesh);

      const shinOut = new THREE.Mesh(shinGeo, outlineMat);
      shinOut.position.copy(shinMesh.position);
      shinOut.rotation.copy(shinMesh.rotation);
      shinOut.scale.setScalar(1.06);
      root.add(shinOut);
    });
  }

  // Ankles & Shoes/Sandals resting cleanly on floor mat
  ([-1, 1] as const).forEach((side) => {
    const lx = side * (0.105 * buildScale);
    const footGroup = side < 0 ? leftFootGroup : rightFootGroup;
    footGroup.position.set(lx, 0.0, -0.32);

    const ankleGeo = track(new THREE.CylinderGeometry(0.032, 0.03, 0.08, 10));
    const ankleMesh = new THREE.Mesh(ankleGeo, skinMat);
    ankleMesh.position.set(0, 0.075, 0.0);
    footGroup.add(ankleMesh);

    const shoeGeo = track(new THREE.BoxGeometry(0.088, 0.046, 0.195));
    const shoeMesh = new THREE.Mesh(shoeGeo, shoeMat);
    shoeMesh.position.set(0, 0.028, -0.052);
    shoeMesh.castShadow = true;
    footGroup.add(shoeMesh);

    const shoeOut = new THREE.Mesh(shoeGeo, outlineMat);
    shoeOut.position.copy(shoeMesh.position);
    shoeOut.scale.set(1.07, 1.1, 1.04);
    footGroup.add(shoeOut);

    if (!isTraditional) {
      const soleGeo = track(new THREE.BoxGeometry(0.092, 0.014, 0.2));
      const soleMat = track(
        new THREE.MeshStandardMaterial({ color: '#e6dfd1', roughness: 0.9 }),
      );
      const sole = new THREE.Mesh(soleGeo, soleMat);
      sole.position.set(0, 0.008, -0.052);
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

export function updateFirstPerson2DBodyRig(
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

  // Subtle natural foot tap, slightly livelier when laughing
  const tap =
    reaction === 'happy'
      ? Math.abs(Math.sin(elapsed * 8.5)) * 0.08 * amp
      : Math.max(0, Math.sin(elapsed * 2.6)) * 0.025 * amp;
  rig.leftFootGroup.rotation.x = tap;
  rig.rightFootGroup.rotation.x = 0;
}

