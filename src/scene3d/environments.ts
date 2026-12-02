import * as THREE from 'three';
import type { GraphicsQuality, RoomEnvironmentId } from '../types/game.ts';
import type { ProceduralTextureBank } from './textures.ts';

export interface RoomBuildResult {
  group: THREE.Group;
  doorPivot: THREE.Group;
  scorebookInteractables: THREE.Object3D[];
  outsideTrees: THREE.Group[];
  curtainMeshes: THREE.Mesh[];
  clockHands: { hour: THREE.Object3D; minute: THREE.Object3D } | null;
  dispose: () => void;
}

export const TABLE_TOP_Y = 0.73;

interface EnvPreset {
  skyColor: number;
  fogColor: number;
  keyColor: number;
  keyIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  lampColor: number;
  lampIntensity: number;
  ceilingColor: number;
  trimWoodColor: number;
}

const ENV_PRESETS: Record<RoomEnvironmentId, EnvPreset> = {
  simple_rural: {
    skyColor: 0xbfdcf0,
    fogColor: 0xc9d7d8,
    keyColor: 0xfff1d6,
    keyIntensity: 1.55,
    hemiSky: 0xd4e8f7,
    hemiGround: 0x705841,
    hemiIntensity: 0.75,
    lampColor: 0xffc67d,
    lampIntensity: 0.7,
    ceilingColor: 0x6b4b32,
    trimWoodColor: 0x563924,
  },
  traditional_village: {
    skyColor: 0xc6e2f5,
    fogColor: 0xd5c8b5,
    keyColor: 0xffe8c2,
    keyIntensity: 1.45,
    hemiSky: 0xdbeeff,
    hemiGround: 0x6e4c32,
    hemiIntensity: 0.72,
    lampColor: 0xffba63,
    lampIntensity: 1.15,
    ceilingColor: 0x5c3c24,
    trimWoodColor: 0x4b2f1c,
  },
  bamboo_room: {
    skyColor: 0xcbe3d3,
    fogColor: 0xbcb092,
    keyColor: 0xffebd0,
    keyIntensity: 1.4,
    hemiSky: 0xdfeee3,
    hemiGround: 0x785c3a,
    hemiIntensity: 0.74,
    lampColor: 0xffb85c,
    lampIntensity: 1.0,
    ceilingColor: 0x7d6037,
    trimWoodColor: 0x5c4220,
  },
  modern_living: {
    skyColor: 0xd0e4f2,
    fogColor: 0xd4d6d1,
    keyColor: 0xfff8ee,
    keyIntensity: 1.5,
    hemiSky: 0xe6f0fa,
    hemiGround: 0x7a756c,
    hemiIntensity: 0.85,
    lampColor: 0xfff0d4,
    lampIntensity: 1.25,
    ceilingColor: 0xebe8e0,
    trimWoodColor: 0x452c1e,
  },
  luxury_living: {
    skyColor: 0xd8e2ea,
    fogColor: 0xd1c7b8,
    keyColor: 0xfff4df,
    keyIntensity: 1.6,
    hemiSky: 0xefe7dc,
    hemiGround: 0x69553c,
    hemiIntensity: 0.82,
    lampColor: 0xffdf9e,
    lampIntensity: 1.6,
    ceilingColor: 0xf0e9dc,
    trimWoodColor: 0x3b2216,
  },
  daytime_courtyard: {
    skyColor: 0x9cd0f5,
    fogColor: 0xc8e0ee,
    keyColor: 0xfff6e0,
    keyIntensity: 1.95,
    hemiSky: 0xcce8ff,
    hemiGround: 0x75644a,
    hemiIntensity: 0.92,
    lampColor: 0xffe4b3,
    lampIntensity: 0.35,
    ceilingColor: 0x806348,
    trimWoodColor: 0x5c3e26,
  },
  nighttime_baithak: {
    skyColor: 0x0e1829,
    fogColor: 0x161d26,
    keyColor: 0x7ea2d6,
    keyIntensity: 0.45,
    hemiSky: 0x263854,
    hemiGround: 0x422a19,
    hemiIntensity: 0.45,
    lampColor: 0xff9f45,
    lampIntensity: 2.8,
    ceilingColor: 0x3b281c,
    trimWoodColor: 0x2c1b10,
  },
};

export function buildBangladeshiRoom(
  scene: THREE.Scene,
  env: RoomEnvironmentId,
  textures: ProceduralTextureBank,
  quality: GraphicsQuality,
  isSoftwareGl: boolean,
): RoomBuildResult {
  const preset = ENV_PRESETS[env];
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  scene.background = new THREE.Color(preset.skyColor);
  scene.fog = new THREE.FogExp2(preset.fogColor, 0.045);

  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // 1. Lighting Rig (<= 2 shadow casters, balanced warm/cool contrast)
  const hemi = new THREE.HemisphereLight(preset.hemiSky, preset.hemiGround, preset.hemiIntensity);
  group.add(hemi);

  const keyLight = new THREE.DirectionalLight(preset.keyColor, preset.keyIntensity);
  keyLight.position.set(-3.2, 4.4, 2.2);
  if (!isSoftwareGl && quality !== 'low') {
    keyLight.castShadow = true;
    const mapSize = quality === 'high' ? 1024 : 512;
    keyLight.shadow.mapSize.set(mapSize, mapSize);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 14;
    keyLight.shadow.camera.left = -4.2;
    keyLight.shadow.camera.right = 4.2;
    keyLight.shadow.camera.top = 4.2;
    keyLight.shadow.camera.bottom = -4.2;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
  }
  group.add(keyLight);

  // Warm indoor ceiling/lantern light over the mat
  const roomLamp = new THREE.PointLight(preset.lampColor, preset.lampIntensity, 10, 1.5);
  roomLamp.position.set(0, 2.35, 0);
  group.add(roomLamp);

  // Materials
  const floorMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.getFloorTexture(env),
      roughness: 0.85,
      metalness: 0.04,
    }),
  );
  const wallMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.getRoomWallTexture(env),
      roughness: 0.9,
      metalness: 0.02,
    }),
  );
  const woodMat = track(
    new THREE.MeshStandardMaterial({
      color: preset.trimWoodColor,
      roughness: 0.62,
      metalness: 0.06,
    }),
  );
  const matMaterial = track(
    new THREE.MeshStandardMaterial({
      map: textures.getMatTexture(),
      roughness: 0.88,
      metalness: 0.02,
    }),
  );
  const brassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd4a843,
      roughness: 0.28,
      metalness: 0.85,
    }),
  );

  // 2. Floor (y = 0)
  const floor = new THREE.Mesh(track(new THREE.PlaneGeometry(8.5, 8.5)), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // 3. Woven Shitalpati Floor Mat (offset y = 0.015 so zero Z-fighting)
  const shitalpati = new THREE.Mesh(
    track(new THREE.BoxGeometry(3.4, 0.018, 3.4)),
    matMaterial,
  );
  shitalpati.position.set(0, 0.01, 0);
  shitalpati.receiveShadow = true;
  group.add(shitalpati);

  // Soft contact shadow decal on center mat for cards
  const matCenterTint = new THREE.Mesh(
    track(new THREE.CircleGeometry(0.65, 32)),
    track(
      new THREE.MeshBasicMaterial({
        color: 0x1a1209,
        transparent: true,
        opacity: 0.08,
        depthWrite: false,
      }),
    ),
  );
  matCenterTint.rotation.x = -Math.PI / 2;
  matCenterTint.position.set(0, 0.021, 0);
  group.add(matCenterTint);

  // 4. Walls (Back, Left, Right, Front behind camera)
  const roomW = 7.4;
  const roomH = 3.4;

  // Back wall with a window opening (built from 4 panels around window at x=-0.9..0.9, y=0.95..2.35)
  const backZ = -3.7;
  const backLeft = new THREE.Mesh(track(new THREE.BoxGeometry(2.8, roomH, 0.16)), wallMat);
  backLeft.position.set(-2.3, roomH / 2, backZ);
  group.add(backLeft);

  const backRight = new THREE.Mesh(track(new THREE.BoxGeometry(2.8, roomH, 0.16)), wallMat);
  backRight.position.set(2.3, roomH / 2, backZ);
  group.add(backRight);

  const backBottom = new THREE.Mesh(track(new THREE.BoxGeometry(1.8, 0.95, 0.16)), wallMat);
  backBottom.position.set(0, 0.475, backZ);
  group.add(backBottom);

  const backTop = new THREE.Mesh(track(new THREE.BoxGeometry(1.8, 1.05, 0.16)), wallMat);
  backTop.position.set(0, 2.875, backZ);
  group.add(backTop);

  // Window wooden frame, deep sill, & grill bars
  const winFrameTop = new THREE.Mesh(track(new THREE.BoxGeometry(1.94, 0.08, 0.22)), woodMat);
  winFrameTop.position.set(0, 2.35, backZ);
  const winFrameBot = new THREE.Mesh(track(new THREE.BoxGeometry(2.06, 0.07, 0.3)), woodMat);
  winFrameBot.position.set(0, 0.94, backZ + 0.04);
  winFrameBot.receiveShadow = true;
  group.add(winFrameTop, winFrameBot);

  for (const bx of [-0.9, -0.45, 0, 0.45, 0.9]) {
    const bar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.015, 0.015, 1.4, 8)), woodMat);
    bar.position.set(bx, 1.65, backZ);
    group.add(bar);
  }

  // Brass curtain rod + pleated cotton curtains framing the window cleanly
  const curtainMeshes: THREE.Mesh[] = [];
  const curtainRod = new THREE.Mesh(track(new THREE.CylinderGeometry(0.014, 0.014, 2.45, 10)), brassMat);
  curtainRod.rotation.z = Math.PI / 2;
  curtainRod.position.set(0, 2.49, backZ + 0.13);
  group.add(curtainRod);
  for (const fx of [-1.24, 1.24]) {
    const finial = new THREE.Mesh(track(new THREE.SphereGeometry(0.028, 10, 10)), brassMat);
    finial.position.set(fx, 2.49, backZ + 0.13);
    group.add(finial);
  }

  const curtainMat = track(
    new THREE.MeshStandardMaterial({
      color:
        env === 'luxury_living'
          ? 0x7b2c2a
          : env === 'modern_living'
            ? 0x3b5978
            : env === 'nighttime_baithak'
              ? 0x385449
              : 0xc26d43,
      roughness: 0.88,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
  );
  for (const cx of [-1.06, 1.06]) {
    const curtain = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 1.62, 0.035)), curtainMat);
    curtain.position.set(cx, 1.68, backZ + 0.135);
    curtain.castShadow = true;
    group.add(curtain);
    curtainMeshes.push(curtain);
  }

  // Painted Outdoor Sky Backdrop + Distant Horizon beyond the Window
  const isNightEnv = env === 'nighttime_baithak';
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 512;
  skyCanvas.height = 320;
  const skyCtx = skyCanvas.getContext('2d');
  if (skyCtx) {
    const skyGrad = skyCtx.createLinearGradient(0, 0, 0, 320);
    if (isNightEnv) {
      skyGrad.addColorStop(0, '#091124');
      skyGrad.addColorStop(0.55, '#132347');
      skyGrad.addColorStop(1, '#1d3257');
    } else if (env === 'traditional_village' || env === 'bamboo_room') {
      skyGrad.addColorStop(0, '#6bb3e0');
      skyGrad.addColorStop(0.55, '#9ed4ef');
      skyGrad.addColorStop(1, '#f7e1b5');
    } else {
      skyGrad.addColorStop(0, '#5ba7de');
      skyGrad.addColorStop(0.6, '#9cd6f7');
      skyGrad.addColorStop(1, '#dff2fb');
    }
    skyCtx.fillStyle = skyGrad;
    skyCtx.fillRect(0, 0, 512, 320);

    if (isNightEnv) {
      // Glowing full moon & subtle twinkling stars
      skyCtx.fillStyle = 'rgba(255, 246, 206, 0.95)';
      skyCtx.beginPath();
      skyCtx.arc(365, 78, 26, 0, Math.PI * 2);
      skyCtx.fill();
      skyCtx.fillStyle = 'rgba(255, 244, 194, 0.22)';
      skyCtx.beginPath();
      skyCtx.arc(365, 78, 44, 0, Math.PI * 2);
      skyCtx.fill();
      skyCtx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      for (const [sx, sy, sr] of [
        [80, 42, 1.5],
        [145, 74, 1.8],
        [220, 36, 1.3],
        [295, 58, 1.7],
        [435, 44, 1.5],
        [190, 108, 1.2],
      ]) {
        skyCtx.beginPath();
        skyCtx.arc(sx, sy, sr, 0, Math.PI * 2);
        skyCtx.fill();
      }
    } else {
      // Soft afternoon sun & drifting clouds
      skyCtx.fillStyle = 'rgba(255, 244, 198, 0.9)';
      skyCtx.beginPath();
      skyCtx.arc(372, 74, 24, 0, Math.PI * 2);
      skyCtx.fill();
      skyCtx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      for (const [cx, cy, r] of [
        [120, 82, 22],
        [144, 76, 26],
        [170, 84, 20],
        [285, 62, 18],
        [308, 58, 22],
        [330, 64, 16],
      ]) {
        skyCtx.beginPath();
        skyCtx.arc(cx, cy, r, 0, Math.PI * 2);
        skyCtx.fill();
      }
    }

    // Distant lush treeline silhouette along the horizon
    skyCtx.fillStyle = isNightEnv ? '#0d1d17' : '#3d6e3f';
    skyCtx.beginPath();
    skyCtx.moveTo(0, 320);
    for (let x = 0; x <= 512; x += 28) {
      const hillY = 232 - Math.sin(x * 0.045) * 18 - Math.cos(x * 0.11) * 10;
      skyCtx.lineTo(x, hillY);
    }
    skyCtx.lineTo(512, 320);
    skyCtx.closePath();
    skyCtx.fill();
  }
  const skyTex = track(new THREE.CanvasTexture(skyCanvas));
  skyTex.colorSpace = THREE.SRGBColorSpace;
  const outsidePlane = new THREE.Mesh(
    track(new THREE.PlaneGeometry(7.6, 4.4)),
    track(new THREE.MeshBasicMaterial({ map: skyTex })),
  );
  outsidePlane.position.set(0, 2.0, -6.1);
  group.add(outsidePlane);

  // Courtyard lawn & veranda rail outside the back wall
  const outsideGround = new THREE.Mesh(
    track(new THREE.PlaneGeometry(8.4, 3.2)),
    track(
      new THREE.MeshStandardMaterial({
        color: isNightEnv ? 0x16291a : 0x45793a,
        roughness: 0.96,
      }),
    ),
  );
  outsideGround.rotation.x = -Math.PI / 2;
  outsideGround.position.set(0, 0.02, -5.0);
  group.add(outsideGround);

  const verandaRail = new THREE.Mesh(track(new THREE.BoxGeometry(3.4, 0.045, 0.06)), woodMat);
  verandaRail.position.set(0, 0.82, -4.32);
  group.add(verandaRail);
  for (const px of [-1.2, -0.6, 0, 0.6, 1.2]) {
    const post = new THREE.Mesh(track(new THREE.BoxGeometry(0.045, 0.82, 0.045)), woodMat);
    post.position.set(px, 0.41, -4.32);
    group.add(post);
  }

  // Swaying Bangladeshi Mango & Banana Trees outside the window
  const outsideTrees: THREE.Group[] = [];
  const trunkMat = track(
    new THREE.MeshStandardMaterial({
      color: isNightEnv ? 0x2f2118 : 0x5c3e28,
      roughness: 0.92,
    }),
  );
  const foliageDeepMat = track(
    new THREE.MeshStandardMaterial({
      color: isNightEnv ? 0x16301c : 0x2d6d34,
      roughness: 0.88,
    }),
  );
  const foliageBrightMat = track(
    new THREE.MeshStandardMaterial({
      color: isNightEnv ? 0x1d3d23 : 0x478f40,
      roughness: 0.85,
    }),
  );
  const bananaLeafMat = track(
    new THREE.MeshStandardMaterial({
      color: isNightEnv ? 0x1e4020 : 0x5aa13c,
      roughness: 0.8,
      side: THREE.DoubleSide,
    }),
  );

  // Lush Mango Trees visible through the window
  const mangoSpecs: Array<{ x: number; z: number; scale: number }> = [
    { x: -1.15, z: -4.95, scale: 1.05 },
    { x: 0.98, z: -5.15, scale: 1.15 },
    { x: -0.15, z: -5.55, scale: 1.25 },
  ];
  for (const spec of mangoSpecs) {
    const tree = new THREE.Group();
    tree.position.set(spec.x, 0, spec.z);
    tree.scale.setScalar(spec.scale);

    const trunk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.13, 1.65, 8)), trunkMat);
    trunk.position.y = 0.82;
    tree.add(trunk);

    const canopyOffsets: Array<[number, number, number, number, boolean]> = [
      [0, 1.85, 0, 0.56, false],
      [-0.38, 1.68, 0.14, 0.42, true],
      [0.4, 1.72, -0.08, 0.44, true],
      [0.05, 2.22, 0.12, 0.4, true],
      [-0.2, 2.02, -0.22, 0.38, false],
    ];
    for (const [cx, cy, cz, r, bright] of canopyOffsets) {
      const puff = new THREE.Mesh(
        track(new THREE.DodecahedronGeometry(r, 1)),
        bright ? foliageBrightMat : foliageDeepMat,
      );
      puff.position.set(cx, cy, cz);
      tree.add(puff);
    }

    group.add(tree);
    outsideTrees.push(tree);
  }

  // Banana Tree (কলাগাছ) near window right side
  for (const bx of [0.52, -1.62]) {
    const banana = new THREE.Group();
    banana.position.set(bx, 0, -4.58);
    const stem = new THREE.Mesh(track(new THREE.CylinderGeometry(0.045, 0.07, 1.38, 8)), bananaLeafMat);
    stem.position.y = 0.69;
    banana.add(stem);
    for (let li = 0; li < 6; li++) {
      const ang = (li / 6) * Math.PI * 2;
      const leafPivot = new THREE.Group();
      leafPivot.position.set(0, 1.36, 0);
      leafPivot.rotation.y = ang;
      const blade = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 0.015, 0.62)), bananaLeafMat);
      blade.position.set(0, 0.04, 0.3);
      blade.rotation.x = 0.32 + (li % 2) * 0.12;
      leafPivot.add(blade);
      banana.add(leafPivot);
    }
    group.add(banana);
    outsideTrees.push(banana);
  }

  // Left Wall
  const leftWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, roomH, roomW)), wallMat);
  leftWall.position.set(-roomW / 2, roomH / 2, 0);
  leftWall.receiveShadow = true;
  group.add(leftWall);

  // Right Wall (with Doorway at z = -2.2..-1.15)
  const rightX = roomW / 2;
  const rightWallFront = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, roomH, 4.85)), wallMat);
  rightWallFront.position.set(rightX, roomH / 2, 1.28);
  group.add(rightWallFront);

  const rightWallBack = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, roomH, 1.5)), wallMat);
  rightWallBack.position.set(rightX, roomH / 2, -2.95);
  group.add(rightWallBack);

  const rightDoorHeader = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 1.15, 1.05)), wallMat);
  rightDoorHeader.position.set(rightX, 2.825, -1.675);
  group.add(rightDoorHeader);

  // Hinged Wooden Door (pivots from z = -2.2)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(rightX - 0.04, 0, -2.2);
  const doorLeaf = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 2.22, 1.02)), woodMat);
  doorLeaf.position.set(0, 1.11, 0.51);
  doorLeaf.castShadow = true;
  const doorHandle = new THREE.Mesh(track(new THREE.SphereGeometry(0.035, 10, 10)), brassMat);
  doorHandle.position.set(-0.05, 1.02, 0.9);
  doorPivot.add(doorLeaf, doorHandle);
  group.add(doorPivot);

  // Front Wall (behind player camera)
  const frontWall = new THREE.Mesh(track(new THREE.BoxGeometry(roomW, roomH, 0.16)), wallMat);
  frontWall.position.set(0, roomH / 2, roomW / 2);
  group.add(frontWall);

  // Ceiling + Wooden Beams
  const ceilingMat = track(
    new THREE.MeshStandardMaterial({
      color: preset.ceilingColor,
      roughness: 0.85,
    }),
  );
  const ceiling = new THREE.Mesh(track(new THREE.PlaneGeometry(roomW, roomW)), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = roomH;
  group.add(ceiling);

  for (const bz of [-2.2, 0, 2.2]) {
    const beam = new THREE.Mesh(track(new THREE.BoxGeometry(roomW, 0.14, 0.18)), woodMat);
    beam.position.set(0, roomH - 0.08, bz);
    group.add(beam);
  }

  // 5. Overhead Pendant Lamp / Hurricane Lantern / Chandelier
  const lampGroup = new THREE.Group();
  lampGroup.position.set(0, roomH, 0);
  const cord = new THREE.Mesh(track(new THREE.CylinderGeometry(0.012, 0.012, 0.85, 8)), woodMat);
  cord.position.y = -0.425;
  const shade = new THREE.Mesh(
    track(new THREE.ConeGeometry(0.24, 0.16, 16, 1, true)),
    env === 'luxury_living' ? brassMat : woodMat,
  );
  shade.position.y = -0.85;
  const bulb = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.065, 12, 12)),
    track(
      new THREE.MeshBasicMaterial({
        color: preset.lampColor,
      }),
    ),
  );
  bulb.position.y = -0.89;
  lampGroup.add(cord, shade, bulb);
  group.add(lampGroup);

  // 6. Cultural Bangladeshi Indoor Furniture & Props (Composite multi-part groups)
  // Wooden Almirah / Bookcase on Left Wall + decorative books & brass vase on top
  const almirah = new THREE.Group();
  almirah.position.set(-3.2, 0, -1.3);
  almirah.rotation.y = Math.PI / 2;
  const almBody = new THREE.Mesh(track(new THREE.BoxGeometry(1.3, 1.85, 0.48)), woodMat);
  almBody.position.y = 0.925;
  almBody.castShadow = true;
  const almTrim = new THREE.Mesh(track(new THREE.BoxGeometry(1.36, 0.08, 0.52)), woodMat);
  almTrim.position.y = 1.87;
  const almKnob1 = new THREE.Mesh(track(new THREE.SphereGeometry(0.025, 8, 8)), brassMat);
  almKnob1.position.set(-0.08, 0.98, 0.25);
  const almKnob2 = almKnob1.clone();
  almKnob2.position.set(0.08, 0.98, 0.25);
  almirah.add(almBody, almTrim, almKnob1, almKnob2);

  // Stacked books + brass flower vase atop almirah
  const bookColors = [0x8b2622, 0x1e4d3b, 0xc98a2c];
  bookColors.forEach((col, bi) => {
    const bk = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.28 - bi * 0.02, 0.042, 0.2)),
      track(new THREE.MeshStandardMaterial({ color: col, roughness: 0.65 })),
    );
    bk.position.set(-0.34, 1.93 + bi * 0.043, 0);
    bk.rotation.y = (bi - 1) * 0.08;
    almirah.add(bk);
  });
  const topVase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.055, 0.042, 0.19, 12)), brassMat);
  topVase.position.set(0.32, 2.0, 0);
  almirah.add(topVase);
  group.add(almirah);

  // Terracotta Kolshi (Water Pitcher) + Indoor Potted Leafy Plant in back-left corner
  const kolshiGroup = new THREE.Group();
  kolshiGroup.position.set(-2.7, 0, -2.85);
  const clayMat = track(
    new THREE.MeshStandardMaterial({ color: 0x9c4d32, roughness: 0.72, metalness: 0.05 }),
  );
  const kolshiPoints = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.14, 0.02),
    new THREE.Vector2(0.24, 0.18),
    new THREE.Vector2(0.21, 0.34),
    new THREE.Vector2(0.1, 0.43),
    new THREE.Vector2(0.14, 0.49),
    new THREE.Vector2(0.11, 0.49),
  ];
  const kolshiMesh = new THREE.Mesh(track(new THREE.LatheGeometry(kolshiPoints, 20)), clayMat);
  kolshiMesh.castShadow = true;
  kolshiGroup.add(kolshiMesh);
  group.add(kolshiGroup);

  // Potted indoor plant by the window corner
  const indoorPlant = new THREE.Group();
  indoorPlant.position.set(-1.72, 0, -3.22);
  const plantPot = new THREE.Mesh(track(new THREE.CylinderGeometry(0.15, 0.11, 0.28, 14)), clayMat);
  plantPot.position.y = 0.14;
  plantPot.castShadow = true;
  indoorPlant.add(plantPot);
  const plantLeafMat = track(
    new THREE.MeshStandardMaterial({ color: 0x2f7539, roughness: 0.72, side: THREE.DoubleSide }),
  );
  for (let pi = 0; pi < 7; pi++) {
    const a = (pi / 7) * Math.PI * 2;
    const stemGroup = new THREE.Group();
    stemGroup.position.set(0, 0.27, 0);
    stemGroup.rotation.y = a;
    const blade = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.012, 0.32)), plantLeafMat);
    blade.position.set(0, 0.14, 0.12);
    blade.rotation.x = -0.68 - (pi % 2) * 0.18;
    stemGroup.add(blade);
    indoorPlant.add(stemGroup);
  }
  group.add(indoorPlant);

  // Baseboard wooden skirting along back & side walls
  const skirtLeftBack = new THREE.Mesh(track(new THREE.BoxGeometry(2.8, 0.11, 0.04)), woodMat);
  skirtLeftBack.position.set(-2.3, 0.055, backZ + 0.09);
  const skirtRightBack = new THREE.Mesh(track(new THREE.BoxGeometry(2.8, 0.11, 0.04)), woodMat);
  skirtRightBack.position.set(2.3, 0.055, backZ + 0.09);
  const skirtCenterBack = new THREE.Mesh(track(new THREE.BoxGeometry(1.8, 0.11, 0.04)), woodMat);
  skirtCenterBack.position.set(0, 0.055, backZ + 0.09);
  const skirtLeftWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 0.11, roomW)), woodMat);
  skirtLeftWall.position.set(-roomW / 2 + 0.09, 0.055, 0);
  group.add(skirtLeftBack, skirtRightBack, skirtCenterBack, skirtLeftWall);

  // Analog Wall Clock on Back-Left Wall
  const clockGroup = new THREE.Group();
  clockGroup.position.set(-1.95, 2.08, backZ + 0.11);
  const clockBezel = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.24, 0.045, 24)), woodMat);
  clockBezel.rotation.x = Math.PI / 2;
  clockGroup.add(clockBezel);

  const dialCanvas = document.createElement('canvas');
  dialCanvas.width = 256;
  dialCanvas.height = 256;
  const dialCtx = dialCanvas.getContext('2d');
  if (dialCtx) {
    dialCtx.fillStyle = '#fbf5e6';
    dialCtx.beginPath();
    dialCtx.arc(128, 128, 122, 0, Math.PI * 2);
    dialCtx.fill();
    dialCtx.strokeStyle = '#c4963a';
    dialCtx.lineWidth = 6;
    dialCtx.stroke();
    for (let h = 0; h < 12; h++) {
      const ang = (h / 12) * Math.PI * 2 - Math.PI / 2;
      const r1 = h % 3 === 0 ? 92 : 98;
      dialCtx.strokeStyle = '#2d1c10';
      dialCtx.lineWidth = h % 3 === 0 ? 5 : 2.5;
      dialCtx.beginPath();
      dialCtx.moveTo(128 + Math.cos(ang) * r1, 128 + Math.sin(ang) * r1);
      dialCtx.lineTo(128 + Math.cos(ang) * 110, 128 + Math.sin(ang) * 110);
      dialCtx.stroke();
    }
  }
  const dialTex = track(new THREE.CanvasTexture(dialCanvas));
  dialTex.colorSpace = THREE.SRGBColorSpace;
  const clockDial = new THREE.Mesh(
    track(new THREE.CircleGeometry(0.205, 24)),
    track(new THREE.MeshBasicMaterial({ map: dialTex })),
  );
  clockDial.position.z = 0.025;
  clockGroup.add(clockDial);

  const handMat = track(new THREE.MeshBasicMaterial({ color: 0x1c140e }));
  const hourHandPivot = new THREE.Group();
  hourHandPivot.position.z = 0.03;
  const hourHandMesh = new THREE.Mesh(track(new THREE.BoxGeometry(0.015, 0.105, 0.008)), handMat);
  hourHandMesh.position.y = 0.045;
  hourHandPivot.add(hourHandMesh);

  const minuteHandPivot = new THREE.Group();
  minuteHandPivot.position.z = 0.034;
  const minuteHandMesh = new THREE.Mesh(track(new THREE.BoxGeometry(0.01, 0.145, 0.008)), handMat);
  minuteHandMesh.position.y = 0.065;
  minuteHandPivot.add(minuteHandMesh);

  const clockPin = new THREE.Mesh(track(new THREE.SphereGeometry(0.014, 8, 8)), brassMat);
  clockPin.position.z = 0.038;
  clockGroup.add(hourHandPivot, minuteHandPivot, clockPin);
  group.add(clockGroup);

  // Framed Rural Bengali Riverside Painting on Left Wall
  const riverFrame = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 0.62, 0.88)), woodMat);
  riverFrame.position.set(-roomW / 2 + 0.09, 1.75, 0.95);
  const artCanvas = document.createElement('canvas');
  artCanvas.width = 512;
  artCanvas.height = 360;
  const artCtx = artCanvas.getContext('2d');
  if (artCtx) {
    const g = artCtx.createLinearGradient(0, 0, 0, 360);
    g.addColorStop(0, '#f39c58');
    g.addColorStop(0.48, '#ffd485');
    g.addColorStop(0.55, '#4b7fa1');
    g.addColorStop(1, '#264963');
    artCtx.fillStyle = g;
    artCtx.fillRect(0, 0, 512, 360);
    artCtx.fillStyle = '#fff0b3';
    artCtx.beginPath();
    artCtx.arc(256, 138, 36, 0, Math.PI * 2);
    artCtx.fill();
    artCtx.fillStyle = '#2d4726';
    artCtx.fillRect(0, 178, 170, 18);
    artCtx.fillStyle = '#3a2214';
    artCtx.beginPath();
    artCtx.moveTo(190, 245);
    artCtx.quadraticCurveTo(270, 272, 355, 242);
    artCtx.lineTo(335, 256);
    artCtx.lineTo(205, 256);
    artCtx.closePath();
    artCtx.fill();
    artCtx.fillStyle = '#e8dfd1';
    artCtx.beginPath();
    artCtx.moveTo(272, 244);
    artCtx.lineTo(272, 188);
    artCtx.lineTo(318, 232);
    artCtx.closePath();
    artCtx.fill();
  }
  const artTex = track(new THREE.CanvasTexture(artCanvas));
  artTex.colorSpace = THREE.SRGBColorSpace;
  const riverArt = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.78, 0.52)),
    track(new THREE.MeshStandardMaterial({ map: artTex, roughness: 0.65 })),
  );
  riverArt.rotation.y = Math.PI / 2;
  riverArt.position.set(-roomW / 2 + 0.115, 1.75, 0.95);
  group.add(riverFrame, riverArt);

  // Hurricane Lantern (Kupibati / Hurricane) on corner stool in nighttime/village rooms
  if (env === 'nighttime_baithak' || env === 'traditional_village' || env === 'simple_rural') {
    const stool = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.32, 0.45)), woodMat);
    stool.position.set(2.3, 0.16, -2.9);
    group.add(stool);

    const lanternBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.1, 0.08, 14)), brassMat);
    lanternBase.position.set(2.3, 0.36, -2.9);
    const lanternGlass = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.07, 0.07, 0.16, 14)),
      track(new THREE.MeshBasicMaterial({ color: 0xffc66b })),
    );
    lanternGlass.position.set(2.3, 0.48, -2.9);
    const lanternCap = new THREE.Mesh(track(new THREE.ConeGeometry(0.09, 0.08, 14)), brassMat);
    lanternCap.position.set(2.3, 0.59, -2.9);
    group.add(lanternBase, lanternGlass, lanternCap);
  }

  // Framed Wall Calligraphy Plaque ("সাইফ") on Back-Right Wall
  const frameOuter = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 0.64, 0.045)), woodMat);
  frameOuter.position.set(2.2, 1.8, backZ + 0.1);

  const plaqueCanvas = document.createElement('canvas');
  plaqueCanvas.width = 1024;
  plaqueCanvas.height = 680;
  const plaqueCtx = plaqueCanvas.getContext('2d');
  if (plaqueCtx) {
    // Rich silk matboard background harmonizing with room style
    const bgGrad = plaqueCtx.createLinearGradient(0, 0, 1024, 680);
    if (env === 'luxury_living' || env === 'nighttime_baithak') {
      bgGrad.addColorStop(0, '#0f3825');
      bgGrad.addColorStop(0.5, '#154731');
      bgGrad.addColorStop(1, '#0b291b');
    } else {
      bgGrad.addColorStop(0, '#fbf3df');
      bgGrad.addColorStop(0.5, '#f6e9cc');
      bgGrad.addColorStop(1, '#eddab3');
    }
    plaqueCtx.fillStyle = bgGrad;
    plaqueCtx.fillRect(0, 0, 1024, 680);

    const isDarkPlaque = env === 'luxury_living' || env === 'nighttime_baithak';
    const borderPrimary = '#d4a843';
    const borderSecondary = isDarkPlaque ? '#f5dc99' : '#7b341e';

    // Double ornamental frame
    plaqueCtx.strokeStyle = borderPrimary;
    plaqueCtx.lineWidth = 14;
    plaqueCtx.strokeRect(26, 26, 1024 - 52, 680 - 52);
    plaqueCtx.strokeStyle = borderSecondary;
    plaqueCtx.lineWidth = 4;
    plaqueCtx.strokeRect(46, 46, 1024 - 92, 680 - 92);

    // Subtle corner lotus / alpona flourishes
    const corners: Array<[number, number, number, number]> = [
      [68, 68, 1, 1],
      [1024 - 68, 68, -1, 1],
      [68, 680 - 68, 1, -1],
      [1024 - 68, 680 - 68, -1, -1],
    ];
    for (const [cx, cy, sx, sy] of corners) {
      plaqueCtx.save();
      plaqueCtx.translate(cx, cy);
      plaqueCtx.scale(sx, sy);
      plaqueCtx.strokeStyle = borderPrimary;
      plaqueCtx.lineWidth = 5;
      plaqueCtx.beginPath();
      plaqueCtx.arc(0, 0, 26, 0, Math.PI * 0.5);
      plaqueCtx.stroke();
      plaqueCtx.beginPath();
      plaqueCtx.moveTo(0, 36);
      plaqueCtx.quadraticCurveTo(22, 22, 36, 0);
      plaqueCtx.stroke();
      plaqueCtx.fillStyle = borderPrimary;
      plaqueCtx.beginPath();
      plaqueCtx.arc(10, 10, 6, 0, Math.PI * 2);
      plaqueCtx.fill();
      plaqueCtx.restore();
    }

    // Ornamental divider lines above & below the calligraphy
    for (const lineY of [175, 505]) {
      plaqueCtx.strokeStyle = borderPrimary;
      plaqueCtx.lineWidth = 3;
      plaqueCtx.beginPath();
      plaqueCtx.moveTo(210, lineY);
      plaqueCtx.lineTo(814, lineY);
      plaqueCtx.stroke();

      plaqueCtx.fillStyle = borderPrimary;
      plaqueCtx.beginPath();
      plaqueCtx.moveTo(512, lineY - 12);
      plaqueCtx.lineTo(526, lineY);
      plaqueCtx.lineTo(512, lineY + 12);
      plaqueCtx.lineTo(498, lineY);
      plaqueCtx.closePath();
      plaqueCtx.fill();
    }

    // Centered bold Bengali calligraphy: "সাইফ"
    plaqueCtx.textAlign = 'center';
    plaqueCtx.textBaseline = 'middle';
    plaqueCtx.font = '700 184px "Hind Siliguri", "Noto Sans Bengali", Georgia, serif';

    plaqueCtx.save();
    plaqueCtx.shadowColor = isDarkPlaque ? 'rgba(0, 0, 0, 0.55)' : 'rgba(91, 35, 22, 0.25)';
    plaqueCtx.shadowBlur = 16;
    plaqueCtx.shadowOffsetX = 4;
    plaqueCtx.shadowOffsetY = 6;

    const textGrad = plaqueCtx.createLinearGradient(340, 240, 680, 440);
    if (isDarkPlaque) {
      textGrad.addColorStop(0, '#ffe89c');
      textGrad.addColorStop(0.5, '#f2c35a');
      textGrad.addColorStop(1, '#fff3c4');
    } else {
      textGrad.addColorStop(0, '#6a2414');
      textGrad.addColorStop(0.5, '#8c331c');
      textGrad.addColorStop(1, '#4f180b');
    }
    plaqueCtx.fillStyle = textGrad;
    plaqueCtx.fillText('সাইফ', 512, 344);
    plaqueCtx.restore();

    plaqueCtx.lineWidth = 3.5;
    plaqueCtx.strokeStyle = borderPrimary;
    plaqueCtx.strokeText('সাইফ', 512, 344);
  }

  const plaqueTex = track(new THREE.CanvasTexture(plaqueCanvas));
  plaqueTex.colorSpace = THREE.SRGBColorSpace;
  plaqueTex.minFilter = THREE.LinearMipmapLinearFilter;

  const frameArt = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.8, 0.52)),
    track(
      new THREE.MeshStandardMaterial({
        map: plaqueTex,
        roughness: 0.58,
        metalness: 0.08,
      }),
    ),
  );
  frameArt.position.set(2.2, 1.8, backZ + 0.125);
  group.add(frameOuter, frameArt);

  // 7. Central Baithak Card Table & 4 Chairs (Replaces floor bolsters)
  const chairMat = track(
    new THREE.MeshStandardMaterial({
      color: env === 'luxury_living' ? 0x6e1f1f : env === 'modern_living' ? 0x243b53 : 0x1d4d38,
      roughness: 0.82,
      metalness: 0.02,
    }),
  );
  const feltMat = track(
    new THREE.MeshStandardMaterial({
      color: env === 'luxury_living' ? 0x1b4332 : 0x1e5631,
      roughness: 0.92,
      metalness: 0.01,
    }),
  );

  // A. Polished Wooden Card Table (Height 0.73m, Radius 0.76m)
  const tableGroup = new THREE.Group();
  tableGroup.position.set(0, 0, 0);

  // Tabletop wood base + bevel
  const tableBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.76, 0.76, 0.04, 32)), woodMat);
  tableBase.position.y = TABLE_TOP_Y - 0.02;
  tableBase.castShadow = true;
  tableBase.receiveShadow = true;

  // Center green felt / baize cloth inlay for authentic card play
  const tableFelt = new THREE.Mesh(track(new THREE.CircleGeometry(0.65, 32)), feltMat);
  tableFelt.rotation.x = -Math.PI / 2;
  tableFelt.position.y = TABLE_TOP_Y + 0.0015;
  tableFelt.receiveShadow = true;

  // Brass perimeter edge trim
  const tableRim = new THREE.Mesh(track(new THREE.TorusGeometry(0.755, 0.01, 8, 32)), brassMat);
  tableRim.rotation.x = Math.PI / 2;
  tableRim.position.y = TABLE_TOP_Y - 0.002;

  // Under-table skirt / apron
  const tableApron = new THREE.Mesh(track(new THREE.CylinderGeometry(0.7, 0.7, 0.06, 24)), woodMat);
  tableApron.position.y = TABLE_TOP_Y - 0.065;
  tableApron.castShadow = true;

  tableGroup.add(tableBase, tableFelt, tableRim, tableApron);

  // 4 Turned wooden table legs
  const legCoords: Array<[number, number]> = [
    [-0.42, -0.42],
    [0.42, -0.42],
    [-0.42, 0.42],
    [0.42, 0.42],
  ];

  for (const [lx, lz] of legCoords) {
    const leg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.036, 0.024, 0.66, 12)), woodMat);
    leg.position.set(lx, 0.33, lz);
    leg.castShadow = true;
    tableGroup.add(leg);

    const ferrule = new THREE.Mesh(track(new THREE.CylinderGeometry(0.026, 0.028, 0.045, 12)), brassMat);
    ferrule.position.set(lx, 0.022, lz);
    tableGroup.add(ferrule);
  }

  // Cross stretchers between table legs
  const stretcherX1 = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 0.028, 0.028)), woodMat);
  stretcherX1.position.set(0, 0.13, -0.42);
  const stretcherX2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 0.028, 0.028)), woodMat);
  stretcherX2.position.set(0, 0.13, 0.42);
  const stretcherZ1 = new THREE.Mesh(track(new THREE.BoxGeometry(0.028, 0.028, 0.84)), woodMat);
  stretcherZ1.position.set(-0.42, 0.16, 0);
  const stretcherZ2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.028, 0.028, 0.84)), woodMat);
  stretcherZ2.position.set(0.42, 0.16, 0);
  tableGroup.add(stretcherX1, stretcherX2, stretcherZ1, stretcherZ2);
  group.add(tableGroup);

  // B. 4 Wooden Baithak Chairs around the table
  const chairConfigs: Array<{ x: number; z: number; yaw: number }> = [
    { x: 0, z: 1.2, yaw: 0 }, // Player 0 (facing north towards table)
    { x: 1.2, z: 0, yaw: Math.PI / 2 }, // Player 1 (facing west towards table)
    { x: 0, z: -1.2, yaw: Math.PI }, // Player 2 (facing south towards table)
    { x: -1.2, z: 0, yaw: -Math.PI / 2 }, // Player 3 (facing east towards table)
  ];

  for (const cfg of chairConfigs) {
    const chair = new THREE.Group();
    chair.position.set(cfg.x, 0, cfg.z);
    chair.rotation.y = cfg.yaw;

    // Chair wooden frame seat + upholstered cushion
    const seatFrame = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.035, 0.46)), woodMat);
    seatFrame.position.set(0, 0.41, 0);
    seatFrame.castShadow = true;
    chair.add(seatFrame);

    const seatCushion = new THREE.Mesh(track(new THREE.BoxGeometry(0.44, 0.05, 0.44)), chairMat);
    seatCushion.position.set(0, 0.445, 0);
    seatCushion.castShadow = true;
    chair.add(seatCushion);

    // 4 Turned chair legs
    for (const [cx, cz] of [
      [-0.19, -0.19],
      [0.19, -0.19],
      [-0.19, 0.19],
      [0.19, 0.19],
    ] as Array<[number, number]>) {
      const cLeg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.016, 0.41, 10)), woodMat);
      cLeg.position.set(cx, 0.205, cz);
      cLeg.castShadow = true;
      chair.add(cLeg);

      const cFoot = new THREE.Mesh(track(new THREE.CylinderGeometry(0.017, 0.018, 0.03, 10)), brassMat);
      cFoot.position.set(cx, 0.015, cz);
      chair.add(cFoot);
    }

    // Chair leg cross stretchers
    const cs1 = new THREE.Mesh(track(new THREE.BoxGeometry(0.38, 0.016, 0.016)), woodMat);
    cs1.position.set(0, 0.12, 0.19);
    const cs2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.38, 0.016, 0.016)), woodMat);
    cs2.position.set(0, 0.12, -0.19);
    chair.add(cs1, cs2);

    // Backrest posts rising from seat back (z = +0.19 facing away from table)
    const postLeft = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.018, 0.52, 10)), woodMat);
    postLeft.position.set(-0.19, 0.69, 0.19);
    postLeft.castShadow = true;
    const postRight = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.018, 0.52, 10)), woodMat);
    postRight.position.set(0.19, 0.69, 0.19);
    postRight.castShadow = true;

    // Curved carved top crest rail
    const crestRail = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.055, 0.03)), woodMat);
    crestRail.position.set(0, 0.94, 0.19);
    crestRail.castShadow = true;

    // Middle horizontal lumbar splat
    const lumbarSplat = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.035, 0.02)), woodMat);
    lumbarSplat.position.set(0, 0.72, 0.19);

    // 3 Vertical spindles between lumbar and crest
    for (const sx of [-0.09, 0, 0.09]) {
      const spindle = new THREE.Mesh(track(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 8)), woodMat);
      spindle.position.set(sx, 0.83, 0.19);
      chair.add(spindle);
    }

    // Armrests
    for (const [ax, side] of [
      [-0.22, -1],
      [0.22, 1],
    ] as Array<[number, number]>) {
      const armSupport = new THREE.Mesh(track(new THREE.CylinderGeometry(0.014, 0.014, 0.18, 8)), woodMat);
      armSupport.position.set(ax, 0.53, -0.12);
      const armRest = new THREE.Mesh(track(new THREE.BoxGeometry(0.045, 0.022, 0.36)), woodMat);
      armRest.position.set(ax, 0.62, 0.02);
      armRest.castShadow = true;
      chair.add(armSupport, armRest);
    }

    chair.add(postLeft, postRight, crestRail, lumbarSplat);
    group.add(chair);
  }

  // C. Baithak Score Ledger Notebook & Pen (খাতা ও কলম) on Left Side of Table
  const scorebookGroup = new THREE.Group();
  scorebookGroup.position.set(-0.28, TABLE_TOP_Y + 0.002, 0.27);
  scorebookGroup.rotation.y = 0.28;

  const coverMat = track(
    new THREE.MeshStandardMaterial({ color: 0x5c1d18, roughness: 0.55, metalness: 0.08 }),
  );
  const paperCanvas = document.createElement('canvas');
  paperCanvas.width = 256;
  paperCanvas.height = 320;
  const pCtx = paperCanvas.getContext('2d');
  if (pCtx) {
    pCtx.fillStyle = '#f5eed8';
    pCtx.fillRect(0, 0, 256, 320);
    pCtx.strokeStyle = '#d36a6a';
    pCtx.lineWidth = 2;
    pCtx.beginPath();
    pCtx.moveTo(42, 0);
    pCtx.lineTo(42, 320);
    pCtx.stroke();

    pCtx.strokeStyle = '#9bb2c9';
    pCtx.lineWidth = 1.2;
    for (let y = 44; y < 306; y += 22) {
      pCtx.beginPath();
      pCtx.moveTo(14, y);
      pCtx.lineTo(242, y);
      pCtx.stroke();
    }
    pCtx.fillStyle = '#2c241c';
    pCtx.font = 'bold 18px sans-serif';
    pCtx.fillText('DAN 32', 88, 30);
  }
  const paperTex = track(new THREE.CanvasTexture(paperCanvas));
  paperTex.colorSpace = THREE.SRGBColorSpace;
  const paperMat = track(
    new THREE.MeshStandardMaterial({ map: paperTex, roughness: 0.78, metalness: 0.02 }),
  );
  const penBodyMat = track(
    new THREE.MeshStandardMaterial({ color: 0x172b4d, roughness: 0.28, metalness: 0.45 }),
  );
  const ribbonMat = track(
    new THREE.MeshStandardMaterial({ color: 0xb92b27, roughness: 0.65 }),
  );

  const ledgerCover = new THREE.Mesh(track(new THREE.BoxGeometry(0.145, 0.006, 0.185)), coverMat);
  ledgerCover.position.y = 0.003;
  ledgerCover.castShadow = true;
  ledgerCover.receiveShadow = true;

  const ledgerPages = new THREE.Mesh(track(new THREE.BoxGeometry(0.135, 0.011, 0.174)), paperMat);
  ledgerPages.position.set(0.002, 0.01, 0);
  ledgerPages.castShadow = true;
  ledgerPages.receiveShadow = true;

  const ledgerSpine = new THREE.Mesh(track(new THREE.BoxGeometry(0.012, 0.016, 0.186)), coverMat);
  ledgerSpine.position.set(-0.071, 0.008, 0);

  const ribbon = new THREE.Mesh(track(new THREE.BoxGeometry(0.012, 0.002, 0.055)), ribbonMat);
  ribbon.position.set(0.022, 0.002, 0.102);

  // Pen resting diagonally across the ledger
  const penGroup = new THREE.Group();
  penGroup.position.set(0.022, 0.0195, 0.01);
  penGroup.rotation.set(0, -0.44, Math.PI * 0.5);

  const penBarrel = new THREE.Mesh(track(new THREE.CylinderGeometry(0.0044, 0.004, 0.115, 10)), penBodyMat);
  penBarrel.castShadow = true;
  const penRing = new THREE.Mesh(track(new THREE.CylinderGeometry(0.0049, 0.0049, 0.01, 10)), brassMat);
  penRing.position.y = 0.025;
  const penCone = new THREE.Mesh(track(new THREE.ConeGeometry(0.004, 0.022, 10)), brassMat);
  penCone.position.y = -0.068;
  penCone.rotation.x = Math.PI;
  const penClip = new THREE.Mesh(track(new THREE.BoxGeometry(0.0022, 0.036, 0.0025)), brassMat);
  penClip.position.set(0.0048, 0.036, 0);
  penGroup.add(penBarrel, penRing, penCone, penClip);

  scorebookGroup.add(ledgerCover, ledgerPages, ledgerSpine, ribbon, penGroup);
  const scorebookInteractables: THREE.Object3D[] = [];
  scorebookGroup.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.layers.enable(1);
      obj.userData = { action: 'open_scoreboard' };
      scorebookInteractables.push(obj);
    }
  });
  group.add(scorebookGroup);

  scene.add(group);

  return {
    group,
    doorPivot,
    scorebookInteractables,
    outsideTrees,
    curtainMeshes,
    clockHands: { hour: hourHandPivot, minute: minuteHandPivot },
    dispose: () => {
      scene.remove(group);
      disposables.forEach((d) => d.dispose());
    },
  };
}
