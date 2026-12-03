import * as THREE from 'three';
import { PLAYER_SKINS, PlayerSkinSpec } from '../types/game';

export interface PlayerSkinTextureSet {
  torsoMap: THREE.CanvasTexture;
  sleeveMap: THREE.CanvasTexture;
  pantsMap: THREE.CanvasTexture;
  dispose: () => void;
}

export function createPlayerSkinTextures(
  skin: PlayerSkinSpec,
  maxAnisotropy: number,
): PlayerSkinTextureSet {
  // 1. Torso Texture (centered at u=0.5 / x=256 for CylinderGeometry rotated PI)
  const shirtCanvas = document.createElement('canvas');
  shirtCanvas.width = 512;
  shirtCanvas.height = 512;
  const shctx = shirtCanvas.getContext('2d')!;

  shctx.fillStyle = skin.hoodieMainCss;
  shctx.fillRect(0, 0, 512, 512);

  // Subtle cel-shaded side & underarm shadows
  shctx.fillStyle = skin.hoodieShadowCss;
  shctx.fillRect(0, 0, 128, 512);
  shctx.fillRect(384, 0, 128, 512);
  shctx.fillRect(0, 450, 512, 62);

  if (skin.style === 'tee') {
    // Classic crew-neck t-shirt with dark collar trim & crisp manga folds
    shctx.fillStyle = skin.hoodieShadowCss;
    shctx.fillRect(0, 0, 512, 26);
    shctx.strokeStyle = skin.accentCss;
    shctx.lineWidth = 5;
    shctx.beginPath();
    shctx.moveTo(205, 0);
    shctx.quadraticCurveTo(256, 44, 307, 0);
    shctx.stroke();
  } else if (skin.style === 'suit') {
    // FIA Pro Racing Suit: collar strap, vertical racing stripes, belt & chest emblem
    shctx.fillStyle = skin.accentCss;
    shctx.fillRect(198, 0, 22, 512);
    shctx.fillRect(292, 0, 22, 512);
    shctx.fillStyle = '#0f172a';
    shctx.fillRect(220, 0, 10, 512);
    shctx.fillRect(282, 0, 10, 512);

    // Center zipper + high racing collar
    shctx.fillStyle = '#1e293b';
    shctx.fillRect(251, 0, 10, 512);
    shctx.fillStyle = '#e2e8f0';
    shctx.fillRect(254, 0, 4, 512);

    // Waist racing belt
    shctx.fillStyle = '#0f172a';
    shctx.fillRect(0, 420, 512, 44);
    shctx.fillStyle = skin.accentCss;
    shctx.fillRect(222, 426, 68, 32);
  } else {
    // Hoodie or Racing Jacket: open V-neck + zipper + chest pocket flaps + kangaroo pocket
    shctx.fillStyle = skin.innerTeeCss;
    shctx.beginPath();
    shctx.moveTo(214, 0);
    shctx.lineTo(298, 0);
    shctx.lineTo(256, 134);
    shctx.closePath();
    shctx.fill();

    shctx.strokeStyle = skin.accentCss;
    shctx.lineWidth = 6;
    shctx.beginPath();
    shctx.moveTo(212, 0);
    shctx.lineTo(256, 136);
    shctx.lineTo(300, 0);
    shctx.stroke();

    // Vertical center zipper track
    shctx.fillStyle = skin.accentCss;
    shctx.fillRect(250, 134, 12, 378);
    shctx.fillStyle = '#94a3b8';
    shctx.fillRect(254, 134, 4, 378);
    shctx.fillStyle = skin.accentDarkCss;
    shctx.fillRect(249, 140, 14, 22);

    if (skin.style === 'jacket') {
      // Racing jacket shoulder/chest stripes
      shctx.fillStyle = skin.accentCss;
      shctx.fillRect(156, 148, 80, 26);
      shctx.fillRect(276, 148, 80, 26);
      shctx.fillStyle = '#ef4444';
      shctx.fillRect(156, 178, 80, 8);
      shctx.fillRect(276, 178, 80, 8);
    } else {
      // Hoodie chest pocket flaps
      for (const px of [168, 282]) {
        shctx.fillStyle = skin.accentCss;
        shctx.fillRect(px, 152, 62, 24);
        shctx.fillStyle = skin.accentDarkCss;
        shctx.fillRect(px, 172, 62, 7);
        shctx.strokeStyle = '#0f172a';
        shctx.lineWidth = 3;
        shctx.strokeRect(px, 152, 62, 24);
        shctx.fillStyle = skin.hoodieShadowCss;
        shctx.fillRect(px + 2, 179, 58, 36);
        shctx.strokeStyle = '#475569';
        shctx.lineWidth = 2.5;
        shctx.strokeRect(px + 2, 179, 58, 36);
      }

      // Front kangaroo pocket
      shctx.fillStyle = skin.hoodieShadowCss;
      shctx.beginPath();
      shctx.moveTo(186, 318);
      shctx.lineTo(326, 318);
      shctx.lineTo(360, 405);
      shctx.lineTo(360, 470);
      shctx.lineTo(152, 470);
      shctx.lineTo(152, 405);
      shctx.closePath();
      shctx.fill();

      shctx.strokeStyle = '#0f172a';
      shctx.lineWidth = 4.5;
      shctx.beginPath();
      shctx.moveTo(186, 318);
      shctx.lineTo(152, 412);
      shctx.moveTo(326, 318);
      shctx.lineTo(360, 412);
      shctx.stroke();

      shctx.fillStyle = '#090d16';
      shctx.beginPath();
      shctx.moveTo(182, 326);
      shctx.lineTo(158, 398);
      shctx.lineTo(166, 404);
      shctx.lineTo(188, 336);
      shctx.closePath();
      shctx.fill();

      shctx.beginPath();
      shctx.moveTo(330, 326);
      shctx.lineTo(354, 398);
      shctx.lineTo(346, 404);
      shctx.lineTo(324, 336);
      shctx.closePath();
      shctx.fill();
    }
  }

  // Hem rib band + anime fabric folds
  shctx.fillStyle = skin.hoodieShadowCss;
  shctx.fillRect(0, 466, 512, 46);
  shctx.strokeStyle = '#475569';
  shctx.lineWidth = 3.5;
  shctx.lineCap = 'round';
  shctx.beginPath();
  shctx.moveTo(154, 96);
  shctx.quadraticCurveTo(195, 126, 228, 120);
  shctx.moveTo(358, 96);
  shctx.quadraticCurveTo(317, 126, 284, 120);
  shctx.moveTo(165, 250);
  shctx.quadraticCurveTo(210, 274, 240, 260);
  shctx.moveTo(345, 252);
  shctx.quadraticCurveTo(300, 276, 272, 262);
  shctx.moveTo(45, 210);
  shctx.quadraticCurveTo(90, 232, 118, 286);
  shctx.moveTo(465, 210);
  shctx.quadraticCurveTo(420, 232, 394, 286);
  shctx.stroke();

  const torsoMap = new THREE.CanvasTexture(shirtCanvas);
  torsoMap.colorSpace = THREE.SRGBColorSpace;
  torsoMap.anisotropy = maxAnisotropy;

  // 2. Sleeve Texture
  const sleeveCanvas = document.createElement('canvas');
  sleeveCanvas.width = 256;
  sleeveCanvas.height = 256;
  const slctx = sleeveCanvas.getContext('2d')!;
  slctx.fillStyle = skin.hoodieMainCss;
  slctx.fillRect(0, 0, 256, 256);
  slctx.fillStyle = skin.hoodieShadowCss;
  slctx.fillRect(0, 0, 74, 256);

  if (skin.style !== 'tee') {
    slctx.fillStyle = skin.accentCss;
    slctx.fillRect(0, 188, 256, 30);
    slctx.fillStyle = skin.accentDarkCss;
    slctx.fillRect(0, 216, 256, 6);
  } else {
    slctx.fillStyle = skin.hoodieShadowCss;
    slctx.fillRect(0, 212, 256, 10);
  }
  slctx.strokeStyle = '#475569';
  slctx.lineWidth = 3.5;
  slctx.beginPath();
  slctx.moveTo(42, 74);
  slctx.quadraticCurveTo(118, 98, 198, 80);
  slctx.moveTo(64, 136);
  slctx.quadraticCurveTo(132, 152, 206, 130);
  slctx.stroke();

  const sleeveMap = new THREE.CanvasTexture(sleeveCanvas);
  sleeveMap.colorSpace = THREE.SRGBColorSpace;
  sleeveMap.anisotropy = maxAnisotropy;

  // 3. Pants / Jeans Texture
  const jeansCanvas = document.createElement('canvas');
  jeansCanvas.width = 256;
  jeansCanvas.height = 256;
  const jctx = jeansCanvas.getContext('2d')!;
  const denimGrad = jctx.createLinearGradient(0, 0, 256, 0);
  denimGrad.addColorStop(0, skin.pantsDarkCss);
  denimGrad.addColorStop(0.35, skin.pantsMidCss);
  denimGrad.addColorStop(0.55, skin.pantsLightCss);
  denimGrad.addColorStop(0.8, skin.pantsMidCss);
  denimGrad.addColorStop(1, skin.pantsDarkCss);
  jctx.fillStyle = denimGrad;
  jctx.fillRect(0, 0, 256, 256);

  if (skin.style === 'suit') {
    jctx.fillStyle = skin.accentCss;
    jctx.fillRect(20, 0, 14, 256);
    jctx.fillRect(222, 0, 14, 256);
  }

  jctx.strokeStyle = '#0f172a';
  jctx.lineWidth = 3;
  jctx.beginPath();
  jctx.moveTo(32, 0);
  jctx.lineTo(32, 256);
  jctx.moveTo(224, 0);
  jctx.lineTo(224, 256);
  jctx.moveTo(80, 92);
  jctx.quadraticCurveTo(128, 108, 178, 94);
  jctx.moveTo(74, 168);
  jctx.quadraticCurveTo(128, 184, 184, 166);
  jctx.stroke();

  const pantsMap = new THREE.CanvasTexture(jeansCanvas);
  pantsMap.colorSpace = THREE.SRGBColorSpace;
  pantsMap.anisotropy = maxAnisotropy;

  return {
    torsoMap,
    sleeveMap,
    pantsMap,
    dispose: () => {
      torsoMap.dispose();
      sleeveMap.dispose();
      pantsMap.dispose();
    },
  };
}

export interface ProceduralTextures {
  maxAnisotropy: number;
  asphaltMap: THREE.CanvasTexture;
  asphaltNormalMap: THREE.CanvasTexture;
  asphaltRoughness: THREE.CanvasTexture;
  kerbMap: THREE.CanvasTexture;
  carbonMap: THREE.CanvasTexture;
  plateMap: THREE.CanvasTexture;
  shadowMap: THREE.CanvasTexture;
  smokeMap: THREE.CanvasTexture;
  signMap: THREE.CanvasTexture;
  chevronMap: THREE.CanvasTexture;
  intercoolerMap: THREE.CanvasTexture;
  skyNightMap: THREE.CanvasTexture;
  skySakuraMap: THREE.CanvasTexture;
  toonGradientMap: THREE.DataTexture;
  driverFaceMap: THREE.CanvasTexture;
  shirtFoldMap: THREE.CanvasTexture;
  hoodieSleeveMap: THREE.CanvasTexture;
  jeansFoldMap: THREE.CanvasTexture;
  tireMarkMap: THREE.CanvasTexture;
  citySignMap: THREE.CanvasTexture;
  cityFacadeMap: THREE.CanvasTexture;
  crosswalkMap: THREE.CanvasTexture;
  f1AsphaltMap: THREE.CanvasTexture;
  f1SignMap: THREE.CanvasTexture;
  f1BoardMap: THREE.CanvasTexture;
  practiceAsphaltMap: THREE.CanvasTexture;
  practiceSignMap: THREE.CanvasTexture;
  highwayAsphaltMap: THREE.CanvasTexture;
  highwaySignMap: THREE.CanvasTexture;
  oneWayAsphaltMap: THREE.CanvasTexture;
  crossroadsSignMap: THREE.CanvasTexture;
  cloudLayerMap: THREE.CanvasTexture;
  dashboardGaugeMap: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextures {
  // 1. Anime Touge Asphalt Albedo (Cobalt-slate night asphalt with crisp painted lines)
  const roadCanvas = document.createElement('canvas');
  roadCanvas.width = 512;
  roadCanvas.height = 512;
  const rctx = roadCanvas.getContext('2d')!;

  rctx.fillStyle = '#232b38';
  rctx.fillRect(0, 0, 512, 512);

  // Subtle stylized anime asphalt grain
  for (let i = 0; i < 12000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 28 + Math.floor(Math.random() * 24);
    const sz = Math.random() < 0.2 ? 2 : 1;
    rctx.fillStyle = `rgb(${v},${v + 6},${v + 16})`;
    rctx.fillRect(x, y, sz, sz);
  }

  // Stylized dark blue-charcoal tire-wear channels in both lanes
  for (const cx of [130, 382]) {
    const wear = rctx.createLinearGradient(cx - 56, 0, cx + 56, 0);
    wear.addColorStop(0, 'rgba(11,16,25,0)');
    wear.addColorStop(0.5, 'rgba(11,16,25,0.4)');
    wear.addColorStop(1, 'rgba(11,16,25,0)');
    rctx.fillStyle = wear;
    rctx.fillRect(cx - 56, 0, 112, 512);
  }

  // Outer solid white shoulder lines (slightly weathered)
  rctx.fillStyle = 'rgba(226, 232, 240, 0.9)';
  rctx.fillRect(16, 0, 11, 512);
  rctx.fillRect(485, 0, 11, 512);

  // Authentic Japanese Touge amber no-passing center line
  rctx.fillStyle = 'rgba(234, 154, 34, 0.92)';
  rctx.fillRect(250, 24, 12, 208);
  rctx.fillRect(250, 280, 12, 208);

  const asphaltMap = new THREE.CanvasTexture(roadCanvas);
  asphaltMap.colorSpace = THREE.SRGBColorSpace;
  asphaltMap.wrapS = THREE.RepeatWrapping;
  asphaltMap.wrapT = THREE.RepeatWrapping;
  asphaltMap.anisotropy = maxAnisotropy;

  // 2. Asphalt Normal Map (Linear space micro-bump for realistic headlight & sun speculars)
  const normCanvas = document.createElement('canvas');
  normCanvas.width = 256;
  normCanvas.height = 256;
  const nctx = normCanvas.getContext('2d')!;
  const imgData = nctx.createImageData(256, 256);
  const d = imgData.data;
  for (let i = 0; i < 256 * 256; i++) {
    const nx = 128 + (Math.random() - 0.5) * 38;
    const ny = 128 + (Math.random() - 0.5) * 38;
    d[i * 4] = nx;
    d[i * 4 + 1] = ny;
    d[i * 4 + 2] = 246;
    d[i * 4 + 3] = 255;
  }
  nctx.putImageData(imgData, 0, 0);
  const asphaltNormalMap = new THREE.CanvasTexture(normCanvas);
  asphaltNormalMap.wrapS = THREE.RepeatWrapping;
  asphaltNormalMap.wrapT = THREE.RepeatWrapping;
  asphaltNormalMap.anisotropy = maxAnisotropy;

  // 3. Asphalt Roughness Map (damp tire tracks slightly shinier than rough shoulder)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 256;
  roughCanvas.height = 256;
  const rgctx = roughCanvas.getContext('2d')!;
  rgctx.fillStyle = '#c4c4c4';
  rgctx.fillRect(0, 0, 256, 256);
  // Slightly glossier damp tire paths
  rgctx.fillStyle = '#828282';
  rgctx.fillRect(42, 0, 48, 256);
  rgctx.fillRect(166, 0, 48, 256);
  for (let i = 0; i < 7000; i++) {
    const v = 115 + Math.floor(Math.random() * 95);
    rgctx.fillStyle = `rgb(${v},${v},${v})`;
    rgctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const asphaltRoughness = new THREE.CanvasTexture(roughCanvas);
  asphaltRoughness.wrapS = THREE.RepeatWrapping;
  asphaltRoughness.wrapT = THREE.RepeatWrapping;
  asphaltRoughness.anisotropy = maxAnisotropy;

  // 4. Red / White Apex Kerb Texture
  const kerbCanvas = document.createElement('canvas');
  kerbCanvas.width = 128;
  kerbCanvas.height = 256;
  const kctx = kerbCanvas.getContext('2d')!;
  kctx.fillStyle = '#dc2626';
  kctx.fillRect(0, 0, 128, 128);
  kctx.fillStyle = '#e2e8f0';
  kctx.fillRect(0, 128, 128, 128);
  // Subtle grime edge
  kctx.fillStyle = 'rgba(0,0,0,0.16)';
  kctx.fillRect(0, 0, 16, 256);
  const kerbMap = new THREE.CanvasTexture(kerbCanvas);
  kerbMap.colorSpace = THREE.SRGBColorSpace;
  kerbMap.wrapS = THREE.RepeatWrapping;
  kerbMap.wrapT = THREE.RepeatWrapping;
  kerbMap.anisotropy = maxAnisotropy;

  // 5. Carbon Fiber Weave Texture
  const carbonCanvas = document.createElement('canvas');
  carbonCanvas.width = 64;
  carbonCanvas.height = 64;
  const cctx = carbonCanvas.getContext('2d')!;
  cctx.fillStyle = '#121419';
  cctx.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 64; y += 8) {
    for (let x = 0; x < 64; x += 8) {
      cctx.fillStyle = (x + y) % 16 === 0 ? '#272b36' : '#1b1e27';
      cctx.fillRect(x, y, 6, 4);
    }
  }
  const carbonMap = new THREE.CanvasTexture(carbonCanvas);
  carbonMap.colorSpace = THREE.SRGBColorSpace;
  carbonMap.wrapS = THREE.RepeatWrapping;
  carbonMap.wrapT = THREE.RepeatWrapping;
  carbonMap.repeat.set(8, 8);

  // 6. Authentic Japanese License Plate Texture
  const plateCanvas = document.createElement('canvas');
  plateCanvas.width = 256;
  plateCanvas.height = 128;
  const pctx = plateCanvas.getContext('2d')!;
  pctx.fillStyle = '#f3f4f6';
  pctx.fillRect(0, 0, 256, 128);
  pctx.strokeStyle = '#14532d';
  pctx.lineWidth = 6;
  pctx.strokeRect(5, 5, 246, 118);
  pctx.fillStyle = '#14532d';
  pctx.font = 'bold 24px sans-serif';
  pctx.textAlign = 'center';
  pctx.fillText('群馬 55', 128, 40);
  pctx.font = 'bold 46px monospace';
  pctx.fillText('13-954', 128, 98);
  const plateMap = new THREE.CanvasTexture(plateCanvas);
  plateMap.colorSpace = THREE.SRGBColorSpace;
  plateMap.anisotropy = maxAnisotropy;

  // 7. Soft Radial Contact Shadow Texture
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 256;
  const sctx = shadowCanvas.getContext('2d')!;
  const grad = sctx.createRadialGradient(64, 128, 12, 64, 128, 64);
  grad.addColorStop(0, 'rgba(0,0,0,0.88)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.48)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, 128, 256);
  const shadowMap = new THREE.CanvasTexture(shadowCanvas);

  // 8. Multi-Lobed Organic Smoke Particle Sprite Texture
  const smokeCanvas = document.createElement('canvas');
  smokeCanvas.width = 256;
  smokeCanvas.height = 256;
  const smctx = smokeCanvas.getContext('2d')!;
  smctx.clearRect(0, 0, 256, 256);

  const puffLobes: Array<[number, number, number, number]> = [
    [128, 128, 86, 0.48],
    [98, 114, 62, 0.36],
    [156, 112, 60, 0.34],
    [104, 150, 58, 0.32],
    [152, 148, 56, 0.30],
    [128, 92, 52, 0.28],
    [128, 160, 48, 0.26],
  ];
  for (const [cx, cy, r, peak] of puffLobes) {
    const lobeGrad = smctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
    lobeGrad.addColorStop(0, `rgba(255,255,255,${peak})`);
    lobeGrad.addColorStop(0.42, `rgba(248,250,252,${peak * 0.58})`);
    lobeGrad.addColorStop(0.75, `rgba(241,245,249,${peak * 0.18})`);
    lobeGrad.addColorStop(1, 'rgba(241,245,249,0)');
    smctx.fillStyle = lobeGrad;
    smctx.beginPath();
    smctx.arc(cx, cy, r, 0, Math.PI * 2);
    smctx.fill();
  }

  const smokeMap = new THREE.CanvasTexture(smokeCanvas);
  smokeMap.colorSpace = THREE.SRGBColorSpace;

  // 9. Japanese Highway Overhead Gantry Sign Texture
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 512;
  signCanvas.height = 160;
  const sgctx = signCanvas.getContext('2d')!;
  sgctx.fillStyle = '#064e3b';
  sgctx.fillRect(0, 0, 512, 160);
  sgctx.strokeStyle = '#f8fafc';
  sgctx.lineWidth = 6;
  sgctx.strokeRect(8, 8, 496, 144);
  sgctx.fillStyle = '#f8fafc';
  sgctx.font = 'bold 38px sans-serif';
  sgctx.textAlign = 'center';
  sgctx.fillText('箱根ターンパイク · HAKONE', 256, 68);
  sgctx.font = 'bold 24px sans-serif';
  sgctx.fillStyle = '#fde047';
  sgctx.fillText('危険 カーブ注意 · DRIFT ZONE', 256, 120);
  const signMap = new THREE.CanvasTexture(signCanvas);
  signMap.colorSpace = THREE.SRGBColorSpace;
  signMap.anisotropy = maxAnisotropy;

  // 10. Japanese Curve Chevron Warning Sign
  const chevCanvas = document.createElement('canvas');
  chevCanvas.width = 128;
  chevCanvas.height = 128;
  const chctx = chevCanvas.getContext('2d')!;
  chctx.fillStyle = '#eab308';
  chctx.fillRect(0, 0, 128, 128);
  chctx.strokeStyle = '#111827';
  chctx.lineWidth = 18;
  chctx.beginPath();
  chctx.moveTo(42, 20);
  chctx.lineTo(88, 64);
  chctx.lineTo(42, 108);
  chctx.stroke();
  const chevronMap = new THREE.CanvasTexture(chevCanvas);
  chevronMap.colorSpace = THREE.SRGBColorSpace;
  chevronMap.anisotropy = maxAnisotropy;

  // 11. Front Intercooler Finned Mesh Texture
  const icCanvas = document.createElement('canvas');
  icCanvas.width = 128;
  icCanvas.height = 64;
  const icctx = icCanvas.getContext('2d')!;
  icctx.fillStyle = '#475569';
  icctx.fillRect(0, 0, 128, 64);
  for (let y = 0; y < 64; y += 4) {
    icctx.fillStyle = y % 8 === 0 ? '#94a3b8' : '#1e293b';
    icctx.fillRect(0, y, 128, 2);
  }
  const intercoolerMap = new THREE.CanvasTexture(icCanvas);
  intercoolerMap.colorSpace = THREE.SRGBColorSpace;

  // 12. Initial D Anime Midnight Sky Dome Texture (Deep cobalt + teal mountain horizon)
  const nightSkyCanvas = document.createElement('canvas');
  nightSkyCanvas.width = 1024;
  nightSkyCanvas.height = 512;
  const nsctx = nightSkyCanvas.getContext('2d')!;
  const nsGrad = nsctx.createLinearGradient(0, 0, 0, 512);
  nsGrad.addColorStop(0.0, '#040918');
  nsGrad.addColorStop(0.36, '#0a1b34');
  nsGrad.addColorStop(0.50, '#163c54');
  nsGrad.addColorStop(0.58, '#1e4b61');
  nsGrad.addColorStop(0.66, '#0b1526');
  nsGrad.addColorStop(1.0, '#0b1526');
  nsctx.fillStyle = nsGrad;
  nsctx.fillRect(0, 0, 1024, 512);
  // Stylized anime night clouds
  nsctx.fillStyle = 'rgba(125, 211, 252, 0.08)';
  for (let i = 0; i < 18; i++) {
    const cx = (i * 64 + 30) % 1024;
    const cy = 155 + (i % 4) * 18;
    nsctx.beginPath();
    nsctx.ellipse(cx, cy, 75, 11, 0, 0, Math.PI * 2);
    nsctx.fill();
  }
  // Crisp anime stars
  for (let i = 0; i < 360; i++) {
    const sx = Math.random() * 1024;
    const sy = Math.random() * 235;
    const alpha = 0.35 + Math.random() * 0.65;
    nsctx.fillStyle = `rgba(224, 242, 254, ${alpha})`;
    nsctx.fillRect(sx, sy, Math.random() < 0.25 ? 2 : 1, Math.random() < 0.25 ? 2 : 1);
  }
  const skyNightMap = new THREE.CanvasTexture(nightSkyCanvas);
  skyNightMap.colorSpace = THREE.SRGBColorSpace;

  // 13. Anime Sakura Sunset Sky Dome Texture
  const sakSkyCanvas = document.createElement('canvas');
  sakSkyCanvas.width = 1024;
  sakSkyCanvas.height = 512;
  const ssctx = sakSkyCanvas.getContext('2d')!;
  const ssGrad = ssctx.createLinearGradient(0, 0, 0, 512);
  ssGrad.addColorStop(0.0, '#1e1638');
  ssGrad.addColorStop(0.28, '#532557');
  ssGrad.addColorStop(0.46, '#c24869');
  ssGrad.addColorStop(0.56, '#fb9b6b');
  ssGrad.addColorStop(0.66, '#2d1e2f');
  ssGrad.addColorStop(1.0, '#2d1e2f');
  ssctx.fillStyle = ssGrad;
  ssctx.fillRect(0, 0, 1024, 512);
  ssctx.fillStyle = 'rgba(254, 215, 170, 0.16)';
  for (let i = 0; i < 16; i++) {
    const cx = (i * 74 + 20) % 1024;
    const cy = 165 + (i % 3) * 20;
    ssctx.beginPath();
    ssctx.ellipse(cx, cy, 82, 12, 0, 0, Math.PI * 2);
    ssctx.fill();
  }
  const skySakuraMap = new THREE.CanvasTexture(sakSkyCanvas);
  skySakuraMap.colorSpace = THREE.SRGBColorSpace;

  // 14. 4-Step Anime Cel-Shading Gradient Map
  const toonBands = new Uint8Array([84, 148, 212, 255]);
  const toonGradientMap = new THREE.DataTexture(toonBands, 4, 1, THREE.RedFormat);
  toonGradientMap.minFilter = THREE.NearestFilter;
  toonGradientMap.magFilter = THREE.NearestFilter;
  toonGradientMap.generateMipmaps = false;
  toonGradientMap.needsUpdate = true;

  // 15. Realistic Human Face Skin-Tone Shading Texture (paired with 3D sculpted nose, eyes, brows & lips)
  const faceCanvas = document.createElement('canvas');
  faceCanvas.width = 512;
  faceCanvas.height = 512;
  const fctx = faceCanvas.getContext('2d')!;
  fctx.fillStyle = '#eab896';
  fctx.fillRect(0, 0, 512, 512);

  // Forehead hairline ambient shadow
  const foreheadShadow = fctx.createLinearGradient(0, 0, 0, 145);
  foreheadShadow.addColorStop(0, '#c8916e');
  foreheadShadow.addColorStop(0.65, '#dfa885');
  foreheadShadow.addColorStop(1, 'rgba(234, 184, 150, 0)');
  fctx.fillStyle = foreheadShadow;
  fctx.fillRect(0, 0, 512, 145);

  // Subtle cheekbone warmth & side temple contour
  for (const cx of [145, 367]) {
    const cheekGrad = fctx.createRadialGradient(cx, 295, 10, cx, 295, 72);
    cheekGrad.addColorStop(0, 'rgba(216, 134, 110, 0.28)');
    cheekGrad.addColorStop(1, 'rgba(234, 184, 150, 0)');
    fctx.fillStyle = cheekGrad;
    fctx.fillRect(cx - 80, 220, 160, 150);

    // Subtle natural eye-socket ambient occlusion
    const socketGrad = fctx.createRadialGradient(cx + (cx < 256 ? 26 : -26), 230, 8, cx + (cx < 256 ? 26 : -26), 230, 52);
    socketGrad.addColorStop(0, 'rgba(155, 102, 74, 0.34)');
    socketGrad.addColorStop(1, 'rgba(234, 184, 150, 0)');
    fctx.fillStyle = socketGrad;
    fctx.fillRect(cx - 50, 175, 130, 110);
  }

  // Subtle jaw & neck-underneath rim shadow
  const jawGrad = fctx.createLinearGradient(0, 370, 0, 512);
  jawGrad.addColorStop(0, 'rgba(234, 184, 150, 0)');
  jawGrad.addColorStop(0.55, 'rgba(182, 126, 94, 0.35)');
  jawGrad.addColorStop(1, 'rgba(150, 98, 70, 0.55)');
  fctx.fillStyle = jawGrad;
  fctx.fillRect(0, 370, 512, 142);

  // Subtle realistic skin micro-texture
  for (let i = 0; i < 1200; i++) {
    const px = Math.random() * 512;
    const py = Math.random() * 512;
    fctx.fillStyle = i % 2 === 0 ? 'rgba(255,232,214,0.06)' : 'rgba(165,110,80,0.05)';
    fctx.fillRect(px, py, 2, 2);
  }

  const driverFaceMap = new THREE.CanvasTexture(faceCanvas);
  driverFaceMap.colorSpace = THREE.SRGBColorSpace;
  driverFaceMap.anisotropy = maxAnisotropy;

  // 16. Default Player Skin Outfit Textures (Takumi Hoodie Kelabu)
  const defaultSkinTex = createPlayerSkinTextures(PLAYER_SKINS[0], maxAnisotropy);
  const shirtFoldMap = defaultSkinTex.torsoMap;
  const hoodieSleeveMap = defaultSkinTex.sleeveMap;
  const jeansFoldMap = defaultSkinTex.pantsMap;

  // 17. Procedural Tire Tread & Rubber Skid Decal Texture
  const tireCanvas = document.createElement('canvas');
  tireCanvas.width = 128;
  tireCanvas.height = 256;
  const tmctx = tireCanvas.getContext('2d')!;
  tmctx.clearRect(0, 0, 128, 256);

  // Horizontal tire contact profile: feathered outer edges + distinct tread blocks/ribs
  const profileGrad = tmctx.createLinearGradient(0, 0, 128, 0);
  profileGrad.addColorStop(0.0, 'rgba(255,255,255,0)');
  profileGrad.addColorStop(0.12, 'rgba(255,255,255,0.88)');
  profileGrad.addColorStop(0.32, 'rgba(255,255,255,0.96)');
  profileGrad.addColorStop(0.41, 'rgba(255,255,255,0.34)'); // inner tread groove
  profileGrad.addColorStop(0.46, 'rgba(255,255,255,0.92)');
  profileGrad.addColorStop(0.54, 'rgba(255,255,255,0.92)');
  profileGrad.addColorStop(0.59, 'rgba(255,255,255,0.34)'); // inner tread groove
  profileGrad.addColorStop(0.68, 'rgba(255,255,255,0.96)');
  profileGrad.addColorStop(0.88, 'rgba(255,255,255,0.88)');
  profileGrad.addColorStop(1.0, 'rgba(255,255,255,0)');
  tmctx.fillStyle = profileGrad;
  tmctx.fillRect(0, 0, 128, 256);

  // Subtle diagonal tread sipes & rubber scrub striations (destination-out + soft overlay)
  tmctx.globalCompositeOperation = 'destination-out';
  tmctx.strokeStyle = 'rgba(0,0,0,0.28)';
  tmctx.lineWidth = 3;
  for (let y = -16; y < 272; y += 20) {
    tmctx.beginPath();
    tmctx.moveTo(10, y);
    tmctx.lineTo(48, y + 9);
    tmctx.moveTo(118, y);
    tmctx.lineTo(80, y + 9);
    tmctx.stroke();
  }
  // Micro asphalt grain breakup so skid marks integrate organically with road texture
  for (let i = 0; i < 950; i++) {
    const gx = 8 + Math.random() * 112;
    const gy = Math.random() * 256;
    tmctx.fillStyle = `rgba(0,0,0,${0.08 + Math.random() * 0.22})`;
    tmctx.fillRect(gx, gy, 1.5, 3 + Math.random() * 5);
  }
  tmctx.globalCompositeOperation = 'source-over';

  const tireMarkMap = new THREE.CanvasTexture(tireCanvas);
  tireMarkMap.colorSpace = THREE.SRGBColorSpace;
  tireMarkMap.wrapS = THREE.ClampToEdgeWrapping;
  tireMarkMap.wrapT = THREE.RepeatWrapping;
  tireMarkMap.anisotropy = maxAnisotropy;

  // 18. Tokyo Urban Expressway Overhead Gantry Sign Texture
  const citySignCanvas = document.createElement('canvas');
  citySignCanvas.width = 512;
  citySignCanvas.height = 160;
  const csg = citySignCanvas.getContext('2d')!;
  csg.fillStyle = '#0c3b7a';
  csg.fillRect(0, 0, 512, 160);
  csg.strokeStyle = '#f8fafc';
  csg.lineWidth = 6;
  csg.strokeRect(8, 8, 496, 144);
  csg.fillStyle = '#22d3ee';
  csg.fillRect(22, 22, 74, 42);
  csg.fillStyle = '#082f49';
  csg.font = 'bold 26px sans-serif';
  csg.textAlign = 'center';
  csg.fillText('C1', 59, 52);
  csg.fillStyle = '#f8fafc';
  csg.font = 'bold 34px sans-serif';
  csg.fillText('東京 都心環状 · TOKYO', 292, 56);
  csg.fillStyle = '#fde047';
  csg.font = 'bold 24px sans-serif';
  csg.fillText('渋谷 SHIBUYA ↗ · 首都高 DRIFT', 256, 118);
  const citySignMap = new THREE.CanvasTexture(citySignCanvas);
  citySignMap.colorSpace = THREE.SRGBColorSpace;
  citySignMap.anisotropy = maxAnisotropy;

  // 19. Procedural Anime City Skyscraper Lit Window Grid Facade Texture
  const facadeCanvas = document.createElement('canvas');
  facadeCanvas.width = 256;
  facadeCanvas.height = 512;
  const fdc = facadeCanvas.getContext('2d')!;
  fdc.fillStyle = '#0f172a';
  fdc.fillRect(0, 0, 256, 512);
  // Subtle concrete/glass vertical structural ribs
  fdc.fillStyle = '#1e293b';
  for (let x = 0; x < 256; x += 32) {
    fdc.fillRect(x, 0, 4, 512);
  }
  for (let y = 0; y < 512; y += 32) {
    fdc.fillRect(0, y, 256, 4);
  }
  const winPalette = ['#fef08a', '#bae6fd', '#38bdf8', '#fde68a', '#f9a8d4', '#172554'];
  let fSeed = 9012;
  const fRand = () => {
    fSeed = (fSeed * 1664525 + 1013904223) % 4294967296;
    return fSeed / 4294967296;
  };
  for (let row = 0; row < 16; row++) {
    const floorLitBias = row < 3 ? 0.8 : fRand();
    for (let col = 0; col < 8; col++) {
      const wx = col * 32 + 7;
      const wy = row * 32 + 8;
      const r = fRand();
      if (r < 0.42 + floorLitBias * 0.28) {
        const colIdx = Math.floor(fRand() * (winPalette.length - 1));
        fdc.fillStyle = winPalette[colIdx];
      } else {
        fdc.fillStyle = '#172554';
      }
      fdc.fillRect(wx, wy, 20, 18);
      // Subtle curtain/mullion detail
      fdc.fillStyle = 'rgba(15, 23, 42, 0.35)';
      fdc.fillRect(wx + 9, wy, 2, 18);
    }
  }
  const cityFacadeMap = new THREE.CanvasTexture(facadeCanvas);
  cityFacadeMap.colorSpace = THREE.SRGBColorSpace;
  cityFacadeMap.wrapS = THREE.RepeatWrapping;
  cityFacadeMap.wrapT = THREE.RepeatWrapping;
  cityFacadeMap.anisotropy = maxAnisotropy;

  // 20. Japanese Urban Zebra Crosswalk Texture
  const cwCanvas = document.createElement('canvas');
  cwCanvas.width = 256;
  cwCanvas.height = 128;
  const cwc = cwCanvas.getContext('2d')!;
  cwc.clearRect(0, 0, 256, 128);
  cwc.fillStyle = 'rgba(241, 245, 249, 0.9)';
  for (let x = 10; x < 246; x += 34) {
    cwc.fillRect(x, 8, 19, 112);
  }
  const crosswalkMap = new THREE.CanvasTexture(cwCanvas);
  crosswalkMap.colorSpace = THREE.SRGBColorSpace;
  crosswalkMap.anisotropy = maxAnisotropy;

  // 21. FIA Formula 1 Circuit Asphalt Albedo (Deep charcoal tarmac, crisp white track-limit lines, rubberized racing groove)
  const f1RoadCanvas = document.createElement('canvas');
  f1RoadCanvas.width = 512;
  f1RoadCanvas.height = 512;
  const f1ctx = f1RoadCanvas.getContext('2d')!;
  f1ctx.fillStyle = '#1f2630';
  f1ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 11000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 24 + Math.floor(Math.random() * 20);
    const sz = Math.random() < 0.18 ? 2 : 1;
    f1ctx.fillStyle = `rgb(${v},${v + 4},${v + 10})`;
    f1ctx.fillRect(x, y, sz, sz);
  }
  // Dual high-grip rubberized racing lines
  for (const cx of [148, 364]) {
    const groove = f1ctx.createLinearGradient(cx - 72, 0, cx + 72, 0);
    groove.addColorStop(0, 'rgba(10,13,18,0)');
    groove.addColorStop(0.5, 'rgba(10,13,18,0.44)');
    groove.addColorStop(1, 'rgba(10,13,18,0)');
    f1ctx.fillStyle = groove;
    f1ctx.fillRect(cx - 72, 0, 144, 512);
  }
  // Crisp FIA solid white track-limit edge lines
  f1ctx.fillStyle = 'rgba(248, 250, 252, 0.94)';
  f1ctx.fillRect(14, 0, 14, 512);
  f1ctx.fillRect(484, 0, 14, 512);
  // Subtle racing-line center seam
  f1ctx.fillStyle = 'rgba(148, 163, 184, 0.12)';
  f1ctx.fillRect(254, 0, 4, 512);
  const f1AsphaltMap = new THREE.CanvasTexture(f1RoadCanvas);
  f1AsphaltMap.colorSpace = THREE.SRGBColorSpace;
  f1AsphaltMap.wrapS = THREE.RepeatWrapping;
  f1AsphaltMap.wrapT = THREE.RepeatWrapping;
  f1AsphaltMap.anisotropy = maxAnisotropy;

  // 22. Formula 1 Grand Prix Overhead Start Gantry Banner
  const f1SignCanvas = document.createElement('canvas');
  f1SignCanvas.width = 512;
  f1SignCanvas.height = 160;
  const f1s = f1SignCanvas.getContext('2d')!;
  f1s.fillStyle = '#090d16';
  f1s.fillRect(0, 0, 512, 160);
  f1s.fillStyle = '#e11d48';
  f1s.fillRect(0, 0, 512, 18);
  f1s.fillRect(0, 142, 512, 18);
  // Checkered left & right racing accents
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 3; col++) {
      f1s.fillStyle = (row + col) % 2 === 0 ? '#f8fafc' : '#1e293b';
      f1s.fillRect(12 + col * 14, 34 + row * 23, 14, 23);
      f1s.fillRect(458 + col * 14, 34 + row * 23, 14, 23);
    }
  }
  f1s.fillStyle = '#f8fafc';
  f1s.font = 'bold 38px sans-serif';
  f1s.textAlign = 'center';
  f1s.fillText('SUZUKA GP · LITAR F1', 256, 76);
  f1s.fillStyle = '#fbbf24';
  f1s.font = 'bold 22px sans-serif';
  f1s.fillText('FIA GRADE 1 · DRS ZONE · START / FINISH', 256, 118);
  const f1SignMap = new THREE.CanvasTexture(f1SignCanvas);
  f1SignMap.colorSpace = THREE.SRGBColorSpace;
  f1SignMap.anisotropy = maxAnisotropy;

  // 23. Formula 1 Braking Distance Board (100m Marker)
  const f1BoardCanvas = document.createElement('canvas');
  f1BoardCanvas.width = 128;
  f1BoardCanvas.height = 128;
  const f1b = f1BoardCanvas.getContext('2d')!;
  f1b.fillStyle = '#f8fafc';
  f1b.fillRect(0, 0, 128, 128);
  f1b.strokeStyle = '#dc2626';
  f1b.lineWidth = 10;
  f1b.strokeRect(5, 5, 118, 118);
  f1b.fillStyle = '#0f172a';
  f1b.font = 'bold 50px monospace';
  f1b.textAlign = 'center';
  f1b.fillText('100', 64, 78);
  f1b.fillStyle = '#dc2626';
  f1b.font = 'bold 18px sans-serif';
  f1b.fillText('BRAKE', 64, 108);
  const f1BoardMap = new THREE.CanvasTexture(f1BoardCanvas);
  f1BoardMap.colorSpace = THREE.SRGBColorSpace;
  f1BoardMap.anisotropy = maxAnisotropy;

  // 24. Proving Ground Wide 4-Lane Asphalt Albedo (36m highway & drift/racing training tarmac)
  const prRoadCanvas = document.createElement('canvas');
  prRoadCanvas.width = 512;
  prRoadCanvas.height = 512;
  const prctx = prRoadCanvas.getContext('2d')!;
  prctx.fillStyle = '#202733';
  prctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 12000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 25 + Math.floor(Math.random() * 22);
    const sz = Math.random() < 0.2 ? 2 : 1;
    prctx.fillStyle = `rgb(${v},${v + 5},${v + 12})`;
    prctx.fillRect(x, y, sz, sz);
  }
  // Four distinct rubberized racing & drift practice lanes
  for (const cx of [74, 192, 320, 438]) {
    const groove = prctx.createLinearGradient(cx - 38, 0, cx + 38, 0);
    groove.addColorStop(0, 'rgba(10,14,20,0)');
    groove.addColorStop(0.5, 'rgba(10,14,20,0.36)');
    groove.addColorStop(1, 'rgba(10,14,20,0)');
    prctx.fillStyle = groove;
    prctx.fillRect(cx - 38, 0, 76, 512);
  }
  // Crisp outer white track-limit shoulder lines
  prctx.fillStyle = 'rgba(248, 250, 252, 0.94)';
  prctx.fillRect(10, 0, 10, 512);
  prctx.fillRect(492, 0, 10, 512);
  // Dashed white 4-lane dividers
  prctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
  for (const lx of [131, 375]) {
    prctx.fillRect(lx, 24, 6, 188);
    prctx.fillRect(lx, 280, 6, 188);
  }
  // Double amber training center divider
  prctx.fillStyle = 'rgba(245, 158, 11, 0.92)';
  prctx.fillRect(248, 0, 6, 512);
  prctx.fillRect(258, 0, 6, 512);
  const practiceAsphaltMap = new THREE.CanvasTexture(prRoadCanvas);
  practiceAsphaltMap.colorSpace = THREE.SRGBColorSpace;
  practiceAsphaltMap.wrapS = THREE.RepeatWrapping;
  practiceAsphaltMap.wrapT = THREE.RepeatWrapping;
  practiceAsphaltMap.anisotropy = maxAnisotropy;

  // 25. Proving Ground Training Gantry Sign Texture
  const prSignCanvas = document.createElement('canvas');
  prSignCanvas.width = 512;
  prSignCanvas.height = 160;
  const prs = prSignCanvas.getContext('2d')!;
  prs.fillStyle = '#0f293a';
  prs.fillRect(0, 0, 512, 160);
  prs.fillStyle = '#f59e0b';
  prs.fillRect(0, 0, 512, 14);
  prs.fillRect(0, 146, 512, 14);
  prs.strokeStyle = '#38bdf8';
  prs.lineWidth = 4;
  prs.strokeRect(10, 20, 492, 120);
  prs.fillStyle = '#f8fafc';
  prs.font = 'bold 34px sans-serif';
  prs.textAlign = 'center';
  prs.fillText('広域トレーニング · JALAN BESAR', 256, 72);
  prs.fillStyle = '#fde047';
  prs.font = 'bold 21px sans-serif';
  prs.fillText('LATIHAN RACING & DRIFT · 36M 4-LORONG', 256, 116);
  const practiceSignMap = new THREE.CanvasTexture(prSignCanvas);
  practiceSignMap.colorSpace = THREE.SRGBColorSpace;
  practiceSignMap.anisotropy = maxAnisotropy;

  // 26. Tokyo Wangan 4-Lane Traffic Expressway Asphalt (dark wet-sheen tarmac, 4 traffic lanes)
  const hwRoadCanvas = document.createElement('canvas');
  hwRoadCanvas.width = 512;
  hwRoadCanvas.height = 512;
  const hwctx = hwRoadCanvas.getContext('2d')!;
  hwctx.fillStyle = '#1b222e';
  hwctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 12000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 22 + Math.floor(Math.random() * 20);
    const sz = Math.random() < 0.2 ? 2 : 1;
    hwctx.fillStyle = `rgb(${v},${v + 5},${v + 12})`;
    hwctx.fillRect(x, y, sz, sz);
  }
  for (const cx of [74, 192, 320, 438]) {
    const groove = hwctx.createLinearGradient(cx - 34, 0, cx + 34, 0);
    groove.addColorStop(0, 'rgba(8,12,18,0)');
    groove.addColorStop(0.5, 'rgba(8,12,18,0.42)');
    groove.addColorStop(1, 'rgba(8,12,18,0)');
    hwctx.fillStyle = groove;
    hwctx.fillRect(cx - 34, 0, 68, 512);
  }
  // Crisp outer white highway edge lines
  hwctx.fillStyle = 'rgba(248, 250, 252, 0.94)';
  hwctx.fillRect(10, 0, 10, 512);
  hwctx.fillRect(492, 0, 10, 512);
  // Dashed white lane lines between outer/inner lanes
  hwctx.fillStyle = 'rgba(241, 245, 249, 0.88)';
  for (const lx of [131, 375]) {
    hwctx.fillRect(lx, 20, 7, 175);
    hwctx.fillRect(lx, 276, 7, 175);
  }
  // Dashed amber expressway center line
  hwctx.fillStyle = 'rgba(250, 204, 21, 0.92)';
  hwctx.fillRect(251, 16, 10, 195);
  hwctx.fillRect(251, 272, 10, 195);

  const highwayAsphaltMap = new THREE.CanvasTexture(hwRoadCanvas);
  highwayAsphaltMap.colorSpace = THREE.SRGBColorSpace;
  highwayAsphaltMap.wrapS = THREE.RepeatWrapping;
  highwayAsphaltMap.wrapT = THREE.RepeatWrapping;
  highwayAsphaltMap.anisotropy = maxAnisotropy;

  // 27. Wangan Expressway Traffic Gantry Sign Texture
  const hwSignCanvas = document.createElement('canvas');
  hwSignCanvas.width = 512;
  hwSignCanvas.height = 160;
  const hws = hwSignCanvas.getContext('2d')!;
  hws.fillStyle = '#071d36';
  hws.fillRect(0, 0, 512, 160);
  hws.fillStyle = '#10b981';
  hws.fillRect(0, 0, 512, 14);
  hws.fillRect(0, 146, 512, 14);
  hws.strokeStyle = '#e2e8f0';
  hws.lineWidth = 4;
  hws.strokeRect(10, 20, 492, 120);
  hws.fillStyle = '#f8fafc';
  hws.font = 'bold 34px sans-serif';
  hws.textAlign = 'center';
  hws.fillText('WANGAN LINE · JALAN TRAFIK', 256, 72);
  hws.fillStyle = '#6ee7b7';
  hws.font = 'bold 21px sans-serif';
  hws.fillText('湾岸線 · HATI-HATI KERETA TRAFIK 4-LORONG', 256, 116);
  const highwaySignMap = new THREE.CanvasTexture(hwSignCanvas);
  highwaySignMap.colorSpace = THREE.SRGBColorSpace;
  highwaySignMap.anisotropy = maxAnisotropy;

  // 28. One-Way to Two-Way Tribute Road Asphalt (clean 2-lane coastal/mountain asphalt + lane arrows)
  const owRoadCanvas = document.createElement('canvas');
  owRoadCanvas.width = 512;
  owRoadCanvas.height = 512;
  const owctx = owRoadCanvas.getContext('2d')!;
  owctx.fillStyle = '#1f2633';
  owctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 11000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 26 + Math.floor(Math.random() * 22);
    const sz = Math.random() < 0.2 ? 2 : 1;
    owctx.fillStyle = `rgb(${v},${v + 5},${v + 12})`;
    owctx.fillRect(x, y, sz, sz);
  }
  for (const cx of [136, 376]) {
    const groove = owctx.createLinearGradient(cx - 48, 0, cx + 48, 0);
    groove.addColorStop(0, 'rgba(10,14,22,0)');
    groove.addColorStop(0.5, 'rgba(10,14,22,0.4)');
    groove.addColorStop(1, 'rgba(10,14,22,0)');
    owctx.fillStyle = groove;
    owctx.fillRect(cx - 48, 0, 96, 512);
  }
  // Golden-amber left edge + crisp white right edge
  owctx.fillStyle = 'rgba(251, 191, 36, 0.94)';
  owctx.fillRect(14, 0, 12, 512);
  owctx.fillStyle = 'rgba(248, 250, 252, 0.94)';
  owctx.fillRect(486, 0, 12, 512);
  // Crisp dashed white center divider
  owctx.fillStyle = 'rgba(241, 245, 249, 0.9)';
  owctx.fillRect(250, 20, 12, 180);
  owctx.fillRect(250, 276, 12, 180);
  // Subtle forward directional chevron arrows on both lanes
  owctx.fillStyle = 'rgba(248, 250, 252, 0.34)';
  for (const ax of [136, 376]) {
    owctx.beginPath();
    owctx.moveTo(ax, 120);
    owctx.lineTo(ax - 24, 172);
    owctx.lineTo(ax - 9, 172);
    owctx.lineTo(ax - 9, 232);
    owctx.lineTo(ax + 9, 232);
    owctx.lineTo(ax + 9, 172);
    owctx.lineTo(ax + 24, 172);
    owctx.closePath();
    owctx.fill();
  }

  const oneWayAsphaltMap = new THREE.CanvasTexture(owRoadCanvas);
  oneWayAsphaltMap.colorSpace = THREE.SRGBColorSpace;
  oneWayAsphaltMap.wrapS = THREE.RepeatWrapping;
  oneWayAsphaltMap.wrapT = THREE.RepeatWrapping;
  oneWayAsphaltMap.anisotropy = maxAnisotropy;

  // 29. Crossroads Tribute Gantry Sign Texture
  const crSignCanvas = document.createElement('canvas');
  crSignCanvas.width = 512;
  crSignCanvas.height = 160;
  const crs = crSignCanvas.getContext('2d')!;
  crs.fillStyle = '#0c172a';
  crs.fillRect(0, 0, 512, 160);
  crs.fillStyle = '#f59e0b';
  crs.fillRect(0, 0, 512, 14);
  crs.fillRect(0, 146, 512, 14);
  crs.strokeStyle = '#fde68a';
  crs.lineWidth = 4;
  crs.strokeRect(10, 20, 492, 120);
  crs.fillStyle = '#f8fafc';
  crs.font = 'bold 34px sans-serif';
  crs.textAlign = 'center';
  crs.fillText('ONE WAY ↑   ↖ 2 HALA ↗', 256, 72);
  crs.fillStyle = '#fcd34d';
  crs.font = 'bold 21px sans-serif';
  crs.fillText('一方向 → 分岐点 · F&F 1→2 HALA', 256, 116);
  const crossroadsSignMap = new THREE.CanvasTexture(crSignCanvas);
  crossroadsSignMap.colorSpace = THREE.SRGBColorSpace;
  crossroadsSignMap.anisotropy = maxAnisotropy;

  // 30. Drifting Atmospheric Cloud Layer Texture (Seamless Radial Soft Cloud Wisps)
  const cloudCanvas = document.createElement('canvas');
  cloudCanvas.width = 512;
  cloudCanvas.height = 512;
  const clctx = cloudCanvas.getContext('2d')!;
  clctx.clearRect(0, 0, 512, 512);
  let cSeed = 4242;
  const cRand = () => {
    cSeed = (cSeed * 1664525 + 1013904223) % 4294967296;
    return cSeed / 4294967296;
  };
  for (let i = 0; i < 42; i++) {
    const cx = cRand() * 512;
    const cy = cRand() * 512;
    const rx = 44 + cRand() * 88;
    const ry = 26 + cRand() * 52;
    for (const ox of [-512, 0, 512]) {
      for (const oy of [-512, 0, 512]) {
        const px = cx + ox;
        const py = cy + oy;
        if (px + rx < 0 || px - rx > 512 || py + ry < 0 || py - ry > 512) continue;
        clctx.save();
        clctx.translate(px, py);
        clctx.scale(1, ry / rx);
        const cg = clctx.createRadialGradient(0, 0, 4, 0, 0, rx);
        cg.addColorStop(0, 'rgba(226, 232, 240, 0.34)');
        cg.addColorStop(0.45, 'rgba(148, 163, 184, 0.16)');
        cg.addColorStop(1, 'rgba(148, 163, 184, 0)');
        clctx.fillStyle = cg;
        clctx.beginPath();
        clctx.arc(0, 0, rx, 0, Math.PI * 2);
        clctx.fill();
        clctx.restore();
      }
    }
  }
  const cloudLayerMap = new THREE.CanvasTexture(cloudCanvas);
  cloudLayerMap.colorSpace = THREE.SRGBColorSpace;
  cloudLayerMap.wrapS = THREE.RepeatWrapping;
  cloudLayerMap.wrapT = THREE.RepeatWrapping;
  cloudLayerMap.repeat.set(3, 2);

  // 31. Illuminated 3D Cockpit Instrument Cluster Pod Texture (Forza Twin Dial + Boost Pod)
  const dashCanvas = document.createElement('canvas');
  dashCanvas.width = 512;
  dashCanvas.height = 192;
  const dctx = dashCanvas.getContext('2d')!;
  dctx.fillStyle = '#070b14';
  dctx.fillRect(0, 0, 512, 192);
  dctx.strokeStyle = '#1e293b';
  dctx.lineWidth = 6;
  dctx.strokeRect(4, 4, 504, 184);

  // Twin backlit JDM gauges (Tachometer & Speedometer)
  const drawDial = (cx: number, cy: number, r: number, label: string, accent: string) => {
    dctx.fillStyle = '#0f172a';
    dctx.beginPath();
    dctx.arc(cx, cy, r, 0, Math.PI * 2);
    dctx.fill();
    dctx.strokeStyle = accent;
    dctx.lineWidth = 4;
    dctx.beginPath();
    dctx.arc(cx, cy, r - 3, Math.PI * 0.78, Math.PI * 2.22);
    dctx.stroke();

    // Redline zone
    dctx.strokeStyle = '#ef4444';
    dctx.lineWidth = 5;
    dctx.beginPath();
    dctx.arc(cx, cy, r - 8, Math.PI * 1.9, Math.PI * 2.22);
    dctx.stroke();

    // Ticks
    dctx.strokeStyle = '#e2e8f0';
    dctx.lineWidth = 2;
    for (let t = 0; t <= 8; t++) {
      const a = Math.PI * 0.78 + (t / 8) * (Math.PI * 1.44);
      dctx.beginPath();
      dctx.moveTo(cx + Math.cos(a) * (r - 16), cy + Math.sin(a) * (r - 16));
      dctx.lineTo(cx + Math.cos(a) * (r - 5), cy + Math.sin(a) * (r - 5));
      dctx.stroke();
    }

    // Glowing needle & center cap
    dctx.strokeStyle = '#f97316';
    dctx.lineWidth = 4;
    dctx.beginPath();
    dctx.moveTo(cx, cy);
    dctx.lineTo(cx + Math.cos(Math.PI * 1.35) * (r - 14), cy + Math.sin(Math.PI * 1.35) * (r - 14));
    dctx.stroke();
    dctx.fillStyle = '#94a3b8';
    dctx.font = 'bold 15px monospace';
    dctx.textAlign = 'center';
    dctx.fillText(label, cx, cy + r * 0.55);
  };

  drawDial(142, 98, 72, 'RPM x1000', '#38bdf8');
  drawDial(370, 98, 72, 'KM/J', '#fbbf24');

  // Center digital telemetry MFD
  dctx.fillStyle = '#091526';
  dctx.fillRect(222, 42, 68, 108);
  dctx.strokeStyle = '#22d3ee';
  dctx.lineWidth = 2;
  dctx.strokeRect(222, 42, 68, 108);
  dctx.fillStyle = '#22d3ee';
  dctx.font = 'bold 12px monospace';
  dctx.textAlign = 'center';
  dctx.fillText('TURBO', 256, 62);
  dctx.fillStyle = '#34d399';
  dctx.fillText('1.4 BAR', 256, 82);
  dctx.fillStyle = '#fbbf24';
  dctx.fillText('OIL OK', 256, 112);
  dctx.fillStyle = '#f8fafc';
  dctx.fillText('TOUGE', 256, 134);

  const dashboardGaugeMap = new THREE.CanvasTexture(dashCanvas);
  dashboardGaugeMap.colorSpace = THREE.SRGBColorSpace;
  dashboardGaugeMap.anisotropy = maxAnisotropy;

  return {
    maxAnisotropy,
    asphaltMap,
    asphaltNormalMap,
    asphaltRoughness,
    kerbMap,
    carbonMap,
    plateMap,
    shadowMap,
    smokeMap,
    signMap,
    chevronMap,
    intercoolerMap,
    skyNightMap,
    skySakuraMap,
    toonGradientMap,
    driverFaceMap,
    shirtFoldMap,
    hoodieSleeveMap,
    jeansFoldMap,
    tireMarkMap,
    citySignMap,
    cityFacadeMap,
    crosswalkMap,
    f1AsphaltMap,
    f1SignMap,
    f1BoardMap,
    practiceAsphaltMap,
    practiceSignMap,
    highwayAsphaltMap,
    highwaySignMap,
    oneWayAsphaltMap,
    crossroadsSignMap,
    cloudLayerMap,
    dashboardGaugeMap,
    dispose: () => {
      asphaltMap.dispose();
      asphaltNormalMap.dispose();
      asphaltRoughness.dispose();
      kerbMap.dispose();
      carbonMap.dispose();
      plateMap.dispose();
      shadowMap.dispose();
      smokeMap.dispose();
      signMap.dispose();
      chevronMap.dispose();
      intercoolerMap.dispose();
      skyNightMap.dispose();
      skySakuraMap.dispose();
      toonGradientMap.dispose();
      driverFaceMap.dispose();
      shirtFoldMap.dispose();
      hoodieSleeveMap.dispose();
      jeansFoldMap.dispose();
      tireMarkMap.dispose();
      citySignMap.dispose();
      cityFacadeMap.dispose();
      crosswalkMap.dispose();
      f1AsphaltMap.dispose();
      f1SignMap.dispose();
      f1BoardMap.dispose();
      practiceAsphaltMap.dispose();
      practiceSignMap.dispose();
      highwayAsphaltMap.dispose();
      highwaySignMap.dispose();
      oneWayAsphaltMap.dispose();
      crossroadsSignMap.dispose();
      cloudLayerMap.dispose();
      dashboardGaugeMap.dispose();
    },
  };
}
