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
  updateIdle: (
    timeSec: number,
    steerAngle: number,
    headLookYaw?: number,
    headLookPitch?: number,
  ) => void;
  dispose: () => void;
}

/**
 * Builds an anatomically contoured, non-round 3D human head geometry:
 * narrower oval temples/cheekbones, taller vertical proportion, flatter facial plane,
 * subtle brow ridge, recessed eye sockets, and a tapered jaw + defined chin.
 */
function createSculptedHumanHeadGeo(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.112, 28, 24);
  const pos = geo.attributes.position as THREE.BufferAttribute;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Normalize relative coordinates around radius ~0.112
    const nx = x / 0.112;
    const ny = y / 0.112;
    const nz = z / 0.112;

    // 1. Narrower oval skull width & elongated vertical human head proportions
    x *= 0.77;
    y *= 1.15;
    z *= 0.96;

    // 2. Flatten front face plane slightly (avoid balloon sphere front)
    if (nz > 0.25) {
      z -= (nz - 0.25) * 0.014;
    }

    // 3. Taper lower half into an anatomical human jaw & chin
    if (ny < 0.05) {
      const jawT = Math.min(1, (0.05 - ny) / 1.05);
      // Narrower toward chin, with slight forward chin projection
      x *= 1 - jawT * 0.44;
      if (nz > 0.15) {
        // Defined chin & jaw angle rather than round bottom
        z += jawT * 0.011 * (1 - Math.min(1, Math.abs(nx) * 1.4));
      } else {
        // Taper back of jaw cleanly toward neck
        z *= 1 - jawT * 0.22;
      }
      // Lengthen chin slightly vertically
      y -= jawT * 0.014 * Math.max(0, nz);
    }

    // 4. Subtle brow ridge (forehead/supraorbital arch)
    if (nz > 0.45 && ny > 0.1 && ny < 0.34 && Math.abs(nx) < 0.62) {
      const browMask =
        Math.cos(((ny - 0.22) / 0.12) * Math.PI * 0.5) *
        Math.cos((nx / 0.62) * Math.PI * 0.5);
      z += Math.max(0, browMask) * 0.007;
    }

    // 5. Recessed eye sockets for natural depth around 3D eyes
    if (nz > 0.52 && ny > -0.02 && ny < 0.18 && Math.abs(nx) > 0.12 && Math.abs(nx) < 0.54) {
      const eyeMask =
        Math.cos(((ny - 0.08) / 0.1) * Math.PI * 0.5) *
        Math.cos(((Math.abs(nx) - 0.33) / 0.21) * Math.PI * 0.5);
      z -= Math.max(0, eyeMask) * 0.011;
    }

    // 6. Subtle cheekbones (zygomatic arch) below outer eye corners
    if (nz > 0.32 && ny > -0.22 && ny < 0.0 && Math.abs(nx) > 0.3 && Math.abs(nx) < 0.72) {
      const cheekMask =
        Math.cos(((ny + 0.1) / 0.11) * Math.PI * 0.5) *
        Math.cos(((Math.abs(nx) - 0.5) / 0.22) * Math.PI * 0.5);
      z += Math.max(0, cheekMask) * 0.008;
      x += Math.sign(nx) * Math.max(0, cheekMask) * 0.004;
    }

    pos.setXYZ(i, x, y, z);
  }

  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

export function buildAnimeDriver(
  textures: ProceduralTextures,
  initialSkinId: PlayerSkinId = 'takumi_hoodie',
  lightweight = false,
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

  // Cel-shaded materials paired with realistic anatomical proportions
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
      color: 0xeab896,
      gradientMap: textures.toonGradientMap,
    }),
  );

  const wristMat = track(
    new THREE.MeshToonMaterial({
      color: 0xeab896,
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

  const scleraMat = track(
    new THREE.MeshToonMaterial({
      color: 0xfafaf9,
      gradientMap: textures.toonGradientMap,
    }),
  );

  const irisMat = track(
    new THREE.MeshToonMaterial({
      color: 0x3b2618,
      gradientMap: textures.toonGradientMap,
    }),
  );

  const pupilMat = track(new THREE.MeshBasicMaterial({ color: 0x090b10 }));
  const eyeShineMat = track(new THREE.MeshBasicMaterial({ color: 0xffffff }));

  const eyelidMat = track(
    new THREE.MeshToonMaterial({
      color: 0xc28a6c,
      gradientMap: textures.toonGradientMap,
    }),
  );

  const lipUpperMat = track(
    new THREE.MeshToonMaterial({
      color: 0xb26759,
      gradientMap: textures.toonGradientMap,
    }),
  );

  const lipLowerMat = track(
    new THREE.MeshToonMaterial({
      color: 0xc87d6e,
      gradientMap: textures.toonGradientMap,
    }),
  );

  const hairMat = track(
    new THREE.MeshToonMaterial({
      color: 0x261c16,
      gradientMap: textures.toonGradientMap,
    }),
  );

  const hairHighlightMat = track(
    new THREE.MeshToonMaterial({
      color: 0x3f2d23,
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

  // Shared sculpted geometries for realistic non-round human heads
  const sculptedHeadGeo = track(createSculptedHumanHeadGeo());
  const neckGeo = track(new THREE.CylinderGeometry(0.044, 0.056, 0.118, 14));
  const jawEdgeGeo = track(new THREE.BoxGeometry(0.088, 0.044, 0.072));
  const noseBridgeGeo = track(new THREE.BoxGeometry(0.015, 0.036, 0.022));
  const noseTipGeo = track(new THREE.SphereGeometry(0.011, 10, 8));
  noseTipGeo.scale(1.05, 0.78, 1.05);
  const nostrilGeo = track(new THREE.SphereGeometry(0.0065, 8, 6));

  const scleraGeo = track(new THREE.SphereGeometry(0.014, 12, 10));
  scleraGeo.scale(1.18, 0.66, 0.56);
  const irisGeo = track(new THREE.CylinderGeometry(0.0065, 0.0065, 0.004, 12));
  irisGeo.rotateX(Math.PI / 2);
  const pupilGeo = track(new THREE.CylinderGeometry(0.0033, 0.0033, 0.0045, 10));
  pupilGeo.rotateX(Math.PI / 2);
  const shineGeo = track(new THREE.SphereGeometry(0.0017, 6, 6));
  const upperLidGeo = track(new THREE.BoxGeometry(0.033, 0.0055, 0.013));
  const lowerLidGeo = track(new THREE.BoxGeometry(0.029, 0.0032, 0.011));
  const browGeo = track(new THREE.BoxGeometry(0.035, 0.0065, 0.012));

  const lipUpperGeo = track(new THREE.CylinderGeometry(0.0042, 0.0042, 0.036, 10));
  lipUpperGeo.rotateZ(Math.PI / 2);
  lipUpperGeo.scale(1, 0.75, 0.9);
  const lipLowerGeo = track(new THREE.CylinderGeometry(0.0048, 0.0048, 0.031, 10));
  lipLowerGeo.rotateZ(Math.PI / 2);
  lipLowerGeo.scale(1, 0.85, 0.95);
  const mouthLineGeo = track(new THREE.BoxGeometry(0.034, 0.0022, 0.006));

  const earGeo = track(new THREE.SphereGeometry(0.022, 10, 10));
  earGeo.scale(0.36, 1.15, 0.62);

  // Realistic human head with sculpted 3D nose, eye sockets, cheekbones, jaw, lips & hair
  function createAnimeHead(): THREE.Group {
    const head = new THREE.Group();

    const neck = new THREE.Mesh(neckGeo, skinMat);
    neck.position.set(0, 0.052, -0.006);
    attachAnimeOutline(neck, 0.006, disposables);
    head.add(neck);

    // Sculpted anatomical oval cranium + face + jaw
    const skull = new THREE.Mesh(sculptedHeadGeo, faceMat);
    skull.position.set(0, 0.194, 0.002);
    attachAnimeOutline(skull, 0.007, disposables);
    head.add(skull);

    // Subtle angular lower jaw reinforcement for masculine/natural silhouette
    const chinAnchor = new THREE.Mesh(jawEdgeGeo, skinMat);
    chinAnchor.position.set(0, 0.108, 0.026);
    chinAnchor.rotation.x = 0.28;
    head.add(chinAnchor);

    // 3D Sculpted Nose (bridge + tip + nostrils)
    const noseBridge = new THREE.Mesh(noseBridgeGeo, skinMat);
    noseBridge.position.set(0, 0.183, 0.097);
    noseBridge.rotation.x = -0.34;
    head.add(noseBridge);

    const noseTip = new THREE.Mesh(noseTipGeo, skinMat);
    noseTip.position.set(0, 0.167, 0.108);
    attachAnimeOutline(noseTip, 0.0025, disposables);
    head.add(noseTip);

    for (const s of [-1, 1]) {
      const nostril = new THREE.Mesh(nostrilGeo, eyelidMat);
      nostril.position.set(s * 0.0082, 0.164, 0.103);
      head.add(nostril);
    }

    // 3D Almond Eyes, Iris, Pupils, Eyelids & Arched Eyebrows
    for (const s of [-1, 1]) {
      const eyeGroup = new THREE.Group();
      eyeGroup.position.set(s * 0.031, 0.197, 0.089);
      eyeGroup.rotation.y = s * 0.19;

      const sclera = new THREE.Mesh(scleraGeo, scleraMat);
      eyeGroup.add(sclera);

      const iris = new THREE.Mesh(irisGeo, irisMat);
      iris.position.set(0, 0.0, 0.0068);
      eyeGroup.add(iris);

      const pupil = new THREE.Mesh(pupilGeo, pupilMat);
      pupil.position.set(0, 0.0, 0.0076);
      eyeGroup.add(pupil);

      const shine = new THREE.Mesh(shineGeo, eyeShineMat);
      shine.position.set(0.0024, 0.0024, 0.0094);
      eyeGroup.add(shine);

      const upperLid = new THREE.Mesh(upperLidGeo, eyelidMat);
      upperLid.position.set(0, 0.0086, 0.0045);
      upperLid.rotation.z = -s * 0.08;
      eyeGroup.add(upperLid);

      const lowerLid = new THREE.Mesh(lowerLidGeo, eyelidMat);
      lowerLid.position.set(0, -0.0076, 0.004);
      lowerLid.rotation.z = s * 0.04;
      eyeGroup.add(lowerLid);

      head.add(eyeGroup);

      const brow = new THREE.Mesh(browGeo, hairMat);
      brow.position.set(s * 0.031, 0.218, 0.095);
      brow.rotation.set(0.08, s * 0.22, -s * 0.11);
      head.add(brow);
    }

    // 3D Sculpted Mouth & Lips
    const upperLip = new THREE.Mesh(lipUpperGeo, lipUpperMat);
    upperLip.position.set(0, 0.141, 0.095);
    head.add(upperLip);

    const mouthPart = new THREE.Mesh(mouthLineGeo, eyelidMat);
    mouthPart.position.set(0, 0.1375, 0.097);
    head.add(mouthPart);

    const lowerLip = new THREE.Mesh(lipLowerGeo, lipLowerMat);
    lowerLip.position.set(0, 0.1335, 0.094);
    head.add(lowerLip);

    // Anatomical Sculpted Ears aligned with nose-to-brow height
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(earGeo, skinMat);
      ear.position.set(s * 0.088, 0.184, -0.002);
      ear.rotation.set(-0.08, s * 0.14, -s * 0.08);
      attachAnimeOutline(ear, 0.0045, disposables);
      head.add(ear);
    }

    // Contoured Natural Human Hair Crown (non-round, hugs oval skull)
    const hairCapGeo = track(
      new THREE.SphereGeometry(0.116, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.58),
    );
    hairCapGeo.scale(0.82, 1.15, 0.99);
    const hairCap = new THREE.Mesh(hairCapGeo, hairMat);
    hairCap.position.set(0, 0.205, -0.011);
    hairCap.rotation.x = -0.22;
    attachAnimeOutline(hairCap, 0.007, disposables);
    head.add(hairCap);

    // Tapered back-of-head hair shell
    const backShellGeo = track(
      new THREE.SphereGeometry(
        0.114,
        18,
        14,
        Math.PI * 0.84,
        Math.PI * 1.32,
        Math.PI * 0.26,
        Math.PI * 0.62,
      ),
    );
    backShellGeo.scale(0.8, 1.14, 0.98);
    const backShell = new THREE.Mesh(backShellGeo, hairMat);
    backShell.position.set(0, 0.188, -0.013);
    attachAnimeOutline(backShell, 0.007, disposables);
    head.add(backShell);

    // Subtle tapered nape hair
    const napeGeo = track(new THREE.BoxGeometry(0.115, 0.068, 0.026));
    const nape = new THREE.Mesh(napeGeo, hairMat);
    nape.position.set(0, 0.114, -0.078);
    nape.rotation.x = 0.24;
    attachAnimeOutline(nape, 0.005, disposables);
    head.add(nape);

    // Natural parted front hairline & temple locks (frames forehead cleanly without hiding face)
    const upperSwoopGeo = track(new THREE.SphereGeometry(0.052, 12, 10));
    upperSwoopGeo.scale(0.84, 0.45, 0.72);
    const templeBangGeo = track(new THREE.ConeGeometry(0.026, 0.105, 8));
    templeBangGeo.scale(0.72, 1, 0.56);
    const innerWispGeo = track(new THREE.ConeGeometry(0.015, 0.062, 6));
    const sideburnGeo = track(new THREE.BoxGeometry(0.018, 0.072, 0.032));

    for (const s of [-1, 1]) {
      const upperSwoop = new THREE.Mesh(upperSwoopGeo, hairHighlightMat);
      upperSwoop.position.set(s * 0.042, 0.289, 0.056);
      upperSwoop.rotation.set(0.28, s * 0.24, -s * 0.34);
      attachAnimeOutline(upperSwoop, 0.005, disposables);
      head.add(upperSwoop);

      const templeBang = new THREE.Mesh(templeBangGeo, hairMat);
      templeBang.position.set(s * 0.067, 0.24, 0.068);
      templeBang.rotation.set(0.18, s * 0.3, Math.PI - s * 0.26);
      attachAnimeOutline(templeBang, 0.005, disposables);
      head.add(templeBang);

      const innerWisp = new THREE.Mesh(innerWispGeo, hairHighlightMat);
      innerWisp.position.set(s * 0.024, 0.266, 0.086);
      innerWisp.rotation.set(0.3, 0, Math.PI - s * 0.18);
      head.add(innerWisp);

      const sideburn = new THREE.Mesh(sideburnGeo, hairMat);
      sideburn.position.set(s * 0.079, 0.188, 0.022);
      sideburn.rotation.y = s * 0.16;
      head.add(sideburn);
    }

    return head;
  }

  // =========================================================================
  // 1. STANDING DRIVER CHARACTER (Natural Proportions, Hands in Pockets)
  // =========================================================================
  const standingGroup = new THREE.Group();

  const thighGeo = track(new THREE.CylinderGeometry(0.084, 0.072, 0.43, 12));
  thighGeo.rotateY(Math.PI);
  const shinGeo = track(new THREE.CylinderGeometry(0.07, 0.056, 0.43, 12));
  shinGeo.rotateY(Math.PI);
  const shoeGeo = track(new THREE.BoxGeometry(0.108, 0.072, 0.24));
  const soleGeo = track(new THREE.BoxGeometry(0.114, 0.024, 0.25));
  const shoeCapGeo = track(new THREE.BoxGeometry(0.098, 0.026, 0.065));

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
    thigh.castShadow = !lightweight;
    attachAnimeOutline(thigh, 0.011, disposables);
    thighPivot.add(thigh);

    const kneePivot = new THREE.Group();
    kneePivot.position.y = -0.42;
    kneePivot.rotation.x = cfg.shinRotX;

    const shin = new THREE.Mesh(shinGeo, jeansMat);
    shin.position.y = -0.21;
    shin.castShadow = !lightweight;
    attachAnimeOutline(shin, 0.011, disposables);
    kneePivot.add(shin);

    const ankleGroup = new THREE.Group();
    ankleGroup.position.y = -0.42;
    ankleGroup.rotation.set(-(cfg.thighRotX + cfg.shinRotX), cfg.footRotY, -cfg.thighRotZ);

    const shoe = new THREE.Mesh(shoeGeo, shoeMat);
    shoe.position.set(0, 0.012, 0.045);
    shoe.castShadow = !lightweight;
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
  hip.castShadow = !lightweight;
  attachAnimeOutline(hip, 0.011, disposables);
  standingGroup.add(hip);

  // Chest & Short-Sleeved Zip Hoodie
  const standingChest = new THREE.Group();
  standingChest.position.set(0, 0.94, 0);
  standingChest.rotation.set(-0.045, 0, -0.02);

  const torsoGeo = track(new THREE.CylinderGeometry(0.184, 0.162, 0.51, 16));
  torsoGeo.rotateY(Math.PI);
  torsoGeo.scale(1.13, 1, 0.7);
  const torso = new THREE.Mesh(torsoGeo, hoodieTorsoMat);
  torso.position.y = 0.26;
  torso.castShadow = !lightweight;
  attachAnimeOutline(torso, 0.013, disposables);
  standingChest.add(torso);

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

  const pocketPouchGeo = track(new THREE.BoxGeometry(0.215, 0.135, 0.036));
  const pocketPouch = new THREE.Mesh(pocketPouchGeo, hoodiePlainMat);
  pocketPouch.position.set(0, 0.12, 0.112);
  attachAnimeOutline(pocketPouch, 0.008, disposables);
  standingChest.add(pocketPouch);

  const sleeveGeo = track(new THREE.CylinderGeometry(0.068, 0.075, 0.195, 12));
  const upperArmSkinGeo = track(new THREE.CylinderGeometry(0.044, 0.04, 0.08, 10));
  const forearmSkinGeo = track(new THREE.CylinderGeometry(0.042, 0.033, 0.255, 10));
  const elbowCapGeo = track(new THREE.SphereGeometry(0.042, 10, 8));
  const wristInsertGeo = track(new THREE.SphereGeometry(0.034, 8, 8));
  const downAxis = new THREE.Vector3(0, -1, 0);

  for (const side of [-1, 1] as const) {
    const armGroup = new THREE.Group();
    armGroup.position.set(side * 0.198, 0.445, -0.01);
    armGroup.rotation.set(0.16, 0, side * 0.23);
    armGroup.updateMatrix();

    const sleeve = new THREE.Mesh(sleeveGeo, hoodieSleeveMat);
    sleeve.position.y = -0.085;
    sleeve.castShadow = !lightweight;
    attachAnimeOutline(sleeve, 0.01, disposables);
    armGroup.add(sleeve);

    const upperArmSkin = new THREE.Mesh(upperArmSkinGeo, skinMat);
    upperArmSkin.position.y = -0.19;
    upperArmSkin.castShadow = !lightweight;
    attachAnimeOutline(upperArmSkin, 0.008, disposables);
    armGroup.add(upperArmSkin);

    const elbowCap = new THREE.Mesh(elbowCapGeo, skinMat);
    elbowCap.position.y = -0.225;
    attachAnimeOutline(elbowCap, 0.007, disposables);
    armGroup.add(elbowCap);

    standingChest.add(armGroup);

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
    forearm.castShadow = !lightweight;
    attachAnimeOutline(forearm, 0.008, disposables);
    forearmGroup.add(forearm);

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
  standingGroup.position.set(-1.42, 0, 0.62);
  standingGroup.rotation.y = 0.42;

  // =========================================================================
  // 2. SEATED IN-CABIN DRIVER + RHD STEERING WHEEL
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
    wristMat.color.setHex(spec.style === 'suit' ? 0x111827 : 0xeab896);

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
    updateIdle: (
      timeSec: number,
      steerAngle: number,
      headLookYaw = 0,
      headLookPitch = 0,
    ) => {
      if (standingGroup.visible) {
        standingChest.position.y = 0.94 + Math.sin(timeSec * 2.1) * 0.007;
        standingHead.rotation.y = 0.12 + Math.sin(timeSec * 0.9) * 0.07;
      }
      if (seatedGroup.visible) {
        cabinSteeringWheel.rotation.z = -steerAngle * 2.4;
        seatedHead.rotation.y = steerAngle * 0.45 + headLookYaw;
        seatedHead.rotation.x = headLookPitch;
      }
    },
    dispose: () => {
      for (const item of disposables) item.dispose();
    },
  };
}
