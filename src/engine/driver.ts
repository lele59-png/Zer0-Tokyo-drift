import * as THREE from 'three';
import { ProceduralTextures } from './textures';
import { attachAnimeOutline } from './animeToon';

export interface AnimeDriverRig {
  standingGroup: THREE.Group;
  seatedGroup: THREE.Group;
  cabinSteeringWheel: THREE.Group;
  seatedHead: THREE.Group;
  standingChest: THREE.Group;
  standingHead: THREE.Group;
  setMode: (mode: 'outside' | 'inside') => void;
  updateIdle: (timeSec: number, steerAngle: number) => void;
  dispose: () => void;
}

export function buildAnimeDriver(textures: ProceduralTextures): AnimeDriverRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Cel-shaded anime materials
  const shirtMat = track(
    new THREE.MeshToonMaterial({
      color: 0xf8fafc,
      map: textures.shirtFoldMap,
      gradientMap: textures.toonGradientMap,
    }),
  );

  const skinMat = track(
    new THREE.MeshToonMaterial({
      color: 0xf2cbb0,
      gradientMap: textures.toonGradientMap,
    }),
  );

  const faceMat = track(
    new THREE.MeshToonMaterial({
      color: 0xffffff,
      map: textures.driverFaceMap,
      gradientMap: textures.toonGradientMap,
    }),
  );

  const hairMat = track(
    new THREE.MeshToonMaterial({
      color: 0x3b2216,
      gradientMap: textures.toonGradientMap,
    }),
  );

  const jeansMat = track(
    new THREE.MeshToonMaterial({
      color: 0x1e293b,
      gradientMap: textures.toonGradientMap,
    }),
  );

  const shoeMat = track(
    new THREE.MeshToonMaterial({
      color: 0xe2e8f0,
      gradientMap: textures.toonGradientMap,
    }),
  );

  const shoeSoleMat = track(
    new THREE.MeshToonMaterial({
      color: 0x0f172a,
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

  // Helper to build the Takumi-style anime head + center-parted brown hair
  function createAnimeHead(): THREE.Group {
    const head = new THREE.Group();

    const neckGeo = track(new THREE.CylinderGeometry(0.055, 0.064, 0.1, 10));
    const neck = new THREE.Mesh(neckGeo, skinMat);
    neck.position.y = 0.04;
    attachAnimeOutline(neck, 0.008, disposables);
    head.add(neck);

    // Sculpted head sphere + front face plate for sharp anime eyes
    const craniumGeo = track(new THREE.SphereGeometry(0.118, 16, 14));
    craniumGeo.scale(0.92, 1.08, 0.96);
    const cranium = new THREE.Mesh(craniumGeo, skinMat);
    cranium.position.y = 0.175;
    attachAnimeOutline(cranium, 0.01, disposables);
    head.add(cranium);

    const facePlaneGeo = track(new THREE.PlaneGeometry(0.16, 0.175));
    const facePlane = new THREE.Mesh(facePlaneGeo, faceMat);
    facePlane.position.set(0, 0.172, 0.111);
    head.add(facePlane);

    // Back & crown hair volume
    const hairCapGeo = track(new THREE.SphereGeometry(0.128, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62));
    hairCapGeo.scale(0.96, 1.06, 1.02);
    const hairCap = new THREE.Mesh(hairCapGeo, hairMat);
    hairCap.position.set(0, 0.19, -0.012);
    hairCap.rotation.x = -0.25;
    attachAnimeOutline(hairCap, 0.01, disposables);
    head.add(hairCap);

    // Back nape hair
    const backHairGeo = track(new THREE.BoxGeometry(0.21, 0.14, 0.09));
    const backHair = new THREE.Mesh(backHairGeo, hairMat);
    backHair.position.set(0, 0.15, -0.078);
    attachAnimeOutline(backHair, 0.009, disposables);
    head.add(backHair);

    // Iconic center-parted brown bangs (left & right sweeping strands)
    const bangGeo = track(new THREE.ConeGeometry(0.046, 0.135, 6));
    const leftBang = new THREE.Mesh(bangGeo, hairMat);
    leftBang.position.set(-0.056, 0.225, 0.096);
    leftBang.rotation.set(0.32, 0, -2.55);
    attachAnimeOutline(leftBang, 0.007, disposables);
    head.add(leftBang);

    const rightBang = new THREE.Mesh(bangGeo, hairMat);
    rightBang.position.set(0.056, 0.225, 0.096);
    rightBang.rotation.set(0.32, 0, 2.55);
    attachAnimeOutline(rightBang, 0.007, disposables);
    head.add(rightBang);

    // Sideburn wisps
    const sideGeo = track(new THREE.BoxGeometry(0.032, 0.11, 0.055));
    for (const s of [-1, 1]) {
      const sideLock = new THREE.Mesh(sideGeo, hairMat);
      sideLock.position.set(s * 0.104, 0.175, 0.03);
      attachAnimeOutline(sideLock, 0.007, disposables);
      head.add(sideLock);
    }

    return head;
  }

  // =========================================================================
  // 1. STANDING ANIME PLAYER (White Tee + Dark Jeans, beside car like photo)
  // =========================================================================
  const standingGroup = new THREE.Group();

  // Legs + Shoes
  const thighGeo = track(new THREE.CylinderGeometry(0.082, 0.072, 0.42, 10));
  const shinGeo = track(new THREE.CylinderGeometry(0.068, 0.054, 0.42, 10));
  const shoeGeo = track(new THREE.BoxGeometry(0.11, 0.075, 0.24));
  const soleGeo = track(new THREE.BoxGeometry(0.116, 0.024, 0.25));

  for (const side of [-1, 1]) {
    const legGroup = new THREE.Group();
    legGroup.position.set(side * 0.105, 0, 0);
    legGroup.rotation.z = side * -0.025;

    const thigh = new THREE.Mesh(thighGeo, jeansMat);
    thigh.position.y = 0.68;
    thigh.castShadow = true;
    attachAnimeOutline(thigh, 0.011, disposables);
    legGroup.add(thigh);

    const shin = new THREE.Mesh(shinGeo, jeansMat);
    shin.position.y = 0.28;
    shin.castShadow = true;
    attachAnimeOutline(shin, 0.011, disposables);
    legGroup.add(shin);

    const shoe = new THREE.Mesh(shoeGeo, shoeMat);
    shoe.position.set(0, 0.05, 0.045);
    shoe.castShadow = true;
    attachAnimeOutline(shoe, 0.009, disposables);
    legGroup.add(shoe);

    const sole = new THREE.Mesh(soleGeo, shoeSoleMat);
    sole.position.set(0, 0.012, 0.045);
    legGroup.add(sole);

    standingGroup.add(legGroup);
  }

  // Pelvis / Belt area
  const hipGeo = track(new THREE.BoxGeometry(0.32, 0.15, 0.2));
  const hip = new THREE.Mesh(hipGeo, jeansMat);
  hip.position.y = 0.9;
  hip.castShadow = true;
  attachAnimeOutline(hip, 0.011, disposables);
  standingGroup.add(hip);

  // Chest & White Crew-Neck T-Shirt
  const standingChest = new THREE.Group();
  standingChest.position.y = 0.96;

  const torsoGeo = track(new THREE.CylinderGeometry(0.185, 0.16, 0.5, 12));
  torsoGeo.scale(1.12, 1, 0.68);
  const torso = new THREE.Mesh(torsoGeo, shirtMat);
  torso.position.y = 0.26;
  torso.castShadow = true;
  attachAnimeOutline(torso, 0.013, disposables);
  standingChest.add(torso);

  // Short sleeves + relaxed arms at sides
  const sleeveGeo = track(new THREE.CylinderGeometry(0.068, 0.062, 0.18, 10));
  const forearmGeo = track(new THREE.CylinderGeometry(0.048, 0.038, 0.36, 10));
  const handGeo = track(new THREE.SphereGeometry(0.044, 10, 8));

  for (const side of [-1, 1]) {
    const armGroup = new THREE.Group();
    armGroup.position.set(side * 0.235, 0.46, 0);
    armGroup.rotation.z = side * 0.09;
    armGroup.rotation.x = side === 1 ? -0.06 : 0.04;

    const sleeve = new THREE.Mesh(sleeveGeo, shirtMat);
    sleeve.position.y = -0.07;
    sleeve.castShadow = true;
    attachAnimeOutline(sleeve, 0.01, disposables);
    armGroup.add(sleeve);

    const forearm = new THREE.Mesh(forearmGeo, skinMat);
    forearm.position.set(0, -0.32, 0.02);
    forearm.rotation.x = -0.1;
    forearm.castShadow = true;
    attachAnimeOutline(forearm, 0.009, disposables);
    armGroup.add(forearm);

    const hand = new THREE.Mesh(handGeo, skinMat);
    hand.position.set(0, -0.51, 0.04);
    attachAnimeOutline(hand, 0.008, disposables);
    armGroup.add(hand);

    standingChest.add(armGroup);
  }

  const standingHead = createAnimeHead();
  standingHead.position.set(0, 0.52, 0.01);
  standingHead.rotation.y = 0.12;
  standingChest.add(standingHead);

  standingGroup.add(standingChest);
  // Position beside RHD driver's side (-X) facing showcase camera
  standingGroup.position.set(-1.62, 0, 0.35);
  standingGroup.rotation.y = 0.36;

  // =========================================================================
  // 2. SEATED IN-CABIN DRIVER + RHD STEERING WHEEL (Visible through glass)
  // =========================================================================
  const seatedGroup = new THREE.Group();
  // RHD driver position (right side of car = negative X in car frame)
  seatedGroup.position.set(-0.34, 0.38, -0.04);

  // Bucket seat silhouette
  const seatBackGeo = track(new THREE.BoxGeometry(0.36, 0.56, 0.09));
  const seatBack = new THREE.Mesh(seatBackGeo, seatMat);
  seatBack.position.set(0, 0.28, -0.14);
  seatBack.rotation.x = -0.14;
  seatedGroup.add(seatBack);

  const seatTorsoGeo = track(new THREE.CylinderGeometry(0.155, 0.14, 0.42, 10));
  seatTorsoGeo.scale(1.1, 1, 0.72);
  const seatTorso = new THREE.Mesh(seatTorsoGeo, shirtMat);
  seatTorso.position.set(0, 0.25, -0.02);
  seatTorso.rotation.x = 0.14;
  attachAnimeOutline(seatTorso, 0.01, disposables);
  seatedGroup.add(seatTorso);

  // Seated arms reaching toward steering wheel
  const seatArmGeo = track(new THREE.CylinderGeometry(0.046, 0.036, 0.36, 8));
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(seatArmGeo, skinMat);
    arm.position.set(side * 0.15, 0.31, 0.18);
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
    updateIdle: (timeSec: number, steerAngle: number) => {
      if (standingGroup.visible) {
        standingChest.position.y = 0.96 + Math.sin(timeSec * 2.1) * 0.008;
        standingHead.rotation.y = 0.12 + Math.sin(timeSec * 0.9) * 0.08;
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
