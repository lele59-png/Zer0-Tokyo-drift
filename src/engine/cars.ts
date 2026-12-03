import * as THREE from 'three';
import { CarSpec, PlayerSkinId } from '../types/game';
import { ProceduralTextures } from './textures';
import { AnimeDriverRig, buildAnimeDriver } from './driver';

export interface CarModelRig {
  root: THREE.Group;
  chassisGroup: THREE.Group;
  frontWheelSteerPivots: [THREE.Group, THREE.Group]; // [FL, FR]
  wheelSpinMeshes: THREE.Group[]; // [FL, FR, RL, RR]
  brakeLightMaterial: THREE.MeshStandardMaterial;
  headlightMaterial: THREE.MeshStandardMaterial;
  brakeDiscMaterial: THREE.MeshStandardMaterial;
  headlightBeamGroup: THREE.Group;
  cabinShifterStick: THREE.Group;
  exhaustFlame: THREE.Mesh;
  driver: AnimeDriverRig;
  dispose: () => void;
}

function makeExtrudedProfile(
  points: Array<[number, number]>,
  width: number,
  bevelSize = 0.04,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    shape.lineTo(points[i][0], points[i][1]);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    steps: 1,
    depth: width,
    bevelEnabled: true,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments: 3,
  });
  geo.translate(0, 0, -width / 2);
  geo.rotateY(-Math.PI / 2); // +X becomes +Z (front), -X becomes -Z (rear)
  geo.computeVertexNormals();
  return geo;
}

export function buildJapaneseCar(
  spec: CarSpec & { stripeColor?: number },
  textures: ProceduralTextures,
  isSoftwareGl: boolean,
  playerSkinId: PlayerSkinId = 'takumi_hoodie',
  lightweight = false,
): CarModelRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const root = new THREE.Group();
  const chassisGroup = new THREE.Group();
  root.add(chassisGroup);

  // Forza Horizon-Style PBR Materials (Clearcoat on desktop/high, lightweight Standard PBR on mobile GPUs)
  const paintMat = track(
    lightweight
      ? new THREE.MeshStandardMaterial({
          color: spec.primaryColor,
          metalness: 0.44,
          roughness: 0.22,
          envMapIntensity: isSoftwareGl ? 1.15 : 1.35,
        })
      : new THREE.MeshPhysicalMaterial({
          color: spec.primaryColor,
          metalness: 0.42,
          roughness: 0.2,
          clearcoat: 1.0,
          clearcoatRoughness: 0.08,
          reflectivity: 0.92,
          envMapIntensity: isSoftwareGl ? 1.15 : 1.55,
        }),
  );

  const trimMat = track(
    new THREE.MeshStandardMaterial({
      color: spec.secondaryColor,
      metalness: 0.25,
      roughness: 0.56,
      envMapIntensity: 0.85,
    }),
  );

  const carbonMat = track(
    lightweight
      ? new THREE.MeshStandardMaterial({
          map: textures.carbonMap,
          color: 0x3b4252,
          metalness: 0.28,
          roughness: 0.36,
          envMapIntensity: 1.0,
        })
      : new THREE.MeshPhysicalMaterial({
          map: textures.carbonMap,
          color: 0x3b4252,
          metalness: 0.28,
          roughness: 0.34,
          clearcoat: 0.72,
          clearcoatRoughness: 0.14,
          envMapIntensity: 1.1,
        }),
  );

  const glassMat = track(
    lightweight
      ? new THREE.MeshStandardMaterial({
          color: 0x0f253c,
          metalness: 0.22,
          roughness: 0.12,
          envMapIntensity: 1.15,
          transparent: true,
          opacity: 0.32,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      : new THREE.MeshPhysicalMaterial({
          color: 0x0f253c,
          metalness: 0.18,
          roughness: 0.06,
          clearcoat: 1.0,
          clearcoatRoughness: 0.05,
          envMapIntensity: isSoftwareGl ? 1.2 : 1.75,
          transparent: true,
          opacity: isSoftwareGl ? 0.34 : 0.24,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
  );

  const chromeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.92,
      roughness: 0.14,
      envMapIntensity: 1.5,
    }),
  );

  const darkMetalMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x141821,
      metalness: 0.6,
      roughness: 0.48,
      envMapIntensity: 0.9,
    }),
  );

  const tireMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x161920,
      metalness: 0.06,
      roughness: 0.84,
      envMapIntensity: 0.45,
    }),
  );

  const rimMat = track(
    new THREE.MeshStandardMaterial({
      color: spec.rimColor,
      metalness: 0.82,
      roughness: 0.22,
      envMapIntensity: 1.35,
    }),
  );

  const caliperMat = track(
    new THREE.MeshStandardMaterial({
      color: spec.caliperColor,
      metalness: 0.48,
      roughness: 0.3,
      envMapIntensity: 1.1,
    }),
  );

  const brakeDiscMaterial = track(
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.88,
      roughness: 0.26,
      emissive: 0xff4500,
      emissiveIntensity: 0,
      envMapIntensity: 1.2,
    }),
  );

  const brakeLightMaterial = track(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 1.5,
      roughness: 0.2,
      metalness: 0.15,
    }),
  );

  const amberTurnMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.65,
      roughness: 0.24,
      metalness: 0.15,
    }),
  );

  const headlightMaterial = track(
    new THREE.MeshStandardMaterial({
      color: 0xfefce8,
      emissive: 0xfef08a,
      emissiveIntensity: 2.5,
      roughness: 0.12,
      metalness: 0.2,
    }),
  );

  const plateMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.plateMap,
      roughness: 0.42,
      metalness: 0.18,
    }),
  );

  const intercoolerMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.intercoolerMap,
      roughness: 0.32,
      metalness: 0.78,
      envMapIntensity: 1.25,
    }),
  );

  // Sculpted silhouettes per iconic JDM model (raised slightly above wheel center so tires never clip body)
  let bodyProfile: Array<[number, number]>;
  let cabinProfile: Array<[number, number]>;
  const bodyWidth = spec.id === 'r34' || spec.id === 'supra' ? 1.72 : 1.66;

  if (spec.id === 'ae86') {
    bodyProfile = [
      [-2.04, 0.32],
      [-2.07, 0.72],
      [-1.35, 0.78],
      [-0.25, 0.82],
      [0.82, 0.80],
      [1.96, 0.64],
      [2.04, 0.44],
      [1.95, 0.28],
      [-1.92, 0.28],
    ];
    cabinProfile = [
      [-1.74, 0.75],
      [-0.95, 1.24],
      [0.26, 1.25],
      [0.84, 0.78],
    ];
  } else if (spec.id === '180sx') {
    bodyProfile = [
      [-2.09, 0.30],
      [-2.12, 0.74],
      [-1.42, 0.80],
      [-0.30, 0.80],
      [0.84, 0.76],
      [2.06, 0.54],
      [2.12, 0.34],
      [1.98, 0.26],
      [-1.96, 0.26],
    ];
    cabinProfile = [
      [-1.70, 0.76],
      [-0.86, 1.19],
      [0.24, 1.19],
      [0.84, 0.75],
    ];
  } else if (spec.id === 'supra') {
    bodyProfile = [
      [-2.16, 0.31],
      [-2.18, 0.82],
      [-1.45, 0.86],
      [-0.30, 0.83],
      [0.88, 0.79],
      [2.12, 0.59],
      [2.20, 0.36],
      [2.04, 0.26],
      [-2.02, 0.26],
    ];
    cabinProfile = [
      [-1.58, 0.81],
      [-0.78, 1.22],
      [0.20, 1.22],
      [0.84, 0.78],
    ];
  } else if (spec.id === 'fd3s') {
    bodyProfile = [
      [-2.08, 0.30],
      [-2.11, 0.72],
      [-1.40, 0.78],
      [-0.35, 0.77],
      [0.82, 0.75],
      [2.04, 0.56],
      [2.11, 0.36],
      [1.98, 0.26],
      [-1.98, 0.26],
    ];
    cabinProfile = [
      [-1.52, 0.75],
      [-0.75, 1.18],
      [0.22, 1.18],
      [0.84, 0.74],
    ];
  } else if (spec.id === 's15') {
    bodyProfile = [
      [-2.14, 0.30],
      [-2.11, 0.78],
      [-1.45, 0.82],
      [-0.25, 0.82],
      [0.85, 0.79],
      [2.07, 0.62],
      [2.13, 0.38],
      [2.00, 0.27],
      [-2.00, 0.27],
    ];
    cabinProfile = [
      [-1.30, 0.80],
      [-0.78, 1.23],
      [0.20, 1.23],
      [0.83, 0.78],
    ];
  } else {
    bodyProfile = [
      [-2.20, 0.30],
      [-2.18, 0.84],
      [-1.52, 0.87],
      [-0.28, 0.86],
      [0.86, 0.84],
      [2.13, 0.68],
      [2.19, 0.38],
      [2.05, 0.27],
      [-2.05, 0.27],
    ];
    cabinProfile = [
      [-1.34, 0.84],
      [-0.82, 1.29],
      [0.22, 1.29],
      [0.85, 0.82],
    ];
  }

  // Part 1: Main Sculpted Body (slightly narrower than outer wheel face for clean stance)
  const bodyGeo = track(makeExtrudedProfile(bodyProfile, bodyWidth - 0.12, 0.05));
  const bodyMesh = new THREE.Mesh(bodyGeo, paintMat);
  bodyMesh.castShadow = !isSoftwareGl;
  bodyMesh.receiveShadow = true;
  chassisGroup.add(bodyMesh);

  // Part 2: Side Skirts strictly BETWEEN front & rear wheels (zero wheel clipping!)
  const sideSkirtGeo = track(new THREE.BoxGeometry(bodyWidth + 0.06, 0.14, 1.84));
  const sideSkirt = new THREE.Mesh(sideSkirtGeo, trimMat);
  sideSkirt.position.set(0, 0.27, 0.01);
  sideSkirt.castShadow = !isSoftwareGl && !lightweight;
  chassisGroup.add(sideSkirt);

  // Front & Rear Bumper Lower Valances
  const frontBumperGeo = track(new THREE.BoxGeometry(bodyWidth + 0.06, 0.15, 0.34));
  const frontBumper = new THREE.Mesh(frontBumperGeo, trimMat);
  frontBumper.position.set(0, 0.27, 1.92);
  chassisGroup.add(frontBumper);

  const rearBumperGeo = track(new THREE.BoxGeometry(bodyWidth + 0.06, 0.15, 0.34));
  const rearBumper = new THREE.Mesh(rearBumperGeo, trimMat);
  rearBumper.position.set(0, 0.27, -1.90);
  chassisGroup.add(rearBumper);

  // Front Carbon Aero Splitter & Rear Diffuser Fins
  const splitterGeo = track(new THREE.BoxGeometry(bodyWidth + 0.12, 0.04, 0.36));
  const splitterMesh = new THREE.Mesh(splitterGeo, carbonMat);
  splitterMesh.position.set(0, 0.19, 2.04);
  chassisGroup.add(splitterMesh);

  const diffuserFinGeo = track(new THREE.BoxGeometry(0.03, 0.12, 0.28));
  for (const fx of [-0.42, -0.14, 0.14, 0.42]) {
    const fin = new THREE.Mesh(diffuserFinGeo, carbonMat);
    fin.position.set(fx, 0.22, -2.02);
    chassisGroup.add(fin);
  }

  // Part 3: Sculpted Fender Flares + Dark Wheel Wells around all 4 wheels
  const wheelZPositions = [1.32, -1.30];
  const archGeo = track(
    new THREE.TorusGeometry(0.39, 0.065, 8, 16, Math.PI),
  );
  archGeo.rotateY(Math.PI / 2);

  const wellGeo = track(
    new THREE.CylinderGeometry(0.38, 0.38, 0.32, 16, 1, false, 0, Math.PI),
  );
  wellGeo.rotateZ(Math.PI / 2);

  for (const wz of wheelZPositions) {
    for (const side of [-1, 1]) {
      const flare = new THREE.Mesh(archGeo, spec.id === 'ae86' ? trimMat : paintMat);
      flare.position.set(side * (bodyWidth / 2 - 0.02), 0.34, wz);
      chassisGroup.add(flare);

      const well = new THREE.Mesh(wellGeo, darkMetalMat);
      well.position.set(side * (bodyWidth / 2 - 0.14), 0.34, wz);
      well.rotation.x = -Math.PI / 2;
      chassisGroup.add(well);
    }
  }

  // Part 4: Cabin & Greenhouse + Roof Panel + Detailed Interior Cockpit (for Kokpit & Dash cameras)
  const cabinGeo = track(makeExtrudedProfile(cabinProfile, bodyWidth - 0.36, 0.035));
  const cabinMesh = new THREE.Mesh(cabinGeo, glassMat);
  cabinMesh.renderOrder = 2;
  chassisGroup.add(cabinMesh);

  const roofY =
    spec.id === 'r34'
      ? 1.31
      : spec.id === 'supra'
        ? 1.24
        : spec.id === 'fd3s' || spec.id === '180sx'
          ? 1.20
          : 1.25;

  const roofCapGeo = track(new THREE.BoxGeometry(bodyWidth - 0.38, 0.05, 0.98));
  const roofCap = new THREE.Mesh(roofCapGeo, spec.id === 'ae86' ? paintMat : carbonMat);
  roofCap.position.set(0, roofY, -0.26);
  chassisGroup.add(roofCap);

  // Subtle B-pillar + A-pillar structural framing & Rearview Mirror
  const bPillarGeo = track(new THREE.BoxGeometry(bodyWidth - 0.33, 0.40, 0.07));
  const bPillar = new THREE.Mesh(bPillarGeo, trimMat);
  bPillar.position.set(0, 1.02, -0.35);
  chassisGroup.add(bPillar);

  const aPillarGeo = track(new THREE.BoxGeometry(0.055, 0.56, 0.065));
  for (const side of [-1, 1]) {
    const aPillar = new THREE.Mesh(aPillarGeo, darkMetalMat);
    aPillar.position.set(side * (bodyWidth * 0.5 - 0.21), roofY - 0.24, 0.46);
    aPillar.rotation.x = -0.82;
    chassisGroup.add(aPillar);
  }

  const rearMirror = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.22, 0.055, 0.035)),
    darkMetalMat,
  );
  rearMirror.position.set(0, roofY - 0.13, 0.32);
  chassisGroup.add(rearMirror);

  // Sculpted Interior Dashboard Cowl + Illuminated Forza Gauge Cluster (Right-Hand Drive x = -0.34)
  const dashMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.72,
      metalness: 0.18,
    }),
  );
  const dashMain = new THREE.Mesh(
    track(new THREE.BoxGeometry(bodyWidth - 0.44, 0.22, 0.42)),
    dashMat,
  );
  dashMain.position.set(0, 0.67, 0.58);
  chassisGroup.add(dashMain);

  const binnacleHood = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.42, 0.12, 0.22)),
    dashMat,
  );
  binnacleHood.position.set(-0.34, 0.80, 0.52);
  chassisGroup.add(binnacleHood);

  const gaugeScreenMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.dashboardGaugeMap,
      emissive: 0xffffff,
      emissiveMap: textures.dashboardGaugeMap,
      emissiveIntensity: 0.92,
      roughness: 0.2,
    }),
  );
  const gaugeScreen = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.36, 0.135)),
    gaugeScreenMat,
  );
  gaugeScreen.position.set(-0.34, 0.77, 0.42);
  gaugeScreen.rotation.y = Math.PI;
  gaugeScreen.rotation.x = 0.14;
  chassisGroup.add(gaugeScreen);

  // Center Console Tunnel & Animated Gear Shifter Stick
  const consoleTunnel = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.22, 0.18, 0.88)),
    dashMat,
  );
  consoleTunnel.position.set(0, 0.44, 0.14);
  chassisGroup.add(consoleTunnel);

  const cabinShifterStick = new THREE.Group();
  cabinShifterStick.position.set(0, 0.53, 0.22);
  const shiftBoot = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.03, 0.055, 0.07, 10)),
    trimMat,
  );
  shiftBoot.position.y = 0.035;
  const shiftShaft = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.011, 0.013, 0.14, 8)),
    chromeMat,
  );
  shiftShaft.position.y = 0.11;
  const shiftKnob = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.028, 12, 10)),
    spec.hasClutch ? caliperMat : chromeMat,
  );
  shiftKnob.position.y = 0.185;
  cabinShifterStick.add(shiftBoot, shiftShaft, shiftKnob);
  chassisGroup.add(cabinShifterStick);

  // Part 5: Carbon Hood / Hood Vents + Optional Custom Livery Racing Stripes
  if (spec.id === 'ae86' || spec.id === '180sx') {
    const hoodGeo = track(new THREE.BoxGeometry(bodyWidth - 0.26, 0.035, 1.0));
    const hood = new THREE.Mesh(hoodGeo, carbonMat);
    hood.position.set(0, 0.77, 1.38);
    hood.rotation.x = 0.13;
    chassisGroup.add(hood);
  } else {
    const ventGeo = track(new THREE.BoxGeometry(0.46, 0.03, 0.32));
    const vent = new THREE.Mesh(ventGeo, darkMetalMat);
    vent.position.set(0, 0.79, 1.32);
    vent.rotation.x = 0.1;
    chassisGroup.add(vent);
  }

  if (spec.stripeColor !== undefined) {
    const stripeMat = track(
      lightweight
        ? new THREE.MeshStandardMaterial({
            color: spec.stripeColor,
            metalness: 0.3,
            roughness: 0.26,
          })
        : new THREE.MeshPhysicalMaterial({
            color: spec.stripeColor,
            metalness: 0.3,
            roughness: 0.24,
            clearcoat: 0.9,
          }),
    );
    const hoodStripeGeo = track(new THREE.BoxGeometry(0.24, 0.025, 0.96));
    const roofStripeGeo = track(new THREE.BoxGeometry(0.24, 0.025, 0.94));
    const sideStripeGeo = track(new THREE.BoxGeometry(bodyWidth - 0.06, 0.045, 2.35));

    const hoodStripe = new THREE.Mesh(hoodStripeGeo, stripeMat);
    hoodStripe.position.set(0, 0.795, 1.38);
    hoodStripe.rotation.x = 0.13;
    chassisGroup.add(hoodStripe);

    const roofStripe = new THREE.Mesh(roofStripeGeo, stripeMat);
    roofStripe.position.set(0, roofY + 0.03, -0.26);
    chassisGroup.add(roofStripe);

    const sideStripe = new THREE.Mesh(sideStripeGeo, stripeMat);
    sideStripe.position.set(0, 0.44, 0.02);
    chassisGroup.add(sideStripe);
  }

  // Part 6: Rear GT Wing / Spoiler
  if (spec.id === 'ae86') {
    const duckGeo = track(new THREE.BoxGeometry(bodyWidth - 0.10, 0.11, 0.22));
    const duck = new THREE.Mesh(duckGeo, trimMat);
    duck.position.set(0, 0.80, -2.02);
    duck.rotation.x = -0.35;
    chassisGroup.add(duck);
  } else if (spec.id === 'supra') {
    // Signature JZA80 Supra swept hoop wing
    const wingY = 1.18;
    const wingZ = -2.04;
    const bladeGeo = track(new THREE.BoxGeometry(bodyWidth + 0.06, 0.052, 0.30));
    const blade = new THREE.Mesh(bladeGeo, paintMat);
    blade.position.set(0, wingY, wingZ);
    blade.rotation.x = 0.06;
    blade.castShadow = !isSoftwareGl && !lightweight;
    chassisGroup.add(blade);

    const sidePylonGeo = track(new THREE.BoxGeometry(0.08, 0.38, 0.28));
    for (const side of [-1, 1]) {
      const pylon = new THREE.Mesh(sidePylonGeo, paintMat);
      pylon.position.set(side * (bodyWidth / 2 - 0.04), wingY - 0.19, wingZ + 0.04);
      pylon.rotation.z = side * 0.18;
      chassisGroup.add(pylon);
    }
  } else {
    const wingY = spec.id === 'r34' ? 1.12 : spec.id === '180sx' ? 1.04 : 1.16;
    const wingZ = -2.04;
    const bladeGeo = track(new THREE.BoxGeometry(bodyWidth + 0.16, 0.042, 0.30));
    const blade = new THREE.Mesh(bladeGeo, spec.id === 'r34' ? paintMat : carbonMat);
    blade.position.set(0, wingY, wingZ);
    blade.rotation.x = 0.08;
    blade.castShadow = !isSoftwareGl && !lightweight;
    chassisGroup.add(blade);

    const endplateGeo = track(new THREE.BoxGeometry(0.03, 0.18, 0.34));
    for (const side of [-1, 1]) {
      const ep = new THREE.Mesh(endplateGeo, carbonMat);
      ep.position.set(side * (bodyWidth / 2 + 0.08), wingY, wingZ);
      chassisGroup.add(ep);

      const strutGeo = track(new THREE.BoxGeometry(0.04, 0.32, 0.10));
      const strut = new THREE.Mesh(strutGeo, trimMat);
      strut.position.set(side * 0.48, wingY - 0.17, wingZ + 0.04);
      chassisGroup.add(strut);
    }
  }

  // Part 7: Front Intercooler Intake + Headlights
  const intakeRecess = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.92, 0.20, 0.07)),
    darkMetalMat,
  );
  intakeRecess.position.set(0, 0.38, 2.09);
  chassisGroup.add(intakeRecess);

  const intercooler = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.82, 0.15)),
    intercoolerMat,
  );
  intercooler.position.set(0, 0.38, 2.13);
  chassisGroup.add(intercooler);

  if (spec.id === 'ae86' || spec.id === 'fd3s' || spec.id === '180sx') {
    const podGeo = track(new THREE.BoxGeometry(0.32, 0.13, 0.24));
    const lensGeo = track(new THREE.BoxGeometry(0.28, 0.085, 0.04));
    for (const side of [-1, 1]) {
      const pod = new THREE.Mesh(podGeo, paintMat);
      pod.position.set(side * 0.56, 0.67, 1.92);
      pod.rotation.x = -0.18;
      chassisGroup.add(pod);

      const lens = new THREE.Mesh(lensGeo, headlightMaterial);
      lens.position.set(side * 0.56, 0.66, 2.04);
      chassisGroup.add(lens);
    }
  } else {
    const lensGeo = track(new THREE.BoxGeometry(0.40, 0.10, 0.08));
    for (const side of [-1, 1]) {
      const lens = new THREE.Mesh(lensGeo, headlightMaterial);
      lens.position.set(side * 0.56, 0.58, 2.10);
      lens.rotation.y = side * -0.15;
      chassisGroup.add(lens);
    }
  }

  // Volumetric Twin Headlight Beams projecting ahead on road (zero dynamic light shadow cost)
  const headlightBeamGroup = new THREE.Group();
  const beamGeo = track(new THREE.ConeGeometry(1.15, 11.5, 14, 1, true));
  beamGeo.rotateX(-Math.PI / 2);
  beamGeo.translate(0, 0, 5.75);
  const beamMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xfef3c7,
      transparent: true,
      opacity: isSoftwareGl ? 0.07 : 0.11,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  for (const side of [-1, 1]) {
    const cone = new THREE.Mesh(beamGeo, beamMat);
    cone.position.set(side * 0.56, 0.56, 2.08);
    cone.rotation.x = 0.055;
    cone.rotation.y = side * -0.04;
    headlightBeamGroup.add(cone);
  }
  chassisGroup.add(headlightBeamGroup);

  // Part 8: Taillights + Amber Turn Indicators
  if (spec.id === 'r34' || spec.id === 'supra') {
    const ringGeo = track(new THREE.CylinderGeometry(0.082, 0.082, 0.05, 16));
    ringGeo.rotateX(Math.PI / 2);
    const innerRingGeo = track(new THREE.CylinderGeometry(0.054, 0.054, 0.06, 16));
    innerRingGeo.rotateX(Math.PI / 2);
    for (const side of [-1, 1]) {
      const outer = new THREE.Mesh(ringGeo, brakeLightMaterial);
      outer.position.set(side * 0.62, 0.68, -2.18);
      chassisGroup.add(outer);

      const inner = new THREE.Mesh(innerRingGeo, brakeLightMaterial);
      inner.position.set(side * 0.42, 0.68, -2.18);
      chassisGroup.add(inner);
    }
  } else {
    const tailBarGeo = track(new THREE.BoxGeometry(0.46, 0.10, 0.06));
    const turnGeo = track(new THREE.BoxGeometry(0.11, 0.10, 0.06));
    for (const side of [-1, 1]) {
      const tail = new THREE.Mesh(tailBarGeo, brakeLightMaterial);
      tail.position.set(side * 0.50, 0.64, -2.11);
      chassisGroup.add(tail);

      const turn = new THREE.Mesh(turnGeo, amberTurnMat);
      turn.position.set(side * 0.78, 0.64, -2.10);
      chassisGroup.add(turn);
    }
  }

  // Part 9: Japanese License Plates (Front + Rear)
  const plateGeo = track(new THREE.PlaneGeometry(0.36, 0.18));
  const rearPlate = new THREE.Mesh(plateGeo, plateMat);
  rearPlate.position.set(0, 0.46, -2.16);
  rearPlate.rotation.y = Math.PI;
  chassisGroup.add(rearPlate);

  const frontPlate = new THREE.Mesh(plateGeo, plateMat);
  frontPlate.position.set(0.36, 0.35, 2.13);
  chassisGroup.add(frontPlate);

  // Part 10: Twin Titanium/Chrome Exhausts + Exhaust Backfire Flame + Side Mirrors
  const pipeGeo = track(new THREE.CylinderGeometry(0.054, 0.062, 0.24, 14));
  pipeGeo.rotateX(Math.PI / 2);
  const boreGeo = track(new THREE.CircleGeometry(0.044, 12));
  boreGeo.rotateY(Math.PI);
  for (const offset of [-0.52, -0.37]) {
    const pipe = new THREE.Mesh(pipeGeo, chromeMat);
    pipe.position.set(offset, 0.22, -2.16);
    chassisGroup.add(pipe);

    const bore = new THREE.Mesh(boreGeo, darkMetalMat);
    bore.position.set(offset, 0.22, -2.285);
    chassisGroup.add(bore);
  }

  const flameGeo = track(new THREE.ConeGeometry(0.075, 0.42, 10));
  flameGeo.rotateX(-Math.PI / 2);
  const flameMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xfb923c,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const exhaustFlame = new THREE.Mesh(flameGeo, flameMat);
  exhaustFlame.position.set(-0.45, 0.22, -2.42);
  exhaustFlame.visible = false;
  chassisGroup.add(exhaustFlame);

  const mirrorGeo = track(new THREE.BoxGeometry(0.18, 0.09, 0.12));
  for (const side of [-1, 1]) {
    const mirror = new THREE.Mesh(mirrorGeo, paintMat);
    mirror.position.set(side * (bodyWidth / 2 + 0.04), 0.87, 0.68);
    chassisGroup.add(mirror);
  }

  // Part 11: 4 Deep-Dish Alloy Wheel Assemblies positioned cleanly outside chassis sill
  const wheelRadius = 0.33;
  const wheelWidth = 0.24;
  const tireGeo = track(new THREE.CylinderGeometry(wheelRadius, wheelRadius, wheelWidth, 24));
  tireGeo.rotateZ(Math.PI / 2);

  const lipGeo = track(new THREE.CylinderGeometry(0.23, 0.23, wheelWidth + 0.01, 20));
  lipGeo.rotateZ(Math.PI / 2);

  const rimGeo = track(new THREE.CylinderGeometry(0.20, 0.20, wheelWidth + 0.016, 18));
  rimGeo.rotateZ(Math.PI / 2);

  const spokeGeo = track(new THREE.BoxGeometry(wheelWidth + 0.022, 0.38, 0.042));
  const discGeo = track(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 16));
  discGeo.rotateZ(Math.PI / 2);
  const caliperGeo = track(new THREE.BoxGeometry(0.07, 0.12, 0.08));

  const wheelX = bodyWidth / 2 + 0.01;
  const wheelPositions: Array<{ x: number; z: number; isFront: boolean }> = [
    { x: wheelX, z: 1.32, isFront: true },   // FL
    { x: -wheelX, z: 1.32, isFront: true },  // FR
    { x: wheelX, z: -1.30, isFront: false }, // RL
    { x: -wheelX, z: -1.30, isFront: false }, // RR
  ];

  const frontWheelSteerPivots: THREE.Group[] = [];
  const wheelSpinMeshes: THREE.Group[] = [];

  for (const wp of wheelPositions) {
    const steerPivot = new THREE.Group();
    steerPivot.position.set(wp.x, wheelRadius, wp.z);
    root.add(steerPivot);

    const disc = new THREE.Mesh(discGeo, brakeDiscMaterial);
    steerPivot.add(disc);
    const caliper = new THREE.Mesh(caliperGeo, caliperMat);
    caliper.position.set(wp.x > 0 ? -0.02 : 0.02, 0.05, -0.10);
    steerPivot.add(caliper);

    const spinGroup = new THREE.Group();
    steerPivot.add(spinGroup);

    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.castShadow = !isSoftwareGl && !lightweight;
    spinGroup.add(tire);

    const lip = new THREE.Mesh(lipGeo, chromeMat);
    spinGroup.add(lip);

    const rim = new THREE.Mesh(rimGeo, rimMat);
    spinGroup.add(rim);

    for (let s = 0; s < 3; s++) {
      const spoke = new THREE.Mesh(spokeGeo, rimMat);
      spoke.rotation.x = (s * Math.PI) / 3;
      spinGroup.add(spoke);
    }

    if (wp.isFront) {
      frontWheelSteerPivots.push(steerPivot);
    }
    wheelSpinMeshes.push(spinGroup);
  }

  // Part 12: Anime Driver Rig (standing beside car when idle/parked, seated inside when driving)
  const driver = buildAnimeDriver(textures, playerSkinId, lightweight);
  driver.setMode('outside');
  root.add(driver.standingGroup);
  chassisGroup.add(driver.seatedGroup);

  // Part 13: Contact Shadow Plane directly beneath car (y = 0.032 above road y = 0.02)
  const contactShadowGeo = track(new THREE.PlaneGeometry(2.6, 5.0));
  contactShadowGeo.rotateX(-Math.PI / 2);
  const contactShadowMat = track(
    new THREE.MeshBasicMaterial({
      map: textures.shadowMap,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const contactShadow = new THREE.Mesh(contactShadowGeo, contactShadowMat);
  contactShadow.position.y = 0.045;
  contactShadow.renderOrder = 3;
  root.add(contactShadow);

  return {
    root,
    chassisGroup,
    frontWheelSteerPivots: [frontWheelSteerPivots[0], frontWheelSteerPivots[1]],
    wheelSpinMeshes,
    brakeLightMaterial,
    headlightMaterial,
    brakeDiscMaterial,
    headlightBeamGroup,
    cabinShifterStick,
    exhaustFlame,
    driver,
    dispose: () => {
      driver.dispose();
      for (const d of disposables) {
        d.dispose();
      }
    },
  };
}
