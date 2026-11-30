import * as THREE from 'three';
import { PLAYER_SKINS, PlayerSkinId } from '../types/game';
import {
  createPlayerSkinTextures,
  PlayerSkinTextureSet,
  ProceduralTextures,
} from './textures';
import { attachAnimeOutline } from './animeToon';

export interface AnimeDriverRig {
  standingGroup: THREE.Group;
  seatedGroup: THREE.Group;
  cabinSteeringWheel: THREE.Group;
  seatedHead: THREE.Group;
  standingChest: THREE.Group;
  standingHead: THREE.Group;
  setMode: (mode: 'outside' | 'inside') => void;
  setPlayerSkin: (skinId: PlayerSkinId) => void;
  updateIdle: (timeSec: number, steerAngle: number) => void;
  dispose: () => void;
}

export function buildAnimeDriver(
  textures: ProceduralTextures,
  initialSkinId: PlayerSkinId = 'takumi_hoodie',
): AnimeDriverRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };
  const skinTexCache = new Map<PlayerSkinId, PlayerSkinTextureSet>();
  skinTexCache.set('takumi_hoodie', {
    torsoMap: textures.shirtFoldMap,
    sleeveMap: textures.hoodieSleeveMap,
    pantsMap: textures.jeansFoldMap,
    dispose: () => {},
  });

  // Cel-shaded anime materials matching reference character
  const hoodieTorsoMat = track(
    new THREE.MeshToonMaterial({
      color: 0xffffff,
      map: textures.shirtFoldMap,
      gradientMap: textures.toonGradientMap,
    }),
  );

  const hoodieSleeveMat = track(
    new THREE.MeshToonMaterial({
      color: 0xffffff,
      map: textures.hoodieSleeveMap,
      gradientMap: textures.toonGradientMap,
    }),
  );

  const hoodiePlainMat = track(
    new THREE.MeshToonMaterial({
      color: 0xdde5ed,
      gradientMap: textures.toonGradientMap,
    }),
  );

  const hoodieAccentMat = track(
    new THREE.MeshToonMaterial({
      color: 0x1d3c4e,
      gradientMap: textures.toonGradientMap,
    }),
  );

  const innerTeeMat = track(
    new THREE.MeshToonMaterial({
      color: 0xf8fafc,
      gradientMap: textures.toonGradientMap,
    }),
  );

  const skinMat = track(
    new THREE.MeshToonMaterial({
      color: 0xf3ccb0,
      gradientMap: textures.toonGradientMap,
    }),
  );

  const wristMat = track(
    new THREE.MeshToonMaterial({
      color: 0xf3ccb0,
      gradientMap: textures.toonGradientMap,
    }),
  );

  const faceMat = track(
    new THREE.MeshToonMaterial({
      color: 0xffffff,
      map: textures.driverFaceMap,
      gradientMap: textures.toonGradientMap,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );

  const hairMat = track(
    new THREE.MeshToonMaterial({
      color: 0x5c3e2e,
      gradientMap: textures.toonGradientMap,
    }),
  );

  const hairHighlightMat = track(
    new THREE.MeshToonMaterial({
      color: 0x6f4c39,
      gradientMap: textures.toonGradientMap,
    }),
  );

  const jeansMat = track(
    new THREE.MeshToonMaterial({
      color: 0xffffff,
      map: textures.jeansFoldMap,
      gradientMap: textures.toonGradientMap,
    }),
  );

  const jeansPlainMat = track(
    new THREE.MeshToonMaterial({
      color: 0x26687e,
      gradientMap: textures.toonGradientMap,
    }),
  );

  const shoeMat = track(
    new THREE.MeshToonMaterial({
      color: 0x1c2532,
      gradientMap: textures.toonGradientMap,
    }),
  );

  const shoeTrimMat = track(
    new THREE.MeshToonMaterial({
      color: 0xe2e8f0,
      gradientMap: textures.toonGradientMap,
    }),
  );

  const seatMat = track(
    new THREE.MeshToonMaterial({
      color: 0x181b22,
      gradientMap: textures.toonGradientMap,
    }),
  );

  const wheelRimMat = track(
    new THREE.MeshToonMaterial({
      color: 0x11151d,
      gradientMap: textures.toonGradientMap,
    }),
  );

  const wheelAccentMat = track(
    new THREE.MeshToonMaterial({
      color: 0xef4444,
      gradientMap: textures.toonGradientMap,
    }),
  );

  // Sculpted anime head with center-parted warm chestnut-brown hair
  function createAnimeHead(): THREE.Group {
    const head = new THREE.Group();

    const neckGeo = track(new THREE.CylinderGeometry(0.05, 0.06, 0.115, 12));
    const neck = new THREE.Mesh(neckGeo, skinMat);
    neck.position.y = 0.045;
    attachAnimeOutline(neck, 0.008, disposables);
    head.add(neck);

    // Upper cranium
    const craniumGeo = track(new THREE.SphereGeometry(0.114, 18, 16));
    craniumGeo.scale(0.91, 1.04, 0.96);
    const cranium = new THREE.Mesh(craniumGeo, skinMat);
    cranium.position.y = 0.195;
    attachAnimeOutline(cranium, 0.01, disposables);
    head.add(cranium);

    // Tapered anime jawline & chin
    const jawGeo = track(new THREE.CylinderGeometry(0.086, 0.042, 0.072, 14));
    jawGeo.scale(0.92, 1, 0.88);
    const jaw = new THREE.Mesh(jawGeo, skinMat);
    jaw.position.set(0, 0.122, 0.014);
    attachAnimeOutline(jaw, 0.009, disposables);
    head.add(jaw);

    // Curved front face wrap matching cranium curvature (phi=PI/2 faces +Z)
    const faceArcGeo = track(
      new THREE.SphereGeometry(
        0.1155,
        20,
        16,
        Math.PI * 0.25,
        Math.PI * 0.5,
        Math.PI * 0.25,
        Math.PI * 0.52,
      ),
    );
    faceArcGeo.scale(0.91, 1.05, 0.97);
    const faceArc = new THREE.Mesh(faceArcGeo, faceMat);
    faceArc.position.set(0, 0.194, 0.001);
    head.add(faceArc);

    // Ears tucked cleanly behind side locks
    const earGeo = track(new THREE.SphereGeometry(0.022, 8, 8));
    earGeo.scale(0.55, 1.15, 0.72);
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(earGeo, skinMat);
      ear.position.set(s * 0.104, 0.175, 0.004);
      attachAnimeOutline(ear, 0.006, disposables);
      head.add(ear);
    }

    // Full hair crown volume
    const hairCapGeo = track(
      new THREE.SphereGeometry(0.125, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.64),
    );
    hairCapGeo.scale(1.01, 1.05, 1.04);
    const hairCap = new THREE.Mesh(hairCapGeo, hairMat);
    hairCap.position.set(0, 0.206, -0.014);
    hairCap.rotation.x = -0.22;
    attachAnimeOutline(hairCap, 0.01, disposables);
    head.add(hairCap);

    // Curved back & nape hair silhouette (replaces blocky cube)
    const backShellGeo = track(
      new THREE.SphereGeometry(
        0.122,
        16,
        12,
        Math.PI * 0.85,
        Math.PI * 1.3,
        Math.PI * 0.28,
        Math.PI * 0.6,
      ),
    );
    backShellGeo.scale(0.98, 1.05, 1.02);
    const backShell = new THREE.Mesh(backShellGeo, hairMat);
    backShell.position.set(0, 0.188, -0.015);
    attachAnimeOutline(backShell, 0.009, disposables);
    head.add(backShell);

    const napeTuftGeo = track(new THREE.ConeGeometry(0.038, 0.1, 7));
    for (const [nx, ny, nz, rz] of [
      [-0.055, 0.115, -0.088, -0.24],
      [0, 0.108, -0.095, 0],
      [0.055, 0.115, -0.088, 0.24],
    ] as const) {
      const tuft = new THREE.Mesh(napeTuftGeo, hairMat);
      tuft.position.set(nx, ny, nz);
      tuft.rotation.set(-0.18, 0, Math.PI + rz);
      attachAnimeOutline(tuft, 0.007, disposables);
      head.add(tuft);
    }

    // Iconic center-parted medium brown hair bangs framing forehead & temples
    const upperSwoopGeo = track(new THREE.SphereGeometry(0.06, 12, 10));
    upperSwoopGeo.scale(0.9, 0.54, 0.78);
    const templeBangGeo = track(new THREE.ConeGeometry(0.038, 0.125, 8));
    templeBangGeo.scale(0.84, 1, 0.62);
    const innerWispGeo = track(new THREE.ConeGeometry(0.018, 0.072, 6));
    const sideLockGeo = track(new THREE.ConeGeometry(0.028, 0.135, 7));
    sideLockGeo.scale(0.68, 1, 0.9);

    for (const s of [-1, 1]) {
      // Sweeping parted top-forehead arch
      const upperSwoop = new THREE.Mesh(upperSwoopGeo, hairHighlightMat);
      upperSwoop.position.set(s * 0.052, 0.285, 0.074);
      upperSwoop.rotation.set(0.24, s * 0.22, -s * 0.36);
      attachAnimeOutline(upperSwoop, 0.008, disposables);
      head.add(upperSwoop);

      // Sweeping outer temple fringe lock curving past brow
      const templeBang = new THREE.Mesh(templeBangGeo, hairMat);
      templeBang.position.set(s * 0.082, 0.22, 0.084);
      templeBang.rotation.set(0.22, s * 0.28, Math.PI - s * 0.3);
      attachAnimeOutline(templeBang, 0.007, disposables);
      head.add(templeBang);

      // Subtle inner-forehead center-part strand
      const innerWisp = new THREE.Mesh(innerWispGeo, hairHighlightMat);
      innerWisp.position.set(s * 0.026, 0.252, 0.104);
      innerWisp.rotation.set(0.28, 0, Math.PI - s * 0.14);
      attachAnimeOutline(innerWisp, 0.005, disposables);
      head.add(innerWisp);

      // Sideburn / cheek-framing lock
      const sideLock = new THREE.Mesh(sideLockGeo, hairMat);
      sideLock.position.set(s * 0.105, 0.165, 0.032);
      sideLock.rotation.set(0.1, 0, Math.PI + s * 0.08);
      attachAnimeOutline(sideLock, 0.007, disposables);
      head.add(sideLock);
    }

    return head;
  }

  // =========================================================================
  // 1. STANDING ANIME CHARACTER (Light-Grey Short-Sleeve Hoodie + Teal Jeans,
  //    Hands in Pockets, Relaxed Casual Lean matching reference photo)
  // =========================================================================
  const standingGroup = new THREE.Group();

  // Legs + Dark Sneakers (casual relaxed weight-shifted stance)
  const thighGeo = track(new THREE.CylinderGeometry(0.084, 0.072, 0.43, 12));
  thighGeo.rotateY(Math.PI);
  const shinGeo = track(new THREE.CylinderGeometry(0.07, 0.056, 0.43, 12));
  shinGeo.rotateY(Math.PI);
  const shoeGeo = track(new THREE.BoxGeometry(0.108, 0.072, 0.24));
  const soleGeo = track(new THREE.BoxGeometry(0.114, 0.024, 0.25));
  const shoeCapGeo = track(new THREE.BoxGeometry(0.098, 0.026, 0.065));

  // Right leg (weight-bearing, straighter) & Left leg (relaxed slight bend/forward)
  const legConfigs = [
    {
      side: -1 as const,
      hipX: -0.095,
      hipZ: 0.0,
      thighRotX: 0.03,
      thighRotZ: 0.025,
      shinRotX: 0.04,
      footRotY: -0.06,
    },
    {
      side: 1 as const,
      hipX: 0.1,
      hipZ: 0.022,
      thighRotX: -0.17,
      thighRotZ: -0.035,
      shinRotX: 0.22,
      footRotY: 0.14,
    },
  ];

  for (const cfg of legConfigs) {
    const legRoot = new THREE.Group();
    legRoot.position.set(cfg.hipX, 0.88, cfg.hipZ);

    const thighPivot = new THREE.Group();
    thighPivot.rotation.set(cfg.thighRotX, 0, cfg.thighRotZ);

    const thigh = new THREE.Mesh(thighGeo, jeansMat);
    thigh.position.y = -0.21;
    thigh.castShadow = true;
    attachAnimeOutline(thigh, 0.011, disposables);
    thighPivot.add(thigh);

    const kneePivot = new THREE.Group();
    kneePivot.position.y = -0.42;
    kneePivot.rotation.x = cfg.shinRotX;

    const shin = new THREE.Mesh(shinGeo, jeansMat);
    shin.position.y = -0.21;
    shin.castShadow = true;
    attachAnimeOutline(shin, 0.011, disposables);
    kneePivot.add(shin);

    const ankleGroup = new THREE.Group();
    ankleGroup.position.y = -0.42;
    ankleGroup.rotation.set(-(cfg.thighRotX + cfg.shinRotX), cfg.footRotY, -cfg.thighRotZ);

    const shoe = new THREE.Mesh(shoeGeo, shoeMat);
    shoe.position.set(0, 0.012, 0.045);
    shoe.castShadow = true;
    attachAnimeOutline(shoe, 0.009, disposables);
    ankleGroup.add(shoe);

    const sole = new THREE.Mesh(soleGeo, shoeTrimMat);
    sole.position.set(0, -0.024, 0.045);
    ankleGroup.add(sole);

    const shoeCap = new THREE.Mesh(shoeCapGeo, shoeTrimMat);
    shoeCap.position.set(0, 0.004, 0.135);
    ankleGroup.add(shoeCap);

    kneePivot.add(ankleGroup);
    thighPivot.add(kneePivot);
    legRoot.add(thighPivot);
    standingGroup.add(legRoot);
  }

  // Pelvis / Denim waist
  const hipGeo = track(new THREE.CylinderGeometry(0.165, 0.158, 0.16, 14));
  hipGeo.scale(1.06, 1, 0.7);
  const hip = new THREE.Mesh(hipGeo, jeansPlainMat);
  hip.position.y = 0.89;
  hip.castShadow = true;
  attachAnimeOutline(hip, 0.011, disposables);
  standingGroup.add(hip);

  // Chest & Light-Grey Short-Sleeved Zip Hoodie (subtle relaxed lean)
  const standingChest = new THREE.Group();
  standingChest.position.set(0, 0.94, 0);
  standingChest.rotation.set(-0.045, 0, -0.02);

  const torsoGeo = track(new THREE.CylinderGeometry(0.184, 0.162, 0.51, 16));
  torsoGeo.rotateY(Math.PI); // aligns u=0.5 center-front texture to +Z
  torsoGeo.scale(1.13, 1, 0.7);
  const torso = new THREE.Mesh(torsoGeo, hoodieTorsoMat);
  torso.position.y = 0.26;
  torso.castShadow = true;
  attachAnimeOutline(torso, 0.013, disposables);
  standingChest.add(torso);

  // 3D Draped Hood & Open V-Collar around neck/shoulders
  const hoodCollarGeo = track(new THREE.TorusGeometry(0.108, 0.04, 10, 18, Math.PI * 1.38));
  const hoodCollar = new THREE.Mesh(hoodCollarGeo, hoodiePlainMat);
  hoodCollar.position.set(0, 0.495, -0.018);
  hoodCollar.rotation.set(Math.PI * 0.46, 0, -Math.PI * 0.19);
  hoodCollar.scale.set(1.15, 1.1, 0.92);
  attachAnimeOutline(hoodCollar, 0.009, disposables);
  standingChest.add(hoodCollar);

  const hoodDrapedGeo = track(new THREE.SphereGeometry(0.12, 12, 10));
  hoodDrapedGeo.scale(1.12, 0.75, 0.56);
  const hoodDraped = new THREE.Mesh(hoodDrapedGeo, hoodiePlainMat);
  hoodDraped.position.set(0, 0.445, -0.105);
  hoodDraped.rotation.x = 0.34;
  attachAnimeOutline(hoodDraped, 0.009, disposables);
  standingChest.add(hoodDraped);

  // V-neck inner shirt + raised collar lapels
  const vTeeGeo = track(new THREE.BoxGeometry(0.082, 0.11, 0.02));
  const vTee = new THREE.Mesh(vTeeGeo, innerTeeMat);
  vTee.position.set(0, 0.46, 0.108);
  vTee.rotation.x = -0.12;
  standingChest.add(vTee);

  const lapels: THREE.Mesh[] = [];
  const lapelGeo = track(new THREE.BoxGeometry(0.036, 0.13, 0.028));
  for (const s of [-1, 1]) {
    const lapel = new THREE.Mesh(lapelGeo, hoodiePlainMat);
    lapel.position.set(s * 0.038, 0.462, 0.116);
    lapel.rotation.set(-0.1, 0, s * 0.34);
    attachAnimeOutline(lapel, 0.006, disposables);
    standingChest.add(lapel);
    lapels.push(lapel);
  }

  // 3D Dark Teal-Slate Chest Pocket Flaps (signature detail from photo)
  const chestFlaps: THREE.Mesh[] = [];
  const chestFlapGeo = track(new THREE.BoxGeometry(0.072, 0.022, 0.018));
  for (const s of [-1, 1]) {
    const flap = new THREE.Mesh(chestFlapGeo, hoodieAccentMat);
    flap.position.set(s * 0.092, 0.36, 0.118);
    flap.rotation.y = s * 0.24;
    attachAnimeOutline(flap, 0.005, disposables);
    standingChest.add(flap);
    chestFlaps.push(flap);
  }

  // 3D Front Kangaroo Pocket Pouch
  const pocketPouchGeo = track(new THREE.BoxGeometry(0.215, 0.135, 0.036));
  const pocketPouch = new THREE.Mesh(pocketPouchGeo, hoodiePlainMat);
  pocketPouch.position.set(0, 0.12, 0.112);
  attachAnimeOutline(pocketPouch, 0.008, disposables);
  standingChest.add(pocketPouch);

  // Short-sleeved arms + Forearms bent naturally into front hoodie pockets
  const sleeveGeo = track(new THREE.CylinderGeometry(0.068, 0.075, 0.195, 12));
  const upperArmSkinGeo = track(new THREE.CylinderGeometry(0.044, 0.04, 0.08, 10));
  const forearmSkinGeo = track(new THREE.CylinderGeometry(0.042, 0.033, 0.255, 10));
  const elbowCapGeo = track(new THREE.SphereGeometry(0.042, 10, 8));
  const wristInsertGeo = track(new THREE.SphereGeometry(0.034, 8, 8));
  const downAxis = new THREE.Vector3(0, -1, 0);

  for (const side of [-1, 1] as const) {
    const armGroup = new THREE.Group();
    armGroup.position.set(side * 0.198, 0.445, -0.01);
    // Flare elbows gently outward & slightly back, like casual hands-in-pocket posture
    armGroup.rotation.set(0.16, 0, side * 0.23);
    armGroup.updateMatrix();

    const sleeve = new THREE.Mesh(sleeveGeo, hoodieSleeveMat);
    sleeve.position.y = -0.085;
    sleeve.castShadow = true;
    attachAnimeOutline(sleeve, 0.01, disposables);
    armGroup.add(sleeve);

    const upperArmSkin = new THREE.Mesh(upperArmSkinGeo, skinMat);
    upperArmSkin.position.y = -0.19;
    upperArmSkin.castShadow = true;
    attachAnimeOutline(upperArmSkin, 0.008, disposables);
    armGroup.add(upperArmSkin);

    const elbowCap = new THREE.Mesh(elbowCapGeo, skinMat);
    elbowCap.position.y = -0.225;
    attachAnimeOutline(elbowCap, 0.007, disposables);
    armGroup.add(elbowCap);

    standingChest.add(armGroup);

    // Connect elbow -> front hoodie kangaroo pocket opening cleanly in standingChest space
    const elbowPos = new THREE.Vector3(0, -0.225, 0).applyMatrix4(armGroup.matrix);
    const pocketTarget = new THREE.Vector3(side * 0.098, 0.125, 0.122);
    const delta = pocketTarget.clone().sub(elbowPos);
    const forearmLen = delta.length();
    const dir = delta.clone().normalize();

    const forearmGroup = new THREE.Group();
    forearmGroup.position.copy(elbowPos);
    forearmGroup.quaternion.setFromUnitVectors(downAxis, dir);

    const forearm = new THREE.Mesh(forearmSkinGeo, skinMat);
    forearm.position.y = -forearmLen * 0.5;
    forearm.scale.y = forearmLen / 0.255;
    forearm.castShadow = true;
    attachAnimeOutline(forearm, 0.008, disposables);
    forearmGroup.add(forearm);

    // Wrist/hand tucked right inside pocket slit
    const wrist = new THREE.Mesh(wristInsertGeo, wristMat);
    wrist.position.y = -forearmLen;
    attachAnimeOutline(wrist, 0.006, disposables);
    forearmGroup.add(wrist);

    standingChest.add(forearmGroup);
  }

  const standingHead = createAnimeHead();
  standingHead.position.set(0, 0.505, 0.01);
  standingHead.rotation.set(0.04, 0.12, 0.025);
  standingChest.add(standingHead);

  standingGroup.add(standingChest);
  // Positioned right beside the RHD front fender/door like the reference photo
  standingGroup.position.set(-1.42, 0, 0.62);
  standingGroup.rotation.y = 0.42;

  // =========================================================================
  // 2. SEATED IN-CABIN DRIVER + RHD STEERING WHEEL (Matching Hoodie Outfit)
  // =========================================================================
  const seatedGroup = new THREE.Group();
  seatedGroup.position.set(-0.34, 0.38, -0.04);

  const seatBackGeo = track(new THREE.BoxGeometry(0.36, 0.56, 0.09));
  const seatBack = new THREE.Mesh(seatBackGeo, seatMat);
  seatBack.position.set(0, 0.28, -0.14);
  seatBack.rotation.x = -0.14;
  seatedGroup.add(seatBack);

  const seatTorsoGeo = track(new THREE.CylinderGeometry(0.155, 0.14, 0.42, 12));
  seatTorsoGeo.rotateY(Math.PI);
  seatTorsoGeo.scale(1.1, 1, 0.72);
  const seatTorso = new THREE.Mesh(seatTorsoGeo, hoodieTorsoMat);
  seatTorso.position.set(0, 0.25, -0.02);
  seatTorso.rotation.x = 0.14;
  attachAnimeOutline(seatTorso, 0.01, disposables);
  seatedGroup.add(seatTorso);

  const seatHoodGeo = track(new THREE.TorusGeometry(0.095, 0.036, 8, 14, Math.PI * 1.35));
  const seatHood = new THREE.Mesh(seatHoodGeo, hoodiePlainMat);
  seatHood.position.set(0, 0.445, -0.02);
  seatHood.rotation.set(Math.PI * 0.46, 0, -Math.PI * 0.18);
  seatedGroup.add(seatHood);

  // Seated short sleeves + forearms gripping RHD steering wheel
  const seatSleeveGeo = track(new THREE.CylinderGeometry(0.056, 0.06, 0.15, 10));
  const seatArmGeo = track(new THREE.CylinderGeometry(0.042, 0.034, 0.34, 8));
  for (const side of [-1, 1]) {
    const sleeve = new THREE.Mesh(seatSleeveGeo, hoodieSleeveMat);
    sleeve.position.set(side * 0.155, 0.38, 0.05);
    sleeve.rotation.x = 1.1;
    sleeve.rotation.z = side * 0.25;
    seatedGroup.add(sleeve);

    const arm = new THREE.Mesh(seatArmGeo, skinMat);
    arm.position.set(side * 0.148, 0.31, 0.18);
    arm.rotation.x = 1.25;
    arm.rotation.z = side * 0.28;
    seatedGroup.add(arm);
  }

  const seatedHead = createAnimeHead();
  seatedHead.position.set(0, 0.45, 0.02);
  seatedGroup.add(seatedHead);

  // In-cabin RHD Steering Wheel
  const cabinSteeringWheel = new THREE.Group();
  cabinSteeringWheel.position.set(0, 0.35, 0.38);
  cabinSteeringWheel.rotation.x = -0.35;

  const swRingGeo = track(new THREE.TorusGeometry(0.15, 0.02, 8, 18));
  const swRing = new THREE.Mesh(swRingGeo, wheelRimMat);
  cabinSteeringWheel.add(swRing);

  const swTopMarkGeo = track(new THREE.BoxGeometry(0.028, 0.035, 0.042));
  const swTopMark = new THREE.Mesh(swTopMarkGeo, wheelAccentMat);
  swTopMark.position.y = 0.15;
  cabinSteeringWheel.add(swTopMark);

  const swSpokeGeo = track(new THREE.BoxGeometry(0.28, 0.024, 0.018));
  const swSpoke = new THREE.Mesh(swSpokeGeo, wheelRimMat);
  cabinSteeringWheel.add(swSpoke);

  seatedGroup.add(cabinSteeringWheel);

  const applyPlayerSkin = (skinId: PlayerSkinId): void => {
    const spec = PLAYER_SKINS.find((s) => s.id === skinId) ?? PLAYER_SKINS[0];
    let tex = skinTexCache.get(spec.id);
    if (!tex) {
      tex = track(createPlayerSkinTextures(spec, textures.maxAnisotropy));
      skinTexCache.set(spec.id, tex);
    }

    hoodieTorsoMat.map = tex.torsoMap;
    hoodieTorsoMat.needsUpdate = true;
    hoodieSleeveMat.map = tex.sleeveMap;
    hoodieSleeveMat.needsUpdate = true;
    jeansMat.map = tex.pantsMap;
    jeansMat.needsUpdate = true;

    hoodiePlainMat.color.setHex(spec.hoodieBaseHex);
    hoodieAccentMat.color.setHex(spec.accentHexNum);
    innerTeeMat.color.setHex(spec.innerTeeHex);
    hairMat.color.setHex(spec.hairHex);
    hairHighlightMat.color.setHex(spec.hairHighlightHex);
    jeansPlainMat.color.setHex(spec.pantsBaseHex);
    shoeMat.color.setHex(spec.shoeHex);
    shoeTrimMat.color.setHex(spec.shoeTrimHex);
    wristMat.color.setHex(spec.style === 'suit' ? 0x111827 : 0xf3ccb0);

    const isHoodie = spec.style === 'hoodie';
    const hasOpenCollar = spec.style === 'hoodie' || spec.style === 'jacket';
    hoodCollar.visible = isHoodie;
    hoodDraped.visible = isHoodie;
    seatHood.visible = isHoodie;
    pocketPouch.visible = isHoodie;
    vTee.visible = hasOpenCollar;
    for (const lapel of lapels) lapel.visible = hasOpenCollar;
    for (const flap of chestFlaps) flap.visible = isHoodie;
  };

  applyPlayerSkin(initialSkinId);

  return {
    standingGroup,
    seatedGroup,
    cabinSteeringWheel,
    seatedHead,
    standingChest,
    standingHead,
    setMode: (mode: 'outside' | 'inside') => {
      standingGroup.visible = mode === 'outside';
      seatedGroup.visible = mode === 'inside';
    },
    setPlayerSkin: applyPlayerSkin,
    updateIdle: (timeSec: number, steerAngle: number) => {
      if (standingGroup.visible) {
        standingChest.position.y = 0.94 + Math.sin(timeSec * 2.1) * 0.007;
        standingHead.rotation.y = 0.12 + Math.sin(timeSec * 0.9) * 0.07;
      }
      if (seatedGroup.visible) {
        cabinSteeringWheel.rotation.z = -steerAngle * 2.4;
        seatedHead.rotation.y = steerAngle * 0.45;
      }
    },
    dispose: () => {
      for (const item of disposables) item.dispose();
    },
  };
}
