import * as THREE from 'three';
import { soundEngine } from '../audio/soundEngine.ts';
import type { ServantRig } from './characters.ts';
import type { RoomBuildResult } from './environments.ts';

export interface RoomLifeController {
  triggerCatVisit: () => void;
  isServantBusyForCat: () => boolean;
  update: (
    elapsed: number,
    delta: number,
    cameraPos: THREE.Vector3,
    servant: ServantRig,
    doorPivot: THREE.Group,
    teaServantBusy: boolean,
  ) => void;
  dispose: () => void;
}

type BirdStage = 'waiting' | 'flying_in' | 'perched' | 'flying_out';

type CatStage =
  | 'waiting'
  | 'window_hop_in'
  | 'prowling'
  | 'cat_window_out'
  | 'servant_enter'
  | 'servant_interact'
  | 'servant_exit';

const CAT_PROWL_POINTS: THREE.Vector3[] = [
  new THREE.Vector3(0.05, 0, -2.95),
  new THREE.Vector3(-1.55, 0, -2.25),
  new THREE.Vector3(-1.92, 0, -0.35),
  new THREE.Vector3(-1.72, 0, 1.72),
  new THREE.Vector3(0.25, 0, 2.02),
  new THREE.Vector3(1.82, 0, 1.48),
  new THREE.Vector3(1.88, 0, -0.85),
  new THREE.Vector3(1.25, 0, -2.35),
];

function paintBirdCanvas(
  ctx: CanvasRenderingContext2D,
  wingPhase: number,
  airborne: boolean,
  headTurn: number,
): void {
  ctx.clearRect(0, 0, 128, 128);
  ctx.save();
  ctx.translate(64, 70);

  // Thin legs when perched
  if (!airborne) {
    ctx.strokeStyle = '#3b2c22';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-6, 12);
    ctx.lineTo(-9, 26);
    ctx.lineTo(-14, 27);
    ctx.moveTo(6, 12);
    ctx.lineTo(8, 26);
    ctx.lineTo(2, 27);
    ctx.stroke();
  }

  // Tail feathers
  ctx.fillStyle = '#2d2520';
  ctx.beginPath();
  ctx.moveTo(14, 2);
  ctx.lineTo(44, -14);
  ctx.lineTo(42, -3);
  ctx.lineTo(14, 10);
  ctx.closePath();
  ctx.fill();

  // Plump sparrow / bulbuli body
  const bodyGrad = ctx.createRadialGradient(-4, 0, 4, 0, 4, 24);
  bodyGrad.addColorStop(0, '#c89b6b');
  bodyGrad.addColorStop(1, '#7c5334');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(0, 4, 20, 14, -0.18, 0, Math.PI * 2);
  ctx.fill();

  // Cream breast
  ctx.fillStyle = '#efe5d6';
  ctx.beginPath();
  ctx.ellipse(-6, 8, 12, 8, -0.1, 0, Math.PI * 2);
  ctx.fill();

  // Animated wing
  const flapY = airborne ? Math.sin(wingPhase) * 20 - 8 : 2;
  ctx.fillStyle = '#5c3c24';
  ctx.beginPath();
  ctx.moveTo(-2, 0);
  ctx.quadraticCurveTo(10, flapY - 12, 26, flapY);
  ctx.quadraticCurveTo(12, 10, -2, 8);
  ctx.closePath();
  ctx.fill();

  // Head + crest + beak
  ctx.save();
  ctx.translate(-14, -10);
  ctx.rotate(headTurn * 0.25);
  ctx.fillStyle = '#3a271b';
  ctx.beginPath();
  ctx.arc(0, 0, 10, 0, Math.PI * 2);
  ctx.fill();
  // Cute bulbul crest
  ctx.beginPath();
  ctx.moveTo(-2, -9);
  ctx.quadraticCurveTo(4, -20, 9, -12);
  ctx.lineTo(4, -7);
  ctx.closePath();
  ctx.fill();

  // White cheek patch & eye
  ctx.fillStyle = '#f5efe6';
  ctx.beginPath();
  ctx.ellipse(1, 2, 4.5, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111111';
  ctx.beginPath();
  ctx.arc(-4, -2, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-4.6, -2.7, 0.7, 0, Math.PI * 2);
  ctx.fill();

  // Beak
  ctx.fillStyle = '#d9982c';
  ctx.beginPath();
  ctx.moveTo(-9, -2);
  ctx.lineTo(-19, 1);
  ctx.lineTo(-9, 3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function paintCatCanvas(
  ctx: CanvasRenderingContext2D,
  walkPhase: number,
  tailPhase: number,
  headNod: number,
  carried: boolean,
): void {
  ctx.clearRect(0, 0, 256, 200);
  ctx.save();
  ctx.translate(128, 134);

  const strideA = carried ? 0.25 : Math.sin(walkPhase) * 0.48;
  const strideB = carried ? -0.25 : Math.sin(walkPhase + Math.PI) * 0.48;

  // Expressive curling tail
  ctx.save();
  ctx.translate(42, -24);
  ctx.strokeStyle = '#c47c3e';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  const tailTipX = 32 + Math.sin(tailPhase) * 14;
  const tailTipY = -36 + Math.cos(tailPhase * 0.7) * 8;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(28, -12, tailTipX, tailTipY);
  ctx.stroke();
  // Tail stripes
  ctx.strokeStyle = '#6b3b18';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(18, -14);
  ctx.lineTo(24, -10);
  ctx.moveTo(tailTipX - 4, tailTipY + 6);
  ctx.lineTo(tailTipX + 2, tailTipY + 10);
  ctx.stroke();
  ctx.restore();

  // Far legs
  const drawLeg = (x: number, angle: number, furColor: string) => {
    ctx.save();
    ctx.translate(x, -4);
    ctx.rotate(angle);
    ctx.fillStyle = furColor;
    ctx.beginPath();
    ctx.roundRect(-6, 0, 12, 34, 5);
    ctx.fill();
    ctx.fillStyle = '#f5e8d8';
    ctx.beginPath();
    ctx.ellipse(0, 34, 7, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  drawLeg(28, strideB, '#a96730');
  drawLeg(-22, strideA, '#a96730');

  // Torso (warm Bangladeshi ginger-tabby coat)
  const coatGrad = ctx.createLinearGradient(0, -42, 0, 10);
  coatGrad.addColorStop(0, '#dc944d');
  coatGrad.addColorStop(0.65, '#c77c3b');
  coatGrad.addColorStop(1, '#f3e5d2');
  ctx.fillStyle = coatGrad;
  ctx.beginPath();
  ctx.ellipse(4, -18, 44, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tabby coat stripes
  ctx.strokeStyle = '#754119';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (const sx of [-14, 0, 14, 28]) {
    ctx.beginPath();
    ctx.moveTo(sx, -37);
    ctx.quadraticCurveTo(sx + 3, -24, sx - 2, -14);
    ctx.stroke();
  }

  // Near legs
  drawLeg(22, strideA, '#d48c46');
  drawLeg(-28, strideB, '#d48c46');

  // Head + ears + whiskers
  ctx.save();
  ctx.translate(-44, -36 + Math.sin(headNod) * 2.5);
  ctx.rotate(Math.sin(headNod * 0.7) * 0.08);

  // Ears
  ctx.fillStyle = '#c77c3b';
  ctx.beginPath();
  ctx.moveTo(-16, -12);
  ctx.lineTo(-22, -34);
  ctx.lineTo(-4, -18);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(6, -16);
  ctx.lineTo(16, -34);
  ctx.lineTo(18, -10);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#f2b8b5';
  ctx.beginPath();
  ctx.moveTo(-15, -14);
  ctx.lineTo(-19, -28);
  ctx.lineTo(-7, -18);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(9, -15);
  ctx.lineTo(15, -28);
  ctx.lineTo(16, -12);
  ctx.closePath();
  ctx.fill();

  // Round head
  ctx.fillStyle = '#db924c';
  ctx.beginPath();
  ctx.arc(0, 0, 21, 0, Math.PI * 2);
  ctx.fill();

  // Cream muzzle & forehead 'M' mark
  ctx.fillStyle = '#f7ecdc';
  ctx.beginPath();
  ctx.ellipse(-3, 7, 11, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#6f3c16';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-8, -11);
  ctx.lineTo(-4, -6);
  ctx.lineTo(0, -11);
  ctx.lineTo(4, -6);
  ctx.lineTo(8, -11);
  ctx.stroke();

  // Green eyes
  for (const ex of [-9, 4]) {
    ctx.fillStyle = '#7bd65c';
    ctx.beginPath();
    ctx.ellipse(ex, -2, 4, 4.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111611';
    ctx.beginPath();
    ctx.ellipse(ex, -2, 1.5, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 1, -3.5, 1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pink nose + smile + whiskers
  ctx.fillStyle = '#e58a92';
  ctx.beginPath();
  ctx.moveTo(-6, 4);
  ctx.lineTo(-1, 4);
  ctx.lineTo(-3.5, 7.5);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-12, 6);
  ctx.lineTo(-28, 3);
  ctx.moveTo(-12, 9);
  ctx.lineTo(-27, 11);
  ctx.moveTo(6, 6);
  ctx.lineTo(22, 3);
  ctx.moveTo(6, 9);
  ctx.lineTo(21, 11);
  ctx.stroke();

  ctx.restore();
  ctx.restore();
}

export function createRoomLifeController(
  scene: THREE.Scene,
  room: RoomBuildResult | null,
  onCatEnter?: () => void,
): RoomLifeController {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  // 1. Bird sprite billboard on window sill & sky path
  const birdCanvas = document.createElement('canvas');
  birdCanvas.width = 128;
  birdCanvas.height = 128;
  const birdCtx = birdCanvas.getContext('2d')!;
  const birdTex = track(new THREE.CanvasTexture(birdCanvas));
  birdTex.colorSpace = THREE.SRGBColorSpace;
  const birdMat = track(
    new THREE.MeshBasicMaterial({
      map: birdTex,
      transparent: true,
      alphaTest: 0.2,
      side: THREE.DoubleSide,
    }),
  );
  const birdMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(0.24, 0.24)), birdMat);
  birdMesh.visible = false;
  scene.add(birdMesh);

  let birdStage: BirdStage = 'waiting';
  let birdTimer = 8 + Math.random() * 14;
  let birdStageElapsed = 0;
  let birdTexAccum = 0;
  let birdPerchX = -0.22;
  let birdStartPos = new THREE.Vector3(-1.3, 1.9, -4.9);
  let birdEndPos = new THREE.Vector3(1.2, 2.0, -5.0);

  // 2. Tabby Cat billboard
  const catCanvas = document.createElement('canvas');
  catCanvas.width = 256;
  catCanvas.height = 200;
  const catCtx = catCanvas.getContext('2d')!;
  const catTex = track(new THREE.CanvasTexture(catCanvas));
  catTex.colorSpace = THREE.SRGBColorSpace;
  const catMat = track(
    new THREE.MeshBasicMaterial({
      map: catTex,
      transparent: true,
      alphaTest: 0.2,
      side: THREE.DoubleSide,
    }),
  );
  const catMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(0.64, 0.5)), catMat);
  catMesh.position.set(0, 0.25, -4.1);
  catMesh.visible = false;
  scene.add(catMesh);

  // Rare 5–7 minute (300–420s) random timer
  let catStage: CatStage = 'waiting';
  let catNextTimer = 300 + Math.random() * 120;
  let catStageTime = 0;
  let catTexAccum = 0;
  let catProwlIdx = 0;
  let catMeowed = false;
  let catActionMode: 'shoo_cat' | 'carry_cat' = 'shoo_cat';
  let catPos = new THREE.Vector3(0, 0, -4.1);
  let catFacingLeft = true;
  let catCarried = false;
  let servantCatPos = new THREE.Vector3(3.35, 0, -1.95);
  let servantActionStartPos = new THREE.Vector3(3.35, 0, -1.95);

  const startCatEvent = () => {
    if (catStage !== 'waiting') return;
    catStage = 'window_hop_in';
    catStageTime = 0;
    catMeowed = false;
    catCarried = false;
    catProwlIdx = 0;
    catPos.set(-0.2, 0.72, -4.35);
    catMesh.visible = true;
  };

  const resetServantAfterCat = (servant: ServantRig, doorPivot: THREE.Group) => {
    servant.root.visible = false;
    servant.root.userData.servantMode = 'tray';
    doorPivot.rotation.y = 0;
  };

  return {
    triggerCatVisit: () => {
      startCatEvent();
    },
    isServantBusyForCat: () =>
      catStage === 'servant_enter' ||
      catStage === 'servant_interact' ||
      catStage === 'servant_exit',
    update: (elapsed, delta, cameraPos, servant, doorPivot, teaServantBusy) => {
      // A. Animate outdoor trees, curtains, and real-time clock hands
      if (room) {
        room.outsideTrees.forEach((tree, idx) => {
          tree.rotation.z = Math.sin(elapsed * 1.15 + idx * 1.37) * 0.032;
          tree.rotation.x = Math.cos(elapsed * 0.85 + idx * 0.9) * 0.015;
        });
        room.curtainMeshes.forEach((curtain, idx) => {
          curtain.rotation.z = Math.sin(elapsed * 0.95 + idx * 1.8) * 0.025;
        });
        if (room.clockHands) {
          const now = new Date();
          const minutes = now.getMinutes() + now.getSeconds() / 60;
          const hours = (now.getHours() % 12) + minutes / 60;
          room.clockHands.minute.rotation.z = -(minutes / 60) * Math.PI * 2;
          room.clockHands.hour.rotation.z = -(hours / 12) * Math.PI * 2;
        }
      }

      // B. Window Bird Visits
      if (birdStage === 'waiting') {
        birdTimer -= delta;
        if (birdTimer <= 0) {
          birdStage = 'flying_in';
          birdStageElapsed = 0;
          birdPerchX = THREE.MathUtils.randFloat(-0.32, 0.32);
          const fromLeft = Math.random() < 0.5;
          birdStartPos.set(fromLeft ? -1.45 : 1.45, 1.85, -4.95);
          birdEndPos.set(fromLeft ? 1.55 : -1.55, 2.05, -5.05);
          birdMesh.visible = true;
        }
      } else if (birdStage === 'flying_in') {
        birdStageElapsed += delta;
        const t = Math.min(1, birdStageElapsed / 1.45);
        const sillTargetX = birdPerchX;
        birdMesh.position.set(
          THREE.MathUtils.lerp(birdStartPos.x, sillTargetX, t),
          THREE.MathUtils.lerp(birdStartPos.y, 1.07, t) + Math.sin(t * Math.PI) * 0.25,
          THREE.MathUtils.lerp(birdStartPos.z, -3.65, t),
        );
        birdMesh.lookAt(cameraPos.x, birdMesh.position.y, cameraPos.z);
        if (t >= 1) {
          birdStage = 'perched';
          birdStageElapsed = 0;
          soundEngine.playBirdChirp();
        }
      } else if (birdStage === 'perched') {
        birdStageElapsed += delta;
        const hop = Math.abs(Math.sin(birdStageElapsed * 4.5)) * 0.035 * (birdStageElapsed > 1.2 && birdStageElapsed < 2.2 ? 1 : 0);
        const slide = birdStageElapsed > 1.2 ? 0.08 : 0;
        birdMesh.position.set(birdPerchX + slide, 1.07 + hop, -3.65);
        birdMesh.lookAt(cameraPos.x, birdMesh.position.y, cameraPos.z);
        if (Math.abs(birdStageElapsed - 2.4) < delta * 1.1) {
          soundEngine.playBirdChirp();
        }
        if (birdStageElapsed >= 4.4) {
          birdStage = 'flying_out';
          birdStageElapsed = 0;
        }
      } else if (birdStage === 'flying_out') {
        birdStageElapsed += delta;
        const t = Math.min(1, birdStageElapsed / 1.35);
        birdMesh.position.set(
          THREE.MathUtils.lerp(birdPerchX + 0.08, birdEndPos.x, t),
          THREE.MathUtils.lerp(1.07, birdEndPos.y, t) + Math.sin(t * Math.PI) * 0.3,
          THREE.MathUtils.lerp(-3.65, birdEndPos.z, t),
        );
        birdMesh.lookAt(cameraPos.x, birdMesh.position.y, cameraPos.z);
        if (t >= 1) {
          birdStage = 'waiting';
          birdTimer = 22 + Math.random() * 20;
          birdMesh.visible = false;
        }
      }

      if (birdMesh.visible) {
        birdTexAccum += delta;
        if (birdTexAccum >= 0.05) {
          birdTexAccum = 0;
          const airborne = birdStage === 'flying_in' || birdStage === 'flying_out';
          paintBirdCanvas(
            birdCtx,
            elapsed * 18,
            airborne,
            Math.sin(elapsed * 2.5),
          );
          birdTex.needsUpdate = true;
        }
      }

      // C. Rare 5–7 Minute Cat Visit Event
      if (catStage === 'waiting') {
        catNextTimer -= delta;
        if (catNextTimer <= 0) {
          startCatEvent();
        }
      } else if (catStage === 'window_hop_in') {
        catStageTime += delta;
        catMesh.visible = true;
        if (catStageTime < 1.1) {
          const t = catStageTime / 1.1;
          catPos.set(
            THREE.MathUtils.lerp(-0.22, 0.14, t),
            THREE.MathUtils.lerp(0.68, 1.0, t) + Math.sin(t * Math.PI) * 0.35,
            THREE.MathUtils.lerp(-4.3, -3.65, t),
          );
          catFacingLeft = false;
        } else {
          if (!catMeowed) {
            catMeowed = true;
            soundEngine.playCatMeow();
            onCatEnter?.();
          }
          const t = Math.min(1, (catStageTime - 1.1) / 1.0);
          catPos.set(
            THREE.MathUtils.lerp(0.14, CAT_PROWL_POINTS[0].x, t),
            THREE.MathUtils.lerp(1.0, 0, t) + Math.sin(t * Math.PI) * 0.25,
            THREE.MathUtils.lerp(-3.65, CAT_PROWL_POINTS[0].z, t),
          );
          if (t >= 1) {
            catStage = 'prowling';
            catStageTime = 0;
            catProwlIdx = 0;
          }
        }
      } else if (catStage === 'prowling') {
        catStageTime += delta;
        const speed = 0.78;
        const target = CAT_PROWL_POINTS[(catProwlIdx + 1) % CAT_PROWL_POINTS.length];
        const dx = target.x - catPos.x;
        const dz = target.z - catPos.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.08) {
          catProwlIdx = (catProwlIdx + 1) % CAT_PROWL_POINTS.length;
        } else {
          catPos.x += (dx / dist) * speed * delta;
          catPos.z += (dz / dist) * speed * delta;
          catPos.y = 0;
          catFacingLeft = dx < 0;
        }

        if (catStageTime > 4.5 && catStageTime < 4.5 + delta * 1.2) {
          soundEngine.playCatMeow();
        }

        if (catStageTime >= 9.5) {
          if (teaServantBusy || Math.random() < 0.38) {
            catStage = 'cat_window_out';
            catStageTime = 0;
          } else {
            catActionMode = Math.random() < 0.55 ? 'carry_cat' : 'shoo_cat';
            servant.root.userData.servantMode = catActionMode;
            servant.root.visible = true;
            servantCatPos.set(3.38, 0, -1.96);
            servant.root.position.copy(servantCatPos);
            servantActionStartPos.copy(servantCatPos);
            catStage = 'servant_enter';
            catStageTime = 0;
          }
        }
      } else if (catStage === 'cat_window_out') {
        catStageTime += delta;
        const winFloorX = 0.12;
        const winFloorZ = -3.15;
        if (catStageTime < 1.8) {
          const t = catStageTime / 1.8;
          catPos.set(
            THREE.MathUtils.lerp(catPos.x, winFloorX, Math.min(1, delta * 3.5)),
            0,
            THREE.MathUtils.lerp(catPos.z, winFloorZ, Math.min(1, delta * 3.5)),
          );
          catFacingLeft = winFloorX < catPos.x;
          if (Math.hypot(catPos.x - winFloorX, catPos.z - winFloorZ) < 0.25 && catStageTime > 1.1) {
            catStageTime = 1.8;
          }
          if (t >= 0.99) catStageTime = 1.8;
        } else {
          const hopT = Math.min(1, (catStageTime - 1.8) / 1.2);
          catPos.set(
            THREE.MathUtils.lerp(winFloorX, -0.25, hopT),
            Math.sin(hopT * Math.PI) * 0.45 + THREE.MathUtils.lerp(0.2, 0.98, hopT),
            THREE.MathUtils.lerp(winFloorZ, -4.35, hopT),
          );
          if (hopT >= 1) {
            catMesh.visible = false;
            catStage = 'waiting';
            catNextTimer = 300 + Math.random() * 120;
          }
        }
      } else if (catStage === 'servant_enter') {
        // Yield immediately if player summoned servant for tea/snacks before interaction
        if (teaServantBusy) {
          resetServantAfterCat(servant, doorPivot);
          catStage = 'cat_window_out';
          catStageTime = 0;
        } else {
          catStageTime += delta;
          servant.root.visible = true;
          servant.root.userData.servantMode = catActionMode;

          if (catStageTime < 1.0) {
            doorPivot.rotation.y = Math.sin((catStageTime / 1.0) * Math.PI * 0.5) * 1.1;
          } else if (catStageTime < 2.1) {
            doorPivot.rotation.y = (1 - (catStageTime - 1.0) / 1.1) * 1.1;
          } else {
            doorPivot.rotation.y = 0;
          }

          // Stand gently a pace away from the cat
          const standOffset = new THREE.Vector3(catPos.x >= 0 ? -0.45 : 0.45, 0, -0.35);
          const goalPos = new THREE.Vector3(
            THREE.MathUtils.clamp(catPos.x + standOffset.x, -2.3, 2.5),
            0,
            THREE.MathUtils.clamp(catPos.z + standOffset.z, -2.8, 2.3),
          );
          const dx = goalPos.x - servantCatPos.x;
          const dz = goalPos.z - servantCatPos.z;
          const dist = Math.hypot(dx, dz);
          const stride = Math.sin(catStageTime * 5.2) * 0.36;
          servant.leftLeg.rotation.x = stride;
          servant.rightLeg.rotation.x = -stride;

          if (dist > 0.16 && catStageTime < 4.5) {
            const step = Math.min(dist, 1.35 * delta);
            servantCatPos.x += (dx / dist) * step;
            servantCatPos.z += (dz / dist) * step;
            servant.root.rotation.y = Math.atan2(dx, dz);
          } else {
            servant.leftLeg.rotation.x = 0;
            servant.rightLeg.rotation.x = 0;
            servant.root.rotation.y = Math.atan2(catPos.x - servantCatPos.x, catPos.z - servantCatPos.z);
            servantActionStartPos.copy(servantCatPos);
            catStage = 'servant_interact';
            catStageTime = 0;
            soundEngine.playCatMeow();
          }
          servant.root.position.copy(servantCatPos);
        }
      } else if (catStage === 'servant_interact') {
        catStageTime += delta;
        servant.root.visible = true;
        servant.root.userData.servantMode = catActionMode;
        servant.leftLeg.rotation.x = 0;
        servant.rightLeg.rotation.x = 0;
        servant.torso.rotation.x = Math.sin(Math.min(1, catStageTime / 1.5) * Math.PI) * 0.24;

        if (catActionMode === 'carry_cat') {
          if (catStageTime >= 0.75) {
            catCarried = true;
            catPos.set(servantCatPos.x, 1.02, servantCatPos.z);
          }
          if (catStageTime >= 1.6) {
            catStage = 'servant_exit';
            catStageTime = 0;
          }
        } else {
          // Shoo cat cleanly out the window
          const t = THREE.MathUtils.clamp((catStageTime - 0.5) / 1.8, 0, 1);
          if (catStageTime > 0.5) {
            catPos.set(
              THREE.MathUtils.lerp(catPos.x, 0.08, Math.min(1, delta * 3.8)),
              t > 0.65 ? Math.sin(((t - 0.65) / 0.35) * Math.PI) * 0.45 + ((t - 0.65) / 0.35) * 0.95 : 0,
              THREE.MathUtils.lerp(catPos.z, -4.35, Math.min(1, delta * 3.2)),
            );
          }
          if (catStageTime >= 2.4) {
            catMesh.visible = false;
            catStage = 'servant_exit';
            catStageTime = 0;
          }
        }
      } else if (catStage === 'servant_exit') {
        catStageTime += delta;
        servant.root.visible = true;
        servant.root.userData.servantMode = catActionMode;
        const exitGoal = new THREE.Vector3(3.38, 0, -1.96);
        const totalExit = 2.8;
        const t = Math.min(1, catStageTime / totalExit);
        servantCatPos.lerpVectors(servantActionStartPos, exitGoal, t);
        servant.root.position.copy(servantCatPos);
        servant.root.rotation.y = Math.atan2(
          exitGoal.x - servantActionStartPos.x,
          exitGoal.z - servantActionStartPos.z,
        );
        const stride = Math.sin(catStageTime * 5.0) * 0.35;
        servant.leftLeg.rotation.x = stride;
        servant.rightLeg.rotation.x = -stride;
        servant.torso.rotation.x = 0.03;

        if (catCarried) {
          catPos.set(servantCatPos.x - 0.14, 1.02, servantCatPos.z + 0.12);
        }

        if (t > 0.58) {
          const dt = (t - 0.58) / 0.42;
          doorPivot.rotation.y = Math.sin(dt * Math.PI * 0.5) * 1.1;
        }
        if (t >= 1) {
          catCarried = false;
          catMesh.visible = false;
          resetServantAfterCat(servant, doorPivot);
          catStage = 'waiting';
          catNextTimer = 300 + Math.random() * 120;
        }
      }

      if (catMesh.visible) {
        catMesh.position.set(catPos.x, catPos.y + 0.24, catPos.z);
        catMesh.lookAt(cameraPos.x, catMesh.position.y, cameraPos.z);
        catMesh.scale.x = catFacingLeft ? 1 : -1;

        catTexAccum += delta;
        if (catTexAccum >= 0.045) {
          catTexAccum = 0;
          const isMoving =
            catStage === 'prowling' ||
            catStage === 'cat_window_out' ||
            catStage === 'window_hop_in' ||
            (catStage === 'servant_interact' && catActionMode === 'shoo_cat');
          paintCatCanvas(
            catCtx,
            isMoving ? elapsed * 9.5 : 0,
            elapsed * 4.2,
            elapsed * 2.3,
            catCarried,
          );
          catTex.needsUpdate = true;
        }
      }
    },
    dispose: () => {
      scene.remove(birdMesh);
      scene.remove(catMesh);
      disposables.forEach((d) => d.dispose());
    },
  };
}
