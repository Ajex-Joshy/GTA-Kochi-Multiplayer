// One shared texture for every vehicle: Kerala number plates, bus destination boards and
// liveries. Anything untextured samples a white texel in the corner.

import { makeCanvas, canvasTexture, fitText, font, roundRect } from '../../utils/canvas.js';
import { RNG } from '../../utils/rng.js';

const SIZE = 2048;

const DESTINATIONS = [
  ['എറണാകുളം', 'ERNAKULAM'],
  ['ആലുവ', 'ALUVA'],
  ['തൃപ്പൂണിത്തുറ', 'THRIPPUNITHURA'],
  ['വൈറ്റില ഹബ്', 'VYTTILA HUB'],
  ['കാക്കനാട്', 'KAKKANAD'],
  ['ഫോർട്ട് കൊച്ചി', 'FORT KOCHI'],
  ['ഇടപ്പള്ളി', 'EDAPPALLY'],
  ['ആലപ്പുഴ', 'ALAPPUZHA'],
];

const PRIVATE_NAMES = ['ST. GEORGE', 'SREE KRISHNA', 'AL-AMEEN', 'KOCHI QUEEN', 'MALABAR EXPRESS', 'JAI HIND'];

export function buildVehicleAtlas(maxAniso = 8) {
  const canvas = makeCanvas(SIZE, SIZE);
  const ctx = canvas.getContext('2d');
  const rng = new RNG(4242);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, SIZE, SIZE);
  const rects = { plates: [], platesYellow: [], boards: [], privateNames: [], privateFront: [] };
  const uv = (x, y, w, h) => ({ u0: x / SIZE, v0: 1 - (y + h) / SIZE, u1: (x + w) / SIZE, v1: 1 - y / SIZE });

  // --- number plates: "KL 07 CB 4321" (KL-07 is Ernakulam RTO) --------------------------
  const plate = (x, y, w, h, yellow) => {
    ctx.fillStyle = yellow ? '#f2c313' : '#f4f4f0';
    roundRect(ctx, x + 2, y + 2, w - 4, h - 4, 10);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#111';
    ctx.stroke();
    // IND strip
    ctx.fillStyle = '#1d3f9c';
    ctx.fillRect(x + 8, y + 10, 34, h - 20);
    ctx.fillStyle = '#fff';
    ctx.font = font(13, 700);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('IND', x + 25, y + h - 22);
    const rto = rng.pick(['07', '07', '07', '39', '41', '43', '17', '08']);
    const series = String.fromCharCode(65 + rng.int(0, 25)) + String.fromCharCode(65 + rng.int(0, 25));
    const num = String(rng.int(1, 9999)).padStart(4, '0');
    ctx.fillStyle = '#111';
    fitText(ctx, `KL ${rto} ${series} ${num}`, x + w / 2 + 18, y + h / 2 + 3, w - 70, h * 0.62, 800);
  };
  const PW = 384;
  const PH = 96;
  for (let i = 0; i < 10; i++) {
    const x = (i % 5) * PW;
    const y = Math.floor(i / 5) * PH;
    plate(x, y, PW, PH, false);
    rects.plates.push(uv(x, y, PW, PH));
  }
  for (let i = 0; i < 5; i++) {
    const x = i * PW;
    const y = 2 * PH;
    plate(x, y, PW, PH, true);
    rects.platesYellow.push(uv(x, y, PW, PH));
  }

  // --- KSRTC destination boards (Malayalam over English) ---------------------------------
  const BW = 1024;
  const BH = 128;
  DESTINATIONS.forEach((d, i) => {
    const x = (i % 2) * BW;
    const y = 300 + Math.floor(i / 2) * BH;
    ctx.fillStyle = '#0c0c0c';
    ctx.fillRect(x, y, BW, BH);
    ctx.fillStyle = '#ffd21f';
    fitText(ctx, d[0], x + BW * 0.36, y + BH / 2 + 4, BW * 0.62, 86, 800);
    ctx.fillStyle = '#ffffff';
    fitText(ctx, d[1], x + BW * 0.84, y + BH / 2 + 4, BW * 0.28, 44, 700);
    rects.boards.push(uv(x + 6, y + 6, BW - 12, BH - 12));
  });

  // --- KSRTC side lettering ---------------------------------------------------------------
  {
    const x = 0;
    const y = 820;
    ctx.fillStyle = '#9e0d0d';
    ctx.fillRect(x, y, 1024, 160);
    ctx.fillStyle = '#f6e9b8';
    fitText(ctx, 'കെ.എസ്.ആർ.ടി.സി', x + 300, y + 84, 540, 96, 800);
    ctx.fillStyle = '#ffffff';
    fitText(ctx, 'KSRTC', x + 800, y + 84, 380, 96, 800);
    rects.ksrtcSide = uv(x, y, 1024, 160);
  }
  {
    const x = 1024;
    const y = 820;
    ctx.fillStyle = '#9e0d0d';
    ctx.fillRect(x, y, 1024, 160);
    ctx.fillStyle = '#f6e9b8';
    fitText(ctx, 'FAST PASSENGER', x + 512, y + 84, 900, 86, 800);
    rects.ksrtcType = uv(x, y, 1024, 160);
  }

  // --- private bus names (they are always flamboyant) --------------------------------------
  PRIVATE_NAMES.forEach((name, i) => {
    const x = (i % 2) * 1024;
    const y = 1000 + Math.floor(i / 2) * 150;
    const g = ctx.createLinearGradient(x, y, x + 1024, y);
    const hues = [[205, 40], [350, 20], [140, 60], [280, 30], [25, 50], [190, 320]][i];
    g.addColorStop(0, `hsl(${hues[0]} 80% 38%)`);
    g.addColorStop(1, `hsl(${hues[1]} 85% 48%)`);
    ctx.fillStyle = g;
    ctx.fillRect(x, y, 1024, 150);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    for (let k = 0; k < 9; k++) {
      ctx.beginPath();
      ctx.moveTo(x + k * 130 - 40, y + 150);
      ctx.lineTo(x + k * 130 + 60, y);
      ctx.lineTo(x + k * 130 + 100, y);
      ctx.lineTo(x + k * 130, y + 150);
      ctx.fill();
    }
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = 'rgba(0,0,0,0.65)';
    ctx.lineWidth = 8;
    ctx.font = font(104, 800);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeText(name, x + 512, y + 82);
    fitText(ctx, name, x + 512, y + 82, 960, 104, 800);
    rects.privateNames.push(uv(x, y, 1024, 150));
  });

  // --- auto rickshaw rear panel -------------------------------------------------------------
  {
    const x = 0;
    const y = 1470;
    ctx.fillStyle = '#0b0b0b';
    ctx.fillRect(x, y, 512, 256);
    ctx.fillStyle = '#f0c313';
    fitText(ctx, 'കൊച്ചി', x + 256, y + 84, 460, 110, 800);
    ctx.fillStyle = '#fff';
    fitText(ctx, 'HORN · OK · PLEASE', x + 256, y + 190, 460, 44, 700);
    rects.autoRear = uv(x, y, 512, 256);
  }

  // --- KOMBAN HOLIDAYS: Legendary Kerala Tourist Bus Graphics -------------------------------
  // 1. Giant Metallic 3D Gothic/Graffiti "Komban" Windshield Header Logo
  {
    const x = 520;
    const y = 1470;
    const w = 960;
    const h = 180;
    ctx.fillStyle = 'rgba(10, 10, 12, 0.95)';
    ctx.fillRect(x, y, w, h);
    // Silver-white gradient with sharp spiked 3D extrusion
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.45, '#e0e6ed');
    g.addColorStop(0.5, '#788290');
    g.addColorStop(1, '#c0c8d4');

    // Shadow / dark bevel
    ctx.font = font(128, 900);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#000000';
    ctx.strokeText('Komban', x + w / 2, y + 74);
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#c8102e'; // Red accent halo stroke
    ctx.strokeText('Komban', x + w / 2, y + 74);
    ctx.fillStyle = g;
    ctx.fillText('Komban', x + w / 2, y + 74);

    // Subtitle: "A LEELA SANKAR CONCERN"
    ctx.font = font(22, 700);
    ctx.fillStyle = '#e8ecf2';
    ctx.letterSpacing = '3px';
    ctx.fillText('A  L E E L A  S A N K A R  C O N C E R N', x + w / 2, y + 148);
    ctx.letterSpacing = '0px';
    rects.kombanLogo = uv(x, y, w, h);
  }

  // 2. Komban "DAWOOD" — Side Graphic Livery ("RISE OF A DON")
  {
    const x = 520;
    const y = 1660;
    const w = 1000;
    const h = 180;
    ctx.fillStyle = '#0b0c0e';
    ctx.fillRect(x, y, w, h);

    // Dynamic red & dark grey geometric camo slashing stripes
    ctx.fillStyle = '#8a1018';
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 140 - 20, y + h);
      ctx.lineTo(x + i * 140 + 70, y);
      ctx.lineTo(x + i * 140 + 105, y);
      ctx.lineTo(x + i * 140 + 15, y + h);
      ctx.fill();
    }
    ctx.fillStyle = '#22252a';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 160 + 40, y + h);
      ctx.lineTo(x + i * 160 + 110, y);
      ctx.lineTo(x + i * 160 + 130, y);
      ctx.lineTo(x + i * 160 + 60, y + h);
      ctx.fill();
    }

    // Yellow waistline accent ribbon
    ctx.fillStyle = '#ffd200';
    ctx.fillRect(x, y + 26, w, 8);

    // "DAWOOD" bold typography & "RISE OF A DON"
    ctx.font = font(68, 900);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#000';
    ctx.fillText('DAWOOD', x + 164, y + 96);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('DAWOOD', x + 160, y + 92);

    ctx.font = font(20, 800);
    ctx.fillStyle = '#d41824';
    ctx.fillText('RISE OF A DON · KOMBAN HOLIDAYS', x + 162, y + 140);

    // Elephant mascot shield badge on left
    ctx.fillStyle = '#d41824';
    roundRect(ctx, x + 40, y + 50, 90, 90, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    fitText(ctx, '🐘 KOMBAN', x + 85, y + 95, 80, 24, 800);

    // Union Jack on rear right flank
    const flagX = x + w - 170;
    const flagY = y + 46;
    const flagW = 130;
    const flagH = 88;
    ctx.fillStyle = '#00247d';
    ctx.fillRect(flagX, flagY, flagW, flagH);
    // White diagonals
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(flagX, flagY); ctx.lineTo(flagX + flagW, flagY + flagH);
    ctx.moveTo(flagX + flagW, flagY); ctx.lineTo(flagX, flagY + flagH);
    ctx.stroke();
    // Red diagonals
    ctx.strokeStyle = '#cf142b';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(flagX, flagY); ctx.lineTo(flagX + flagW, flagY + flagH);
    ctx.moveTo(flagX + flagW, flagY); ctx.lineTo(flagX, flagY + flagH);
    ctx.stroke();
    // White cross
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(flagX + flagW / 2 - 12, flagY, 24, flagH);
    ctx.fillRect(flagX, flagY + flagH / 2 - 12, flagW, 24);
    // Red cross
    ctx.fillStyle = '#cf142b';
    ctx.fillRect(flagX + flagW / 2 - 6, flagY, 12, flagH);
    ctx.fillRect(flagX, flagY + flagH / 2 - 6, flagW, 12);

    rects.kombanDawoodSide = uv(x, y, w, h);
  }

  // 3. Komban "BOMBAY" — Side Graphic Livery ("HISTORY OF DARKNESS")
  {
    const x = 520;
    const y = 1850;
    const w = 1000;
    const h = 180;
    ctx.fillStyle = '#090a0d';
    ctx.fillRect(x, y, w, h);

    // Blazing crimson & amber flame tribal sweeps
    for (let i = 0; i < 9; i++) {
      const gFlame = ctx.createLinearGradient(x + i * 110, y + h, x + i * 110 + 60, y);
      gFlame.addColorStop(0, '#b80c18');
      gFlame.addColorStop(0.6, '#ff4800');
      gFlame.addColorStop(1, '#ffc000');
      ctx.fillStyle = gFlame;
      ctx.beginPath();
      ctx.moveTo(x + i * 110 - 20, y + h);
      ctx.quadraticCurveTo(x + i * 110 + 40, y + 60, x + i * 110 + 75, y + 10);
      ctx.quadraticCurveTo(x + i * 110 + 30, y + 90, x + i * 110 + 15, y + h);
      ctx.fill();
    }

    // Gold waistline ribbon
    ctx.fillStyle = '#ffaa00';
    ctx.fillRect(x, y + 26, w, 8);

    // "BOMBAY" bold gothic lettering & "HISTORY OF DARKNESS"
    ctx.font = font(72, 900);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#000';
    ctx.fillText('BOMBAY', x + 164, y + 96);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('BOMBAY', x + 160, y + 92);

    ctx.font = font(20, 800);
    ctx.fillStyle = '#ff6600';
    ctx.fillText('HISTORY OF DARKNESS · KOMBAN EMPEROR', x + 162, y + 140);

    // Elephant mascot shield badge on left
    ctx.fillStyle = '#ff4800';
    roundRect(ctx, x + 40, y + 50, 90, 90, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    fitText(ctx, '🐘 KOMBAN', x + 85, y + 95, 80, 24, 800);

    rects.kombanBombaySide = uv(x, y, w, h);
  }

  // 4. Front Grill Badges ("DAWOOD" / "EMPEROR STRIKES AGAIN" & "BOMBAY" / "HISTORY OF DARKNESS")
  {
    // Dawood Front Badge
    const x = 1530;
    const y = 1470;
    const w = 480;
    const h = 130;
    ctx.fillStyle = '#08080a';
    ctx.fillRect(x, y, w, h);
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#e01020';
    ctx.strokeRect(x + 6, y + 6, w - 12, h - 12);
    ctx.fillStyle = '#ffffff';
    ctx.font = font(42, 900);
    ctx.textAlign = 'center';
    ctx.fillText('EMPEROR STRIKES AGAIN', x + w / 2, y + 46);
    ctx.fillStyle = '#e01020';
    ctx.font = font(26, 800);
    ctx.fillText('DAWOOD · KING OF ROADS', x + w / 2, y + 94);
    rects.kombanDawoodFront = uv(x, y, w, h);
  }
  {
    // Bombay Front Badge
    const x = 1530;
    const y = 1610;
    const w = 480;
    const h = 130;
    ctx.fillStyle = '#08080a';
    ctx.fillRect(x, y, w, h);
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#ff6600';
    ctx.strokeRect(x + 6, y + 6, w - 12, h - 12);
    ctx.fillStyle = '#ffffff';
    ctx.font = font(42, 900);
    ctx.textAlign = 'center';
    ctx.fillText('HISTORY OF DARKNESS', x + w / 2, y + 46);
    ctx.fillStyle = '#ffaa00';
    ctx.font = font(26, 800);
    ctx.fillText('BOMBAY · SPECIAL EDITION', x + w / 2, y + 94);
    rects.kombanBombayFront = uv(x, y, w, h);
  }

  // 5. Visor Badge & Bull Bar Badges
  {
    // Bombay Windshield Badge
    const x = 1530;
    const y = 1750;
    const w = 480;
    const h = 90;
    ctx.fillStyle = 'rgba(10, 12, 16, 0.9)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 4;
    ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
    ctx.fillStyle = '#ffffff';
    ctx.font = font(48, 900);
    ctx.textAlign = 'center';
    ctx.fillText('BOMBAY', x + w / 2, y + 50);
    rects.kombanBombayVisor = uv(x, y, w, h);
  }
  {
    // "FUSION" Bull Bar Badge
    const x = 1530;
    const y = 1850;
    const w = 360;
    const h = 70;
    ctx.fillStyle = '#1c1f24';
    roundRect(ctx, x, y, w, h, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = font(34, 900);
    ctx.textAlign = 'center';
    ctx.fillText('F U S I O N', x + w / 2, y + 44);
    rects.kombanFusion = uv(x, y, w, h);
  }

  // --- white texel block ---------------------------------------------------------------------
  ctx.fillStyle = '#fff';
  ctx.fillRect(SIZE - 64, SIZE - 64, 64, 64);

  const texture = canvasTexture(canvas, { anisotropy: maxAniso });
  return { texture, rects };
}
