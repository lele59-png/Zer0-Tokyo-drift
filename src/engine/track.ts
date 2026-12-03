import * as THREE from 'three';
import { RaceMinimapPoint, TrackMapId } from '../types/game';
import { ProceduralTextures } from './textures';

export const TRACK_HALF_WIDTH = 9.0;
export const GUARDRAIL_HALF_WIDTH = 11.2;

export interface TrackSample {
  point: THREE.Vector3;
  tangent: THREE.Vector3;     // 3D normalized forward tangent
  flatTangent: THREE.Vector3; // XZ normalized forward direction
  right: THREE.Vector3;       // XZ normalized lateral right vector (keeps road laterally flat)
  slopeGradX: number;         // dy/dx along road slope
  slopeGradZ: number;         // dy/dz along road slope
  slopePitch: number;         // -atan(tanSlope) for Three.js YXZ X-rotation
  t: number;                  // 0..1
  distance: number;           // cumulative meters
}

export interface ClipZone {
  id: number;
  position: THREE.Vector3;
  radius: number;
  ringMesh: THREE.Mesh;
  cooldown: number;
}

export interface TougeTrack {
  mapId: TrackMapId;
  isClosed: boolean;
  roadHalfWidth: number;
  guardrailHalfWidth: number;
  startIndex: number;
  finishIndex: number;
  group: THREE.Group;
  curve: THREE.CatmullRomCurve3;
  samples: TrackSample[];
  forkRightSamples?: TrackSample[];
  crossroadsForkApexZ?: number;
  totalLength: number;
  clipZones: ClipZone[];
  lampMaterial: THREE.MeshStandardMaterial;
  roadMaterial: THREE.MeshStandardMaterial;
  groundMaterial: THREE.MeshStandardMaterial;
  fujiSnowMaterial: THREE.MeshStandardMaterial;
  setSkyMode: (mode: 'night' | 'sakura') => void;
  getClosestSample: (
    pos: THREE.Vector3,
    hintIndex?: number,
    preferRightBranch?: boolean,
  ) => {
    sample: TrackSample;
    index: number;
    branchIndex: number;
    onRightBranch: boolean;
    maxLeftOffset: number;
    maxRightOffset: number;
    lateralOffset: number;
    surfaceY: number;
    slopeGradX: number;
    slopeGradZ: number;
    distSq: number;
  };
  minimapPoints: RaceMinimapPoint[];
  extraMinimapPoints?: RaceMinimapPoint[];
  minimapStartPos: RaceMinimapPoint;
  minimapFinishPos: RaceMinimapPoint;
  projectToMinimap: (x: number, z: number) => RaceMinimapPoint;
  updateScenery: (dt: number, carPos: THREE.Vector3, animatePetals: boolean) => void;
  dispose: () => void;
}

export function buildTougeTrack(
  mapId: TrackMapId,
  textures: ProceduralTextures,
  isSoftwareGl: boolean,
): TougeTrack {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const group = new THREE.Group();
  const isClosed = mapId !== 'mountain' && mapId !== 'crossroads';
  const roadHalfWidth =
    mapId === 'practice'
      ? 18.0
      : mapId === 'highway'
        ? 14.5
        : mapId === 'crossroads'
          ? 9.2
          : TRACK_HALF_WIDTH;
  const guardrailHalfWidth =
    mapId === 'practice'
      ? 22.0
      : mapId === 'highway'
        ? 17.2
        : mapId === 'crossroads'
          ? 11.4
          : GUARDRAIL_HALF_WIDTH;

  // Map 1 ('circuit'): Closed-loop Hakone flat circuit
  // Map 2 ('mountain'): Point-to-point Akina uphill climb with switchback hairpins (y: 0m -> 88m)
  // Map 3 ('city'): Closed-loop Tokyo urban avenue & Shuto expressway street circuit
  // Map 4 ('f1'): Closed-loop high-speed FIA Grade 1 Grand Prix circuit (Suzuka-inspired flow)
  // Map 5 ('practice'): Closed-loop ultra-wide 36m 4-lane Proving Ground for racing & wide-angle drift training
  // Map 6 ('highway'): Closed-loop 4-lane Wangan expressway filled with moving traffic cars
  const controlPoints =
    mapId === 'circuit'
      ? [
          new THREE.Vector3(0, 0, -140),
          new THREE.Vector3(0, 0, 20),
          new THREE.Vector3(10, 0, 145),
          new THREE.Vector3(85, 0, 215),
          new THREE.Vector3(185, 0, 195),
          new THREE.Vector3(235, 0, 105),
          new THREE.Vector3(175, 0, 35),
          new THREE.Vector3(105, 0, 55),
          new THREE.Vector3(80, 0, -25),
          new THREE.Vector3(165, 0, -95),
          new THREE.Vector3(220, 0, -190),
          new THREE.Vector3(135, 0, -255),
          new THREE.Vector3(30, 0, -225),
        ]
      : mapId === 'city'
        ? [
            new THREE.Vector3(0, 0, -170),   // Main Tokyo neon avenue north approach
            new THREE.Vector3(0, 0, 20),     // Long high-speed avenue straight
            new THREE.Vector3(0, 0, 175),    // Shibuya intersection braking zone
            new THREE.Vector3(75, 0, 235),   // Wide 90-degree drift corner
            new THREE.Vector3(195, 0, 235),  // Southern crosstown boulevard
            new THREE.Vector3(255, 0, 155),  // Mid-town turn-in
            new THREE.Vector3(200, 0, 75),   // Technical S-chicane left
            new THREE.Vector3(115, 0, 85),   // Central plaza bend
            new THREE.Vector3(90, 0, -5),    // Inner financial district link
            new THREE.Vector3(185, 0, -45),  // Sweeping urban expressway bend
            new THREE.Vector3(260, 0, -135), // Outer Wangan hairpin entry
            new THREE.Vector3(215, 0, -235), // Northern urban loop corner
            new THREE.Vector3(95, 0, -245),  // Backstraight approaching main avenue
          ]
        : mapId === 'f1'
          ? [
              new THREE.Vector3(0, 0, -205),    // Start/Finish Pit Straight Entry
              new THREE.Vector3(0, 0, -35),     // Main DRS Straight Mid
              new THREE.Vector3(0, 0, 125),     // Turn 1 Braking Zone
              new THREE.Vector3(60, 0, 210),    // Turn 1-2 Sweeping Right
              new THREE.Vector3(145, 0, 225),   // Esses Sector Entry
              new THREE.Vector3(210, 0, 160),   // Esses Right Apex
              new THREE.Vector3(175, 0, 85),    // Esses Left Exit
              new THREE.Vector3(245, 0, 15),    // Dunlop Sweeper
              new THREE.Vector3(285, 0, -75),   // Degner Double Apex
              new THREE.Vector3(215, 0, -140),  // Hairpin Entry
              new THREE.Vector3(135, 0, -95),   // Hairpin Apex
              new THREE.Vector3(180, 0, -205),  // 200R Fast Bend
              new THREE.Vector3(115, 0, -285),  // Spoon Curve Exit
              new THREE.Vector3(-15, 0, -295),  // Back Straight / 130R Flat-out
              new THREE.Vector3(-55, 0, -255),  // Casio Triangle Chicane Left
              new THREE.Vector3(-8, 0, -245),   // Casio Triangle Exit onto Main Straight
            ]
          : mapId === 'practice'
            ? [
                new THREE.Vector3(-120, 0, -255), // Main 4-lane Proving Ground straight entry
                new THREE.Vector3(-120, 0, -75),  // Start/Finish Launch Straight
                new THREE.Vector3(-120, 0, 125),  // High-speed racing braking zone
                new THREE.Vector3(-75, 0, 250),   // Turn 1 wide entry
                new THREE.Vector3(40, 0, 295),    // Massive constant-radius Drift Bowl sweeper
                new THREE.Vector3(180, 0, 265),   // Sweeper exit onto East link
                new THREE.Vector3(275, 0, 165),   // Wide fast right-hander
                new THREE.Vector3(250, 0, 40),    // High-speed S-bend entry
                new THREE.Vector3(155, 0, -15),   // Technical wide drift hairpin apex
                new THREE.Vector3(245, 0, -115),  // S-bend exit right
                new THREE.Vector3(270, 0, -240),  // North-East fast sweeper
                new THREE.Vector3(155, 0, -310),  // North double-apex drift loop
                new THREE.Vector3(15, 0, -305),   // Return fast bend onto Main Straight
              ]
            : mapId === 'highway'
              ? [
                  new THREE.Vector3(-140, 0, -270), // Wangan Straight North
                  new THREE.Vector3(-140, 0, -40),  // Wangan Start Gantry Straight
                  new THREE.Vector3(-135, 0, 175),  // Long 4-lane overtaking stretch
                  new THREE.Vector3(-60, 0, 285),   // Sweeping Bay Junction South-West
                  new THREE.Vector3(95, 0, 315),    // Rainbow Bridge approach
                  new THREE.Vector3(245, 0, 255),   // Wide Wangan East bend
                  new THREE.Vector3(315, 0, 115),   // Port Expressway fast lane sweep
                  new THREE.Vector3(275, 0, -25),   // Shibaura gentle S-curve right
                  new THREE.Vector3(195, 0, -105),  // C1 inner bay link
                  new THREE.Vector3(255, 0, -215),  // Ginza expressway sweeper
                  new THREE.Vector3(165, 0, -315),  // Northern Expressway wide turn
                  new THREE.Vector3(10, 0, -325),   // Back straight merge onto Wangan
                ]
                : mapId === 'crossroads'
                  ? [
                      new THREE.Vector3(0, 0, -340),     // One-Way Start Plaza
                      new THREE.Vector3(0, 0, -240),     // One-Way Cruise North-to-South
                      new THREE.Vector3(0, 0, -120),     // One-Way Side-by-Side Straight
                      new THREE.Vector3(0, 0, -10),      // Approach Before Y-Split
                      new THREE.Vector3(0, 0, 45),       // Y-Split Junction Vertex
                      new THREE.Vector3(24, 0.3, 92),    // Left Branch Separation (+X = screen left)
                      new THREE.Vector3(82, 2.2, 165),   // Left Branch Coastal Sweeper
                      new THREE.Vector3(165, 5.0, 255),  // Left Branch Scenic Climb
                      new THREE.Vector3(245, 8.0, 345),  // Left Branch Overlook
                      new THREE.Vector3(295, 10.0, 425), // Left Branch Finish Plateau
                    ]
                  : [
                      new THREE.Vector3(0, 0, -320),      // Valley start plaza
                      new THREE.Vector3(0, 1.2, -230),    // Launch straight
                      new THREE.Vector3(45, 7.5, -150),   // Entry fast sweeper
                      new THREE.Vector3(135, 14.5, -120), // Hairpin 1 apex
                      new THREE.Vector3(110, 21.5, -45),  // Hairpin 1 exit
                      new THREE.Vector3(10, 28.5, -25),   // Mid mountain chute
                      new THREE.Vector3(-95, 35.5, 0),    // Left canyon drift bend
                      new THREE.Vector3(-115, 43.5, 80),  // Hairpin 2 (Akina gutter style)
                      new THREE.Vector3(-25, 51.5, 105),  // Switchback climb
                      new THREE.Vector3(85, 59.5, 130),   // Upper S-curve
                      new THREE.Vector3(150, 68.5, 200),  // Hairpin 3 outer wall
                      new THREE.Vector3(65, 76.5, 240),   // Ridge approach
                      new THREE.Vector3(-45, 83.0, 275),  // Final summit hairpin
                      new THREE.Vector3(-30, 88.0, 360),  // Summit Finish Gantry
                      new THREE.Vector3(-10, 88.0, 435),  // Summit overlook run-off plateau
                    ];

  const curve = new THREE.CatmullRomCurve3(controlPoints, isClosed, 'catmullrom', 0.45);
  const totalLength = curve.getLength();

  const SAMPLE_COUNT = 640;
  const samples: TrackSample[] = [];
  const up = new THREE.Vector3(0, 1, 0);

  const sampleCurve = (
    srcCurve: THREE.CatmullRomCurve3,
    count: number,
    closed: boolean,
    len: number,
  ): TrackSample[] => {
    const out: TrackSample[] = [];
    for (let i = 0; i < count; i++) {
      const t = closed ? i / count : i / (count - 1);
      const point = srcCurve.getPointAt(t);
      const tangent = srcCurve.getTangentAt(t).normalize();
      const flatLen = Math.hypot(tangent.x, tangent.z) || 1;
      const flatTangent = new THREE.Vector3(tangent.x / flatLen, 0, tangent.z / flatLen);
      const right = new THREE.Vector3().crossVectors(flatTangent, up).normalize();
      const tanSlope = tangent.y / flatLen;
      const slopeGradX = flatTangent.x * tanSlope;
      const slopeGradZ = flatTangent.z * tanSlope;
      const slopePitch = -Math.atan(tanSlope);

      out.push({
        point,
        tangent,
        flatTangent,
        right,
        slopeGradX,
        slopeGradZ,
        slopePitch,
        t,
        distance: t * len,
      });
    }
    return out;
  };

  samples.push(...sampleCurve(curve, SAMPLE_COUNT, isClosed, totalLength));

  let forkRightSamples: TrackSample[] | undefined;
  let forkRightTotalLength = 0;
  if (mapId === 'crossroads') {
    // Mirror-symmetric spline sharing exact upstream approach (0,0,-10)->(0,0,45) so Left & Right branches diverge identically
    const fullRightCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(0, 0, -10),
        new THREE.Vector3(0, 0, 45),
        new THREE.Vector3(-24, 0.25, 92),
        new THREE.Vector3(-82, 1.8, 165),
        new THREE.Vector3(-165, 4.4, 255),
        new THREE.Vector3(-245, 7.2, 345),
        new THREE.Vector3(-295, 9.2, 425),
      ],
      false,
      'catmullrom',
      0.45,
    );
    let tLo = 0;
    let tHi = 0.35;
    for (let it = 0; it < 22; it++) {
      const tMid = (tLo + tHi) * 0.5;
      if (fullRightCurve.getPointAt(tMid).z < 26) tLo = tMid;
      else tHi = tMid;
    }
    const tStart = (tLo + tHi) * 0.5;
    const rbCount = 320;
    const rbOut: TrackSample[] = [];
    let cumDist = 0;
    for (let i = 0; i < rbCount; i++) {
      const frac = i / (rbCount - 1);
      const t = tStart + frac * (1 - tStart);
      const point = fullRightCurve.getPointAt(t);
      const tangent = fullRightCurve.getTangentAt(t).normalize();
      const flatLen = Math.hypot(tangent.x, tangent.z) || 1;
      const flatTangent = new THREE.Vector3(tangent.x / flatLen, 0, tangent.z / flatLen);
      const right = new THREE.Vector3().crossVectors(flatTangent, up).normalize();
      const tanSlope = tangent.y / flatLen;
      const slopeGradX = flatTangent.x * tanSlope;
      const slopeGradZ = flatTangent.z * tanSlope;
      const slopePitch = -Math.atan(tanSlope);
      if (i > 0) {
        cumDist += point.distanceTo(rbOut[i - 1].point);
      }
      rbOut.push({
        point,
        tangent,
        flatTangent,
        right,
        slopeGradX,
        slopeGradZ,
        slopePitch,
        t: frac,
        distance: cumDist,
      });
    }
    forkRightTotalLength = cumDist;
    forkRightSamples = rbOut;
  }

  const startIndex = isClosed ? 23 : 22;
  const finishIndex = isClosed ? 25 : SAMPLE_COUNT - 36;

  function isClearOfTrack(x: number, z: number, minClearance: number): boolean {
    const minD2 = minClearance * minClearance;
    for (let j = 0; j < SAMPLE_COUNT; j += 2) {
      const dx = x - samples[j].point.x;
      const dz = z - samples[j].point.z;
      if (dx * dx + dz * dz < minD2) return false;
    }
    if (forkRightSamples) {
      for (let j = 0; j < forkRightSamples.length; j += 2) {
        const dx = x - forkRightSamples[j].point.x;
        const dz = z - forkRightSamples[j].point.z;
        if (dx * dx + dz * dz < minD2) return false;
      }
    }
    return true;
  }

  function createRibbonGeometryFrom(
    srcSamples: TrackSample[],
    srcTotalLength: number,
    closed: boolean,
    innerOffset: number,
    outerOffset: number,
    yInnerOffset: number,
    yOuterOffset: number,
    uvScaleLength: number,
    skipSegmentFn?: (sample: TrackSample) => boolean,
    clampSeamMode?: 'leftBranch' | 'rightBranch',
  ): THREE.BufferGeometry {
    const geo = new THREE.BufferGeometry();
    const count = srcSamples.length;
    const stepCount = closed ? count : count - 1;
    const vertCount = (stepCount + 1) * 2;
    const positions = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const indices: number[] = [];

    for (let i = 0; i <= stepCount; i++) {
      const s = srcSamples[i % count];
      const vCoord = (i / stepCount) * (srcTotalLength / uvScaleLength);

      let p0x = s.point.x + s.right.x * innerOffset;
      const p0y = s.point.y + yInnerOffset;
      const p0z = s.point.z + s.right.z * innerOffset;

      let p1x = s.point.x + s.right.x * outerOffset;
      const p1y = s.point.y + yOuterOffset;
      const p1z = s.point.z + s.right.z * outerOffset;

      let u0 = 0;
      let u1 = 1;
      if (clampSeamMode && s.point.z >= 44 && s.point.z < 96) {
        const span = p1x - p0x;
        if (clampSeamMode === 'leftBranch' && p1x < 0 && Math.abs(span) > 0.001) {
          u1 = Math.max(0, Math.min(1, (0 - p0x) / span));
          p1x = 0;
        } else if (clampSeamMode === 'rightBranch' && p0x > 0 && Math.abs(span) > 0.001) {
          u0 = Math.max(0, Math.min(1, (0 - p0x) / span));
          p0x = 0;
        }
      }

      const vIdx = i * 2;
      positions[vIdx * 3] = p0x;
      positions[vIdx * 3 + 1] = p0y;
      positions[vIdx * 3 + 2] = p0z;

      positions[(vIdx + 1) * 3] = p1x;
      positions[(vIdx + 1) * 3 + 1] = p1y;
      positions[(vIdx + 1) * 3 + 2] = p1z;

      uvs[vIdx * 2] = u0;
      uvs[vIdx * 2 + 1] = vCoord;
      uvs[(vIdx + 1) * 2] = u1;
      uvs[(vIdx + 1) * 2 + 1] = vCoord;

      if (i < stepCount && (!skipSegmentFn || (!skipSegmentFn(s) && !skipSegmentFn(srcSamples[(i + 1) % count])))) {
        const a = vIdx;
        const b = vIdx + 1;
        const c = vIdx + 2;
        const d = vIdx + 3;
        indices.push(a, b, c);
        indices.push(b, d, c);
      }
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  function createRibbonGeometry(
    innerOffset: number,
    outerOffset: number,
    yInnerOffset: number,
    yOuterOffset: number,
    uvScaleLength: number,
    skipSegmentFn?: (sample: TrackSample) => boolean,
    clampSeamMode?: 'leftBranch' | 'rightBranch',
  ): THREE.BufferGeometry {
    return createRibbonGeometryFrom(
      samples,
      totalLength,
      isClosed,
      innerOffset,
      outerOffset,
      yInnerOffset,
      yOuterOffset,
      uvScaleLength,
      skipSegmentFn,
      clampSeamMode,
    );
  }

  function createVerticalRailGeometryFrom(
    srcSamples: TrackSample[],
    closed: boolean,
    offset: number,
    yBottomOffset: number,
    yTopOffset: number,
    skipSegmentFn?: (sample: TrackSample) => boolean,
  ): THREE.BufferGeometry {
    const geo = new THREE.BufferGeometry();
    const count = srcSamples.length;
    const stepCount = closed ? count : count - 1;
    const vertCount = (stepCount + 1) * 2;
    const positions = new Float32Array(vertCount * 3);
    const indices: number[] = [];

    for (let i = 0; i <= stepCount; i++) {
      const s = srcSamples[i % count];
      const px = s.point.x + s.right.x * offset;
      const pz = s.point.z + s.right.z * offset;

      const vIdx = i * 2;
      positions[vIdx * 3] = px;
      positions[vIdx * 3 + 1] = s.point.y + yBottomOffset;
      positions[vIdx * 3 + 2] = pz;

      positions[(vIdx + 1) * 3] = px;
      positions[(vIdx + 1) * 3 + 1] = s.point.y + yTopOffset;
      positions[(vIdx + 1) * 3 + 2] = pz;

      if (i < stepCount && (!skipSegmentFn || (!skipSegmentFn(s) && !skipSegmentFn(srcSamples[(i + 1) % count])))) {
        indices.push(vIdx, vIdx + 2, vIdx + 1);
        indices.push(vIdx + 1, vIdx + 2, vIdx + 3);
      }
    }
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  function createVerticalRailGeometry(
    offset: number,
    yBottomOffset: number,
    yTopOffset: number,
    skipSegmentFn?: (sample: TrackSample) => boolean,
  ): THREE.BufferGeometry {
    return createVerticalRailGeometryFrom(
      samples,
      isClosed,
      offset,
      yBottomOffset,
      yTopOffset,
      skipSegmentFn,
    );
  }

  // Crossroads Y-split inner edge skip predicates & exact apex calculations
  let forkKerbApexZ = 76;
  let forkRailApexZ = 82;
  let forkRailApexY = 0.2;
  if (mapId === 'crossroads') {
    const kSample = samples.find(
      (s) => s.point.z >= 44 && s.point.x + s.right.x * (roadHalfWidth - 0.04) >= 0.02,
    );
    if (kSample) forkKerbApexZ = kSample.point.z;
    const rSample = samples.find(
      (s) => s.point.z >= 44 && s.point.x + s.right.x * guardrailHalfWidth >= 0.02,
    );
    if (rSample) {
      forkRailApexZ = rSample.point.z;
      forkRailApexY = rSample.point.y;
    }
  }

  const skipMainRightKerb =
    mapId === 'crossroads'
      ? (s: TrackSample) =>
          s.point.z >= 44 && s.point.x + s.right.x * (roadHalfWidth - 0.04) < 0.02
      : undefined;
  const skipMainRightFork =
    mapId === 'crossroads'
      ? (s: TrackSample) => s.point.z >= 44 && s.point.x + s.right.x * guardrailHalfWidth < 0.02
      : undefined;
  const skipForkRightOuter =
    mapId === 'crossroads' ? (s: TrackSample) => s.point.z < 44 : undefined;
  const skipForkRightInnerKerb =
    mapId === 'crossroads'
      ? (s: TrackSample) =>
          s.point.z < 44 || s.point.x + s.right.x * (-roadHalfWidth + 0.04) > -0.02
      : undefined;
  const skipForkRightInner =
    mapId === 'crossroads'
      ? (s: TrackSample) =>
          s.point.z < 44 || s.point.x + s.right.x * (-guardrailHalfWidth) > -0.02
      : undefined;

  // 0. Procedural Sky Dome + Drifting Atmospheric Cloud Layers
  const skyGeo = track(new THREE.SphereGeometry(1180, 32, 20));
  const skyMat = track(
    new THREE.MeshBasicMaterial({
      map: textures.skyNightMap,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
    }),
  );
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.position.set(40, 25, 40);
  group.add(skyDome);

  const cloudGeo1 = track(new THREE.SphereGeometry(1060, 24, 14, 0, Math.PI * 2, 0.12, Math.PI * 0.42));
  const cloudMat1 = track(
    new THREE.MeshBasicMaterial({
      map: textures.cloudLayerMap,
      color: 0x94a3b8,
      transparent: true,
      opacity: isSoftwareGl ? 0.24 : 0.36,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
    }),
  );
  const cloudLayer1 = new THREE.Mesh(cloudGeo1, cloudMat1);
  cloudLayer1.position.copy(skyDome.position);
  group.add(cloudLayer1);

  const cloudGeo2 = track(new THREE.SphereGeometry(970, 24, 14, 0, Math.PI * 2, 0.16, Math.PI * 0.36));
  const cloudMat2 = track(
    new THREE.MeshBasicMaterial({
      map: textures.cloudLayerMap,
      color: 0xcbd5e1,
      transparent: true,
      opacity: isSoftwareGl ? 0.16 : 0.24,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
    }),
  );
  const cloudLayer2 = new THREE.Mesh(cloudGeo2, cloudMat2);
  cloudLayer2.position.copy(skyDome.position);
  cloudLayer2.rotation.y = 1.4;
  group.add(cloudLayer2);

  const setSkyMode = (mode: 'night' | 'sakura') => {
    skyMat.map = mode === 'night' ? textures.skyNightMap : textures.skySakuraMap;
    skyMat.needsUpdate = true;
    cloudMat1.color.setHex(mode === 'night' ? 0x64748b : 0xfed7aa);
    cloudMat2.color.setHex(mode === 'night' ? 0x94a3b8 : 0xfbcfe8);
  };

  // 1. PBR Touge Asphalt Road (y + 0.02) with dynamic roughness & normal detail
  const roadGeo = track(
    createRibbonGeometry(
      -roadHalfWidth,
      roadHalfWidth,
      0.02,
      0.02,
      mapId === 'practice' || mapId === 'highway' ? 18 : 14,
      undefined,
      mapId === 'crossroads' ? 'leftBranch' : undefined,
    ),
  );
  const roadMat = track(
    new THREE.MeshStandardMaterial({
      map:
        mapId === 'f1'
          ? textures.f1AsphaltMap
          : mapId === 'practice'
            ? textures.practiceAsphaltMap
            : mapId === 'highway'
              ? textures.highwayAsphaltMap
              : mapId === 'crossroads'
                ? textures.oneWayAsphaltMap
                : textures.asphaltMap,
      normalMap: textures.asphaltNormalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughnessMap: textures.asphaltRoughness,
      roughness: 0.86,
      metalness: 0.08,
      envMapIntensity: 0.65,
    }),
  );
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.receiveShadow = true;
  group.add(roadMesh);

  // 2. Left & Right Apex Kerbs (y + 0.042)
  const kerbMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.kerbMap,
      roughness: 0.72,
      metalness: 0.05,
    }),
  );
  const leftKerb = new THREE.Mesh(
    track(
      createRibbonGeometry(
        -(roadHalfWidth + 1.05),
        -roadHalfWidth + 0.04,
        0.042,
        0.042,
        3.6,
      ),
    ),
    kerbMat,
  );
  const rightKerb = new THREE.Mesh(
    track(
      createRibbonGeometry(
        roadHalfWidth - 0.04,
        roadHalfWidth + 1.05,
        0.042,
        0.042,
        3.6,
        skipMainRightKerb,
      ),
    ),
    kerbMat,
  );
  leftKerb.receiveShadow = true;
  rightKerb.receiveShadow = true;
  group.add(leftKerb, rightKerb);

  // 3. Gravel Shoulder Strip (Urban Concrete Sidewalk on City map, FIA Run-off Apron on F1/Practice maps)
  const shoulderMat = track(
    new THREE.MeshStandardMaterial({
      color:
        mapId === 'city'
          ? 0x334155
          : mapId === 'f1'
            ? 0x0f4d3b
            : mapId === 'practice' || mapId === 'highway'
              ? 0x1e293b
              : 0x253244,
      roughness: 0.9,
      metalness: 0.04,
    }),
  );
  const outerSidewalkEdge =
    mapId === 'city' ? guardrailHalfWidth + 4.4 : guardrailHalfWidth + 0.4;
  const sidewalkHeight = mapId === 'city' ? 0.14 : 0.005;
  const leftShoulder = new THREE.Mesh(
    track(
      createRibbonGeometry(
        -outerSidewalkEdge,
        -(roadHalfWidth + 1.0),
        sidewalkHeight,
        sidewalkHeight,
        10,
      ),
    ),
    shoulderMat,
  );
  const rightShoulder = new THREE.Mesh(
    track(
      createRibbonGeometry(
        roadHalfWidth + 1.0,
        outerSidewalkEdge,
        sidewalkHeight,
        sidewalkHeight,
        10,
        skipMainRightFork,
      ),
    ),
    shoulderMat,
  );
  group.add(leftShoulder, rightShoulder);

  // Crossroads Right Branch Road Ribbon, Kerbs, Shoulders & Seamless V-Gore Divider
  if (forkRightSamples) {
    const rightBranchRoad = new THREE.Mesh(
      track(
        createRibbonGeometryFrom(
          forkRightSamples,
          forkRightTotalLength,
          false,
          -roadHalfWidth,
          roadHalfWidth,
          0.02,
          0.02,
          14,
          (s) => s.point.z < 44,
          'rightBranch',
        ),
      ),
      roadMat,
    );
    rightBranchRoad.receiveShadow = true;
    group.add(rightBranchRoad);

    const rbLeftKerb = new THREE.Mesh(
      track(
        createRibbonGeometryFrom(
          forkRightSamples,
          forkRightTotalLength,
          false,
          -(roadHalfWidth + 1.05),
          -roadHalfWidth + 0.04,
          0.042,
          0.042,
          3.6,
          skipForkRightInnerKerb,
        ),
      ),
      kerbMat,
    );
    const rbRightKerb = new THREE.Mesh(
      track(
        createRibbonGeometryFrom(
          forkRightSamples,
          forkRightTotalLength,
          false,
          roadHalfWidth - 0.04,
          roadHalfWidth + 1.05,
          0.042,
          0.042,
          3.6,
          skipForkRightOuter,
        ),
      ),
      kerbMat,
    );
    rbLeftKerb.receiveShadow = true;
    rbRightKerb.receiveShadow = true;
    group.add(rbLeftKerb, rbRightKerb);

    const rbLeftShoulder = new THREE.Mesh(
      track(
        createRibbonGeometryFrom(
          forkRightSamples,
          forkRightTotalLength,
          false,
          -outerSidewalkEdge,
          -(roadHalfWidth + 1.0),
          sidewalkHeight,
          sidewalkHeight,
          10,
          skipForkRightInner,
        ),
      ),
      shoulderMat,
    );
    const rbRightShoulder = new THREE.Mesh(
      track(
        createRibbonGeometryFrom(
          forkRightSamples,
          forkRightTotalLength,
          false,
          roadHalfWidth + 1.0,
          outerSidewalkEdge,
          sidewalkHeight,
          sidewalkHeight,
          10,
          skipForkRightOuter,
        ),
      ),
      shoulderMat,
    );
    group.add(rbLeftShoulder, rbRightShoulder);

    // Paved V-Gore Wedge Apron spanning cleanly from kerb apex to guardrail apex
    const goreWedgeGeo = track(new THREE.BufferGeometry());
    const wedgeLen = Math.max(4, forkRailApexZ - forkKerbApexZ + 2.5);
    const halfSpanAtRail = Math.max(2.6, guardrailHalfWidth - roadHalfWidth + 1.8);
    const wedgeY0 = forkRailApexY * 0.72 + 0.014;
    const wedgeY1 = forkRailApexY + 0.014;
    const wVerts = new Float32Array([
      0, wedgeY0, forkKerbApexZ - 1.0,
      halfSpanAtRail, wedgeY1, forkRailApexZ + 1.5,
      -halfSpanAtRail, wedgeY1, forkRailApexZ + 1.5,
    ]);
    goreWedgeGeo.setAttribute('position', new THREE.BufferAttribute(wVerts, 3));
    goreWedgeGeo.computeVertexNormals();
    const goreWedgeMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x263344,
        roughness: 0.85,
        metalness: 0.06,
        side: THREE.DoubleSide,
      }),
    );
    const goreWedge = new THREE.Mesh(goreWedgeGeo, goreWedgeMat);
    goreWedge.receiveShadow = true;
    group.add(goreWedge);

    // Painted V-chevron warning tip flush over the gore wedge
    const goreTipStripeGeo = track(new THREE.PlaneGeometry(1.1, wedgeLen * 0.55));
    goreTipStripeGeo.rotateX(-Math.PI / 2);
    const goreStripeMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -2,
      }),
    );
    for (const side of [-1, 1]) {
      const stripe = new THREE.Mesh(goreTipStripeGeo, goreStripeMat);
      stripe.position.set(side * 0.65, wedgeY1 + 0.02, forkKerbApexZ + wedgeLen * 0.42);
      stripe.rotation.y = side * 0.24;
      group.add(stripe);
    }

    // Central Crash-Cushion Nose Island + Amber Warning Bollard anchored right where inner rails meet
    const goreMat = track(
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4, metalness: 0.15 }),
    );
    const goreDarkMat = track(
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65, metalness: 0.25 }),
    );
    const goreBase = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.55, 2.25, 0.52, 3)),
      goreDarkMat,
    );
    goreBase.position.set(0, forkRailApexY + 0.24, forkRailApexZ + 0.45);
    goreBase.rotation.y = Math.PI;
    group.add(goreBase);

    const gorePost = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.3, 1.35, 10)), goreMat);
    gorePost.position.set(0, forkRailApexY + 0.92, forkRailApexZ + 0.95);
    group.add(gorePost);

    const goreBeacon = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.3, 12, 10)),
      track(new THREE.MeshBasicMaterial({ color: 0xfbbf24 })),
    );
    goreBeacon.position.set(0, forkRailApexY + 1.72, forkRailApexZ + 0.95);
    group.add(goreBeacon);
  }

  if (mapId === 'f1' || mapId === 'practice') {
    // Outer gravel / asphalt run-off trap outside barriers
    const gravelMat = track(
      new THREE.MeshStandardMaterial({
        color: mapId === 'practice' ? 0x154738 : 0x3b4252,
        roughness: 0.94,
        metalness: 0.02,
      }),
    );
    const leftGravel = new THREE.Mesh(
      track(
        createRibbonGeometry(
          -(guardrailHalfWidth + 5.8),
          -(guardrailHalfWidth + 0.4),
          -0.02,
          -0.02,
          14,
        ),
      ),
      gravelMat,
    );
    const rightGravel = new THREE.Mesh(
      track(
        createRibbonGeometry(
          guardrailHalfWidth + 0.4,
          guardrailHalfWidth + 5.8,
          -0.02,
          -0.02,
          14,
        ),
      ),
      gravelMat,
    );
    group.add(leftGravel, rightGravel);

    // Painted Staggered Starting Grid Boxes (aligned behind startLineSample)
    const gridCanvas = document.createElement('canvas');
    gridCanvas.width = 128;
    gridCanvas.height = 192;
    const gctx = gridCanvas.getContext('2d')!;
    gctx.clearRect(0, 0, 128, 192);
    gctx.strokeStyle = 'rgba(248, 250, 252, 0.94)';
    gctx.lineWidth = 12;
    gctx.beginPath();
    gctx.moveTo(14, 72);
    gctx.lineTo(14, 14);
    gctx.lineTo(114, 14);
    gctx.lineTo(114, 72);
    gctx.stroke();
    const gridTex = track(new THREE.CanvasTexture(gridCanvas));
    gridTex.colorSpace = THREE.SRGBColorSpace;
    const gridBoxMat = track(
      new THREE.MeshBasicMaterial({
        map: gridTex,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    const gridBoxGeo = track(new THREE.PlaneGeometry(2.6, 4.4));
    const gridLatOffset = mapId === 'practice' ? 3.2 : 2.35;
    for (let row = 0; row < 5; row++) {
      const idxLeft = (startIndex - row * 4 + SAMPLE_COUNT) % SAMPLE_COUNT;
      const sL = samples[idxLeft];
      const boxL = new THREE.Mesh(gridBoxGeo, gridBoxMat);
      boxL.position.set(
        sL.point.x - sL.right.x * gridLatOffset,
        sL.point.y + 0.042,
        sL.point.z - sL.right.z * gridLatOffset,
      );
      boxL.rotation.order = 'YXZ';
      boxL.rotation.y = Math.atan2(sL.flatTangent.x, sL.flatTangent.z);
      boxL.rotation.x = -Math.PI / 2;
      group.add(boxL);

      const idxRight = (startIndex - row * 4 - 1 + SAMPLE_COUNT) % SAMPLE_COUNT;
      const sR = samples[idxRight];
      const boxR = new THREE.Mesh(gridBoxGeo, gridBoxMat);
      boxR.position.set(
        sR.point.x + sR.right.x * gridLatOffset,
        sR.point.y + 0.042,
        sR.point.z + sR.right.z * gridLatOffset,
      );
      boxR.rotation.order = 'YXZ';
      boxR.rotation.y = Math.atan2(sR.flatTangent.x, sR.flatTangent.z);
      boxR.rotation.x = -Math.PI / 2;
      group.add(boxR);
    }
  }

  if (mapId === 'city') {
    const sidewalkCurbMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x64748b,
        roughness: 0.85,
        metalness: 0.05,
        side: THREE.DoubleSide,
      }),
    );
    const leftCurbFace = new THREE.Mesh(
      track(createVerticalRailGeometry(-(roadHalfWidth + 1.0), 0.0, 0.145)),
      sidewalkCurbMat,
    );
    const rightCurbFace = new THREE.Mesh(
      track(createVerticalRailGeometry(roadHalfWidth + 1.0, 0.0, 0.145)),
      sidewalkCurbMat,
    );
    group.add(leftCurbFace, rightCurbFace);

    // Urban Zebra Crosswalks along straight city avenues
    const cwMat = track(
      new THREE.MeshBasicMaterial({
        map: textures.crosswalkMap,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    const cwGeo = track(new THREE.PlaneGeometry(roadHalfWidth * 1.94, 3.8));
    for (const cwIdx of [54, 184, 348, 578]) {
      const s = samples[cwIdx % SAMPLE_COUNT];
      const cw = new THREE.Mesh(cwGeo, cwMat);
      cw.position.set(s.point.x, s.point.y + 0.042, s.point.z);
      cw.rotation.order = 'YXZ';
      cw.rotation.y = Math.atan2(s.flatTangent.x, s.flatTangent.z);
      cw.rotation.x = -Math.PI / 2 + s.slopePitch;
      group.add(cw);
    }
  }

  // 3b. Mountain Roadside Embankment Cliffs (height-clamped against neighboring switchbacks)
  const getLowestNearbyTrackY = (
    x: number,
    z: number,
    radius: number,
    fallbackY: number,
    excludeIndex?: number,
  ): number => {
    const r2 = radius * radius;
    let minY = fallbackY;
    for (let j = 0; j < SAMPLE_COUNT; j += 2) {
      if (excludeIndex !== undefined && Math.abs(j - excludeIndex) <= 18) continue;
      const sp = samples[j].point;
      const dx = x - sp.x;
      const dz = z - sp.z;
      if (dx * dx + dz * dz < r2 && sp.y < minY) {
        minY = sp.y;
      }
    }
    return minY;
  };

  if (mapId === 'mountain') {
    const cliffMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x1a2833,
        roughness: 0.92,
        metalness: 0.04,
      }),
    );

    const createMountainCliffGeometry = (sideSign: -1 | 1): THREE.BufferGeometry => {
      const geo = new THREE.BufferGeometry();
      const stepCount = SAMPLE_COUNT - 1;
      const vertCount = (stepCount + 1) * 2;
      const positions = new Float32Array(vertCount * 3);
      const uvs = new Float32Array(vertCount * 2);
      const indices: number[] = [];

      const innerOff = sideSign * (guardrailHalfWidth + 0.35);
      const outerOff = sideSign * (guardrailHalfWidth + 22);
      const lowOff = Math.min(innerOff, outerOff);
      const highOff = Math.max(innerOff, outerOff);

      for (let i = 0; i <= stepCount; i++) {
        const s = samples[i];
        const vCoord = (i / stepCount) * (totalLength / 20);

        const computeVertex = (off: number): [number, number, number] => {
          const px = s.point.x + s.right.x * off;
          const pz = s.point.z + s.right.z * off;
          const isOuter = Math.abs(off) > guardrailHalfWidth + 2;
          let py = isOuter ? s.point.y - 18 : s.point.y - 0.04;
          if (isOuter) {
            const nearbyMinY = getLowestNearbyTrackY(
              px,
              pz,
              guardrailHalfWidth + 16,
              py + 2.0,
              i,
            );
            py = Math.min(py, nearbyMinY - 2.0);
          }
          py = Math.max(py, -2.6);
          return [px, py, pz];
        };

        const [p0x, p0y, p0z] = computeVertex(lowOff);
        const [p1x, p1y, p1z] = computeVertex(highOff);

        const vIdx = i * 2;
        positions[vIdx * 3] = p0x;
        positions[vIdx * 3 + 1] = p0y;
        positions[vIdx * 3 + 2] = p0z;

        positions[(vIdx + 1) * 3] = p1x;
        positions[(vIdx + 1) * 3 + 1] = p1y;
        positions[(vIdx + 1) * 3 + 2] = p1z;

        uvs[vIdx * 2] = 0;
        uvs[vIdx * 2 + 1] = vCoord;
        uvs[(vIdx + 1) * 2] = 1;
        uvs[(vIdx + 1) * 2 + 1] = vCoord;

        if (i < stepCount) {
          const a = vIdx;
          const b = vIdx + 1;
          const c = vIdx + 2;
          const d = vIdx + 3;
          indices.push(a, b, c);
          indices.push(b, d, c);
        }
      }

      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return geo;
    };

    const leftCliff = new THREE.Mesh(track(createMountainCliffGeometry(-1)), cliffMat);
    const rightCliff = new THREE.Mesh(track(createMountainCliffGeometry(1)), cliffMat);
    leftCliff.receiveShadow = true;
    rightCliff.receiveShadow = true;
    group.add(leftCliff, rightCliff);
  }

  // 4. Galvanized Steel Guardrails (or FIA/Expressway Barriers) + Top Trim
  const railMat = track(
    new THREE.MeshStandardMaterial({
      color:
        mapId === 'f1' || mapId === 'practice' || mapId === 'highway' ? 0xe2e8f0 : 0xcbd5e1,
      metalness: 0.72,
      roughness: 0.34,
      envMapIntensity: 1.15,
      side: THREE.DoubleSide,
    }),
  );
  const railInkMat = track(
    new THREE.MeshBasicMaterial({
      color:
        mapId === 'f1'
          ? 0xdc2626
          : mapId === 'practice'
            ? 0x0284c7
            : mapId === 'highway'
              ? 0x10b981
              : 0x07090f,
      side: THREE.DoubleSide,
    }),
  );
  for (const sideOffset of [-guardrailHalfWidth, guardrailHalfWidth]) {
    const skipFn = sideOffset > 0 ? skipMainRightFork : undefined;
    const upperRail = new THREE.Mesh(
      track(
        createVerticalRailGeometry(
          sideOffset,
          mapId === 'f1' || mapId === 'highway' ? 0.12 : 0.42,
          0.82,
          skipFn,
        ),
      ),
      railMat,
    );
    const inkLip = new THREE.Mesh(
      track(
        createVerticalRailGeometry(
          sideOffset,
          0.81,
          mapId === 'f1' || mapId === 'practice' || mapId === 'highway' ? 0.96 : 0.86,
          skipFn,
        ),
      ),
      railInkMat,
    );
    group.add(upperRail, inkLip);
  }

  if (forkRightSamples) {
    for (const sideOffset of [-guardrailHalfWidth, guardrailHalfWidth]) {
      const skipFn = sideOffset < 0 ? skipForkRightInner : skipForkRightOuter;
      const rbUpper = new THREE.Mesh(
        track(createVerticalRailGeometryFrom(forkRightSamples, false, sideOffset, 0.42, 0.82, skipFn)),
        railMat,
      );
      const rbInk = new THREE.Mesh(
        track(createVerticalRailGeometryFrom(forkRightSamples, false, sideOffset, 0.81, 0.86, skipFn)),
        railInkMat,
      );
      group.add(rbUpper, rbInk);
    }
  }

  // Guardrail posts (main loop + right branch if crossroads)
  const postStep = 6;
  const postPairs = Math.floor(SAMPLE_COUNT / postStep);
  const rbPostPairs = forkRightSamples ? Math.floor(forkRightSamples.length / postStep) : 0;
  const postGeo = track(new THREE.BoxGeometry(0.14, 0.92, 0.14));
  const postInstanced = new THREE.InstancedMesh(postGeo, railMat, (postPairs + rbPostPairs) * 2);
  const dummy = new THREE.Object3D();
  let postIdx = 0;
  for (let i = 0; i < postPairs; i++) {
    const s = samples[(i * postStep) % SAMPLE_COUNT];
    const yaw = Math.atan2(s.flatTangent.x, s.flatTangent.z);
    for (const sideOffset of [-guardrailHalfWidth - 0.12, guardrailHalfWidth + 0.12]) {
      if (sideOffset > 0 && skipMainRightFork && skipMainRightFork(s)) continue;
      dummy.position.set(
        s.point.x + s.right.x * sideOffset,
        s.point.y + 0.4,
        s.point.z + s.right.z * sideOffset,
      );
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      postInstanced.setMatrixAt(postIdx++, dummy.matrix);
    }
  }
  if (forkRightSamples) {
    for (let i = 0; i < rbPostPairs; i++) {
      const s = forkRightSamples[i * postStep];
      const yaw = Math.atan2(s.flatTangent.x, s.flatTangent.z);
      for (const sideOffset of [-guardrailHalfWidth - 0.12, guardrailHalfWidth + 0.12]) {
        const skipFn = sideOffset < 0 ? skipForkRightInner : skipForkRightOuter;
        if (skipFn && skipFn(s)) continue;
        dummy.position.set(
          s.point.x + s.right.x * sideOffset,
          s.point.y + 0.4,
          s.point.z + s.right.z * sideOffset,
        );
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        postInstanced.setMatrixAt(postIdx++, dummy.matrix);
      }
    }
  }
  postInstanced.count = postIdx;
  postInstanced.instanceMatrix.needsUpdate = true;
  postInstanced.computeBoundingSphere();
  group.add(postInstanced);

  // If mountain or crossroads open road, add start & branch end barriers so road has clean physical caps
  if (!isClosed) {
    const endBarrierMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.kerbMap,
        roughness: 0.6,
        metalness: 0.1,
      }),
    );
    const endBarrierGeo = track(new THREE.BoxGeometry(guardrailHalfWidth * 2 + 0.8, 0.95, 0.55));
    for (const endIdx of [2, SAMPLE_COUNT - 3]) {
      const s = samples[endIdx];
      const barrier = new THREE.Mesh(endBarrierGeo, endBarrierMat);
      barrier.position.set(s.point.x, s.point.y + 0.48, s.point.z);
      barrier.rotation.y = Math.atan2(s.flatTangent.x, s.flatTangent.z);
      group.add(barrier);
    }
    if (forkRightSamples) {
      const sEnd = forkRightSamples[forkRightSamples.length - 3];
      const barrierR = new THREE.Mesh(endBarrierGeo, endBarrierMat);
      barrierR.position.set(sEnd.point.x, sEnd.point.y + 0.48, sEnd.point.z);
      barrierR.rotation.y = Math.atan2(sEnd.flatTangent.x, sEnd.flatTangent.z);
      group.add(barrierR);
    }
  }

  // 4b. Reflective Road Cat's-Eye Studs along center line (Touge/City/Practice/Crossroads)
  if (mapId !== 'f1') {
    const studStep = 8;
    const studCount = Math.floor(SAMPLE_COUNT / studStep);
    const rbStudCount = forkRightSamples ? Math.floor(forkRightSamples.length / studStep) : 0;
    const studGeo = track(new THREE.BoxGeometry(0.18, 0.04, 0.24));
    const studMat = track(new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
    const studMesh = new THREE.InstancedMesh(studGeo, studMat, studCount + rbStudCount);
    let studIdx = 0;
    for (let i = 0; i < studCount; i++) {
      const s = samples[(i * studStep) % SAMPLE_COUNT];
      dummy.position.set(s.point.x, s.point.y + 0.036, s.point.z);
      dummy.rotation.order = 'YXZ';
      dummy.rotation.set(s.slopePitch, Math.atan2(s.flatTangent.x, s.flatTangent.z), 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      studMesh.setMatrixAt(studIdx++, dummy.matrix);
    }
    if (forkRightSamples) {
      for (let i = 0; i < rbStudCount; i++) {
        const s = forkRightSamples[i * studStep];
        if (s.point.z < 46) continue;
        dummy.position.set(s.point.x, s.point.y + 0.036, s.point.z);
        dummy.rotation.order = 'YXZ';
        dummy.rotation.set(s.slopePitch, Math.atan2(s.flatTangent.x, s.flatTangent.z), 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        studMesh.setMatrixAt(studIdx++, dummy.matrix);
      }
    }
    studMesh.count = studIdx;
    studMesh.instanceMatrix.needsUpdate = true;
    studMesh.computeBoundingSphere();
    group.add(studMesh);
  }

  // 4c. Corner Warning Chevron Signs (or Braking Boards on F1/Practice maps)
  const chevronSpecs =
    mapId === 'circuit'
      ? [132, 138, 144, 224, 232, 240, 390, 398, 406, 488, 496].map((idx, i) => ({
          idx,
          side: i < 6 ? -1 : 1,
        }))
      : mapId === 'city'
        ? [125, 134, 143, 210, 219, 300, 309, 392, 401, 488, 497].map((idx, i) => ({
            idx,
            side: i < 5 ? -1 : 1,
          }))
        : mapId === 'f1'
          ? [100, 185, 290, 365, 445, 545].map((idx, i) => ({
              idx,
              side: i % 2 === 0 ? -1 : 1,
            }))
          : mapId === 'practice'
            ? [118, 126, 205, 214, 345, 354, 482, 491].map((idx, i) => ({
                idx,
                side: i % 2 === 0 ? -1 : 1,
              }))
            : mapId === 'highway'
              ? [132, 140, 224, 232, 348, 356, 478, 486].map((idx, i) => ({
                  idx,
                  side: i % 2 === 0 ? -1 : 1,
                }))
              : mapId === 'crossroads'
                ? [340, 380, 440, 500].map((idx) => ({
                    idx,
                    side: -1,
                  }))
                : [130, 140, 150, 295, 305, 315, 425, 435, 445, 515, 525].map((idx, i) => ({
                    idx,
                    side: i % 6 < 3 ? 1 : -1,
                  }));

  const chevGeo = track(new THREE.BoxGeometry(1.4, 1.4, 0.08));
  const chevPostGeo = track(new THREE.CylinderGeometry(0.05, 0.06, 2.4, 6));
  const chevSignMat = track(
    new THREE.MeshStandardMaterial({
      map: mapId === 'f1' || mapId === 'practice' ? textures.f1BoardMap : textures.chevronMap,
      emissive: mapId === 'f1' || mapId === 'practice' ? 0x334155 : 0x713f12,
      emissiveIntensity: 0.35,
      roughness: 0.4,
      metalness: 0.2,
    }),
  );
  const chevPostMat = track(
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.45, metalness: 0.65 }),
  );
  const chevMesh = new THREE.InstancedMesh(chevGeo, chevSignMat, chevronSpecs.length);
  const chevPostMesh = new THREE.InstancedMesh(chevPostGeo, chevPostMat, chevronSpecs.length);
  chevronSpecs.forEach(({ idx: sIdx, side }, idx) => {
    const s = samples[sIdx % SAMPLE_COUNT];
    const yaw = Math.atan2(s.flatTangent.x, s.flatTangent.z);
    const sx = s.point.x + s.right.x * side * (guardrailHalfWidth + 0.55);
    const sz = s.point.z + s.right.z * side * (guardrailHalfWidth + 0.55);

    dummy.position.set(sx, s.point.y + 2.05, sz);
    dummy.rotation.order = 'YXZ';
    dummy.rotation.set(0, yaw, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    chevMesh.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(sx, s.point.y + 1.15, sz);
    dummy.updateMatrix();
    chevPostMesh.setMatrixAt(idx, dummy.matrix);
  });
  chevMesh.instanceMatrix.needsUpdate = true;
  chevPostMesh.instanceMatrix.needsUpdate = true;
  chevMesh.computeBoundingSphere();
  chevPostMesh.computeBoundingSphere();
  group.add(chevMesh, chevPostMesh);

  // 5. Start/Finish Line & Japanese Overhead Highway Gantry
  const startLineSample = samples[isClosed ? finishIndex : startIndex + 4];
  const startYaw = Math.atan2(startLineSample.flatTangent.x, startLineSample.flatTangent.z);

  const gantryGroup = new THREE.Group();
  gantryGroup.position.copy(startLineSample.point);
  gantryGroup.rotation.y = startYaw;
  group.add(gantryGroup);

  const startLineCanvas = document.createElement('canvas');
  startLineCanvas.width = 256;
  startLineCanvas.height = 64;
  const slctx = startLineCanvas.getContext('2d')!;
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 16; col++) {
      slctx.fillStyle = (row + col) % 2 === 0 ? '#f8fafc' : '#111827';
      slctx.fillRect(col * 16, row * 32, 16, 32);
    }
  }
  const startLineTex = track(new THREE.CanvasTexture(startLineCanvas));
  startLineTex.colorSpace = THREE.SRGBColorSpace;
  const checkerMat = track(
    new THREE.MeshStandardMaterial({
      map: startLineTex,
      roughness: 0.78,
      metalness: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );

  const startStrip = new THREE.Mesh(
    track(new THREE.PlaneGeometry(roadHalfWidth * 2, 2.6)),
    checkerMat,
  );
  startStrip.rotation.order = 'YXZ';
  startStrip.rotation.x = -Math.PI / 2 + startLineSample.slopePitch;
  startStrip.position.y = 0.04;
  gantryGroup.add(startStrip);

  const trussMat = track(
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.42, metalness: 0.68 }),
  );
  const pillarGeo = track(new THREE.CylinderGeometry(0.24, 0.28, 8.2, 12));
  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(pillarGeo, trussMat);
    pillar.position.set(side * (roadHalfWidth + 1.8), 3.6, 0);
    gantryGroup.add(pillar);
  }
  const beamGeo = track(new THREE.BoxGeometry((roadHalfWidth + 2.1) * 2, 0.45, 0.45));
  const beam = new THREE.Mesh(beamGeo, trussMat);
  beam.position.set(0, 7.35, 0);
  gantryGroup.add(beam);

  const signFaceMat = track(
    new THREE.MeshStandardMaterial({
      map:
        mapId === 'city'
          ? textures.citySignMap
          : mapId === 'f1'
            ? textures.f1SignMap
            : mapId === 'practice'
              ? textures.practiceSignMap
              : mapId === 'highway'
                ? textures.highwaySignMap
                : mapId === 'crossroads'
                  ? textures.crossroadsSignMap
                  : textures.signMap,
      emissive: 0xffffff,
      emissiveMap:
        mapId === 'city'
          ? textures.citySignMap
          : mapId === 'f1'
            ? textures.f1SignMap
            : mapId === 'practice'
              ? textures.practiceSignMap
              : mapId === 'highway'
                ? textures.highwaySignMap
                : mapId === 'crossroads'
                  ? textures.crossroadsSignMap
                  : textures.signMap,
      emissiveIntensity: 0.22,
      roughness: 0.42,
    }),
  );
  const signMesh = new THREE.Mesh(
    track(
      new THREE.BoxGeometry(
        mapId === 'practice' || mapId === 'highway' ? 16.5 : 11.5,
        2.8,
        0.28,
      ),
    ),
    [trussMat, trussMat, trussMat, trussMat, signFaceMat, signFaceMat],
  );
  signMesh.position.set(0, 7.35, 0.15);
  gantryGroup.add(signMesh);

  if (mapId === 'crossroads') {
    // Second Overhead Gantry right before the Two-Way Y-Split (at z = +34)
    const forkGantry = new THREE.Group();
    forkGantry.position.set(0, 0, 34);
    group.add(forkGantry);

    for (const side of [-1, 1]) {
      const p = new THREE.Mesh(pillarGeo, trussMat);
      p.position.set(side * (roadHalfWidth + 1.8), 3.6, 0);
      forkGantry.add(p);
    }
    const fBeam = new THREE.Mesh(beamGeo, trussMat);
    fBeam.position.set(0, 7.35, 0);
    forkGantry.add(fBeam);

    const fSign = new THREE.Mesh(
      track(new THREE.BoxGeometry(12.2, 2.8, 0.28)),
      [trussMat, trussMat, trussMat, trussMat, signFaceMat, signFaceMat],
    );
    fSign.position.set(0, 7.35, 0.15);
    forkGantry.add(fSign);
  }

  if (mapId === 'f1') {
    // FIA 5-Light Red Start Signal Pods mounted under the Start/Finish Gantry
    const podHousingMat = track(
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.35 }),
    );
    const podLightMat = track(new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    const podGeo = track(new THREE.BoxGeometry(0.55, 1.05, 0.35));
    const lensGeo = track(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 12));
    lensGeo.rotateX(Math.PI / 2);
    for (let i = -2; i <= 2; i++) {
      const px = i * 1.35;
      const pod = new THREE.Mesh(podGeo, podHousingMat);
      pod.position.set(px, 5.45, 0.08);
      gantryGroup.add(pod);
      for (const ly of [5.22, 5.66]) {
        const lens = new THREE.Mesh(lensGeo, podLightMat);
        lens.position.set(px, ly, -0.11);
        gantryGroup.add(lens);
      }
    }
  }

  // On mountain climb or crossroads, place Finish Checkered Strip(s) cleanly at branch ends
  if (!isClosed) {
    const finSample = samples[finishIndex];
    const finStrip = new THREE.Mesh(
      track(new THREE.PlaneGeometry(roadHalfWidth * 2, 2.8)),
      checkerMat,
    );
    finStrip.position.set(finSample.point.x, finSample.point.y + 0.04, finSample.point.z);
    finStrip.rotation.order = 'YXZ';
    finStrip.rotation.y = Math.atan2(finSample.flatTangent.x, finSample.flatTangent.z);
    finStrip.rotation.x = -Math.PI / 2 + finSample.slopePitch;
    group.add(finStrip);

    if (forkRightSamples) {
      const rFinSample = forkRightSamples[forkRightSamples.length - 20];
      const rFinStrip = new THREE.Mesh(
        track(new THREE.PlaneGeometry(roadHalfWidth * 2, 2.8)),
        checkerMat,
      );
      rFinStrip.position.set(rFinSample.point.x, rFinSample.point.y + 0.04, rFinSample.point.z);
      rFinStrip.rotation.order = 'YXZ';
      rFinStrip.rotation.y = Math.atan2(rFinSample.flatTangent.x, rFinSample.flatTangent.z);
      rFinStrip.rotation.x = -Math.PI / 2 + rFinSample.slopePitch;
      group.add(rFinStrip);
    }
  }

  // 6. Landmark Portal Gate: Neon Expressway Overpass on City map, F1 Sponsor Bridge on F1 map, Training Arch on Practice map, Vermilion Torii Gate on Touge maps
  const toriiSample =
    samples[
      mapId === 'f1'
        ? 505
        : mapId === 'practice' || mapId === 'highway'
          ? 235
          : isClosed
            ? 165
            : finishIndex
    ];
  const toriiGroup = new THREE.Group();
  toriiGroup.position.copy(toriiSample.point);
  toriiGroup.rotation.y = Math.atan2(toriiSample.flatTangent.x, toriiSample.flatTangent.z);
  group.add(toriiGroup);

  if (mapId === 'city') {
    const steelMat = track(
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.65 }),
    );
    const neonCyanMat = track(new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
    const neonPinkMat = track(new THREE.MeshBasicMaterial({ color: 0xf472b6 }));

    const colGeo = track(new THREE.BoxGeometry(0.95, 9.6, 1.4));
    for (const side of [-1, 1]) {
      const col = new THREE.Mesh(colGeo, steelMat);
      col.position.set(side * (roadHalfWidth + 2.2), 4.8, 0);
      toriiGroup.add(col);

      const accent = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 6.4, 1.46)), neonCyanMat);
      accent.position.set(side * (roadHalfWidth + 1.72), 4.8, 0);
      toriiGroup.add(accent);
    }

    const deckSpan = new THREE.Mesh(
      track(new THREE.BoxGeometry((roadHalfWidth + 3.4) * 2, 1.45, 3.2)),
      steelMat,
    );
    deckSpan.position.set(0, 8.8, 0);
    toriiGroup.add(deckSpan);

    for (const zSide of [-1.64, 1.64]) {
      const strip = new THREE.Mesh(
        track(new THREE.BoxGeometry((roadHalfWidth + 3.1) * 2, 0.24, 0.08)),
        zSide > 0 ? neonCyanMat : neonPinkMat,
      );
      strip.position.set(0, 8.35, zSide);
      toriiGroup.add(strip);
    }

    const neonBoard = new THREE.Mesh(
      track(new THREE.BoxGeometry(10.8, 2.1, 0.36)),
      [steelMat, steelMat, steelMat, steelMat, signFaceMat, signFaceMat],
    );
    neonBoard.position.set(0, 10.6, 0);
    toriiGroup.add(neonBoard);
  } else if (mapId === 'f1') {
    const f1SteelMat = track(
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35, metalness: 0.45 }),
    );
    const f1RedMat = track(
      new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.35, metalness: 0.25 }),
    );
    const f1DarkMat = track(
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.4 }),
    );
    const colGeo = track(new THREE.BoxGeometry(1.0, 9.2, 1.8));
    for (const side of [-1, 1]) {
      const col = new THREE.Mesh(colGeo, f1SteelMat);
      col.position.set(side * (roadHalfWidth + 2.3), 4.6, 0);
      toriiGroup.add(col);

      const stripe = new THREE.Mesh(track(new THREE.BoxGeometry(1.06, 1.4, 1.86)), f1RedMat);
      stripe.position.set(side * (roadHalfWidth + 2.3), 7.4, 0);
      toriiGroup.add(stripe);
    }
    const bridgeDeck = new THREE.Mesh(
      track(new THREE.BoxGeometry((roadHalfWidth + 3.4) * 2, 2.1, 3.0)),
      f1DarkMat,
    );
    bridgeDeck.position.set(0, 8.6, 0);
    toriiGroup.add(bridgeDeck);

    const sponsorBanner = new THREE.Mesh(
      track(new THREE.BoxGeometry(12.2, 2.4, 0.32)),
      [f1DarkMat, f1DarkMat, f1DarkMat, f1DarkMat, signFaceMat, signFaceMat],
    );
    sponsorBanner.position.set(0, 8.75, 1.56);
    toriiGroup.add(sponsorBanner);

    const sponsorBannerBack = new THREE.Mesh(
      track(new THREE.BoxGeometry(12.2, 2.4, 0.32)),
      [f1DarkMat, f1DarkMat, f1DarkMat, f1DarkMat, signFaceMat, signFaceMat],
    );
    sponsorBannerBack.position.set(0, 8.75, -1.56);
    toriiGroup.add(sponsorBannerBack);
  } else if (mapId === 'practice' || mapId === 'highway') {
    const pgSteelMat = track(
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.6 }),
    );
    const pgAmberMat = track(
      new THREE.MeshBasicMaterial({ color: mapId === 'highway' ? 0x10b981 : 0xf59e0b }),
    );
    const pgSkyMat = track(
      new THREE.MeshBasicMaterial({ color: mapId === 'highway' ? 0x34d399 : 0x38bdf8 }),
    );
    const colGeo = track(new THREE.BoxGeometry(1.1, 9.6, 1.8));
    for (const side of [-1, 1]) {
      const col = new THREE.Mesh(colGeo, pgSteelMat);
      col.position.set(side * (roadHalfWidth + 2.6), 4.8, 0);
      toriiGroup.add(col);

      const stripe = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 7.2, 1.86)), pgAmberMat);
      stripe.position.set(side * (roadHalfWidth + 2.05), 4.8, 0);
      toriiGroup.add(stripe);
    }
    const bridgeDeck = new THREE.Mesh(
      track(new THREE.BoxGeometry((roadHalfWidth + 3.6) * 2, 1.8, 2.8)),
      pgSteelMat,
    );
    bridgeDeck.position.set(0, 8.9, 0);
    toriiGroup.add(bridgeDeck);

    for (const zSide of [-1.45, 1.45]) {
      const bar = new THREE.Mesh(
        track(new THREE.BoxGeometry((roadHalfWidth + 3.2) * 2, 0.24, 0.08)),
        pgSkyMat,
      );
      bar.position.set(0, 8.2, zSide);
      toriiGroup.add(bar);
    }
    const archBoard = new THREE.Mesh(
      track(new THREE.BoxGeometry(16.5, 2.5, 0.34)),
      [pgSteelMat, pgSteelMat, pgSteelMat, pgSteelMat, signFaceMat, signFaceMat],
    );
    archBoard.position.set(0, 9.1, 1.48);
    toriiGroup.add(archBoard);
  } else {
    const toriiRedMat = track(
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.46, metalness: 0.12 }),
    );
    const toriiDarkMat = track(
      new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.58, metalness: 0.2 }),
    );
    const toriiPillarGeo = track(new THREE.CylinderGeometry(0.42, 0.5, 9.8, 16));
    const toriiBaseGeo = track(new THREE.CylinderGeometry(0.62, 0.68, 1.4, 16));
    for (const side of [-1, 1]) {
      const p = new THREE.Mesh(toriiPillarGeo, toriiRedMat);
      p.position.set(side * (roadHalfWidth + 1.4), 4.4, 0);
      toriiGroup.add(p);
      const b = new THREE.Mesh(toriiBaseGeo, toriiDarkMat);
      b.position.set(side * (roadHalfWidth + 1.4), 0.25, 0);
      toriiGroup.add(b);
    }
    const nukiBeam = new THREE.Mesh(
      track(new THREE.BoxGeometry((roadHalfWidth + 3.2) * 2, 0.55, 0.55)),
      toriiRedMat,
    );
    nukiBeam.position.set(0, 7.6, 0);
    toriiGroup.add(nukiBeam);

    const kasagiBeam = new THREE.Mesh(
      track(new THREE.BoxGeometry((roadHalfWidth + 4.2) * 2, 0.72, 0.95)),
      toriiDarkMat,
    );
    kasagiBeam.position.set(0, 9.3, 0);
    toriiGroup.add(kasagiBeam);

    const gakuzuka = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.1, 1.4, 0.4)),
      toriiDarkMat,
    );
    gakuzuka.position.set(0, 8.45, 0);
    toriiGroup.add(gakuzuka);
  }

  // 7. Touge Streetlamps following local elevation
  const lampStep = mapId === 'practice' || mapId === 'highway' ? 12 : 15;
  const lampCount = Math.floor(SAMPLE_COUNT / lampStep);
  const poleGeo = track(new THREE.CylinderGeometry(0.08, 0.12, 6.6, 8));
  const armGeo = track(
    new THREE.BoxGeometry(mapId === 'practice' || mapId === 'highway' ? 2.6 : 1.8, 0.12, 0.12),
  );
  const bulbGeo = track(new THREE.BoxGeometry(0.75, 0.12, 0.35));

  const poleMat = track(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.7 }),
  );
  const lampMaterial = track(
    new THREE.MeshStandardMaterial({
      color: 0xffedd5,
      emissive: 0xf59e0b,
      emissiveIntensity: 2.8,
      roughness: 0.2,
    }),
  );

  const lampEntries: Array<{ s: TrackSample; side: 1 | -1 }> = [];
  for (let i = 0; i < lampCount; i++) {
    const s = samples[(i * lampStep) % SAMPLE_COUNT];
    const side: 1 | -1 = i % 2 === 0 ? 1 : -1;
    if (side === 1 && skipMainRightFork && skipMainRightFork(s)) continue;
    lampEntries.push({ s, side });
  }
  if (forkRightSamples) {
    for (let i = 28; i < forkRightSamples.length; i += 10) {
      const s = forkRightSamples[i];
      lampEntries.push({ s, side: 1 });
    }
  }

  const lampPoles = new THREE.InstancedMesh(poleGeo, poleMat, lampEntries.length);
  const lampArms = new THREE.InstancedMesh(armGeo, poleMat, lampEntries.length);
  const lampBulbs = new THREE.InstancedMesh(bulbGeo, lampMaterial, lampEntries.length);

  lampEntries.forEach(({ s, side }, i) => {
    const yaw = Math.atan2(s.flatTangent.x, s.flatTangent.z);
    const baseX = s.point.x + s.right.x * side * (guardrailHalfWidth + 0.8);
    const baseY = s.point.y;
    const baseZ = s.point.z + s.right.z * side * (guardrailHalfWidth + 0.8);

    dummy.position.set(baseX, baseY + 2.9, baseZ);
    dummy.rotation.order = 'YXZ';
    dummy.rotation.set(0, yaw, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    lampPoles.setMatrixAt(i, dummy.matrix);

    const armX = baseX - s.right.x * side * 0.85;
    const armZ = baseZ - s.right.z * side * 0.85;
    dummy.position.set(armX, baseY + 6.1, armZ);
    dummy.updateMatrix();
    lampArms.setMatrixAt(i, dummy.matrix);

    const bulbX = baseX - s.right.x * side * 1.5;
    const bulbZ = baseZ - s.right.z * side * 1.5;
    dummy.position.set(bulbX, baseY + 5.98, bulbZ);
    dummy.updateMatrix();
    lampBulbs.setMatrixAt(i, dummy.matrix);
  });
  lampPoles.instanceMatrix.needsUpdate = true;
  lampArms.instanceMatrix.needsUpdate = true;
  lampBulbs.instanceMatrix.needsUpdate = true;
  lampPoles.computeBoundingSphere();
  lampArms.computeBoundingSphere();
  lampBulbs.computeBoundingSphere();
  group.add(lampPoles, lampArms, lampBulbs);

  // 8. Ground Terrain + Sculpted Mountain Massif + Distant Ridges (or City Skyline) + Mt. Fuji Silhouette
  const groundMat = track(
    new THREE.MeshStandardMaterial({
      color:
        mapId === 'city'
          ? 0x121826
          : mapId === 'f1'
            ? 0x13281f
            : mapId === 'practice'
              ? 0x122624
              : 0x162624,
      roughness: 0.94,
      metalness: 0.02,
    }),
  );
  const groundPlane = new THREE.Mesh(track(new THREE.PlaneGeometry(2600, 2600)), groundMat);
  groundPlane.rotation.x = -Math.PI / 2;
  groundPlane.position.y = mapId === 'mountain' ? -2.8 : -0.14;
  groundPlane.receiveShadow = true;
  group.add(groundPlane);

  if (mapId === 'mountain') {
    // Single-valued heightfield mountain massif sculpted strictly below all switchback roads
    const terrainGeo = track(new THREE.PlaneGeometry(1080, 1120, 96, 100));
    terrainGeo.rotateX(-Math.PI / 2);
    terrainGeo.translate(20, 0, 55);
    const tPos = terrainGeo.attributes.position as THREE.BufferAttribute;

    for (let vi = 0; vi < tPos.count; vi++) {
      const wx = tPos.getX(vi);
      const wz = tPos.getZ(vi);

      let bestDistSq = Infinity;
      let bestSampleIdx = 0;
      for (let j = 0; j < SAMPLE_COUNT; j += 8) {
        const sp = samples[j].point;
        const dx = wx - sp.x;
        const dz = wz - sp.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestDistSq) {
          bestDistSq = d2;
          bestSampleIdx = j;
        }
      }
      const refineStart = Math.max(0, bestSampleIdx - 8);
      const refineEnd = Math.min(SAMPLE_COUNT - 1, bestSampleIdx + 8);
      for (let j = refineStart; j <= refineEnd; j++) {
        const sp = samples[j].point;
        const dx = wx - sp.x;
        const dz = wz - sp.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestDistSq) {
          bestDistSq = d2;
          bestSampleIdx = j;
        }
      }

      const nearestDist = Math.sqrt(bestDistSq);
      const nearestY = samples[bestSampleIdx].point.y;
      const ridgeNoise =
        Math.sin(wx * 0.024) * Math.cos(wz * 0.022) * 5.2 +
        Math.sin(wx * 0.055 + wz * 0.045) * 2.1;
      const slopeDrop = Math.max(0, nearestDist - (guardrailHalfWidth + 3.5)) * 0.34;
      const noiseMask = THREE.MathUtils.clamp((nearestDist - 18) / 28, 0, 1);

      let h = nearestY - 0.7 - Math.min(34, slopeDrop) + ridgeNoise * noiseMask;

      // Carve Lake Ashinoko valley basin cleanly so water never clips terrain
      const lakeDist = Math.hypot(wx + 340, wz + 290);
      if (lakeDist < 235) {
        const basinDepth = THREE.MathUtils.clamp((235 - lakeDist) / 45, 0, 1);
        h = THREE.MathUtils.lerp(h, -3.6, basinDepth);
      } else {
        h = Math.max(h, -2.5);
      }

      // Strictly clamp terrain below track corridor samples to guarantee zero clipping
      const clampRadius = guardrailHalfWidth + 18;
      const clampRadiusSq = clampRadius * clampRadius;
      if (nearestDist < clampRadius + 24) {
        for (let j = 0; j < SAMPLE_COUNT; j += 4) {
          const sp = samples[j].point;
          const dx = wx - sp.x;
          if (dx > clampRadius || dx < -clampRadius) continue;
          const dz = wz - sp.z;
          if (dz > clampRadius || dz < -clampRadius) continue;
          const d2 = dx * dx + dz * dz;
          if (d2 < clampRadiusSq) {
            const d = Math.sqrt(d2);
            const ceilY =
              d <= guardrailHalfWidth + 3.5
                ? sp.y - 0.65
                : sp.y - 0.65 - (d - (guardrailHalfWidth + 3.5)) * 0.14;
            if (h > ceilY) h = ceilY;
          }
        }
      }

      tPos.setY(vi, h);
    }
    tPos.needsUpdate = true;
    terrainGeo.computeVertexNormals();

    const mountainTerrain = new THREE.Mesh(terrainGeo, groundMat);
    mountainTerrain.receiveShadow = true;
    group.add(mountainTerrain);
  }

  if (mapId === 'city') {
    const distantBuildingGeo = track(new THREE.BoxGeometry(1, 1, 1));
    const distantBuildingMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.cityFacadeMap,
        emissive: 0xffffff,
        emissiveMap: textures.cityFacadeMap,
        emissiveIntensity: 0.45,
        roughness: 0.4,
        metalness: 0.45,
      }),
    );
    const distantCount = 44;
    const distantTowers = new THREE.InstancedMesh(
      distantBuildingGeo,
      distantBuildingMat,
      distantCount,
    );
    const dtColor = new THREE.Color();
    for (let i = 0; i < distantCount; i++) {
      const angle = (i / distantCount) * Math.PI * 2;
      const dist = 420 + (i % 4) * 55;
      const w = 28 + (i % 3) * 14;
      const h = 75 + (i % 5) * 32;
      dummy.position.set(Math.cos(angle) * dist + 110, h * 0.5 - 1, Math.sin(angle) * dist);
      dummy.rotation.set(0, angle, 0);
      dummy.scale.set(w, h, w);
      dummy.updateMatrix();
      distantTowers.setMatrixAt(i, dummy.matrix);
      dtColor.setHSL(0.61 + (i % 3) * 0.03, 0.25, 0.45 + (i % 4) * 0.08);
      distantTowers.setColorAt(i, dtColor);
    }
    distantTowers.instanceMatrix.needsUpdate = true;
    if (distantTowers.instanceColor) distantTowers.instanceColor.needsUpdate = true;
    distantTowers.computeBoundingSphere();
    group.add(distantTowers);
  } else {
    const hillGeo = track(new THREE.ConeGeometry(95, 78, 7));
    const hillMat = track(
      new THREE.MeshStandardMaterial({ color: 0x132227, roughness: 0.94, metalness: 0.02 }),
    );
    // Compute track XZ center and radius so distant mountain cones NEVER overlap any section of road
    let tMinX = Infinity;
    let tMaxX = -Infinity;
    let tMinZ = Infinity;
    let tMaxZ = -Infinity;
    for (let i = 0; i < SAMPLE_COUNT; i++) {
      const p = samples[i].point;
      if (p.x < tMinX) tMinX = p.x;
      if (p.x > tMaxX) tMaxX = p.x;
      if (p.z < tMinZ) tMinZ = p.z;
      if (p.z > tMaxZ) tMaxZ = p.z;
    }
    if (forkRightSamples) {
      for (let i = 0; i < forkRightSamples.length; i++) {
        const p = forkRightSamples[i].point;
        if (p.x < tMinX) tMinX = p.x;
        if (p.x > tMaxX) tMaxX = p.x;
        if (p.z < tMinZ) tMinZ = p.z;
        if (p.z > tMaxZ) tMaxZ = p.z;
      }
    }
    const tCenterX = (tMinX + tMaxX) * 0.5;
    const tCenterZ = (tMinZ + tMaxZ) * 0.5;
    let trackOuterRadius = 0;
    for (let i = 0; i < SAMPLE_COUNT; i++) {
      const p = samples[i].point;
      const r = Math.hypot(p.x - tCenterX, p.z - tCenterZ);
      if (r > trackOuterRadius) trackOuterRadius = r;
    }
    if (forkRightSamples) {
      for (let i = 0; i < forkRightSamples.length; i++) {
        const p = forkRightSamples[i].point;
        const r = Math.hypot(p.x - tCenterX, p.z - tCenterZ);
        if (r > trackOuterRadius) trackOuterRadius = r;
      }
    }

    const hillCount = 32;
    const hills = new THREE.InstancedMesh(hillGeo, hillMat, hillCount);
    for (let i = 0; i < hillCount; i++) {
      const angle = (i / hillCount) * Math.PI * 2;
      const sc = 0.9 + (i % 4) * 0.25;
      const hillBaseRadius = 95 * sc * 1.35;
      const minClearance = hillBaseRadius + guardrailHalfWidth + 55;
      let dist = Math.max(540, trackOuterRadius + hillBaseRadius + 65) + (i % 3) * 110;
      let hx = tCenterX + Math.cos(angle) * dist;
      let hz = tCenterZ + Math.sin(angle) * dist;
      for (let push = 0; push < 6 && !isClearOfTrack(hx, hz, minClearance); push++) {
        dist += 70;
        hx = tCenterX + Math.cos(angle) * dist;
        hz = tCenterZ + Math.sin(angle) * dist;
      }
      const baseY = mapId === 'mountain' && Math.sin(angle) > 0 ? 48 : 26;
      dummy.position.set(hx, baseY, hz);
      dummy.rotation.set(0, angle * 1.7, 0);
      dummy.scale.set(sc * 1.35, sc * (mapId === 'mountain' ? 1.45 : 1), sc * 1.35);
      dummy.updateMatrix();
      hills.setMatrixAt(i, dummy.matrix);
    }
    hills.instanceMatrix.needsUpdate = true;
    hills.computeBoundingSphere();
    group.add(hills);
  }

  // Mt. Fuji Landmark on northern horizon
  const fujiGroup = new THREE.Group();
  fujiGroup.position.set(
    mapId === 'city' ? -240 : 110,
    mapId === 'mountain' ? 18 : -2,
    mapId === 'city' ? -800 : -740,
  );
  group.add(fujiGroup);

  const fujiBase = new THREE.Mesh(
    track(new THREE.CylinderGeometry(36, 220, 145, 32)),
    track(new THREE.MeshStandardMaterial({ color: 0x1d2b46, roughness: 0.9, metalness: 0.04 })),
  );
  fujiBase.position.y = 72;
  fujiGroup.add(fujiBase);

  const fujiSnowMaterial = track(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0x334155,
      emissiveIntensity: 0.22,
      roughness: 0.55,
      metalness: 0.05,
    }),
  );
  const fujiCap = new THREE.Mesh(
    track(new THREE.CylinderGeometry(36, 92, 46, 32)),
    fujiSnowMaterial,
  );
  fujiCap.position.y = 122;
  fujiGroup.add(fujiCap);

  // 9. Scenery & Foliage: Urban Skyscrapers + Neon Signs on City map, Sakura & Cedars on Touge/Circuit maps
  let seed =
    mapId === 'circuit'
      ? 42
      : mapId === 'city'
        ? 777
        : mapId === 'f1'
          ? 505
          : mapId === 'practice'
            ? 888
            : mapId === 'highway'
              ? 909
              : 137;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  interface BuildingSlot {
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
    yaw: number;
    neonSideX: number;
    neonSideZ: number;
  }
  const cityBuildings: BuildingSlot[] = [];
  if (mapId === 'city' || mapId === 'highway') {
    let bAttempts = 0;
    const maxBuildings = mapId === 'highway' ? 75 : 130;
    while (cityBuildings.length < maxBuildings && bAttempts < 2800) {
      bAttempts++;
      const s = samples[Math.floor(rand() * SAMPLE_COUNT)];
      const side = rand() < 0.5 ? 1 : -1;
      const w = 13 + rand() * 14;
      const d = 13 + rand() * 14;
      const halfDiag = Math.hypot(w, d) * 0.5;
      const lateralDist = guardrailHalfWidth + 6.5 + halfDiag + rand() * 44;
      const x = s.point.x + s.right.x * side * lateralDist;
      const z = s.point.z + s.right.z * side * lateralDist;

      if (!isClearOfTrack(x, z, guardrailHalfWidth + 5.2 + halfDiag)) continue;

      let overlapsOther = false;
      for (let k = 0; k < cityBuildings.length; k++) {
        const b = cityBuildings[k];
        const minSep = halfDiag + Math.hypot(b.w, b.d) * 0.5 + 2.5;
        const dx = x - b.x;
        const dz = z - b.z;
        if (dx * dx + dz * dz < minSep * minSep) {
          overlapsOther = true;
          break;
        }
      }
      if (overlapsOther) continue;

      const isHighRise = rand() < 0.42;
      const h = isHighRise ? 38 + rand() * 52 : 14 + rand() * 24;
      const yaw = Math.atan2(s.flatTangent.x, s.flatTangent.z);
      const neonSideX = x - s.right.x * side * (w * 0.5 + 0.65);
      const neonSideZ = z - s.right.z * side * (w * 0.5 + 0.65);
      cityBuildings.push({ x, z, w, d, h, yaw, neonSideX, neonSideZ });
    }

    if (cityBuildings.length > 0) {
      const bGeo = track(new THREE.BoxGeometry(1, 1, 1));
      const bMat = track(
        new THREE.MeshStandardMaterial({
          map: textures.cityFacadeMap,
          emissive: 0xffffff,
          emissiveMap: textures.cityFacadeMap,
          emissiveIntensity: 0.65,
          roughness: 0.35,
          metalness: 0.45,
        }),
      );
      const bMesh = new THREE.InstancedMesh(bGeo, bMat, cityBuildings.length);
      const bColor = new THREE.Color();

      const roofBandGeo = track(new THREE.BoxGeometry(1.02, 0.7, 1.02));
      const roofBandMat = track(new THREE.MeshBasicMaterial({ color: 0xffffff }));
      const roofBands = new THREE.InstancedMesh(roofBandGeo, roofBandMat, cityBuildings.length);
      const bandColor = new THREE.Color();

      const neonSignGeo = track(new THREE.BoxGeometry(0.45, 7.2, 1.8));
      const neonSignMat = track(new THREE.MeshBasicMaterial({ color: 0xffffff }));
      const neonCount = Math.min(72, cityBuildings.length);
      const neonSigns = new THREE.InstancedMesh(neonSignGeo, neonSignMat, neonCount);
      const neonPalette = [0x22d3ee, 0xf472b6, 0xfacc15, 0x38bdf8, 0xfb7185, 0x34d399];

      cityBuildings.forEach((b, idx) => {
        dummy.position.set(b.x, b.h * 0.5 - 0.14, b.z);
        dummy.rotation.set(0, b.yaw, 0);
        dummy.scale.set(b.w, b.h, b.d);
        dummy.updateMatrix();
        bMesh.setMatrixAt(idx, dummy.matrix);
        bColor.setHSL(0.58 + rand() * 0.08, 0.24, 0.52 + rand() * 0.25);
        bMesh.setColorAt(idx, bColor);

        dummy.position.set(b.x, b.h - 0.55, b.z);
        dummy.scale.set(b.w, 1, b.d);
        dummy.updateMatrix();
        roofBands.setMatrixAt(idx, dummy.matrix);
        bandColor.setHex(neonPalette[idx % neonPalette.length]);
        roofBands.setColorAt(idx, bandColor);

        if (idx < neonCount) {
          dummy.position.set(b.neonSideX, Math.min(b.h * 0.55, 6.2 + rand() * 5.0), b.neonSideZ);
          dummy.rotation.set(0, b.yaw, 0);
          dummy.scale.set(1, 0.8 + rand() * 0.7, 1);
          dummy.updateMatrix();
          neonSigns.setMatrixAt(idx, dummy.matrix);
          bandColor.setHex(neonPalette[(idx * 3 + 1) % neonPalette.length]);
          neonSigns.setColorAt(idx, bandColor);
        }
      });

      bMesh.instanceMatrix.needsUpdate = true;
      if (bMesh.instanceColor) bMesh.instanceColor.needsUpdate = true;
      bMesh.computeBoundingSphere();
      roofBands.instanceMatrix.needsUpdate = true;
      if (roofBands.instanceColor) roofBands.instanceColor.needsUpdate = true;
      roofBands.computeBoundingSphere();
      neonSigns.instanceMatrix.needsUpdate = true;
      if (neonSigns.instanceColor) neonSigns.instanceColor.needsUpdate = true;
      neonSigns.computeBoundingSphere();
      group.add(bMesh, roofBands, neonSigns);
    }
  }

  const treePositions: Array<{ x: number; y: number; z: number; scale: number; isSakura: boolean }> = [];
  const targetTrees =
    mapId === 'city'
      ? 42
      : mapId === 'f1'
        ? 90
        : mapId === 'practice' || mapId === 'highway'
          ? 95
          : 180;
  let attempts = 0;
  while (treePositions.length < targetTrees && attempts < 2400) {
    attempts++;
    const sampleIdx = Math.floor(rand() * SAMPLE_COUNT);
    const s = samples[sampleIdx];
    const side = rand() < 0.5 ? 1 : -1;
    const lateralDist =
      mapId === 'city'
        ? guardrailHalfWidth + 3.0 + rand() * 2.5
        : mapId === 'f1' || mapId === 'practice' || mapId === 'highway'
          ? guardrailHalfWidth + 14.5 + rand() * 34
          : guardrailHalfWidth + 6.5 + rand() * 34;
    const x = s.point.x + s.right.x * side * lateralDist;
    const z = s.point.z + s.right.z * side * lateralDist;

    const minClear =
      mapId === 'city'
        ? guardrailHalfWidth + 2.4
        : mapId === 'f1' || mapId === 'practice' || mapId === 'highway'
          ? guardrailHalfWidth + 13.5
          : guardrailHalfWidth + 5.8;
    if (isClearOfTrack(x, z, minClear)) {
      if (mapId === 'city' || mapId === 'highway') {
        let hitsBuilding = false;
        for (let k = 0; k < cityBuildings.length; k++) {
          const b = cityBuildings[k];
          const minSep = Math.hypot(b.w, b.d) * 0.5 + 2.2;
          const dx = x - b.x;
          const dz = z - b.z;
          if (dx * dx + dz * dz < minSep * minSep) {
            hitsBuilding = true;
            break;
          }
        }
        if (hitsBuilding) continue;
      }
      const slopeDrop =
        mapId === 'mountain'
          ? Math.max(0, lateralDist - (guardrailHalfWidth + 0.35)) * (18 / 21.65)
          : 0;
      const rawTreeY = s.point.y - slopeDrop;
      const safeTreeY =
        mapId === 'mountain'
          ? Math.max(
              -2.5,
              Math.min(
                rawTreeY,
                getLowestNearbyTrackY(x, z, guardrailHalfWidth + 18, rawTreeY) - 1.0,
              ),
            )
          : rawTreeY;
      treePositions.push({
        x,
        y: safeTreeY,
        z,
        scale: mapId === 'city' ? 0.72 + rand() * 0.22 : 0.85 + rand() * 0.35,
        isSakura: mapId === 'city' ? true : rand() < (mapId === 'mountain' ? 0.35 : 0.48),
      });
    }
  }

  const sakuraTrees = treePositions.filter((t) => t.isSakura);
  const cedarTrees = treePositions.filter((t) => !t.isSakura);

  const trunkGeo = track(new THREE.CylinderGeometry(0.28, 0.45, 3.6, 8));
  const trunkMat = track(
    new THREE.MeshStandardMaterial({ color: 0x3b2820, roughness: 0.92, metalness: 0.02 }),
  );

  const sakuraCrownGeo = track(new THREE.IcosahedronGeometry(2.6, 1));
  const sakuraMat = track(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0.02 }),
  );
  const sakuraTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, Math.max(1, sakuraTrees.length));
  const sakuraCrowns = new THREE.InstancedMesh(sakuraCrownGeo, sakuraMat, Math.max(1, sakuraTrees.length));

  const sakuraColor = new THREE.Color();
  sakuraTrees.forEach((tree, idx) => {
    dummy.position.set(tree.x, tree.y + 1.8 * tree.scale, tree.z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.setScalar(tree.scale);
    dummy.updateMatrix();
    sakuraTrunks.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tree.x, tree.y + 4.4 * tree.scale, tree.z);
    dummy.scale.set(tree.scale * 1.15, tree.scale * 0.82, tree.scale * 1.15);
    dummy.updateMatrix();
    sakuraCrowns.setMatrixAt(idx, dummy.matrix);

    sakuraColor.setHSL(0.93 + (rand() - 0.5) * 0.03, 0.72 + rand() * 0.18, 0.74 + rand() * 0.14);
    sakuraCrowns.setColorAt(idx, sakuraColor);
  });
  sakuraTrunks.instanceMatrix.needsUpdate = true;
  sakuraCrowns.instanceMatrix.needsUpdate = true;
  if (sakuraCrowns.instanceColor) sakuraCrowns.instanceColor.needsUpdate = true;
  sakuraTrunks.computeBoundingSphere();
  sakuraCrowns.computeBoundingSphere();
  if (sakuraTrees.length > 0) group.add(sakuraTrunks, sakuraCrowns);

  if (cedarTrees.length > 0) {
    const cedarConeGeo = track(new THREE.ConeGeometry(2.3, 6.8, 7));
    const cedarMat = track(
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0.02 }),
    );
    const cedarTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, cedarTrees.length);
    const cedarCrowns = new THREE.InstancedMesh(cedarConeGeo, cedarMat, cedarTrees.length);
    const cedarColor = new THREE.Color();
    cedarTrees.forEach((tree, idx) => {
      dummy.position.set(tree.x, tree.y + 1.8 * tree.scale, tree.z);
      dummy.rotation.set(0, rand() * Math.PI * 2, 0);
      dummy.scale.setScalar(tree.scale);
      dummy.updateMatrix();
      cedarTrunks.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(tree.x, tree.y + 5.2 * tree.scale, tree.z);
      dummy.updateMatrix();
      cedarCrowns.setMatrixAt(idx, dummy.matrix);

      cedarColor.setHSL(0.41 + (rand() - 0.5) * 0.04, 0.44, 0.2 + rand() * 0.08);
      cedarCrowns.setColorAt(idx, cedarColor);
    });
    cedarTrunks.instanceMatrix.needsUpdate = true;
    cedarCrowns.instanceMatrix.needsUpdate = true;
    if (cedarCrowns.instanceColor) cedarCrowns.instanceColor.needsUpdate = true;
    cedarTrunks.computeBoundingSphere();
    cedarCrowns.computeBoundingSphere();
    group.add(cedarTrunks, cedarCrowns);
  }

  // 10. Drift Apex Clipping Zones along key hairpins & S-curves (sloped cleanly on asphalt)
  const clipSampleIndices =
    mapId === 'circuit'
      ? [138, 232, 315, 398, 495]
      : mapId === 'city'
        ? [136, 215, 306, 398, 492]
        : mapId === 'f1'
          ? [105, 195, 290, 395, 495]
          : mapId === 'practice'
            ? [132, 200, 295, 365, 455, 540]
            : mapId === 'highway'
              ? [135, 225, 345, 480, 565]
              : mapId === 'crossroads'
                ? [340, 420, 510]
                : [138, 235, 305, 435, 520];
  const clipGeo = track(
    new THREE.RingGeometry(
      mapId === 'practice' || mapId === 'highway' ? 3.5 : 2.6,
      mapId === 'practice' || mapId === 'highway' ? 4.4 : 3.3,
      28,
    ),
  );
  clipGeo.rotateX(-Math.PI / 2);
  const clipMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );

  const clipOffset = mapId === 'practice' || mapId === 'highway' ? roadHalfWidth * 0.48 : 3.8;
  const clipZones: ClipZone[] = clipSampleIndices.map((sIdx, idx) => {
    const s = samples[sIdx % SAMPLE_COUNT];
    const side = idx % 2 === 0 ? 1 : -1;
    const pos = new THREE.Vector3(
      s.point.x + s.right.x * side * clipOffset,
      s.point.y + 0.042,
      s.point.z + s.right.z * side * clipOffset,
    );
    const ringMesh = new THREE.Mesh(clipGeo, clipMat);
    ringMesh.position.copy(pos);
    ringMesh.rotation.order = 'YXZ';
    ringMesh.rotation.y = Math.atan2(s.flatTangent.x, s.flatTangent.z);
    ringMesh.rotation.x = s.slopePitch;
    group.add(ringMesh);
    return {
      id: idx,
      position: pos,
      radius: mapId === 'practice' ? 5.8 : 4.5,
      ringMesh,
      cooldown: 0,
    };
  });

  // 11 & 12 & 13. Landmarks: Tokyo Tower on City map, or Lake Ashinoko + Pagoda + Stone Lanterns + Cliff Rocks on Touge maps
  if (mapId === 'city') {
    const towerGroup = new THREE.Group();
    towerGroup.position.set(-145, -0.14, -35);
    group.add(towerGroup);

    const towerRedMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0x991b1b,
        emissiveIntensity: 0.4,
        roughness: 0.4,
        metalness: 0.45,
      }),
    );
    const towerWhiteMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xf1f5f9,
        emissive: 0x475569,
        emissiveIntensity: 0.3,
        roughness: 0.4,
        metalness: 0.45,
      }),
    );
    const towerBeaconMat = track(new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));

    const legGeo = track(new THREE.CylinderGeometry(1.4, 3.2, 26, 6));
    const legOffsets: Array<[number, number, number, number]> = [
      [-9, -9, -0.22, 0.22],
      [9, -9, -0.22, -0.22],
      [-9, 9, 0.22, 0.22],
      [9, 9, 0.22, -0.22],
    ];
    for (const [lx, lz, rx, rz] of legOffsets) {
      const leg = new THREE.Mesh(legGeo, towerRedMat);
      leg.position.set(lx, 12, lz);
      leg.rotation.set(rx, 0, rz);
      towerGroup.add(leg);
    }

    const midRed = new THREE.Mesh(
      track(new THREE.CylinderGeometry(4.2, 8.2, 24, 4)),
      towerRedMat,
    );
    midRed.rotation.y = Math.PI / 4;
    midRed.position.y = 33;
    towerGroup.add(midRed);

    const mainDeck = new THREE.Mesh(
      track(new THREE.BoxGeometry(12.5, 4.4, 12.5)),
      towerWhiteMat,
    );
    mainDeck.position.y = 46;
    towerGroup.add(mainDeck);

    const upperWhite = new THREE.Mesh(
      track(new THREE.CylinderGeometry(2.4, 4.2, 22, 4)),
      towerWhiteMat,
    );
    upperWhite.rotation.y = Math.PI / 4;
    upperWhite.position.y = 58;
    towerGroup.add(upperWhite);

    const topDeck = new THREE.Mesh(
      track(new THREE.BoxGeometry(6.8, 3.0, 6.8)),
      towerRedMat,
    );
    topDeck.position.y = 70;
    towerGroup.add(topDeck);

    const antenna = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.28, 1.35, 28, 8)),
      towerWhiteMat,
    );
    antenna.position.y = 85;
    towerGroup.add(antenna);

    const beacon = new THREE.Mesh(track(new THREE.SphereGeometry(1.1, 10, 10)), towerBeaconMat);
    beacon.position.y = 99.5;
    towerGroup.add(beacon);
  } else if (mapId === 'f1') {
    // 11b. Formula 1 Pit Complex, Tiered Main Grandstand, & Suzuka Illuminated Ferris Wheel
    const concreteMat = track(
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8, metalness: 0.12 }),
    );
    const roofTrimMat = track(
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45, metalness: 0.3 }),
    );
    const f1AccentRedMat = track(
      new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.4, metalness: 0.25 }),
    );
    const pitGlowMat = track(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));

    // Pit Garage Complex along left side of Main Straight (samples[12..48])
    const pitBaseSample = samples[28];
    const pitYaw = Math.atan2(pitBaseSample.flatTangent.x, pitBaseSample.flatTangent.z);
    const pitX = pitBaseSample.point.x - pitBaseSample.right.x * (guardrailHalfWidth + 11.5);
    const pitZ = pitBaseSample.point.z - pitBaseSample.right.z * (guardrailHalfWidth + 11.5);
    if (isClearOfTrack(pitX, pitZ, guardrailHalfWidth + 7.5)) {
      const pitGroup = new THREE.Group();
      pitGroup.position.set(pitX, 0, pitZ);
      pitGroup.rotation.y = pitYaw;
      group.add(pitGroup);

      const pitBlock = new THREE.Mesh(track(new THREE.BoxGeometry(9.5, 6.2, 68)), concreteMat);
      pitBlock.position.set(0, 3.0, 0);
      pitGroup.add(pitBlock);

      const pitRoof = new THREE.Mesh(track(new THREE.BoxGeometry(11.4, 0.85, 70)), roofTrimMat);
      pitRoof.position.set(-0.6, 6.45, 0);
      pitGroup.add(pitRoof);

      const pitStripe = new THREE.Mesh(track(new THREE.BoxGeometry(0.3, 0.6, 70)), f1AccentRedMat);
      pitStripe.position.set(5.15, 6.45, 0);
      pitGroup.add(pitStripe);

      // Illuminated Pit Garage Bay Doors facing the track
      const bayGeo = track(new THREE.BoxGeometry(0.22, 3.1, 6.2));
      for (let b = -3; b <= 3; b++) {
        const bay = new THREE.Mesh(bayGeo, pitGlowMat);
        bay.position.set(4.8, 1.8, b * 8.8);
        pitGroup.add(bay);
      }

      // Race Control Tower at Pit Exit end
      const controlTower = new THREE.Mesh(track(new THREE.BoxGeometry(8.5, 16, 10)), concreteMat);
      controlTower.position.set(-1.5, 8.0, 34);
      pitGroup.add(controlTower);

      const controlDeck = new THREE.Mesh(track(new THREE.BoxGeometry(10.5, 2.8, 11.5)), pitGlowMat);
      controlDeck.position.set(-1.5, 13.8, 34);
      pitGroup.add(controlDeck);
    }

    // Tiered Main Grandstand along right side of Main Straight
    const gsX = pitBaseSample.point.x + pitBaseSample.right.x * (guardrailHalfWidth + 13.5);
    const gsZ = pitBaseSample.point.z + pitBaseSample.right.z * (guardrailHalfWidth + 13.5);
    if (isClearOfTrack(gsX, gsZ, guardrailHalfWidth + 8.5)) {
      const gsGroup = new THREE.Group();
      gsGroup.position.set(gsX, 0, gsZ);
      gsGroup.rotation.y = pitYaw;
      group.add(gsGroup);

      const seatColors = [0x334155, 0x475569, 0xdc2626, 0x0284c7];
      for (let tier = 0; tier < 4; tier++) {
        const tierMat = track(
          new THREE.MeshStandardMaterial({
            color: seatColors[tier],
            roughness: 0.72,
            metalness: 0.12,
          }),
        );
        const step = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 1.5 + tier * 1.4, 72)), tierMat);
        step.position.set(tier * 2.8, (1.5 + tier * 1.4) * 0.5, 0);
        gsGroup.add(step);
      }

      const canopy = new THREE.Mesh(track(new THREE.BoxGeometry(13.5, 0.7, 74)), roofTrimMat);
      canopy.position.set(4.2, 11.2, 0);
      canopy.rotation.z = -0.16;
      gsGroup.add(canopy);
    }

    // Iconic Suzuka Illuminated Ferris Wheel on the West Horizon (strictly clear of track)
    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(-135, 0, -45);
    wheelGroup.rotation.y = 0.45;
    group.add(wheelGroup);

    const wheelRadius = 38;
    const wheelHubY = 44;
    const rimMat = track(new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
    const rimNeonMat = track(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    const spokeMat = track(
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.45, metalness: 0.65 }),
    );

    const outerRim = new THREE.Mesh(track(new THREE.TorusGeometry(wheelRadius, 0.85, 8, 40)), rimNeonMat);
    outerRim.position.y = wheelHubY;
    wheelGroup.add(outerRim);

    const innerRim = new THREE.Mesh(track(new THREE.TorusGeometry(wheelRadius * 0.72, 0.55, 8, 32)), rimMat);
    innerRim.position.y = wheelHubY;
    wheelGroup.add(innerRim);

    const legGeo = track(new THREE.CylinderGeometry(0.9, 1.5, 48, 8));
    for (const lx of [-15, 15]) {
      const leg = new THREE.Mesh(legGeo, spokeMat);
      leg.position.set(lx, 22, 0);
      leg.rotation.z = lx < 0 ? -0.32 : 0.32;
      wheelGroup.add(leg);
    }

    const spokeGeo = track(new THREE.CylinderGeometry(0.28, 0.28, wheelRadius * 2, 6));
    for (let sIdx = 0; sIdx < 8; sIdx++) {
      const spoke = new THREE.Mesh(spokeGeo, spokeMat);
      spoke.position.y = wheelHubY;
      spoke.rotation.z = (sIdx / 8) * Math.PI;
      wheelGroup.add(spoke);
    }

    const cabinGeo = track(new THREE.BoxGeometry(2.6, 3.0, 2.2));
    const cabinColors = [0xf43f5e, 0x38bdf8, 0xfbbf24, 0x34d399];
    for (let cIdx = 0; cIdx < 16; cIdx++) {
      const ang = (cIdx / 16) * Math.PI * 2;
      const cabMat = track(
        new THREE.MeshBasicMaterial({ color: cabinColors[cIdx % cabinColors.length] }),
      );
      const cabin = new THREE.Mesh(cabinGeo, cabMat);
      cabin.position.set(
        Math.cos(ang) * wheelRadius,
        wheelHubY + Math.sin(ang) * wheelRadius,
        0,
      );
      wheelGroup.add(cabin);
    }
  } else if (mapId === 'practice') {
    // 11c. Proving Ground Academy Control Tower, Paddock Garage & Infield Drift Skidpad
    const pgDarkMat = track(
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72, metalness: 0.2 }),
    );
    const pgTrimMat = track(
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45, metalness: 0.3 }),
    );
    const pgAmberMat = track(new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
    const pgCyanMat = track(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));

    // Training Paddock & Observation Tower outside Main Straight (samples[32])
    const padSample = samples[32];
    const padYaw = Math.atan2(padSample.flatTangent.x, padSample.flatTangent.z);
    const padX = padSample.point.x - padSample.right.x * (guardrailHalfWidth + 14);
    const padZ = padSample.point.z - padSample.right.z * (guardrailHalfWidth + 14);
    if (isClearOfTrack(padX, padZ, guardrailHalfWidth + 8)) {
      const paddock = new THREE.Group();
      paddock.position.set(padX, 0, padZ);
      paddock.rotation.y = padYaw;
      group.add(paddock);

      const garage = new THREE.Mesh(track(new THREE.BoxGeometry(10, 5.5, 58)), pgDarkMat);
      garage.position.set(0, 2.75, 0);
      paddock.add(garage);

      const roof = new THREE.Mesh(track(new THREE.BoxGeometry(12, 0.8, 60)), pgTrimMat);
      roof.position.set(-0.5, 5.8, 0);
      paddock.add(roof);

      const stripe = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.45, 60)), pgAmberMat);
      stripe.position.set(5.4, 5.8, 0);
      paddock.add(stripe);

      const bayGeo = track(new THREE.BoxGeometry(0.24, 3.0, 6.0));
      for (let b = -2; b <= 2; b++) {
        const bay = new THREE.Mesh(bayGeo, pgCyanMat);
        bay.position.set(5.05, 1.7, b * 10.5);
        paddock.add(bay);
      }

      const tower = new THREE.Mesh(track(new THREE.BoxGeometry(8, 15, 9)), pgDarkMat);
      tower.position.set(-1.5, 7.5, 29);
      paddock.add(tower);

      const towerWin = new THREE.Mesh(track(new THREE.BoxGeometry(9.6, 2.6, 10.2)), pgAmberMat);
      towerWin.position.set(-1.5, 12.8, 29);
      paddock.add(towerWin);
    }

    // Scenic Infield Drift Skidpad Circle & Training Cones centered safely inside the wide loop at (35, 0, 15)
    if (isClearOfTrack(35, 15, guardrailHalfWidth + 34)) {
      const skidPadGroup = new THREE.Group();
      skidPadGroup.position.set(35, -0.06, 15);
      group.add(skidPadGroup);

      const padMat = track(
        new THREE.MeshStandardMaterial({ color: 0x1f2733, roughness: 0.86, metalness: 0.08 }),
      );
      const padDisc = new THREE.Mesh(track(new THREE.CircleGeometry(32, 48)), padMat);
      padDisc.rotation.x = -Math.PI / 2;
      skidPadGroup.add(padDisc);

      const outerRing = new THREE.Mesh(
        track(new THREE.RingGeometry(28.5, 29.3, 48)),
        track(new THREE.MeshBasicMaterial({ color: 0xf8fafc, side: THREE.DoubleSide })),
      );
      outerRing.rotation.x = -Math.PI / 2;
      outerRing.position.y = 0.02;
      skidPadGroup.add(outerRing);

      const innerRing = new THREE.Mesh(
        track(new THREE.RingGeometry(12.2, 13.0, 36)),
        track(new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide })),
      );
      innerRing.rotation.x = -Math.PI / 2;
      innerRing.position.y = 0.02;
      skidPadGroup.add(innerRing);

      const coneGeo = track(new THREE.ConeGeometry(0.45, 1.05, 10));
      const coneMat = track(
        new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45, metalness: 0.05 }),
      );
      const coneCount = 24;
      const cones = new THREE.InstancedMesh(coneGeo, coneMat, coneCount);
      for (let c = 0; c < coneCount; c++) {
        const ang = (c / coneCount) * Math.PI * 2;
        const rad = c % 2 === 0 ? 30.2 : 11.4;
        dummy.position.set(Math.cos(ang) * rad, 0.52, Math.sin(ang) * rad);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        cones.setMatrixAt(c, dummy.matrix);
      }
      cones.instanceMatrix.needsUpdate = true;
      cones.computeBoundingSphere();
      skidPadGroup.add(cones);
    }
  } else {
    const lakeGeo = track(new THREE.CircleGeometry(210, 48));
    lakeGeo.rotateX(-Math.PI / 2);
    const lakeMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x0d2847,
        roughness: 0.16,
        metalness: 0.72,
        envMapIntensity: 1.4,
      }),
    );
    const lakeMesh = new THREE.Mesh(lakeGeo, lakeMat);
    lakeMesh.position.set(mapId === 'circuit' ? -250 : -340, -1.6, -290);
    group.add(lakeMesh);

    const pagodaGroup = new THREE.Group();
    if (mapId === 'circuit') {
      pagodaGroup.position.set(-54, 0, -58);
    } else if (mapId === 'crossroads') {
      // Iconic Pagoda planted solidly in ground on central island between the diverging 2-way roads
      pagodaGroup.position.set(0, 0.6, 240);
    } else {
      // Perched on summit overlook beside Finish Torii
      const sFin = samples[finishIndex];
      pagodaGroup.position.set(
        sFin.point.x - sFin.right.x * 22,
        sFin.point.y - 1.2,
        sFin.point.z - sFin.right.z * 22,
      );
    }
    group.add(pagodaGroup);

    const pagodaStoneMat = track(
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.88, metalness: 0.04 }),
    );
    const pagodaPlinth = new THREE.Mesh(
      track(new THREE.BoxGeometry(12, 3.2, 12)),
      pagodaStoneMat,
    );
    pagodaPlinth.position.y = 0.6;
    pagodaGroup.add(pagodaPlinth);

    const pagodaRoofMat = track(
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65, metalness: 0.15 }),
    );
    const pagodaBodyMat = track(
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55, metalness: 0.1 }),
    );
    const pagodaGoldMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xd97706,
        emissiveIntensity: 0.55,
        roughness: 0.28,
        metalness: 0.85,
      }),
    );

    for (let tier = 0; tier < 5; tier++) {
      const scale = 1 - tier * 0.13;
      const baseY = 2.2 + tier * 3.1;
      const core = new THREE.Mesh(
        track(new THREE.BoxGeometry(6.2 * scale, 2.2, 6.2 * scale)),
        pagodaBodyMat,
      );
      core.position.y = baseY + 1.1;
      pagodaGroup.add(core);

      const roof = new THREE.Mesh(
        track(new THREE.ConeGeometry(6.4 * scale, 1.35, 4)),
        pagodaRoofMat,
      );
      roof.rotation.y = Math.PI / 4;
      roof.position.y = baseY + 2.65;
      pagodaGroup.add(roof);
    }

    const spire = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.12, 0.24, 4.8, 10)),
      pagodaGoldMat,
    );
    spire.position.y = 2.2 + 5 * 3.1 + 2.2;
    pagodaGroup.add(spire);

    // 12. Traditional Stone Lanterns (Tōrō) verified clear of road at Torii elevation
    const rawLanternCoords: Array<[number, number, number]> = [
      [
        toriiSample.point.x + toriiSample.right.x * 13.5 - toriiSample.flatTangent.x * 6,
        toriiSample.point.y,
        toriiSample.point.z + toriiSample.right.z * 13.5 - toriiSample.flatTangent.z * 6,
      ],
      [
        toriiSample.point.x - toriiSample.right.x * 13.5 - toriiSample.flatTangent.x * 6,
        toriiSample.point.y,
        toriiSample.point.z - toriiSample.right.z * 13.5 - toriiSample.flatTangent.z * 6,
      ],
      [
        toriiSample.point.x + toriiSample.right.x * 13.5 + toriiSample.flatTangent.x * 6,
        toriiSample.point.y,
        toriiSample.point.z + toriiSample.right.z * 13.5 + toriiSample.flatTangent.z * 6,
      ],
      [
        toriiSample.point.x - toriiSample.right.x * 13.5 + toriiSample.flatTangent.x * 6,
        toriiSample.point.y,
        toriiSample.point.z - toriiSample.right.z * 13.5 + toriiSample.flatTangent.z * 6,
      ],
    ];
    const lanternCoords = rawLanternCoords.filter(([lx, , lz]) =>
      isClearOfTrack(lx, lz, guardrailHalfWidth + 1.2),
    );
    const lanternBaseGeo = track(new THREE.CylinderGeometry(0.45, 0.55, 2.0, 6));
    const lanternGlowGeo = track(new THREE.BoxGeometry(0.62, 0.55, 0.62));
    const lanternCapGeo = track(new THREE.ConeGeometry(0.85, 0.55, 6));
    const lanternGlowMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 2.2,
        roughness: 0.2,
      }),
    );
    for (const [lx, ly, lz] of lanternCoords) {
      const base = new THREE.Mesh(lanternBaseGeo, pagodaStoneMat);
      base.position.set(lx, ly + 0.6, lz);
      const glow = new THREE.Mesh(lanternGlowGeo, lanternGlowMat);
      glow.position.set(lx, ly + 1.85, lz);
      const cap = new THREE.Mesh(lanternCapGeo, pagodaStoneMat);
      cap.position.set(lx, ly + 2.4, lz);
      group.add(base, glow, cap);
    }

    // 13. Layered Mountain Cliff Outcrops verified strictly clear of ALL track curves (including rock radius)
    const validRocks: Array<{ x: number; y: number; z: number; sc: number; ry: number; rx: number; rz: number }> = [];
    for (let i = 0; i < 64; i++) {
      const s = samples[Math.floor((i / 64) * SAMPLE_COUNT)];
      const side = i % 2 === 0 ? 1 : -1;
      const sc = 0.65 + rand() * 0.65;
      const rockRadius = 6.5 * sc * 1.4;
      const dist = guardrailHalfWidth + rockRadius + 4.5 + (i % 3) * 8;
      const rx = s.point.x + s.right.x * side * dist;
      const rz = s.point.z + s.right.z * side * dist;
      if (isClearOfTrack(rx, rz, guardrailHalfWidth + rockRadius + 3.2)) {
        const slopeDrop =
          mapId === 'mountain'
            ? Math.max(0, dist - (guardrailHalfWidth + 0.35)) * (18 / 21.65)
            : 0;
        const rawRockY = s.point.y - slopeDrop + 1.2 + (i % 3) * 1.1;
        const safeRockY =
          mapId === 'mountain'
            ? Math.max(
                -2.2,
                Math.min(
                  rawRockY,
                  getLowestNearbyTrackY(
                    rx,
                    rz,
                    guardrailHalfWidth + rockRadius + 6,
                    rawRockY,
                  ) - 0.8,
                ),
              )
            : rawRockY;
        validRocks.push({
          x: rx,
          y: safeRockY,
          z: rz,
          sc,
          ry: rand() * Math.PI * 2,
          rx: rand() * 0.5,
          rz: rand() * 0.5,
        });
      }
    }
    const rockGeo = track(new THREE.DodecahedronGeometry(6.5, 0));
    const rockMat = track(
      new THREE.MeshStandardMaterial({ color: 0x263142, roughness: 0.92, metalness: 0.04 }),
    );
    const rockMesh = new THREE.InstancedMesh(rockGeo, rockMat, Math.max(1, validRocks.length));
    validRocks.forEach((rk, idx) => {
      dummy.position.set(rk.x, rk.y, rk.z);
      dummy.rotation.set(rk.rx, rk.ry, rk.rz);
      dummy.scale.set(rk.sc * 1.4, rk.sc * 0.95, rk.sc * 1.2);
      dummy.updateMatrix();
      rockMesh.setMatrixAt(idx, dummy.matrix);
    });
    rockMesh.instanceMatrix.needsUpdate = true;
    rockMesh.computeBoundingSphere();
    group.add(rockMesh);
  }

  // 14. Drifting Sakura Cherry Blossom Petals around the car (follows car Y elevation!)
  const petalCount = isSoftwareGl ? 40 : 80;
  const petalGeo = track(new THREE.PlaneGeometry(0.24, 0.16));
  const petalMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xfbcfe8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.82,
    }),
  );
  const petalMesh = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
  petalMesh.frustumCulled = false;

  const petalStates = Array.from({ length: petalCount }, () => ({
    ox: (rand() - 0.5) * 80,
    oy: 1.5 + rand() * 14,
    oz: (rand() - 0.5) * 80,
    rx: rand() * Math.PI,
    ry: rand() * Math.PI,
    speedY: 0.8 + rand() * 0.9,
    sway: rand() * Math.PI * 2,
  }));
  group.add(petalMesh);

  const petalDummy = new THREE.Object3D();
  const updateScenery = (dt: number, carPos: THREE.Vector3, animatePetals: boolean) => {
    cloudLayer1.rotation.y += dt * 0.008;
    cloudLayer2.rotation.y -= dt * 0.012;
    petalMesh.visible = animatePetals;
    if (!animatePetals) return;
    for (let i = 0; i < petalCount; i++) {
      const p = petalStates[i];
      p.oy -= p.speedY * dt;
      p.sway += dt * 1.8;
      p.rx += dt * 1.4;
      p.ry += dt * 1.1;
      if (p.oy < 0.15) {
        p.oy = 12 + (i % 5);
      }
      petalDummy.position.set(
        carPos.x + p.ox + Math.sin(p.sway) * 1.6,
        carPos.y + p.oy,
        carPos.z + p.oz + Math.cos(p.sway * 0.8) * 1.6,
      );
      petalDummy.rotation.set(p.rx, p.ry, 0);
      petalDummy.updateMatrix();
      petalMesh.setMatrixAt(i, petalDummy.matrix);
    }
    petalMesh.instanceMatrix.needsUpdate = true;
  };

  updateScenery(0.016, samples[startIndex].point, true);

  const getClosestSample = (
    pos: THREE.Vector3,
    hintIndex?: number,
    preferRightBranch = false,
  ) => {
    let bestIdx = 0;
    let bestDistSq = Infinity;

    if (!preferRightBranch && hintIndex !== undefined && hintIndex >= 0 && hintIndex < SAMPLE_COUNT) {
      for (let offset = -28; offset <= 28; offset++) {
        let idx = hintIndex + offset;
        if (isClosed) {
          idx = (idx + SAMPLE_COUNT) % SAMPLE_COUNT;
        } else {
          idx = Math.max(0, Math.min(SAMPLE_COUNT - 1, idx));
        }
        const p = samples[idx].point;
        const dx = pos.x - p.x;
        const dz = pos.z - p.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestDistSq) {
          bestDistSq = d2;
          bestIdx = idx;
        }
      }
    }

    let fineBestIdx = bestIdx;
    let fineBestDistSq = bestDistSq;

    if (bestDistSq > 32 * 32) {
      bestDistSq = Infinity;
      for (let i = 0; i < SAMPLE_COUNT; i += 4) {
        const p = samples[i].point;
        const dx = pos.x - p.x;
        const dz = pos.z - p.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestDistSq) {
          bestDistSq = d2;
          bestIdx = i;
        }
      }
      fineBestIdx = bestIdx;
      fineBestDistSq = bestDistSq;
      for (let offset = -6; offset <= 6; offset++) {
        let idx = bestIdx + offset;
        if (isClosed) {
          idx = (idx + SAMPLE_COUNT) % SAMPLE_COUNT;
        } else {
          idx = Math.max(0, Math.min(SAMPLE_COUNT - 1, idx));
        }
        const p = samples[idx].point;
        const dx = pos.x - p.x;
        const dz = pos.z - p.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < fineBestDistSq) {
          fineBestDistSq = d2;
          fineBestIdx = idx;
        }
      }
    }

    let s = samples[fineBestIdx];
    let usingRightBranch = false;
    let branchIdx = fineBestIdx;

    if (forkRightSamples && pos.z > 24) {
      const rbLen = forkRightSamples.length;
      let rBestIdx = 0;
      let rBestD2 = Infinity;

      if (preferRightBranch && hintIndex !== undefined && hintIndex >= 0 && hintIndex < rbLen) {
        for (let off = -28; off <= 28; off++) {
          const idx = Math.max(0, Math.min(rbLen - 1, hintIndex + off));
          const p = forkRightSamples[idx].point;
          const dx = pos.x - p.x;
          const dz = pos.z - p.z;
          const d2 = dx * dx + dz * dz;
          if (d2 < rBestD2) {
            rBestD2 = d2;
            rBestIdx = idx;
          }
        }
      }

      if (rBestD2 > 32 * 32) {
        rBestD2 = Infinity;
        for (let i = 0; i < rbLen; i += 4) {
          const p = forkRightSamples[i].point;
          const dx = pos.x - p.x;
          const dz = pos.z - p.z;
          const d2 = dx * dx + dz * dz;
          if (d2 < rBestD2) {
            rBestD2 = d2;
            rBestIdx = i;
          }
        }
        let rFineD2 = rBestD2;
        let rFineIdx = rBestIdx;
        for (let off = -6; off <= 6; off++) {
          const idx = Math.max(0, Math.min(rbLen - 1, rBestIdx + off));
          const p = forkRightSamples[idx].point;
          const dx = pos.x - p.x;
          const dz = pos.z - p.z;
          const d2 = dx * dx + dz * dz;
          if (d2 < rFineD2) {
            rFineD2 = d2;
            rFineIdx = idx;
          }
        }
        rBestIdx = rFineIdx;
        rBestD2 = rFineD2;
      }

      if (rBestD2 < fineBestDistSq) {
        usingRightBranch = true;
        branchIdx = rBestIdx;
        s = forkRightSamples[rBestIdx];
        fineBestDistSq = rBestD2;
        const splitBase = Math.floor(SAMPLE_COUNT * 0.43);
        const fracBranch = rBestIdx / Math.max(1, rbLen - 1);
        fineBestIdx = Math.min(
          SAMPLE_COUNT - 1,
          splitBase + Math.round(fracBranch * (SAMPLE_COUNT - 1 - splitBase)),
        );
      }
    }

    const relX = pos.x - s.point.x;
    const relZ = pos.z - s.point.z;
    const lateralOffset = relX * s.right.x + relZ * s.right.z;

    // Lateral guardrail limits: widen inner side inside the open Y-fork mouth (z = 44..forkRailApexZ) so no invisible wall blocks lane switching
    let maxLeftOffset = guardrailHalfWidth;
    let maxRightOffset = guardrailHalfWidth;
    if (mapId === 'crossroads' && s.point.z >= 44 && s.point.z < forkRailApexZ) {
      if (usingRightBranch) {
        maxLeftOffset = guardrailHalfWidth * 2.5;
      } else {
        maxRightOffset = guardrailHalfWidth * 2.5;
      }
    }

    // Smooth continuous surface height & slope interpolation along road tangent
    const along = relX * s.flatTangent.x + relZ * s.flatTangent.z;
    const neighborOffset = along >= 0 ? 1 : -1;
    let n: TrackSample;
    if (usingRightBranch && forkRightSamples) {
      const rNeighborIdx = Math.max(
        0,
        Math.min(forkRightSamples.length - 1, branchIdx + neighborOffset),
      );
      n = forkRightSamples[rNeighborIdx];
    } else {
      let neighborIdx = fineBestIdx + neighborOffset;
      if (isClosed) {
        neighborIdx = (neighborIdx + SAMPLE_COUNT) % SAMPLE_COUNT;
      } else {
        neighborIdx = Math.max(0, Math.min(SAMPLE_COUNT - 1, neighborIdx));
      }
      n = samples[neighborIdx];
    }
    const segLen =
      Math.hypot(n.point.x - s.point.x, n.point.z - s.point.z) || 1;
    const frac = Math.min(1, Math.max(0, Math.abs(along) / segLen));

    const surfaceY = s.point.y + (n.point.y - s.point.y) * frac;
    const slopeGradX = s.slopeGradX + (n.slopeGradX - s.slopeGradX) * frac;
    const slopeGradZ = s.slopeGradZ + (n.slopeGradZ - s.slopeGradZ) * frac;

    return {
      sample: s,
      index: fineBestIdx,
      branchIndex: branchIdx,
      onRightBranch: usingRightBranch,
      maxLeftOffset,
      maxRightOffset,
      lateralOffset,
      surfaceY,
      slopeGradX,
      slopeGradZ,
      distSq: fineBestDistSq,
    };
  };

  // Precompute normalized 0..100 square minimap outline & world-to-minimap projection
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < SAMPLE_COUNT; i++) {
    const p = samples[i].point;
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.z < minZ) minZ = p.z;
    if (p.z > maxZ) maxZ = p.z;
  }
  if (forkRightSamples) {
    for (let i = 0; i < forkRightSamples.length; i++) {
      const p = forkRightSamples[i].point;
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.z < minZ) minZ = p.z;
      if (p.z > maxZ) maxZ = p.z;
    }
  }
  const centerX = (minX + maxX) * 0.5;
  const centerZ = (minZ + maxZ) * 0.5;
  const span = Math.max(40, maxX - minX, maxZ - minZ);
  const projectToMinimap = (x: number, z: number): RaceMinimapPoint => ({
    x: 50 + ((x - centerX) / span) * 82,
    y: 50 + ((z - centerZ) / span) * 82,
  });

  const minimapPoints: RaceMinimapPoint[] = [];
  const minimapStep = 6;
  for (let i = 0; i < SAMPLE_COUNT; i += minimapStep) {
    const p = samples[i].point;
    minimapPoints.push(projectToMinimap(p.x, p.z));
  }
  const extraMinimapPoints: RaceMinimapPoint[] | undefined = forkRightSamples
    ? (() => {
        const pts: RaceMinimapPoint[] = [];
        for (let i = 0; i < forkRightSamples.length; i += 6) {
          pts.push(projectToMinimap(forkRightSamples[i].point.x, forkRightSamples[i].point.z));
        }
        const last = forkRightSamples[forkRightSamples.length - 1].point;
        pts.push(projectToMinimap(last.x, last.z));
        return pts;
      })()
    : undefined;
  const minimapStartPos = projectToMinimap(
    samples[startIndex].point.x,
    samples[startIndex].point.z,
  );
  const minimapFinishPos = projectToMinimap(
    samples[finishIndex].point.x,
    samples[finishIndex].point.z,
  );

  return {
    mapId,
    isClosed,
    roadHalfWidth,
    guardrailHalfWidth,
    startIndex,
    finishIndex,
    group,
    curve,
    samples,
    forkRightSamples,
    crossroadsForkApexZ: mapId === 'crossroads' ? forkRailApexZ : undefined,
    totalLength,
    clipZones,
    lampMaterial,
    roadMaterial: roadMat,
    groundMaterial: groundMat,
    fujiSnowMaterial,
    setSkyMode,
    getClosestSample,
    minimapPoints,
    extraMinimapPoints,
    minimapStartPos,
    minimapFinishPos,
    projectToMinimap,
    updateScenery,
    dispose: () => {
      for (const d of disposables) {
        d.dispose();
      }
    },
  };
}
