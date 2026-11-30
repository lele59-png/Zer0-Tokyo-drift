import * as THREE from 'three';

export interface ProceduralTextures {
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

  // 8. Soft Smoke Particle Sprite Texture
  const smokeCanvas = document.createElement('canvas');
  smokeCanvas.width = 128;
  smokeCanvas.height = 128;
  const smctx = smokeCanvas.getContext('2d')!;
  const smGrad = smctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  smGrad.addColorStop(0, 'rgba(241,245,249,0.72)');
  smGrad.addColorStop(0.45, 'rgba(226,232,240,0.36)');
  smGrad.addColorStop(1, 'rgba(203,213,225,0)');
  smctx.fillStyle = smGrad;
  smctx.fillRect(0, 0, 128, 128);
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

  // 15. Anime Driver Face Texture (Calm Takumi-style expression)
  const faceCanvas = document.createElement('canvas');
  faceCanvas.width = 256;
  faceCanvas.height = 256;
  const fctx = faceCanvas.getContext('2d')!;
  fctx.fillStyle = '#f2cbb0';
  fctx.fillRect(0, 0, 256, 256);
  // Subtle anime cel-shadow under brow & chin
  fctx.fillStyle = '#d9a788';
  fctx.fillRect(0, 0, 256, 62);
  fctx.fillRect(0, 212, 256, 44);
  // Sharp anime eyebrows
  fctx.strokeStyle = '#24150e';
  fctx.lineWidth = 6;
  fctx.lineCap = 'round';
  fctx.beginPath();
  fctx.moveTo(64, 96);
  fctx.lineTo(106, 101);
  fctx.moveTo(192, 96);
  fctx.lineTo(150, 101);
  fctx.stroke();
  // Calm anime eyes (upper lash + iris + white highlight)
  for (const ex of [85, 171]) {
    fctx.fillStyle = '#f8fafc';
    fctx.fillRect(ex - 16, 114, 32, 16);
    fctx.fillStyle = '#1e1613';
    fctx.beginPath();
    fctx.arc(ex, 122, 9, 0, Math.PI * 2);
    fctx.fill();
    fctx.fillStyle = '#ffffff';
    fctx.fillRect(ex - 4, 116, 4, 4);
    fctx.strokeStyle = '#140c08';
    fctx.lineWidth = 5;
    fctx.beginPath();
    fctx.moveTo(ex - 19, 113);
    fctx.lineTo(ex + 19, 115);
    fctx.stroke();
  }
  // Anime nose line & shadow
  fctx.strokeStyle = '#9c6b4e';
  fctx.lineWidth = 3;
  fctx.beginPath();
  fctx.moveTo(128, 128);
  fctx.lineTo(124, 154);
  fctx.lineTo(132, 156);
  fctx.stroke();
  // Calm straight mouth
  fctx.strokeStyle = '#7c4e3a';
  fctx.lineWidth = 3.5;
  fctx.beginPath();
  fctx.moveTo(112, 184);
  fctx.lineTo(144, 182);
  fctx.stroke();
  const driverFaceMap = new THREE.CanvasTexture(faceCanvas);
  driverFaceMap.colorSpace = THREE.SRGBColorSpace;

  // 16. White T-Shirt Anime Ink Crease Lines Texture
  const shirtCanvas = document.createElement('canvas');
  shirtCanvas.width = 256;
  shirtCanvas.height = 256;
  const shctx = shirtCanvas.getContext('2d')!;
  shctx.fillStyle = '#f1f5f9';
  shctx.fillRect(0, 0, 256, 256);
  // Crew-neck collar rim
  shctx.fillStyle = '#cbd5e1';
  shctx.fillRect(0, 0, 256, 18);
  // Crisp manga/anime shirt fold lines
  shctx.strokeStyle = '#475569';
  shctx.lineWidth = 3;
  shctx.beginPath();
  shctx.moveTo(52, 74);
  shctx.quadraticCurveTo(115, 96, 168, 84);
  shctx.moveTo(46, 148);
  shctx.quadraticCurveTo(106, 166, 154, 142);
  shctx.moveTo(192, 124);
  shctx.quadraticCurveTo(148, 150, 114, 198);
  shctx.moveTo(78, 206);
  shctx.lineTo(138, 224);
  shctx.stroke();
  const shirtFoldMap = new THREE.CanvasTexture(shirtCanvas);
  shirtFoldMap.colorSpace = THREE.SRGBColorSpace;

  return {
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
    },
  };
}
