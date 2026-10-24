// The places that make this Kochi: LuLu Mall and the Marriott at Edappally, Forum Kochi
// at Maradu, the Kaloor stadium, Vyttila Mobility Hub, Brototype and Crowne Plaza at
// Kundannoor. Each is modelled from reference photographs (see docs/RESEARCH.md).

import { frame } from '../CityBuilder.js';
import { SURF } from '../SurfaceMap.js';
import { LANDMARKS, PLACE_NAMES, NODES, P } from '../layout.js';
import { FLOOR, BAY } from '../FacadeTextures.js';
import { SignSheets, board, buildLandmarkLayers } from './textures.js';
import { fitText, font, roundRect } from '../../utils/canvas.js';
import { lerp } from '../../utils/math.js';

const TAU = Math.PI * 2;

export class Landmarks {
  constructor(city) {
    this.city = city;
    this.world = city.world;
    this.surface = city.surface;
    this.colliders = city.colliders;
    this.rng = city.rng;
  }

  // ------------------------------------------------------------------------- textures
  prepare(atlas) {
    const city = this.city;
    const L = buildLandmarkLayers(atlas, city.assets);
    const flat = (tint) => ({ layer: city.surf.tank.layer, tint });
    const metal = (tint) => ({ layer: city.surf.steel.layer, tint });
    Object.assign(city.surf, {
      luluStone: { layer: L.luluStone, tint: [1, 1, 1] },
      luluBand: { layer: L.luluStone, tint: [0.78, 0.66, 0.5] },
      forumLeaf: { layer: L.forumLeaf, tint: [1, 1, 1] },
      charcoal: { layer: L.charcoal, tint: [1, 1, 1] },
      seats: { layer: L.seats, tint: [1, 1, 1] },
      pitch: { layer: L.pitch, tint: [1, 1, 1] },
      lattice: { layer: L.lattice, tint: [1, 1, 1] },
      carpark: { layer: L.carpark, tint: [1, 1, 1] },
      pavers: { layer: L.pavers, tint: [1.05, 1.0, 0.97] },
      asphalt: { layer: L.asphalt, tint: [0.62, 0.62, 0.64] },
      lawn: { layer: L.grass, tint: [0.7, 0.85, 0.55] },
      white: flat([0.93, 0.93, 0.9]),
      offWhite: flat([0.84, 0.83, 0.78]),
      black: flat([0.04, 0.04, 0.045]),
      red: flat([0.72, 0.08, 0.1]),
      terracotta: { layer: city.surf.awning.layer, tint: [1.55, 0.74, 0.4] },
      roofSteel: metal([0.72, 0.75, 0.77]),
      greenSteel: metal([0.2, 0.42, 0.33]),
      chrome: metal([0.85, 0.86, 0.88]),
      lamp: flat([1.6, 1.55, 1.4]),
      concreteLm: { layer: city.surf.roofFlat.layer, tint: [0.84, 0.82, 0.78] },
      glassWall: { layer: city.surf[city.byStyle.glass[0].key].layer, tint: [1, 1, 1] },
      glassDark: { layer: city.surf[city.byStyle.glass[1].key].layer, tint: [1, 1, 1] },
      hotelWhite: { layer: city.surf[city.byStyle.apartment[0].key].layer, tint: [1, 1, 1] },
      hotelCream: { layer: city.surf[city.byStyle.apartment[1].key].layer, tint: [1, 0.97, 0.9] },
      ksumCyan: flat([0.0, 0.7, 0.95]),
      ksumOrange: flat([0.96, 0.48, 0.12]),
      ksumBlue: flat([0.08, 0.22, 0.55]),
      alameenGreen: flat([0.05, 0.42, 0.2]),
      alameenGold: flat([0.92, 0.76, 0.18]),
      chikoosRed: flat([0.84, 0.12, 0.12]),
      chikoosYellow: flat([0.98, 0.76, 0.1]),
      chikoosTile: { layer: city.surf.awning.layer, tint: [1.6, 0.5, 0.35] },
      kwmCyan: flat([0.0, 0.7, 0.85]),
      kwmTeal: flat([0.04, 0.44, 0.47]),
      kwmWhite: flat([0.96, 0.96, 0.97]),
      pontoonGrey: flat([0.38, 0.40, 0.42]),
      fenderBlack: flat([0.08, 0.08, 0.09]),
      helipadYellow: flat([0.96, 0.82, 0.12]),
      concreteDark: { layer: city.surf.roofFlat.layer, tint: [0.35, 0.35, 0.38] },
      teal: flat([0.04, 0.44, 0.47]),
      rail: metal([0.5, 0.52, 0.55]),
    });
    this.signs = new SignSheets(28);
    this._drawSigns();
    this.signLayers = this.signs.sheets.map((s, i) => atlas.add(`sign${i}`, s.canvas, { rough: 0.55, metal: 0.05 }));
  }

  _drawSigns() {
    const s = this.signs;
    // LuLu: flower mark over the italic wordmark.
    s.add('lulu', 512, 300, (c, w, h) => {
      const petals = ['#e6007e', '#f39200', '#ffde00', '#95c11f', '#009fe3', '#662483', '#e30613', '#00a19a'];
      c.save();
      c.translate(w / 2, 74);
      petals.forEach((col, i) => {
        c.rotate(TAU / petals.length);
        c.fillStyle = col;
        c.beginPath();
        c.ellipse(0, -36, 13, 34, 0, 0, TAU);
        c.fill();
      });
      c.restore();
      c.fillStyle = '#d3141c';
      c.font = `italic 800 150px Georgia, 'Times New Roman', serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineWidth = 8;
      c.strokeStyle = '#fff6d8';
      c.strokeText('LuLu', w / 2, 200);
      c.fillText('LuLu', w / 2, 200);
      void h;
    });
    s.add('luluMl', 512, 120, (c, w, h) => board(c, w, h, { bg: '#b3131b', fg: '#fff', border: '#f5d37a', lines: [{ text: 'ലുലു മാൾ · LuLu MALL' }] }));
    s.add('luluHyper', 512, 110, (c, w, h) => board(c, w, h, { bg: '#0d7a3a', fg: '#fff', lines: [{ text: 'LuLu HYPERMARKET' }] }));
    s.add('marriott', 512, 120, (c, w, h) => board(c, w, h, { bg: '#1a1010', fg: '#f3e6d0', border: '#8a1a1a', lines: [{ text: 'MARRIOTT', size: 1.5 }, { text: 'K O C H I', size: 0.7, weight: 400 }] }));
    // Forum.
    const butterfly = (c, x, y, k) => {
      const cols = ['#e6007e', '#f39200', '#009fe3', '#95c11f'];
      cols.forEach((col, i) => {
        c.fillStyle = col;
        c.beginPath();
        const a = -0.9 + i * 0.6;
        c.ellipse(x + Math.cos(a) * 18 * k, y + Math.sin(a) * 18 * k - 6 * k, 16 * k, 27 * k, a + Math.PI / 2, 0, TAU);
        c.fill();
      });
    };
    s.add('forumRoof', 512, 170, (c, w, h) => {
      butterfly(c, 62, 86, 1.35);
      c.fillStyle = '#4a4d52';
      fitText(c, 'forum', 118, h / 2 + 8, w - 128, 150, 800, 'left');
    });
    s.add('forumScreen', 512, 300, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#f08a1c');
      g.addColorStop(1, '#e2521a');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      butterfly(c, 96, 150, 1.6);
      c.fillStyle = '#fff';
      fitText(c, 'forum', 170, 122, w - 200, 110, 800, 'left');
      fitText(c, 'കൊച്ചി · Kochi', 176, 206, w - 210, 40, 700, 'left');
      c.strokeStyle = '#111';
      c.lineWidth = 10;
      c.strokeRect(5, 5, w - 10, h - 10);
    });
    s.add('thomsun', 400, 96, (c, w, h) => board(c, w, h, { bg: '#f4f4f0', fg: '#c4161c', lines: [{ text: 'THOMSUN' }], radius: 4 }));
    s.add('prestige', 256, 120, (c, w, h) => board(c, w, h, { bg: '#f4f4f0', fg: '#1a1a1a', lines: [{ text: 'Prestige', size: 1.4 }, { text: 'GROUP', size: 0.6, weight: 400 }], radius: 4 }));
    s.add('forumCanopy', 512, 80, (c, w, h) => board(c, w, h, { bg: '#16181a', fg: '#fff', lines: [{ text: 'forum   ·   ഫോറം' }], radius: 2 }));
    s.add('artiste', 384, 96, (c, w, h) => board(c, w, h, { bg: null, fg: '#2a2a2a', lines: [{ text: 'THE ARTISTE' }] }));
    // Stadium.
    s.add('stadium', 1000, 170, (c, w, h) =>
      board(c, w, h, {
        bg: '#0f3f7a',
        fg: '#fff',
        border: '#f5d37a',
        lines: [{ text: 'ജവഹർലാൽ നെഹ്‌റു അന്താരാഷ്ട്ര സ്റ്റേഡിയം', size: 1.1 }, { text: 'JAWAHARLAL NEHRU INTERNATIONAL STADIUM · KALOOR', size: 0.8 }],
      }),
    );
    s.add('yellow', 256, 120, (c, w, h) => board(c, w, h, { bg: '#f2c313', fg: '#123a8a', lines: [{ text: 'മഞ്ഞപ്പട', size: 1.3 }, { text: 'KALOOR · YELLOW ARMY', size: 0.6 }], radius: 0 }));
    s.add('gcda', 256, 80, (c, w, h) => board(c, w, h, { bg: '#f4f4f0', fg: '#0f3f7a', lines: [{ text: 'GCDA · GATE' }], radius: 0 }));
    // Mobility hub.
    s.add('hub', 1000, 190, (c, w, h) =>
      board(c, w, h, {
        bg: '#0b5f8a',
        fg: '#fff',
        border: '#fff',
        lines: [{ text: 'വൈറ്റില മൊബിലിറ്റി ഹബ്', size: 1.15 }, { text: 'VYTTILA MOBILITY HUB', size: 0.85 }],
      }),
    );
    s.add('waterMetro', 512, 120, (c, w, h) => board(c, w, h, { bg: '#0a6f78', fg: '#fff', lines: [{ text: 'കൊച്ചി വാട്ടർ മെട്രോ', size: 1.1 }, { text: 'KOCHI WATER METRO', size: 0.8 }] }));
    s.add('ksrtcBoard', 512, 110, (c, w, h) => board(c, w, h, { bg: '#9e0d0d', fg: '#f6e9b8', lines: [{ text: 'കെ.എസ്.ആർ.ടി.സി · KSRTC' }] }));
    for (let i = 1; i <= 8; i++) s.add(`bay${i}`, 96, 96, (c, w, h) => {
      c.fillStyle = '#1456a0';
      c.beginPath();
      c.arc(w / 2, h / 2, 44, 0, TAU);
      c.fill();
      c.fillStyle = '#fff';
      fitText(c, String(i), w / 2, h / 2 + 3, 70, 64, 800);
    });
    // Brototype.
    s.add('brototype', 1000, 200, (c, w, h) => {
      c.fillStyle = '#0b0b0c';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#e11d2e';
      c.fillRect(0, h - 14, w, 14);
      c.fillStyle = '#f2f2f2';
      c.save();
      c.translate(w / 2, h * 0.42);
      c.scale(1.35, 1);
      c.font = `900 118px "Arial Black", "Helvetica Neue", Arial, sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('BROTOTYPE', 0, 0);
      c.restore();
      c.fillStyle = '#bdbdbd';
      c.font = font(30, 400);
      c.textAlign = 'center';
      c.fillText('BROTHER YOU NEVER HAD   ·   ബ്രോട്ടോടൈപ്പ്', w / 2, h * 0.8);
    });
    s.add('brototypeBlade', 128, 512, (c, w, h) => {
      c.fillStyle = '#e11d2e';
      c.fillRect(0, 0, w, h);
      c.save();
      c.translate(w / 2, h / 2);
      c.rotate(-Math.PI / 2);
      c.fillStyle = '#fff';
      c.font = `900 78px "Arial Black", Arial, sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('BROTOTYPE', 0, 4);
      c.restore();
    });
    s.add('crowne', 512, 110, (c, w, h) => board(c, w, h, { bg: '#5a1233', fg: '#fff', lines: [{ text: 'CROWNE PLAZA', size: 1.3 }, { text: 'K O C H I', size: 0.6, weight: 400 }] }));
    s.add('oberon', 512, 120, (c, w, h) => {
      c.fillStyle = '#ff6b00';
      roundRect(c, 0, 0, w, h, 14);
      c.fill();
      c.fillStyle = '#ffffff';
      c.font = `900 68px "Arial Black", Arial, sans-serif`;
      c.textAlign = 'center';
      c.fillText('OBERON MALL', w / 2, h * 0.58);
      c.font = font(26, 700);
      c.fillText('ഓബറോൺ മാൾ · KOCHI', w / 2, h * 0.88);
    });
    s.add('north_station', 800, 160, (c, w, h) => {
      c.fillStyle = '#ffd600';
      c.fillRect(0, 0, w, h);
      c.lineWidth = 10;
      c.strokeStyle = '#000000';
      c.strokeRect(5, 5, w - 10, h - 10);
      c.fillStyle = '#000000';
      c.textAlign = 'center';
      fitText(c, 'എറണാകുളം ടൗൺ', w / 2, 42, w - 40, 42, 800);
      fitText(c, 'ERNAKULAM TOWN', w / 2, 92, w - 40, 44, 900);
      fitText(c, 'एरणाकुलम टाउन', w / 2, 134, w - 40, 32, 700);
    });
    s.add('marine_drive', 600, 140, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#005f73');
      g.addColorStop(1, '#0a9396');
      c.fillStyle = g;
      roundRect(c, 0, 0, w, h, 16);
      c.fill();
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      fitText(c, 'മറൈൻ ഡ്രൈവ്', w / 2, 46, w - 40, 42, 800);
      fitText(c, 'MARINE DRIVE KOCHI', w / 2, 96, w - 40, 38, 900);
      fitText(c, 'PROMENADE & RAINBOW BRIDGE', w / 2, 126, w - 60, 22, 600);
    });
    s.add('high_court', 700, 100, (c, w, h) => {
      c.fillStyle = '#222225';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#f5d37a';
      c.textAlign = 'center';
      fitText(c, 'HIGH COURT OF KERALA', w / 2, 54, w - 40, 46, 800);
      fitText(c, 'കേരള ഹൈക്കോടതി', w / 2, 86, w - 40, 26, 700);
    });
    // Metro station name boards.
    const metro = this.world.metro;
    if (metro) {
      for (const line of metro.lines) {
        for (const st of line.stations) {
          s.add(`metro_${st.name}`, 1000, 76, (c, w, h) => {
            const g = c.createLinearGradient(0, 0, 0, h);
            g.addColorStop(0, '#15918a');
            g.addColorStop(1, '#0b5f5b');
            c.fillStyle = g;
            c.fillRect(0, 0, w, h);
            c.fillStyle = '#fff';
            c.beginPath();
            c.arc(40, h / 2, 27, 0, TAU);
            c.fill();
            c.fillStyle = '#0d6f6a';
            fitText(c, 'M', 40, h / 2 + 2, 40, 38, 800);
            c.fillStyle = '#fff';
            fitText(c, st.ml, 80 + 215, h / 2 + 2, 420, 52, 800);
            fitText(c, st.name.toUpperCase(), 520 + 235, h / 2 + 2, 460, 44, 700);
          });
        }
      }
    }
    // Green trilingual NHAI place boards.
    for (const id in PLACE_NAMES) {
      const n = PLACE_NAMES[id];
      s.add(`place_${id}`, 300, 220, (c, w, h) =>
        board(c, w, h, {
          bg: '#0c6b3d',
          fg: '#fff',
          border: '#fff',
          radius: 14,
          lines: [{ text: n.ml, size: 1.1 }, { text: n.hi, size: 1.0, weight: 700 }, { text: n.en, size: 0.95 }],
        }),
      );
    }
    // Direction boards on the approaches.
    const dirs = [
      ['dir_V_n', ['↑ ഇടപ്പള്ളി · EDAPPALLY', '← കടവന്ത്ര · KADAVANTHRA', '→ തൃപ്പൂണിത്തുറ · THRIPPUNITHURA']],
      ['dir_V_s', ['↑ ആലപ്പുഴ · ALAPPUZHA', '← തൃപ്പൂണിത്തുറ · THRIPPUNITHURA', '→ എറണാകുളം · ERNAKULAM']],
      ['dir_K_n', ['↑ വൈറ്റില · VYTTILA', '← തേവര · THEVARA', '→ മരട് · MARADU']],
      ['dir_K_s', ['↑ അരൂർ · AROOR', '← മരട് · MARADU', '→ വില്ലിംഗ്ടൺ ഐലൻഡ് · W. ISLAND']],
      ['dir_PB_n', ['↑ ഇടപ്പള്ളി · EDAPPALLY', '← കലൂർ · KALOOR', '→ കാക്കനാട് · KAKKANAD']],
      ['dir_PB_s', ['↑ വൈറ്റില · VYTTILA', '← കാക്കനാട് · KAKKANAD', '→ കലൂർ · KALOOR']],
      ['dir_E_n', ['↑ ആലുവ · ALUVA', '← ഗുരുവായൂർ · GURUVAYUR', '→ ലുലു മാൾ · LuLu MALL']],
      ['dir_E_s', ['↑ വൈറ്റില · VYTTILA', '→ പാലാരിവട്ടം · PALARIVATTOM', '← ചേരാനല്ലൂർ · CHERANALLOOR']],
      ['dir_KAL_n', ['↑ ആലുവ · ALUVA (NH 544)', '→ കിൻഫ്ര · KINFRA / STARTUP MISSION', '↓ ഇടപ്പള്ളി · EDAPPALLY']],
      ['dir_MARADU', ['← കുണ്ടന്നൂർ · KUNDANNOOR', '↑ പേട്ട പാലം · PETTA BRIDGE', '→ തൃപ്പൂണിത്തുറ · THRIPUNITHURA (SN JN)']],
      ['dir_SN', ['← മരട് മിനി ബൈപാസ് · MARADU (MINI BYPASS)', '↑ തൃപ്പൂണിത്തുറ ടൗൺ · THRIPUNITHURA', '→ വടക്കേക്കോട്ട · VADAKKEKOTTA']],
      ['dir_TRP_statue', ['↑ കരിങ്ങാച്ചിറ · KARINGACHIRA', '→ ഹിൽ പാലസ് · HILL PALACE MUSEUM', '← വൈറ്റില · VYTTILA']],
    ];
    for (const [id, lines] of dirs) {
      s.add(id, 512, 230, (c, w, h) => board(c, w, h, { bg: '#0c6b3d', fg: '#fff', border: '#fff', radius: 12, lines: lines.map((t) => ({ text: t })) }));
    }
    s.add('busStop', 256, 96, (c, w, h) => board(c, w, h, { bg: '#1456a0', fg: '#fff', lines: [{ text: 'ബസ് സ്റ്റോപ്പ്', size: 1.1 }, { text: 'BUS STOP', size: 0.7 }], radius: 6 }));
    s.add('autoStand', 256, 96, (c, w, h) => board(c, w, h, { bg: '#f2c313', fg: '#111', lines: [{ text: 'ഓട്ടോ സ്റ്റാൻഡ്', size: 1.1 }, { text: 'AUTO STAND', size: 0.7 }], radius: 6 }));
    s.add('welcome', 512, 140, (c, w, h) => board(c, w, h, { bg: '#0b5f8a', fg: '#fff', border: '#fff', lines: [{ text: 'കൊച്ചിയിലേക്ക് സ്വാഗതം', size: 1.1 }, { text: 'WELCOME TO KOCHI', size: 0.8 }] }));
    s.add('speed', 128, 128, (c, w, h) => {
      c.fillStyle = '#fff';
      c.beginPath();
      c.arc(w / 2, h / 2, 60, 0, TAU);
      c.fill();
      c.strokeStyle = '#d3141c';
      c.lineWidth = 12;
      c.beginPath();
      c.arc(w / 2, h / 2, 53, 0, TAU);
      c.stroke();
      c.fillStyle = '#111';
      fitText(c, '50', w / 2, h / 2 + 4, 80, 64, 800);
    });
    s.add('oberon', 512, 120, (c, w, h) => board(c, w, h, { bg: '#1a1a1a', fg: '#ffd34d', lines: [{ text: 'ഒബ്രോൺ മാൾ', size: 1.1 }, { text: 'OBERON MALL', size: 0.8 }] }));
    s.add('goldsouk', 512, 120, (c, w, h) => board(c, w, h, { bg: '#3a2408', fg: '#f5d37a', lines: [{ text: 'GOLD SOUK GRANDE', size: 1 }, { text: 'VYTTILA', size: 0.6, weight: 400 }] }));

    // Kerala Startup Mission (Technology Innovation Zone)
    s.add('ksum_main', 1024, 260, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, '#091524');
      g.addColorStop(0.5, '#0f2038');
      g.addColorStop(1, '#081320');
      c.fillStyle = g;
      roundRect(c, 0, 0, w, h, 12);
      c.fill();
      c.fillStyle = '#00b4d8';
      c.fillRect(0, 0, w, 8);
      // Stylized innovation icon
      c.save();
      c.translate(85, h / 2 + 2);
      const drawFacet = (pts, col) => {
        c.fillStyle = col;
        c.beginPath();
        c.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
        c.closePath();
        c.fill();
      };
      drawFacet([[-48, 20], [0, -60], [-10, 0]], '#0096c7');
      drawFacet([[0, -60], [48, 20], [10, 0]], '#00b4d8');
      drawFacet([[-10, 0], [0, 52], [-48, 20]], '#023e8a');
      drawFacet([[10, 0], [48, 20], [0, 52]], '#48cae4');
      drawFacet([[-10, 0], [0, -35], [10, 0], [0, 30]], '#f77f00');
      c.restore();
      // Text
      c.fillStyle = '#ffffff';
      c.textAlign = 'left';
      c.font = font(34, 700);
      c.fillText('കേരള സ്റ്റാർട്ടപ്പ് മിഷൻ', 170, 72);
      c.font = `900 68px "Arial Black", "Helvetica Neue", sans-serif`;
      c.fillText('KERALA STARTUP MISSION', 168, 142);
      c.fillStyle = '#38bdf8';
      c.font = font(26, 700);
      c.fillText('TECHNOLOGY INNOVATION ZONE (TIZ)  ·  GOVT. OF KERALA', 172, 198);
      c.strokeStyle = '#0284c7';
      c.lineWidth = 3;
      c.strokeRect(4, 4, w - 8, h - 8);
    });

    s.add('ksum_isc', 768, 180, (c, w, h) => {
      c.fillStyle = '#0f172a';
      roundRect(c, 0, 0, w, h, 8);
      c.fill();
      c.fillStyle = '#f97316';
      c.fillRect(0, 0, w, 6);
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      fitText(c, 'INTEGRATED STARTUP COMPLEX', w / 2, 65, w - 40, 50, 900);
      c.fillStyle = '#94a3b8';
      fitText(c, "INDIA'S LARGEST STARTUP INCUBATOR · 1,000+ STARTUPS", w / 2, 125, w - 60, 24, 700);
      c.strokeStyle = '#334155';
      c.lineWidth = 2;
      c.strokeRect(2, 2, w - 4, h - 4);
    });

    s.add('ksum_fablab', 768, 160, (c, w, h) => {
      c.fillStyle = '#091528';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#06b6d4';
      c.fillRect(0, 0, w, 5);
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      fitText(c, 'SUPER FAB LAB', w / 2, 58, w - 40, 48, 900);
      c.fillStyle = '#38bdf8';
      fitText(c, 'IN COLLABORATION WITH MIT CENTER FOR BITS & ATOMS', w / 2, 115, w - 40, 22, 600);
    });

    s.add('ksum_maker', 700, 150, (c, w, h) => {
      c.fillStyle = '#0f291e';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#10b981';
      c.fillRect(0, 0, w, 5);
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      fitText(c, 'MAKER VILLAGE', w / 2, 54, w - 40, 46, 900);
      c.fillStyle = '#6ee7b7';
      fitText(c, "INDIA'S LARGEST ELECTRONIC HARDWARE INCUBATOR", w / 2, 108, w - 40, 22, 600);
    });

    s.add('ksum_gate', 960, 200, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, '#0a192f');
      g.addColorStop(1, '#112240');
      c.fillStyle = g;
      roundRect(c, 0, 0, w, h, 10);
      c.fill();
      c.fillStyle = '#f59e0b';
      c.fillRect(0, 0, w, 6);
      c.fillStyle = '#e2e8f0';
      c.textAlign = 'center';
      fitText(c, 'കേരള സർക്കാർ · GOVERNMENT OF KERALA', w / 2, 42, w - 60, 28, 700);
      c.fillStyle = '#ffffff';
      fitText(c, 'TECHNOLOGY INNOVATION ZONE (TIZ)', w / 2, 100, w - 60, 50, 900);
      c.fillStyle = '#38bdf8';
      fitText(c, 'KERALA STARTUP MISSION  ·  KINFRA HI-TECH PARK', w / 2, 155, w - 80, 30, 700);
      c.strokeStyle = '#38bdf8';
      c.lineWidth = 3;
      c.strokeRect(3, 3, w - 6, h - 6);
    });

    // Al-Ameen College Entrance Arch
    s.add('alameen_arch', 1024, 220, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, '#064e3b');
      g.addColorStop(0.5, '#047857');
      g.addColorStop(1, '#064e3b');
      c.fillStyle = g;
      roundRect(c, 0, 0, w, h, 12);
      c.fill();
      c.strokeStyle = '#f59e0b';
      c.lineWidth = 6;
      c.strokeRect(6, 6, w - 12, h - 12);
      c.fillStyle = '#fef08a';
      fitText(c, 'അൽ-അമീൻ കോളേജ് എടത്തല', w / 2, 45, w - 80, 34, 700);
      c.fillStyle = '#ffffff';
      fitText(c, 'AL-AMEEN COLLEGE, EDATHALA', w / 2, 110, w - 60, 52, 900);
      c.fillStyle = '#a7f3d0';
      fitText(c, 'ESTD 1981 · AFFILIATED TO MG UNIVERSITY · NAAC ACCREDITED', w / 2, 168, w - 100, 26, 600);
    });

    // Al-Ameen College Main Academic Block
    s.add('alameen_main', 900, 180, (c, w, h) => {
      c.fillStyle = '#064e3b';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#ffffff';
      fitText(c, 'AL-AMEEN COLLEGE', w / 2, 60, w - 60, 50, 900);
      c.fillStyle = '#fde047';
      fitText(c, 'MAIN ACADEMIC & ADMINISTRATIVE COMPLEX', w / 2, 125, w - 80, 28, 700);
      c.strokeStyle = '#fde047';
      c.lineWidth = 4;
      c.strokeRect(4, 4, w - 8, h - 8);
    });

    // AIS Space (AI Hub & Incubation Centre)
    s.add('ais_space', 800, 200, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#030712');
      g.addColorStop(1, '#0f172a');
      c.fillStyle = g;
      roundRect(c, 0, 0, w, h, 8);
      c.fill();
      c.fillStyle = '#06b6d4';
      c.fillRect(0, 0, w, 6);
      c.fillStyle = '#38bdf8';
      fitText(c, 'AIS SPACE · AI & INNOVATION HUB', w / 2, 60, w - 60, 48, 900);
      c.fillStyle = '#e2e8f0';
      fitText(c, 'AL-AMEEN INCUBATION CENTRE (AIBIC) · AI LABS & MAKERSPACE', w / 2, 120, w - 80, 24, 600);
      c.fillStyle = '#22d3ee';
      fitText(c, 'എ.ഐ.എസ് സ്പേസ് · ഇന്നൊവേഷൻ ഹബ്', w / 2, 162, w - 100, 22, 600);
      c.strokeStyle = '#06b6d4';
      c.lineWidth = 3;
      c.strokeRect(3, 3, w - 6, h - 6);
    });

    // Chikoos Hotel & Restaurant
    s.add('chikoos', 700, 180, (c, w, h) => {
      c.fillStyle = '#b91c1c';
      roundRect(c, 0, 0, w, h, 6);
      c.fill();
      c.strokeStyle = '#fef08a';
      c.lineWidth = 4;
      c.strokeRect(4, 4, w - 8, h - 8);
      c.fillStyle = '#facc15';
      fitText(c, 'CHIKOOS HOTEL', w / 2, 60, w - 50, 60, 900);
      c.fillStyle = '#ffffff';
      fitText(c, 'ചിക്കൂസ് ഹോട്ടൽ & റസ്റ്റോറൻ്റ്', w / 2, 115, w - 60, 32, 700);
      c.fillStyle = '#fef08a';
      fitText(c, 'MALABAR DUM BIRYANI · POROTTA · BEEF · CHAI', w / 2, 152, w - 80, 22, 600);
    });

    // Chikoos Roadside Menu Board
    s.add('chikoos_board', 360, 480, (c, w, h) => {
      c.fillStyle = '#1e1b18';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#eab308';
      c.lineWidth = 5;
      c.strokeRect(5, 5, w - 10, h - 10);
      c.fillStyle = '#facc15';
      fitText(c, 'CHIKOOS SPECIAL', w / 2, 45, w - 20, 32, 800);
      c.fillStyle = '#ffffff';
      c.fillRect(15, 70, w - 30, 2);
      c.fillStyle = '#f8fafc';
      fitText(c, 'പൊറോട്ട & ബീഫ് റോസ്റ്റ്', w / 2, 115, w - 30, 26, 700);
      fitText(c, 'ചിക്കൻ ദം ബിരിയാണി', w / 2, 175, w - 30, 26, 700);
      fitText(c, 'കുഴിമന്തി / Alfahm', w / 2, 235, w - 30, 24, 700);
      fitText(c, 'തട്ടുകട ദോശ & ഓംലെറ്റ്', w / 2, 295, w - 30, 24, 700);
      fitText(c, 'സ്പെഷ്യൽ കട്ടൻ ചായ / സുലൈമാനി', w / 2, 355, w - 30, 22, 700);
      c.fillStyle = '#4ade80';
      fitText(c, 'HOT & FRESH SERVED', w / 2, 430, w - 40, 24, 800);
    });

    // Kombara Junction Gantry / Direction Sign
    s.add('dir_KOMBARA_n', 600, 240, (c, w, h) => {
      c.fillStyle = '#065f46';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#fff';
      c.lineWidth = 4;
      c.strokeRect(4, 4, w - 8, h - 8);
      c.fillStyle = '#ffffff';
      fitText(c, '↑ അൽ-അമീൻ കോളേജ് / AI SPACE (1.2 km)', w / 2, 50, w - 30, 28, 700);
      fitText(c, '→ പൂക്കാട്ടുപടി / കിഴക്കമ്പലം (4.5 km)', w / 2, 115, w - 30, 28, 700);
      fitText(c, '← കളമശ്ശേരി / KSUM / ആലുവ', w / 2, 180, w - 30, 28, 700);
    });

    // Kombara Auto Stand Board
    s.add('kombara_auto', 480, 140, (c, w, h) => {
      c.fillStyle = '#1e293b';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#facc15';
      c.lineWidth = 4;
      c.strokeRect(3, 3, w - 6, h - 6);
      c.fillStyle = '#facc15';
      fitText(c, 'കൊമ്പാറ ഓട്ടോ സ്റ്റാൻഡ്', w / 2, 45, w - 30, 32, 800);
      c.fillStyle = '#ffffff';
      fitText(c, 'KOMBARA AUTO STAND · EDATHALA', w / 2, 95, w - 30, 24, 700);
    });

    // NHAI Overhead Highway Gantry on NH 544 approaching Kalamassery
    s.add('gantry_nh544_kal', 1024, 250, (c, w, h) => {
      c.fillStyle = '#065f46';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#ffffff';
      c.lineWidth = 5;
      c.strokeRect(4, 4, w - 8, h - 8);
      c.fillStyle = '#ffffff';
      c.fillRect(w * 0.52, 10, 3, h - 20);
      c.textAlign = 'left';
      c.fillStyle = '#fef08a';
      fitText(c, '↑  NH 544  ആലുവ · അങ്കമാലി · തൃശൂർ', 30, 60, w * 0.48 - 40, 36, 800, 'left');
      c.fillStyle = '#ffffff';
      fitText(c, '↑  ALUVA · ANGAMALY · THRISSUR', 30, 130, w * 0.48 - 40, 42, 900, 'left');
      c.fillStyle = '#a7f3d0';
      fitText(c, 'SPEED LIMIT 90 km/h · TOLL ROAD', 30, 195, w * 0.48 - 40, 24, 600, 'left');
      c.fillStyle = '#fef08a';
      fitText(c, '➔  കളമശ്ശേരി · കിൻഫ്ര · സ്റ്റാർട്ടപ്പ് മിഷൻ', w * 0.55, 60, w * 0.43, 34, 800, 'left');
      c.fillStyle = '#fde047';
      fitText(c, '➔  KALAMASSERY · KSUM · KINFRA', w * 0.55, 130, w * 0.43, 40, 900, 'left');
      c.fillStyle = '#e2e8f0';
      fitText(c, 'EDATHALA · AL-AMEEN (RIGHT TURN 200m)', w * 0.55, 195, w * 0.43, 24, 600, 'left');
    });

    // Overhead Gantry at Kalamassery Junction Right Turn
    s.add('gantry_kal_turn', 960, 200, (c, w, h) => {
      c.fillStyle = '#047857';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#facc15';
      c.lineWidth = 5;
      c.strokeRect(4, 4, w - 8, h - 8);
      c.fillStyle = '#fef08a';
      fitText(c, '➔  കേരള സ്റ്റാർട്ടപ്പ് മിഷൻ · കിൻഫ്ര പാർക്ക് · എടത്തല', w / 2, 55, w - 60, 34, 800);
      c.fillStyle = '#ffffff';
      fitText(c, '➔  KSUM (STARTUP MISSION) · EDATHALA · AL-AMEEN', w / 2, 115, w - 60, 44, 900);
      c.fillStyle = '#a7f3d0';
      fitText(c, 'TECHNOLOGY INNOVATION ZONE · AIBIC AI HUB', w / 2, 165, w - 80, 26, 600);
    });

    // Kalamassery Welcome Monument
    s.add('kal_welcome', 800, 200, (c, w, h) => {
      c.fillStyle = '#1e3a8a';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#f59e0b';
      c.lineWidth = 4;
      c.strokeRect(4, 4, w - 8, h - 8);
      c.fillStyle = '#fef08a';
      fitText(c, 'കളമശ്ശേരി നഗരസഭയിലേക്ക് സ്വാഗതം', w / 2, 50, w - 60, 36, 800);
      c.fillStyle = '#ffffff';
      fitText(c, 'WELCOME TO KALAMASSERY MUNICIPALITY', w / 2, 110, w - 60, 44, 900);
      c.fillStyle = '#93c5fd';
      fitText(c, "KERALA'S INDUSTRIAL & STARTUP CAPITAL", w / 2, 165, w - 80, 26, 700);
    });

    // Kochi Water Metro Terminal Signs
    s.add('kwm_highcourt', 800, 160, (c, w, h) => {
      c.fillStyle = '#0f2b38';
      roundRect(c, 0, 0, w, h, 8);
      c.fill();
      c.fillStyle = '#00a399';
      c.fillRect(0, 0, w, 6);
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      fitText(c, 'ഹൈക്കോടതി വാട്ടർ മെട്രോ ടെർമിനൽ', w / 2, 52, w - 40, 42, 800);
      c.fillStyle = '#38bdf8';
      fitText(c, 'HIGH COURT WATER METRO TERMINAL · KOCHI', w / 2, 112, w - 40, 36, 800);
      c.strokeStyle = '#00a399';
      c.lineWidth = 3;
      c.strokeRect(3, 3, w - 6, h - 6);
    });

    s.add('kwm_kakkanad', 800, 160, (c, w, h) => {
      c.fillStyle = '#0f2b38';
      roundRect(c, 0, 0, w, h, 8);
      c.fill();
      c.fillStyle = '#00a399';
      c.fillRect(0, 0, w, 6);
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      fitText(c, 'കാക്കനാട് ചിറ്റേത്തുകര വാട്ടർ മെട്രോ', w / 2, 52, w - 40, 42, 800);
      c.fillStyle = '#38bdf8';
      fitText(c, 'KAKKANAD CHITTETHUKARA WATER METRO · INFOPARK', w / 2, 112, w - 40, 34, 800);
      c.strokeStyle = '#00a399';
      c.lineWidth = 3;
      c.strokeRect(3, 3, w - 6, h - 6);
    });

    s.add('kwm_bolgatty', 800, 160, (c, w, h) => {
      c.fillStyle = '#0f2b38';
      roundRect(c, 0, 0, w, h, 8);
      c.fill();
      c.fillStyle = '#00a399';
      c.fillRect(0, 0, w, 6);
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      fitText(c, 'ബോൾഗാട്ടി വാട്ടർ മെട്രോ ജെട്ടി', w / 2, 52, w - 40, 42, 800);
      c.fillStyle = '#38bdf8';
      fitText(c, 'BOLGATTY ISLAND WATER METRO JETTY · KOCHI', w / 2, 112, w - 40, 36, 800);
      c.strokeStyle = '#00a399';
      c.lineWidth = 3;
      c.strokeRect(3, 3, w - 6, h - 6);
    });

    s.add('bolgatty_palace', 600, 160, (c, w, h) => {
      c.fillStyle = '#1e293b';
      roundRect(c, 0, 0, w, h, 6);
      c.fill();
      c.strokeStyle = '#d4af37';
      c.lineWidth = 4;
      c.strokeRect(4, 4, w - 8, h - 8);
      c.fillStyle = '#fde047';
      c.textAlign = 'center';
      fitText(c, 'ബോൾഗാട്ടി പാലസ് & റിസോർട്ട്', w / 2, 52, w - 40, 38, 800);
      c.fillStyle = '#ffffff';
      fitText(c, 'BOLGATTY PALACE & ISLAND RESORT', w / 2, 102, w - 40, 32, 800);
      c.fillStyle = '#94a3b8';
      fitText(c, 'HERITAGE HOTEL · KTDC ESTD. 1744', w / 2, 138, w - 60, 20, 600);
    });

    // National Shrine Basilica of Our Lady of Ransom, Vallarpadam
    s.add('vallarpadam_basilica', 960, 200, (c, w, h) => {
      c.fillStyle = '#7f1d1d';
      roundRect(c, 0, 0, w, h, 8);
      c.fill();
      c.strokeStyle = '#facc15';
      c.lineWidth = 5;
      c.strokeRect(4, 4, w - 8, h - 8);
      c.fillStyle = '#fde047';
      c.textAlign = 'center';
      fitText(c, 'വല്ലാർപാടം ദേശീയ തീർത്ഥാടന ബസിലിക്ക', w / 2, 50, w - 60, 42, 800);
      c.fillStyle = '#ffffff';
      fitText(c, 'NATIONAL SHRINE BASILICA OF OUR LADY OF RANSOM', w / 2, 110, w - 60, 42, 900);
      c.fillStyle = '#fef08a';
      fitText(c, 'VALLARPADAM  ·  ESTD. 1524 PORTUGUESE MARIAN SHRINE', w / 2, 160, w - 80, 26, 600);
    });

    // DP World Cochin - Vallarpadam ICTT Container Port
    s.add('ictt_vallarpadam', 960, 200, (c, w, h) => {
      c.fillStyle = '#0b192c';
      roundRect(c, 0, 0, w, h, 8);
      c.fill();
      c.fillStyle = '#f97316';
      c.fillRect(0, 0, w, 6);
      c.strokeStyle = '#06b6d4';
      c.lineWidth = 4;
      c.strokeRect(4, 4, w - 8, h - 8);
      c.fillStyle = '#f97316';
      c.textAlign = 'center';
      fitText(c, 'DP WORLD KOCHI · ഇൻ്റർനാഷണൽ കണ്ടെയ്നർ ടെർമിനൽ', w / 2, 50, w - 60, 36, 800);
      c.fillStyle = '#ffffff';
      fitText(c, 'INTERNATIONAL CONTAINER TRANSSHIPMENT TERMINAL', w / 2, 110, w - 60, 42, 900);
      c.fillStyle = '#38bdf8';
      fitText(c, 'ICTT VALLARPADAM  ·  COCHIN PORT AUTHORITY', w / 2, 160, w - 80, 26, 700);
    });

    // Aster Medcity Hospital
    s.add('aster_medcity', 960, 200, (c, w, h) => {
      c.fillStyle = '#0f2942';
      roundRect(c, 0, 0, w, h, 8);
      c.fill();
      c.strokeStyle = '#0ea5e9';
      c.lineWidth = 5;
      c.strokeRect(4, 4, w - 8, h - 8);
      c.fillStyle = '#38bdf8';
      c.textAlign = 'center';
      fitText(c, 'ആസ്റ്റർ മെഡ്സിറ്റി · മൾട്ടി സ്പെഷ്യാലിറ്റി ഹോസ്പിറ്റൽ', w / 2, 50, w - 60, 36, 800);
      c.fillStyle = '#ffffff';
      fitText(c, 'ASTER MEDCITY · KOCHI', w / 2, 112, w - 60, 48, 900);
      c.fillStyle = '#7dd3fc';
      fitText(c, "QUATERNARY CARE  ·  WE'LL TREAT YOU WELL  ·  24x7", w / 2, 162, w - 80, 26, 700);
    });

    // Aster Medcity Emergency Bay
    s.add('aster_emergency', 600, 180, (c, w, h) => {
      c.fillStyle = '#dc2626';
      roundRect(c, 0, 0, w, h, 6);
      c.fill();
      c.strokeStyle = '#ffffff';
      c.lineWidth = 4;
      c.strokeRect(4, 4, w - 8, h - 8);
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      fitText(c, 'EMERGENCY & TRAUMA CARE · 24/7', w / 2, 60, w - 40, 46, 900);
      c.fillStyle = '#fef08a';
      fitText(c, 'തീവ്രപരിചരണ വിഭാഗം · AMBULANCE ENTRANCE', w / 2, 120, w - 40, 28, 700);
    });

    // NHAI Container Road Direction Gantries
    s.add('dir_CONTAINER_s', 640, 240, (c, w, h) => {
      c.fillStyle = '#065f46';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#ffffff';
      c.lineWidth = 4;
      c.strokeRect(4, 4, w - 8, h - 8);
      c.fillStyle = '#fef08a';
      fitText(c, '↑ വല്ലാർപാടം കണ്ടെയ്നർ ടെർമിനൽ · ICTT (1.5 km)', w / 2, 50, w - 30, 28, 700);
      c.fillStyle = '#ffffff';
      fitText(c, '← ബോൾഗാട്ടി പാലസ് & ജെട്ടി · BOLGATTY (0.8 km)', w / 2, 115, w - 30, 28, 700);
      fitText(c, '→ വൈപ്പിൻ ദ്വീപ് · VYPEEN ISLAND (2.0 km)', w / 2, 180, w - 30, 28, 700);
    });

    s.add('dir_CONTAINER_n', 640, 240, (c, w, h) => {
      c.fillStyle = '#065f46';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#ffffff';
      c.lineWidth = 4;
      c.strokeRect(4, 4, w - 8, h - 8);
      c.fillStyle = '#fef08a';
      fitText(c, '↑ ആസ്റ്റർ മെഡ്സിറ്റി · ASTER MEDCITY (2.5 km)', w / 2, 50, w - 30, 28, 700);
      c.fillStyle = '#ffffff';
      fitText(c, '↑ ചേരാനല്ലൂർ ജംഗ്ഷൻ · CHERANALLOOR (3.2 km)', w / 2, 115, w - 30, 28, 700);
      fitText(c, '➔ കളമശ്ശേരി / ഇടപ്പള്ളി · KALAMASSERY / NH 544', w / 2, 180, w - 30, 28, 700);
    });

    // Aluva Metro Terminal & KSRTC Interchange
    s.add('aluva_term', 800, 160, (c, w, h) => {
      c.fillStyle = '#0a4f54';
      roundRect(c, 0, 0, w, h, 8);
      c.fill();
      c.fillStyle = '#2fd6cf';
      c.fillRect(0, 0, w, 8);
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      fitText(c, 'ആലുവ മെട്രോ ടെർമിനൽ · കെ.എസ്.ആർ.ടി.സി', w / 2, 52, w - 40, 40, 800);
      c.fillStyle = '#a5f3fc';
      fitText(c, 'ALUVA METRO TERMINAL · KSRTC INTERCHANGE', w / 2, 112, w - 40, 36, 800);
      c.strokeStyle = '#2fd6cf';
      c.lineWidth = 3;
      c.strokeRect(3, 3, w - 6, h - 6);
    });

    // Muttom Metro Depot & KMRL Yard
    s.add('muttom_depot', 800, 160, (c, w, h) => {
      c.fillStyle = '#1e293b';
      roundRect(c, 0, 0, w, h, 8);
      c.fill();
      c.fillStyle = '#38bdf8';
      c.fillRect(0, 0, w, 8);
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      fitText(c, 'കൊച്ചി മെട്രോ മുട്ടം യാർഡ് & ഡിപ്പോ', w / 2, 52, w - 40, 40, 800);
      c.fillStyle = '#7dd3fc';
      fitText(c, 'KOCHI METRO MUTTOM DEPOT · KMRL YARD', w / 2, 112, w - 40, 36, 800);
      c.strokeStyle = '#38bdf8';
      c.lineWidth = 3;
      c.strokeRect(3, 3, w - 6, h - 6);
    });

    // Thrippunithura Metro Terminal & Southern Railway Interchange
    s.add('thrippunithura_term', 800, 160, (c, w, h) => {
      c.fillStyle = '#0a4f54';
      roundRect(c, 0, 0, w, h, 8);
      c.fill();
      c.fillStyle = '#d4af37';
      c.fillRect(0, 0, w, 8);
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      fitText(c, 'തൃപ്പൂണിത്തുറ മെട്രോ ടെർമിനൽ', w / 2, 52, w - 40, 42, 800);
      c.fillStyle = '#fde047';
      fitText(c, 'THRIPUNITHURA TERMINAL · KOCHI METRO & RAILWAY', w / 2, 112, w - 40, 34, 800);
      c.strokeStyle = '#d4af37';
      c.lineWidth = 3;
      c.strokeRect(3, 3, w - 6, h - 6);
    });

    // Hill Palace Museum Heritage Landmark
    s.add('hill_palace', 800, 160, (c, w, h) => {
      c.fillStyle = '#2d1810';
      roundRect(c, 0, 0, w, h, 8);
      c.fill();
      c.fillStyle = '#d4af37';
      c.lineWidth = 4;
      c.strokeRect(4, 4, w - 8, h - 8);
      c.fillStyle = '#fef08a';
      c.textAlign = 'center';
      fitText(c, 'ഹിൽ പാലസ് മ്യൂസിയം · തൃപ്പൂണിത്തുറ', w / 2, 52, w - 40, 40, 800);
      c.fillStyle = '#ffffff';
      fitText(c, 'HILL PALACE HERITAGE MUSEUM · ROYAL RESIDENCE', w / 2, 112, w - 40, 34, 800);
    });

    // Petta Bridge Landmark
    s.add('petta_bridge', 700, 140, (c, w, h) => {
      c.fillStyle = '#064e3b';
      roundRect(c, 0, 0, w, h, 6);
      c.fill();
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      fitText(c, 'പേട്ട പാലം · ചമ്പക്കര കനാൽ', w / 2, 45, w - 40, 38, 800);
      c.fillStyle = '#a7f3d0';
      fitText(c, 'PETTA BRIDGE · CHAMPAKKARA CANAL', w / 2, 98, w - 40, 32, 800);
      c.strokeStyle = '#10b981';
      c.lineWidth = 3;
      c.strokeRect(3, 3, w - 6, h - 6);
    });

    // Vallarpadam Marine International Raceway
    s.add('raceway_banner', 1024, 240, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, '#0a1628');
      g.addColorStop(0.5, '#050b14');
      g.addColorStop(1, '#0a1628');
      c.fillStyle = g;
      roundRect(c, 0, 0, w, h, 10);
      c.fill();
      c.fillStyle = '#1a6cd4';
      c.fillRect(0, 0, w, 8);
      c.fillStyle = '#f59e0b';
      c.fillRect(0, h - 8, w, 8);
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      fitText(c, 'വല്ലാർപാടം മറൈൻ ഇന്റർനാഷണൽ റേസ്‌വേ', w / 2, 50, w - 40, 42, 800);
      c.fillStyle = '#60a5fa';
      fitText(c, 'VALLARPADAM MARINE INTERNATIONAL RACEWAY', w / 2, 114, w - 40, 48, 900);
      c.fillStyle = '#fbbf24';
      fitText(c, 'BUGATTI SPEED PROVING GROUND  ·  KOCHI GRAND PRIX', w / 2, 178, w - 60, 32, 700);
      c.strokeStyle = '#1a6cd4';
      c.lineWidth = 4;
      c.strokeRect(4, 4, w - 8, h - 8);
    });

    s.add('raceway_gantry', 1024, 180, (c, w, h) => {
      c.fillStyle = '#111827';
      c.fillRect(0, 0, w, h);
      // Chequered flag border top & bottom
      const sq = 18;
      for (let x = 0; x < w; x += sq) {
        c.fillStyle = (Math.floor(x / sq) % 2 === 0) ? '#ffffff' : '#000000';
        c.fillRect(x, 0, sq, 14);
        c.fillRect(x, h - 14, sq, 14);
      }
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      fitText(c, 'START / FINISH  ·  VALLARPADAM MARINE CIRCUIT', w / 2, 60, w - 50, 46, 900);
      c.fillStyle = '#38bdf8';
      fitText(c, '⚡ W16 QUAD-TURBO HIGH SPEED PROVING GROUND · 420+ KM/H ⚡', w / 2, 118, w - 60, 30, 800);
    });

    s.add('raceway_speedtrap', 800, 180, (c, w, h) => {
      c.fillStyle = '#0f172a';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#eab308';
      c.lineWidth = 6;
      c.strokeRect(4, 4, w - 8, h - 8);
      c.fillStyle = '#fef08a';
      c.textAlign = 'center';
      fitText(c, 'RADAR SPEED TRAP  ·  400 KM/H CLUB', w / 2, 54, w - 40, 44, 900);
      c.fillStyle = '#38bdf8';
      fitText(c, 'TOP SPEED DETECTION GATE  ·  RECORD YOUR RUN', w / 2, 116, w - 40, 32, 800);
    });

    s.add('raceway_bugatti', 800, 180, (c, w, h) => {
      c.fillStyle = '#0a1628';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#1a6cd4';
      c.fillRect(0, 0, w, 8);
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      fitText(c, 'BUGATTI MOLSHEIM FACTORY RACING', w / 2, 54, w - 40, 44, 900);
      c.fillStyle = '#93c5fd';
      fitText(c, 'ATELIER KOCHI  ·  CHIRON HYPERCAR FLEET', w / 2, 116, w - 40, 32, 700);
    });

    s.add('raceway_grandstand', 700, 140, (c, w, h) => {
      c.fillStyle = '#1e3a8a';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#fbbf24';
      c.textAlign = 'center';
      fitText(c, 'KERALA SPEED FESTIVAL', w / 2, 46, w - 40, 42, 900);
      c.fillStyle = '#ffffff';
      fitText(c, 'GRANDSTAND A  ·  MAIN PIT STRAIGHT', w / 2, 96, w - 40, 32, 700);
    });
  }

  // --------------------------------------------------------------------------- helpers
  use(key, fr, tint = null) {
    const b = this.city.use(key, fr.cx, fr.cz);
    if (tint) b.tint = tint;
    return b;
  }

  /** Box with metric UVs. */
  box(key, fr, lx, y, lz, sx, sy, sz, { faces = 'xXzZY', tile = 4, tint = null } = {}) {
    const b = this.use(key, fr, tint);
    const c = fr.P(lx, 0, lz);
    b.box(c[0], y + sy / 2, c[2], sx, sy, sz, fr.rot, { faces, uvScale: 1 / tile });
  }

  /** Facade box: bays / floors mapped like the procedural buildings. */
  facadeBox(key, fr, lx, y0, lz, sx, sy, sz, skip = '') {
    const b = this.use(key, fr);
    const hw = sx / 2;
    const hd = sz / 2;
    const v0 = 0;
    const v1 = sy / (FLOOR * 4);
    const side = (p0, p1, len, n) => {
      const bays = Math.max(1, Math.round(len / BAY));
      b.quad([p0[0], y0, p0[2]], [p1[0], y0, p1[2]], [p1[0], y0 + sy, p1[2]], [p0[0], y0 + sy, p0[2]], [[0, v0], [bays / 4, v0], [bays / 4, v1], [0, v1]], n);
    };
    if (!skip.includes('Z')) side(fr.P(lx - hw, 0, lz + hd), fr.P(lx + hw, 0, lz + hd), sx, fr.N(0, 1));
    if (!skip.includes('X')) side(fr.P(lx + hw, 0, lz + hd), fr.P(lx + hw, 0, lz - hd), sz, fr.N(1, 0));
    if (!skip.includes('z')) side(fr.P(lx + hw, 0, lz - hd), fr.P(lx - hw, 0, lz - hd), sx, fr.N(0, -1));
    if (!skip.includes('x')) side(fr.P(lx - hw, 0, lz - hd), fr.P(lx - hw, 0, lz + hd), sz, fr.N(-1, 0));
  }

  /** Horizontal rectangle (paving, roofs) with metric UVs. */
  slab(key, fr, lx, y, lz, sx, sz, tile = 3, tint = null, up = true) {
    const b = this.use(key, fr, tint);
    const hw = sx / 2;
    const hd = sz / 2;
    b.quad(fr.P(lx - hw, y, lz + hd), fr.P(lx + hw, y, lz + hd), fr.P(lx + hw, y, lz - hd), fr.P(lx - hw, y, lz - hd), [[0, 0], [sx / tile, 0], [sx / tile, sz / tile], [0, sz / tile]], [0, up ? 1 : -1, 0]);
  }

  /** Name board. (x, y, z) is the bottom centre, (nx, nz) the way it faces. */
  signAt(id, x, y, z, nx, nz, width, both = false, anchor = { cx: x, cz: z }) {
    const r = this.signs.get(id);
    if (!r) return 0;
    const h = width / r.aspect;
    const l = Math.hypot(nx, nz) || 1;
    nx /= l;
    nz /= l;
    const rx = nz;
    const rz = -nx;
    const b = this.city.use('trim', anchor.cx, anchor.cz);
    b.curLayer = this.signLayers[r.sheet];
    b.tint = [1, 1, 1];
    const hw = width / 2;
    const ox = nx * 0.03;
    const oz = nz * 0.03;
    const p0 = [x - rx * hw + ox, y, z - rz * hw + oz];
    const p1 = [x + rx * hw + ox, y, z + rz * hw + oz];
    b.quad(p0, p1, [p1[0], y + h, p1[2]], [p0[0], y + h, p0[2]], [[r.u0, r.v0], [r.u1, r.v0], [r.u1, r.v1], [r.u0, r.v1]], [nx, 0, nz]);
    if (both) {
      const q0 = [x + rx * hw - ox, y, z + rz * hw - oz];
      const q1 = [x - rx * hw - ox, y, z - rz * hw - oz];
      b.quad(q0, q1, [q1[0], y + h, q1[2]], [q0[0], y + h, q0[2]], [[r.u0, r.v0], [r.u1, r.v0], [r.u1, r.v1], [r.u0, r.v1]], [-nx, 0, -nz]);
    }
    return h;
  }

  /** Sign on a frame: side = 'Z' front, 'z' back, 'X' right, 'x' left. */
  sign(id, fr, lx, y, lz, width, side = 'Z', both = false) {
    const n = side === 'Z' ? fr.N(0, 1) : side === 'z' ? fr.N(0, -1) : side === 'X' ? fr.N(1, 0) : fr.N(-1, 0);
    const p = fr.P(lx, 0, lz);
    return this.signAt(id, p[0], y, p[2], n[0], n[2], width, both, fr);
  }

  /** A hoarding tile used as a facade banner. */
  banner(fr, lx, y, lz, width, height, side = 'Z') {
    const tile = this.rng.int(0, this.city.hoardings.count - 1);
    const col = tile % 2;
    const row = Math.floor(tile / 2);
    const v1 = 1 - (row % 2) / 2;
    const v0 = v1 - 0.5;
    const n = side === 'Z' ? fr.N(0, 1) : side === 'z' ? fr.N(0, -1) : side === 'X' ? fr.N(1, 0) : fr.N(-1, 0);
    const p = fr.P(lx, 0, lz);
    const rx = n[2];
    const rz = -n[0];
    const b = this.city.use('trim', fr.cx, fr.cz);
    b.curLayer = this.city.hoardLayer + ((row >= 2 ? 2 : 0) + col) * 2;
    b.tint = [1, 1, 1];
    const hw = width / 2;
    const p0 = [p[0] - rx * hw + n[0] * 0.05, y, p[2] - rz * hw + n[2] * 0.05];
    const p1 = [p[0] + rx * hw + n[0] * 0.05, y, p[2] + rz * hw + n[2] * 0.05];
    b.quad(p0, p1, [p1[0], y + height, p1[2]], [p0[0], y + height, p0[2]], [[0, v0], [1, v0], [1, v1], [0, v1]], n);
  }

  solid(fr, lx, lz, sx, sz, h, tag) {
    const c = fr.P(lx, 0, lz);
    this.surface.rect(c[0], c[2], sx / 2, sz / 2, fr.rot, SURF.BUILDING, [SURF.ROAD, SURF.SIDEWALK]);
    this.colliders.addBox(c[0], c[2], sx / 2, sz / 2, fr.rot, -2, h, tag);
  }

  paved(fr, lx, lz, sx, sz) {
    const c = fr.P(lx, 0, lz);
    this.surface.rect(c[0], c[2], sx / 2, sz / 2, fr.rot, SURF.PAVED, [SURF.ROAD, SURF.SIDEWALK, SURF.BUILDING, SURF.MEDIAN]);
  }

  park(fr, lx, lz, headingOffset = 0, kind = 'car') {
    const p = fr.P(lx, 0, lz);
    this.city.parking.push({ x: p[0], z: p[2], heading: Math.atan2(fr.fx, fr.fz) + headingOffset, kind, fixed: true });
  }

  pole(fr, lx, lz, h, r = 0.09, key = 'steel') {
    const b = this.use(key, fr);
    const p = fr.P(lx, 0, lz);
    b.cylinder(p[0], 0, p[2], r, r * 0.8, h, 8, { cap: true });
    this.colliders.addCircle(p[0], p[2], r + 0.1, -1, h, 'pole');
  }

  cylinder(key, fr, lx, y0, lz, rTop, rBot, h, segs = 8, opts = { cap: true }, tint = null) {
    const b = this.use(key, fr, tint);
    const p = fr.P(lx, 0, lz);
    b.cylinder(p[0], y0, p[2], rTop, rBot, h, segs, opts);
  }

  // ----------------------------------------------------------------------------- build
  build() {
    this._lulu();
    this._forum();
    this._stadium();
    this._hub();
    this._brototype();
    this._crowne();
    this._oberon();
    this._northStation();
    this._marineDrive();
    this._ksum();
    this._alameen();
    this._chikoos();
    this._kombara();
    this._kalamassery();
    this._minorMalls();
    this._waterMetroTerminals();
    this._aluva();
    this._muttom();
    this._thrippunithura();
    this._hillPalace();
    this._pettaBridge();
    this._maraduSigns();
  }

  // ============================================================================= LuLu
  _lulu() {
    const c = LANDMARKS.lulu.p;
    const fr = frame(c[0], c[1], 1, 0); // front faces east, local X runs north
    const W = 168; // north-south
    const D = 90; // east-west
    const H = 25;
    const z0 = -8; // main block sits back from the plaza
    // Forecourt and car parks.
    this.slab('pavers', fr, 0, 0.08, 58, 210, 44, 1.5);
    this.slab('asphalt', fr, -118, 0.07, 0, 60, 150, 4);
    this.paved(fr, 0, 58, 210, 44);
    this.paved(fr, -118, 0, 60, 150);
    // Main block.
    this.box('luluStone', fr, 0, 0, z0, W, H, D, { tile: 8 });
    this.box('luluBand', fr, 0, H, z0, W + 0.6, 2.2, D + 0.6, { tile: 8 });
    this.slab('roofFlat', fr, 0, H + 2.2, z0, W, D, 4);
    this.solid(fr, 0, z0, W, D, H + 3, 'lulu');
    // Ground floor glazing along the front.
    for (const s of [-1, 1]) {
      const b = this.use('glassWall', fr);
      const x0 = s * 26;
      const x1 = s * 80;
      const zf = z0 + D / 2 + 0.06;
      b.quad(fr.P(Math.min(x0, x1), 0.1, zf), fr.P(Math.max(x0, x1), 0.1, zf), fr.P(Math.max(x0, x1), 5.4, zf), fr.P(Math.min(x0, x1), 5.4, zf), [[0, 0.02], [4, 0.02], [4, 0.2], [0, 0.2]], fr.N(0, 1));
      this.box('luluBand', fr, s * 53, 5.4, z0 + D / 2 + 1.6, 56, 0.5, 3.4, { faces: 'xXZYy', tile: 8 });
    }
    // Central glass atrium with the white tensile roof.
    const aw = 46;
    const ad = 14;
    const ah = 28;
    const az = z0 + D / 2 + ad / 2 - 3;
    this.facadeBox('glassWall', fr, 0, 0, az, aw, ah, ad, 'z');
    this.solid(fr, 0, az, aw, ad, ah, 'lulu-atrium');
    this.box('white', fr, 0, ah, az, aw + 1, 0.6, ad + 1, { faces: 'xXzZYy' });
    for (const s of [-1, 1]) this.box('luluStone', fr, s * (aw / 2 + 1.5), 0, az, 3, ah + 2, ad + 1, { tile: 8 });
    for (let i = -2; i <= 2; i++) {
      const p = fr.P(i * 9, 0, az - 2);
      const tent = this.use('white', fr);
      tent.cylinder(p[0], ah + 0.6, p[2], 5.6, 0.25, 8.5, 14, { cap: false });
      const m = this.use('chrome', fr);
      m.cylinder(p[0], ah + 9.1, p[2], 0.12, 0.05, 3.2, 6);
    }
    // Porte-cochere.
    this.box('white', fr, 0, 6.2, az + ad / 2 + 6, 34, 0.7, 13, { faces: 'xXzZYy' });
    for (const s of [-1, 1]) for (const d of [2, 11]) this.pole(fr, s * 15, az + ad / 2 + d, 6.2, 0.4, 'luluStone');
    // Signage and the big facade banners.
    const front = z0 + D / 2;
    this.sign('lulu', fr, 0, ah - 9.5, az + ad / 2 + 0.05, 17, 'Z');
    this.sign('luluMl', fr, 0, 7.2, az + ad / 2 + 12.6, 16, 'Z');
    for (const s of [-1, 1]) {
      this.sign('lulu', fr, s * 62, H - 11, front + 0.06, 16, 'Z');
      this.banner(fr, s * 38, 8, front, 15, 13.5);
    }
    this.sign('luluHyper', fr, 60, 5.8, front + 3.4, 18, 'Z');
    this.sign('lulu', fr, -W / 2 - 0.06, H - 12, z0 + 10, 18, 'x');
    this.sign('lulu', fr, W / 2 + 0.06, H - 12, z0 + 10, 18, 'X');
    this.banner(fr, -W / 2, 6, z0 - 18, 22, 13, 'x');
    this.sign('lulu', fr, 0, H + 2.4, z0 - D / 2 + 1, 20, 'z');
    // Flag poles and royal palms are added by the vegetation pass; keep posts here.
    for (let i = -4; i <= 4; i++) this.pole(fr, i * 5, 78, 11, 0.07, 'chrome');
    // Multi-level car park to the south.
    const pf = frame(...fr.P(-118, 0, -12).filter((_, i) => i !== 1), 1, 0);
    this.facadeBox('carpark', pf, 0, 0, 0, 52, 15.5, 46);
    this.slab('roofFlat', pf, 0, 15.5, 0, 52, 46, 4);
    this.solid(pf, 0, 0, 52, 46, 16, 'lulu-parking');
    this.sign('luluMl', pf, 0, 12, 23.1, 14, 'Z');
    // Surface parking in front.
    for (let i = 0; i < 26; i++) {
      if (this.rng.chance(0.62)) this.park(fr, -90 + i * 3.0, 62, Math.PI, 'car');
      if (this.rng.chance(0.5)) this.park(fr, -90 + i * 3.0, 72.5, 0, 'car');
    }
    for (let i = 0; i < 14; i++) if (this.rng.chance(0.7)) this.park(fr, 40 + i * 1.3, 50.5, Math.PI, 'bike');

    // Kochi Marriott behind the mall.
    const mf = frame(-345, -1838, 1, 0);
    const mh = 17 * FLOOR;
    this.facadeBox('hotelCream', mf, 0, 5, 0, 44, mh - 5, 24);
    this.facadeBox('glassWall', mf, 0, 0, 0, 46, 5, 26);
    this.box('luluBand', mf, 0, mh, 0, 45, 3, 25, { tile: 8 });
    this.box('luluBand', mf, 0, mh + 3, -3, 20, 4, 12, { tile: 8 });
    this.slab('roofFlat', mf, 0, mh + 3, 0, 45, 25, 4);
    this.solid(mf, 0, 0, 46, 26, mh + 6, 'marriott');
    this.sign('marriott', mf, 0, mh - 0.4, 12.6, 16, 'Z');
    this.sign('marriott', mf, -22.6, mh - 0.4, 0, 14, 'x');
    this.slab('pavers', mf, 0, 0.08, 26, 70, 26, 1.5);
    this.paved(mf, 0, 26, 70, 26);
    this.box('white', mf, 0, 5, 17, 18, 0.5, 9, { faces: 'xXzZYy' });
    for (let i = 0; i < 8; i++) if (this.rng.chance(0.6)) this.park(mf, -24 + i * 3, 32, Math.PI, 'car');

    // Skywalk from Edappally metro station.
    const st = this.world.metro?.lines[0]?.stations.find((s) => s.name === 'Edappally');
    if (st) {
      const end = fr.P(-W / 2 + 10, 0, front + 2);
      const from = [st.x + st.nx * 9, st.z + st.nz * 9];
      const dx = end[0] - from[0];
      const dz = end[2] - from[1];
      const len = Math.hypot(dx, dz);
      const sf = frame((from[0] + end[0]) / 2, (from[1] + end[2]) / 2, -dz / len, dx / len);
      this.box('glassWall', sf, 0, 7.2, 0, len, 3.2, 3.4, { faces: 'zZ', tile: 12 });
      this.box('white', sf, 0, 6.7, 0, len, 0.5, 3.8, { faces: 'xXzZYy' });
      this.box('white', sf, 0, 10.4, 0, len, 0.35, 4.2, { faces: 'xXzZYy' });
      for (let d = -len / 2 + 6; d < len / 2; d += 14) {
        const p = sf.P(d, 0, 0);
        if (this.surface.typeAt(p[0], p[2]) === SURF.ROAD) continue;
        this.pole(sf, d, 0, 6.7, 0.32, 'concreteLm');
      }
    }
  }

  // ============================================================================ Forum
  _forum() {
    const c = LANDMARKS.forum.p;
    const fr = frame(c[0], c[1], 1, 0);
    const W = 100; // along the highway
    const D = 104;
    const zc = 2;
    const front = zc + D / 2;
    // Forecourt.
    this.slab('asphalt', fr, 0, 0.07, front + 12, 128, 24, 4);
    this.slab('pavers', fr, 0, 0.085, front + 3.5, 110, 7, 1.5);
    this.paved(fr, 0, front + 10, 128, 28);
    // Charcoal podium and upper volume.
    this.box('charcoal', fr, 0, 0, zc, W, 13, D, { tile: 6 });
    this.box('charcoal', fr, 0, 13, zc - 3, W - 4, 15, D - 8, { tile: 6 });
    this.slab('roofFlat', fr, 0, 28, zc - 3, W - 4, D - 8, 4);
    this.solid(fr, 0, zc, W, D, 29, 'forum');
    // Glazed ground floor and entrance canopy.
    const g = this.use('glassDark', fr);
    g.quad(fr.P(-38, 0.1, front + 0.06), fr.P(38, 0.1, front + 0.06), fr.P(38, 5.2, front + 0.06), fr.P(-38, 5.2, front + 0.06), [[0, 0.02], [6, 0.02], [6, 0.2], [0, 0.2]], fr.N(0, 1));
    this.box('black', fr, 0, 5.3, front + 3.6, 58, 0.8, 7.4, { faces: 'xXzZYy' });
    this.sign('forumCanopy', fr, 0, 5.35, front + 7.32, 20, 'Z');
    for (const s of [-1, 1]) for (const x of [10, 27]) this.pole(fr, s * x, front + 6.6, 5.3, 0.22, 'chrome');
    // The signature facade: green / yellow leaf panels behind white vertical fins.
    const fw = 52;
    const fy0 = 6.4;
    const fy1 = 29.5;
    const leaf = this.use('forumLeaf', fr);
    const fz = front + 1.2;
    leaf.quad(fr.P(-fw / 2, fy0, fz), fr.P(fw / 2, fy0, fz), fr.P(fw / 2, fy1, fz), fr.P(-fw / 2, fy1, fz), [[0, 0], [fw / 14, 0], [fw / 14, (fy1 - fy0) / 12], [0, (fy1 - fy0) / 12]], fr.N(0, 1));
    this.box('charcoal', fr, 0, fy0, front + 0.6, fw + 1, fy1 - fy0, 1.2, { faces: 'xXY', tile: 6 });
    for (let x = -fw / 2; x <= fw / 2 + 0.01; x += 2.08) this.box('white', fr, x, fy0 - 0.4, fz + 0.75, 0.24, fy1 - fy0 + 1.2, 1.5, { faces: 'xXZY' });
    this.box('white', fr, 0, fy1 + 0.4, fz + 0.75, fw + 0.5, 0.4, 1.5, { faces: 'xXzZYy' });
    // Roof lettering, LED screens and tenant signs.
    this.sign('forumRoof', fr, 8, fy1 + 0.9, fz + 0.2, 17, 'Z');
    for (const s of [-1, 1]) {
      this.sign('forumScreen', fr, s * 38.5, 14.5, front + 0.08, 17, 'Z');
      this.box('black', fr, s * 38.5, 14.2, front + 0.02, 17.6, 10.6, 0.1, { faces: 'xXZYy' });
    }
    this.sign('thomsun', fr, -36, 25.6, front - 3.9, 17, 'Z');
    this.sign('prestige', fr, 40, 24.6, front - 3.9, 7.5, 'Z');
    this.sign('forumScreen', fr, W / 2 + 0.08, 15, zc + 20, 17, 'X');
    this.sign('forumScreen', fr, -W / 2 - 0.08, 15, zc + 20, 17, 'x');
    // White hotel block at the southern end.
    const hf = frame(...fr.P(-W / 2 - 17, 0, zc - 6).filter((_, i) => i !== 1), 1, 0);
    this.facadeBox('hotelWhite', hf, 0, 0, 0, 26, 12 * FLOOR, 62);
    this.box('white', hf, 0, 12 * FLOOR, 0, 27, 1.2, 63, { faces: 'xXzZY' });
    this.slab('roofFlat', hf, 0, 12 * FLOOR + 1.2, 0, 26, 62, 4);
    this.solid(hf, 0, 0, 26, 62, 12 * FLOOR + 2, 'artiste');
    this.sign('artiste', hf, 0, 12 * FLOOR - 4, 31.1, 12, 'Z');
    // Driveway furniture: cones are vegetation-free, flag poles, bollards.
    for (let i = -5; i <= 5; i++) this.pole(fr, i * 9, front + 24.5, 1.0, 0.09, 'black');
    for (let i = -3; i <= 3; i++) this.pole(fr, i * 4 + 46, front + 9, 10, 0.07, 'chrome');
    for (let i = 0; i < 24; i++) if (this.rng.chance(0.55)) this.park(fr, -58 + i * 3.0, front + 17.5, Math.PI, 'car');
    for (let i = 0; i < 16; i++) if (this.rng.chance(0.7)) this.park(fr, -50 + i * 1.3, front + 9.2, Math.PI, 'bike');
  }

  // ========================================================================== stadium
  _stadium() {
    const c = LANDMARKS.stadium.p;
    const cx = c[0];
    const cz = c[1];
    const fr = frame(cx, cz, 0, -1); // main gate faces north (Banerji Road / metro)
    const N = 48;
    const RO = 86;
    const tiers = [
      [50, 1.4, 60, 7.2],
      [60.6, 8.8, 70, 15.4],
      [70.6, 17.2, 81, 25],
    ];
    const gateAt = (i) => [0, 12, 24, 36].some((g) => i === g || i === (g + N - 1) % N);
    const pt = (r, a) => [cx + Math.cos(a) * r, cz + Math.sin(a) * r];
    const ring = (key, r0, y0, r1, y1, tint, tileU = 12, tileV = 12, nOut = false, skipGates = false) => {
      const b = this.use(key, fr, tint);
      for (let i = 0; i < N; i++) {
        if (skipGates && gateAt(i) && y0 < 7) continue;
        const a0 = (i / N) * TAU;
        const a1 = ((i + 1) / N) * TAU;
        const p0 = pt(r0, a0);
        const p1 = pt(r0, a1);
        const q0 = pt(r1, a0);
        const q1 = pt(r1, a1);
        const am = (a0 + a1) / 2;
        const arc = ((r0 + r1) / 2) * (a1 - a0);
        const u0 = (i * arc) / tileU;
        const u1 = ((i + 1) * arc) / tileU;
        const sl = Math.hypot(r1 - r0, y1 - y0);
        let hint;
        if (Math.abs(r1 - r0) < 0.01) hint = [Math.cos(am) * (nOut ? 1 : -1), 0, Math.sin(am) * (nOut ? 1 : -1)];
        else hint = [-Math.cos(am) * 0.5, 1, -Math.sin(am) * 0.5];
        b.quad([p0[0], y0, p0[1]], [p1[0], y0, p1[1]], [q1[0], y1, q1[1]], [q0[0], y1, q0[1]], [[u0, 0], [u1, 0], [u1, sl / tileV], [u0, sl / tileV]], hint);
      }
    };
    // Pitch and its apron.
    const pitch = this.use('pitch', fr);
    pitch.quad([cx - 52, 0.12, cz + 52], [cx + 52, 0.12, cz + 52], [cx + 52, 0.12, cz - 52], [cx - 52, 0.12, cz - 52], [[0, 0], [1, 0], [1, 1], [0, 1]], [0, 1, 0]);
    this.surface.circle(cx, cz, 52, SURF.PAVED);
    // Seating tiers and the walls between them.
    let prev = null;
    for (const [r0, y0, r1, y1] of tiers) {
      ring('seats', r0, y0, r1, y1, null, 14, 9, false, true);
      ring('concreteLm', r0, prev ? prev[3] : 0.1, r0, y0, null, 6, 6, false, true);
      prev = [r0, y0, r1, y1];
    }
    // Advertising boards around the pitch.
    ring('red', 50.02, 0.12, 50.02, 1.1, [0.1, 0.25, 0.7], 6, 6, false, true);
    // Back wall of the top tier and the outer skin.
    ring('concreteLm', 81, 25, 81, 27.5, null, 6, 6, false);
    ring('concreteLm', 81.4, 4.2, 81.4, 27.5, [0.8, 0.77, 0.7], 6, 6, true);
    // Concourse slabs.
    for (const y of [4.2, 10.5, 17, 23.5]) {
      ring('concreteLm', 81.4, y, RO + 1, y, [0.74, 0.72, 0.68], 6, 6);
      ring('concreteLm', RO + 1, y - 0.7, RO + 1, y + 1.1, [0.88, 0.86, 0.8], 6, 6, true);
      const under = this.use('concreteLm', fr, [0.5, 0.5, 0.48]);
      for (let i = 0; i < N; i++) {
        const a0 = (i / N) * TAU;
        const a1 = ((i + 1) / N) * TAU;
        const p0 = pt(81.4, a0);
        const p1 = pt(81.4, a1);
        const q0 = pt(RO + 1, a0);
        const q1 = pt(RO + 1, a1);
        under.quad([p0[0], y - 0.7, p0[1]], [p1[0], y - 0.7, p1[1]], [q1[0], y - 0.7, q1[1]], [q0[0], y - 0.7, q0[1]], undefined, [0, -1, 0]);
      }
    }
    // Radial frames.
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU;
      const p = pt(RO, a);
      const b = this.use('concreteLm', fr, [0.9, 0.88, 0.83]);
      b.box(p[0], 14.5, p[1], 3.2, 29, 1.0, a, { uvScale: 0.25, faces: 'xXzZ' });
      this.colliders.addBox(p[0], p[1], 1.6, 0.5, a, -1, 29, 'stadium-frame');
    }
    // Shops in the ring under the stand, facing outwards.
    const shopB = () => {
      const b = this.city.use('trim', cx, cz);
      b.tint = [1, 1, 1];
      return b;
    };
    for (let i = 0; i < N; i++) {
      if (gateAt(i)) continue;
      const a0 = (i / N) * TAU + 0.012;
      const a1 = ((i + 1) / N) * TAU - 0.012;
      const p0 = pt(81.6, a0);
      const p1 = pt(81.6, a1);
      const am = (a0 + a1) / 2;
      const tile = this.rng.int(0, this.city.shops.count - 1);
      const col = tile % 4;
      const row = Math.floor(tile / 4);
      const b = shopB();
      b.curLayer = this.city.shopLayer + ((row >= 4 ? 2 : 0) + (col >= 2 ? 1 : 0)) * 2;
      const u0 = (col % 2) / 2;
      const v1 = 1 - (row % 4) / 4;
      b.quad([p1[0], 0.1, p1[1]], [p0[0], 0.1, p0[1]], [p0[0], 4.1, p0[1]], [p1[0], 4.1, p1[1]], [[u0, v1 - 0.25], [u0 + 0.5, v1 - 0.25], [u0 + 0.5, v1], [u0, v1]], [Math.cos(am), 0, Math.sin(am)]);
    }
    // Folded-plate roof: alternating ridges and valleys, terracotta above, steel below.
    const roofIn = 57;
    const roofOut = 92;
    const top = this.use('terracotta', fr);
    for (let i = 0; i < N; i++) {
      const a0 = (i / N) * TAU;
      const a1 = ((i + 1) / N) * TAU;
      const lift0 = i % 2 ? 2.6 : 0;
      const lift1 = (i + 1) % 2 ? 2.6 : 0;
      const p0 = pt(roofOut, a0);
      const p1 = pt(roofOut, a1);
      const q0 = pt(roofIn, a0);
      const q1 = pt(roofIn, a1);
      const A = [p0[0], 27.6 + lift0, p0[1]];
      const B = [p1[0], 27.6 + lift1, p1[1]];
      const C = [q1[0], 32.2 + lift1, q1[1]];
      const D = [q0[0], 32.2 + lift0, q0[1]];
      const uv = [[0, 0], [2, 0], [2, 6], [0, 6]];
      top.tint = [1.55, 0.74, 0.4];
      top.quad(A, B, C, D, uv, [0, 1, 0]);
      top.tint = [0.62, 0.66, 0.66];
      top.quad([A[0], A[1] - 0.25, A[2]], [B[0], B[1] - 0.25, B[2]], [C[0], C[1] - 0.25, C[2]], [D[0], D[1] - 0.25, D[2]], uv, [0, -1, 0]);
      // Fascia at the outer edge.
      top.tint = [1.3, 0.6, 0.32];
      top.quad([A[0], A[1] - 1.2, A[2]], [B[0], B[1] - 1.2, B[2]], B, A, [[0, 0], [2, 0], [2, 0.3], [0, 0.3]], [Math.cos((a0 + a1) / 2), 0, Math.sin((a0 + a1) / 2)]);
    }
    // Green steel trusses under every ridge and valley.
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU;
      const lift = i % 2 ? 2.6 : 0;
      const p = pt((roofIn + roofOut) / 2, a);
      const b = this.use('greenSteel', fr);
      const len = roofOut - roofIn;
      b.box(p[0], 29.1 + lift, p[1], len, 0.5, 0.35, a, { faces: 'xXzZYy' });
      const q = pt(RO - 2, a);
      b.box(q[0], 26.6 + lift / 2, q[1], 0.35, 3.4 + lift, 0.35, a, { faces: 'xXzZ' });
    }
    // The four giant floodlight pylons.
    for (let k = 0; k < 4; k++) {
      const a = Math.PI / 4 + (k * Math.PI) / 2;
      const b = this.use('concreteLm', fr, [0.92, 0.9, 0.86]);
      for (const s of [-1, 1]) {
        const a0 = a + s * 0.075;
        let prevP = null;
        for (let j = 0; j <= 16; j++) {
          const t = j / 16;
          // Legs start outside the bowl and arc in over the roof.
          const r = lerp(99, 72, t * t);
          const y = 60 * Math.sin((t * Math.PI) / 2);
          const ang = lerp(a0, a + s * 0.03, t);
          const p = [cx + Math.cos(ang) * r, y, cz + Math.sin(ang) * r];
          if (prevP) b.beam(prevP, p, lerp(2.6, 1.4, (j - 1) / 16), lerp(3.2, 1.6, (j - 1) / 16), { widthEnd: lerp(2.6, 1.4, t), depthEnd: lerp(3.2, 1.6, t) });
          prevP = p;
        }
        const foot = pt(99, a0);
        this.colliders.addCircle(foot[0], foot[1], 1.8, -1, 12, 'pylon');
      }
      // Cross ties between the legs.
      for (const t of [0.45, 0.7, 0.92]) {
        const r = lerp(99, 72, t * t);
        const y = 60 * Math.sin((t * Math.PI) / 2);
        const pa = [cx + Math.cos(lerp(a - 0.075, a - 0.03, t)) * r, y, cz + Math.sin(lerp(a - 0.075, a - 0.03, t)) * r];
        const pb = [cx + Math.cos(lerp(a + 0.075, a + 0.03, t)) * r, y, cz + Math.sin(lerp(a + 0.075, a + 0.03, t)) * r];
        b.beam(pa, pb, 1.1, 1.3);
      }
      // Lamp bank.
      const head = pt(71, a);
      const hb = this.use('black', fr);
      hb.box(head[0], 61.5, head[1], 1.2, 7.5, 15, a, { faces: 'xXzZYy' });
      const lamp = this.use('lamp', fr);
      const inx = -Math.cos(a);
      const inz = -Math.sin(a);
      for (let r = 0; r < 4; r++) {
        for (let q = -5; q <= 5; q++) {
          const lx = head[0] + inx * 0.66 - Math.sin(a) * q * 1.3;
          const lz = head[1] + inz * 0.66 + Math.cos(a) * q * 1.3;
          lamp.box(lx, 59 + r * 1.7, lz, 0.12, 1.1, 0.95, a, { faces: 'xXzZYy' });
        }
      }
    }
    // Colliders for the stands (gates stay open) and the paved ring around the bowl.
    for (let i = 0; i < N; i++) {
      if (gateAt(i)) continue;
      const a = ((i + 0.5) / N) * TAU;
      const p = pt(68, a);
      this.colliders.addBox(p[0], p[1], 18.2, (TAU * 68) / N / 2 + 0.6, a, -1, 30, 'stadium');
    }
    this.surface.circle(cx, cz, RO + 2, SURF.BUILDING, [SURF.PAVED]);
    const ap = this.use('apron', fr, [0.78, 0.76, 0.72]);
    for (let i = 0; i < N; i++) {
      const a0 = (i / N) * TAU;
      const a1 = ((i + 1) / N) * TAU;
      const p0 = pt(81, a0);
      const p1 = pt(81, a1);
      const q0 = pt(118, a0);
      const q1 = pt(118, a1);
      ap.quad([p0[0], 0.08, p0[1]], [p1[0], 0.08, p1[1]], [q1[0], 0.08, q1[1]], [q0[0], 0.08, q0[1]], [[p0[0] / 4, p0[1] / 4], [p1[0] / 4, p1[1] / 4], [q1[0] / 4, q1[1] / 4], [q0[0] / 4, q0[1] / 4]], [0, 1, 0]);
    }
    for (let i = 0; i < 4; i++) {
      // Gate tunnels are open ground.
      const a = (i * Math.PI) / 2;
      for (let r = 50; r < 90; r += 2) this.surface.circle(cx + Math.cos(a - 0.065) * r, cz + Math.sin(a - 0.065) * r, 4.4, SURF.PAVED, [SURF.ROAD]);
    }
    // Annulus outside the bowl.
    for (let i = 0; i < 180; i++) {
      const a = (i / 180) * TAU;
      for (let r = 90; r <= 116; r += 3) {
        const x = cx + Math.cos(a) * r;
        const z = cz + Math.sin(a) * r;
        const t = this.surface.typeAt(x, z);
        if (t === SURF.RESERVED || t === SURF.LAND || t === SURF.VERGE) this.surface.circle(x, z, 2, SURF.PAVED, [SURF.ROAD, SURF.SIDEWALK, SURF.BUILDING, SURF.MEDIAN]);
      }
    }
    // Name board over the north gate, club banners around the ring.
    this.signAt('stadium', cx, 19.5, cz - RO - 1.7, 0, -1, 40, false, fr);
    this.signAt('stadium', cx, 19.5, cz + RO + 1.7, 0, 1, 40, false, fr);
    this.signAt('stadium', cx - RO - 1.7, 19.5, cz, -1, 0, 40, false, fr);
    this.signAt('stadium', cx + RO + 1.7, 19.5, cz, 1, 0, 40, false, fr);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU + 0.26;
      const p = pt(RO + 1.6, a);
      this.signAt(i % 2 ? 'yellow' : 'gcda', p[0], 12.2, p[1], Math.cos(a), Math.sin(a), i % 2 ? 9 : 6, false, fr);
    }
    // Parking on the apron.
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * TAU;
      if (!this.rng.chance(0.4)) continue;
      const near = [0, Math.PI / 2, Math.PI, Math.PI * 1.5].some((g) => Math.abs(((a - g + Math.PI * 3) % TAU) - Math.PI) < 0.16);
      if (near) continue;
      const p = pt(104, a);
      if (this.surface.typeAt(p[0], p[1]) !== SURF.PAVED) continue;
      this.city.parking.push({ x: p[0], z: p[1], heading: Math.atan2(-Math.cos(a), -Math.sin(a)), kind: this.rng.chance(0.3) ? 'bike' : 'car', fixed: true });
    }
  }

  // ============================================================== Vyttila Mobility Hub
  _hub() {
    const c = LANDMARKS.hub.p;
    const fr = frame(c[0], c[1] - 42, 0, 1); // bays face south, local X runs east
    this.hubFrame = fr;
    const bays = 11;
    const bw = 13;
    const total = bays * bw;
    // Yard: paver apron by the bays, asphalt for the buses.
    this.slab('pavers', fr, 0, 0.08, 20, total + 30, 40, 1.5);
    this.slab('pavers', fr, 0, 0.075, 95, total + 50, 110, 1.5, [0.78, 0.76, 0.74]);
    this.slab('pavers', fr, 0, 0.08, -24, total + 30, 48, 1.5);
    this.paved(fr, 0, 40, total + 56, 230);
    // Waiting hall and shops behind the platform.
    this.box('white', fr, 0, 0, -16, total, 6.2, 12, { tile: 4 });
    this.slab('roofFlat', fr, 0, 6.2, -16, total, 12, 4);
    this.solid(fr, 0, -16, total, 12, 6.5, 'hub-hall');
    const shopRow = (z, n) => {
      for (let i = 0; i < n; i++) {
        const x0 = -total / 2 + (i * total) / n;
        const x1 = x0 + total / n;
        const tile = this.rng.int(0, this.city.shops.count - 1);
        const col = tile % 4;
        const row = Math.floor(tile / 4);
        const b = this.city.use('trim', fr.cx, fr.cz);
        b.tint = [1, 1, 1];
        b.curLayer = this.city.shopLayer + ((row >= 4 ? 2 : 0) + (col >= 2 ? 1 : 0)) * 2;
        const u0 = (col % 2) / 2;
        const v1 = 1 - (row % 4) / 4;
        b.quad(fr.P(x0, 0.1, z), fr.P(x1, 0.1, z), fr.P(x1, 3.9, z), fr.P(x0, 3.9, z), [[u0, v1 - 0.25], [u0 + 0.5, v1 - 0.25], [u0 + 0.5, v1], [u0, v1]], fr.N(0, 1));
      }
    };
    shopRow(-9.94, 26);
    this.sign('ksrtcBoard', fr, -40, 4.2, -9.9, 14, 'Z');
    this.sign('hub', fr, 20, 4.1, -9.9, 22, 'Z');
    // The canopy: a row of curved shells, each with a lattice skylight rising behind it.
    const profile = [
      [12.5, 5.0],
      [8, 6.4],
      [3, 7.8],
      [-2, 8.9],
      [-6.5, 9.6],
      [-10, 9.9],
    ];
    for (let i = 0; i < bays; i++) {
      const x0 = -total / 2 + i * bw;
      const b = this.use('roofSteel', fr);
      const cols = 6;
      const rowsTop = [];
      const rowsBot = [];
      for (const [z, y] of profile) {
        const rowT = [];
        const rowB = [];
        for (let k = 0; k <= cols; k++) {
          const t = k / cols;
          const arch = Math.sin(t * Math.PI) * 1.5;
          const p = fr.P(x0 + 0.25 + t * (bw - 0.5), 0, z);
          rowT.push([p[0], y + arch, p[2], t * 3, z / 4]);
          rowB.push([p[0], y + arch - 0.28, p[2], t * 3, z / 4]);
        }
        rowsTop.push(rowT);
        rowsBot.push(rowB);
      }
      b.tint = [0.74, 0.77, 0.79];
      b.ribbon(rowsTop, [0, 1, 0]);
      b.tint = [0.86, 0.87, 0.86];
      b.ribbon(rowsBot, [0, -1, 0]);
      // Front lip.
      const lip = this.use('white', fr);
      for (let k = 0; k < cols; k++) {
        const a = rowsTop[0][k];
        const bb = rowsTop[0][k + 1];
        lip.quad([a[0], a[1] - 0.5, a[2]], [bb[0], bb[1] - 0.5, bb[2]], [bb[0], bb[1] + 0.05, bb[2]], [a[0], a[1] + 0.05, a[2]], undefined, fr.N(0, 1));
      }
      // Lattice skylight.
      const lat = this.use('lattice', fr);
      const back = rowsTop[rowsTop.length - 1];
      const apex = fr.P(x0 + bw / 2, 0, -15.5);
      for (let k = 0; k < cols; k++) {
        const a = back[k];
        const bb = back[k + 1];
        const t0 = k / cols;
        const t1 = (k + 1) / cols;
        const ax = lerp(a[0], apex[0], 0.55);
        const az = lerp(a[2], apex[2], 1);
        const bx = lerp(bb[0], apex[0], 0.55);
        const bz = lerp(bb[2], apex[2], 1);
        const ay = 13.2 + Math.sin(t0 * Math.PI) * 2.4;
        const by = 13.2 + Math.sin(t1 * Math.PI) * 2.4;
        const uv = [[t0, 0], [t1, 0], [t1, 1], [t0, 1]];
        lat.quad([a[0], a[1], a[2]], [bb[0], bb[1], bb[2]], [bx, by, bz], [ax, ay, az], uv, [fr.fx, 0.6, fr.fz]);
        lat.quad([a[0], a[1], a[2]], [bb[0], bb[1], bb[2]], [bx, by, bz], [ax, ay, az], uv, [-fr.fx, -0.6, -fr.fz]);
      }
      // V columns.
      const base = fr.P(x0, 0, 2.5);
      const w = this.use('white', fr);
      for (const zt of [9.5, -5]) {
        const topP = fr.P(x0, 0, zt);
        const yTop = zt > 0 ? 6.0 : 9.2;
        const steps = 5;
        for (let s = 0; s < steps; s++) {
          const t0 = s / steps;
          const t1 = (s + 1) / steps;
          const mx = lerp(base[0], topP[0], (t0 + t1) / 2);
          const mz = lerp(base[2], topP[2], (t0 + t1) / 2);
          w.box(mx, lerp(0, yTop, (t0 + t1) / 2), mz, 0.42, yTop / steps + 0.3, Math.abs(zt - 2.5) / steps + 0.35, fr.rot, { faces: 'xXzZ' });
        }
      }
      w.box(base[0], 0.5, base[2], 0.9, 1.0, 0.9, fr.rot, { faces: 'xXzZY' });
      this.colliders.addCircle(base[0], base[2], 0.6, -1, 6, 'hub-column');
      if (i < 8) this.sign(`bay${i + 1}`, fr, x0 + bw / 2, 4.4, 12.6, 1.5, 'Z', true);
    }
    const endCol = fr.P(total / 2, 0, 2.5);
    this.colliders.addCircle(endCol[0], endCol[2], 0.6, -1, 6, 'hub-column');
    // Platform kerb.
    this.box('concreteLm', fr, 0, 0, 1.2, total, 0.32, 5, { faces: 'xXzZY', tile: 3 });
    // Buses standing in the bays, noses to the platform.
    const kinds = ['ksrtc', 'bus', 'ksrtc', 'bus', 'bus', 'ksrtc', 'bus'];
    for (let i = 0; i < bays; i++) {
      if (i % 3 === 1) continue;
      const p = fr.P(-total / 2 + i * bw + bw / 2, 0, 10.5);
      this.city.parking.push({ x: p[0], z: p[2], heading: Math.atan2(-fr.fx, -fr.fz), kind: kinds[i % kinds.length], fixed: true });
    }
    for (let i = 0; i < 12; i++) if (this.rng.chance(0.6)) this.park(fr, -total / 2 - 8 + i * 1.4, 150, 0, i % 3 ? 'auto' : 'bike');
    for (let i = 0; i < 10; i++) if (this.rng.chance(0.55)) this.park(fr, 30 + i * 3, 148, 0, 'car');
    // Driveway linking the yard to the Thrippunithura road.
    const road = this.world.roads.edgeById.TRP_1 || this.world.roads.edgeById.TRP;
    const rf = road.at(Math.min(176, road.length - 10));
    const gp = fr.P(-total / 2 + 14, 0, 150);
    const drv = frame((gp[0] + rf.x) / 2, (gp[2] + rf.z) / 2, rf.x - gp[0], rf.z - gp[2]);
    const dl = Math.hypot(rf.x - gp[0], rf.z - gp[2]);
    this.slab('asphalt', drv, 0, 0.075, 0, 22, dl, 4);
    this.paved(drv, 0, 0, 22, dl);
    // Entrance gateway on the Thrippunithura road side.
    const gate = frame(...fr.P(-total / 2 + 14, 0, 148).filter((_, i) => i !== 1), -0.35, 1);
    for (const s of [-1, 1]) {
      this.box('white', gate, s * 12.5, 0, 0, 1.6, 9, 1.6, { faces: 'xXzZY' });
      const p = gate.P(s * 12.5, 0, 0);
      this.colliders.addCircle(p[0], p[2], 1.1, -1, 9, 'hub-gate');
    }
    this.box('white', gate, 0, 7, 0, 27, 0.6, 1.8, { faces: 'xXzZYy' });
    // Water metro terminal & river floating pontoon on the Kaniyampuzha.
    this._vyttilaRiverTerminal(c);
  }

  // ======================================================================== Brototype
  _brototype() {
    const c = LANDMARKS.brototype.p;
    const hit = this.world.roads.nearestEdge(c[0], c[1], 120);
    const side = Math.sign(hit.lateral) || 1;
    const fr = frame(c[0], c[1], -hit.sample.nx * side, -hit.sample.nz * side);
    const W = 30;
    const D = 19;
    const floors = 4;
    const H = 3.6 + (floors - 1) * FLOOR;
    const front = D / 2;
    // Forecourt where the students park.
    this.slab('pavers', fr, 0, 0.08, front + 9, W + 16, 18, 1.5);
    this.paved(fr, 0, front + 9, W + 16, 18);
    // Body: dark frame, glass curtain wall between.
    this.facadeBox('charcoal', fr, 0, 0, 0, W, H + 1.2, D, 'Z');
    this.solid(fr, 0, 0, W, D, H + 2, 'brototype');
    this.slab('roofFlat', fr, 0, H + 1.2, 0, W, D, 4);
    const g = this.use('glassDark', fr);
    g.quad(fr.P(-W / 2 + 2.2, 0.1, front), fr.P(W / 2 - 2.2, 0.1, front), fr.P(W / 2 - 2.2, H - 2.2, front), fr.P(-W / 2 + 2.2, H - 2.2, front), [[0, 0], [2, 0], [2, (H - 2.3) / (FLOOR * 4)], [0, (H - 2.3) / (FLOOR * 4)]], fr.N(0, 1));
    for (const s of [-1, 1]) this.box('charcoal', fr, s * (W / 2 - 1.1), 0, front + 0.2, 2.2, H + 1.2, 0.5, { faces: 'xXZ', tile: 6 });
    this.box('black', fr, 0, H - 2.2, front + 0.22, W - 4.4, 3.4, 0.5, { faces: 'xXZYy' });
    for (let k = 1; k < floors; k++) this.box('black', fr, 0, 3.4 + (k - 1) * FLOOR, front + 0.12, W - 4.4, 0.22, 0.28, { faces: 'ZYy' });
    // Signage.
    this.sign('brototype', fr, 0, H - 2.05, front + 0.5, 15.5, 'Z');
    this.sign('brototypeBlade', fr, W / 2 + 0.35, 3.8, front - 1.2, 2.1, 'X', true);
    this.box('red', fr, W / 2 + 0.2, 3.7, front - 1.2, 0.3, 8.8, 2.3, { faces: 'xXzZYy' });
    // Entrance: glass doors under a canopy with red trim.
    this.box('white', fr, 0, 3.2, front + 2.4, 9, 0.28, 4.6, { faces: 'xXzZYy', tint: [0.7, 0.8, 0.9] });
    this.box('red', fr, 0, 3.05, front + 4.66, 9.1, 0.18, 0.12, { faces: 'xXzZYy' });
    for (const s of [-1, 1]) this.pole(fr, s * 4.1, front + 4.3, 3.2, 0.08, 'chrome');
    this.box('concreteLm', fr, 0, 0, front + 2, 8, 0.2, 4, { faces: 'xXZY', tile: 3 });
    // Bikes, bikes, bikes - and a couple of cars.
    for (let i = 0; i < 18; i++) if (this.rng.chance(0.78)) this.park(fr, -W / 2 - 5 + i * 1.25, front + 12.5, Math.PI + this.rng.float(-0.15, 0.15), 'bike');
    this.park(fr, W / 2 + 3, front + 11.5, Math.PI, 'car');
    this.park(fr, W / 2 + 6, front + 11.5, Math.PI, 'car');
    this.brototypeFrame = fr;
  }

  // ===================================================================== Crowne Plaza
  _crowne() {
    const c = LANDMARKS.crowne.p;
    const k = NODES.K.p;
    const fr = frame(c[0], c[1], k[0] - c[0], k[1] - c[1]);
    this.crowneFrame = fr;
    const H = 52; // 16 luxury hotel floors

    // Main crescent tower (central block)
    this.facadeBox('hotelCream', fr, 0, 0, 0, 48, H, 24);
    this.facadeBox('glassDark', fr, 0, 6, 2, 46, H - 8, 22);

    // Stepped crescent wings (east & west)
    for (const side of [1, -1]) {
      const wx = side * 34;
      const wz = -4;
      this.facadeBox('hotelCream', fr, wx, 0, wz, 30, 40, 20);
      this.box('luluBand', fr, wx, 40, wz, 31, 2, 21, { tile: 6 });
      this.slab('roofFlat', fr, wx, 42, wz, 31, 21, 3);
      this.solid(fr, wx, wz, 30, 20, 42, 'crowne');
    }

    // Horizontal balcony louvers & band trims
    for (let y = 6; y < H; y += 3) {
      this.box('luluBand', fr, 0, y, 0, 49, 0.6, 25, { faces: 'xXzZ' });
    }
    this.box('charcoal', fr, 0, H, 0, 49, 2.2, 25, { tile: 8 });
    this.slab('roofFlat', fr, 0, H + 2.2, 0, 49, 25, 4);

    // Solid collision
    this.solid(fr, 0, 0, 48, 24, H + 2, 'crowne');

    // Grand Entrance Portico & Driveway
    this.box('white', fr, 0, 5.2, 20, 26, 0.8, 16, { faces: 'xXzZYy' }); // Cantilever glass canopy
    this.box('glassDark', fr, 0, 5.6, 20, 24, 0.2, 14, { faces: 'Y' });
    for (const px of [-10, 10]) {
      this.pole(fr, px, 20, 5.2, 0.35, 'chrome');
    }

    // VIP Blue Bugatti Chiron parked right in front of the grand entrance portico
    this.park(fr, 0, 20, Math.PI, 'bugatti');

    // Circular driveway with pavers & central fountain
    this.slab('pavers', fr, 0, 0.08, 28, 72, 36, 1.5);
    this.paved(fr, 0, 28, 72, 36);
    this.cylinder('concreteLm', fr, 0, 0, 28, 4.5, 4.8, 0.9, 12, { cap: true }); // fountain rim
    this.slab('pitch', fr, 0, 0.7, 28, 8, 8, 2); // fountain water surface

    // Backwater-facing Infinity Pool Deck on South side
    this.slab('pavers', fr, 0, 0.12, -26, 68, 28, 1.5);
    this.paved(fr, 0, -26, 68, 28);
    this.slab('pitch', fr, 0, 0.08, -26, 32, 14, 2); // Azure infinity pool basin
    this.box('white', fr, 0, 0.45, -34, 34, 0.45, 0.6, { faces: 'xXzZYy' }); // infinity overflow lip

    // Pool cabanas & loungers
    for (const lx of [-10, 0, 10]) {
      this.box('white', fr, lx, 0.4, -16, 2.4, 0.4, 1.4, { faces: 'xXzZYy' });
    }

    // Signage: Burgundy Crowne Plaza signs
    this.sign('crowne', fr, 0, H - 1.6, 12.2, 22, 'Z');
    this.sign('crowne', fr, 0, 7.5, 20.2, 16, 'Z');

    // Valet luxury parking
    for (let i = 0; i < 10; i++) {
      if (this.rng.chance(0.75)) this.park(fr, -28 + i * 5.8, 38, Math.PI, 'car');
    }
  }

  // ====================================================================== Oberon Mall
  _oberon() {
    const c = LANDMARKS.oberon.p;
    const hit = this.world.roads.nearestEdge(c[0], c[1], 200);
    const side = hit ? (Math.sign(hit.lateral) || 1) : 1;
    const nx = hit ? -hit.sample.nx * side : 1;
    const nz = hit ? -hit.sample.nz * side : 0;
    const fr = frame(c[0], c[1], nx, nz);
    this.oberonFrame = fr;
    const W = 68;
    const D = 46;
    const H = 25;

    // Main Mall Podium
    this.facadeBox('hotelWhite', fr, 0, 0, 0, W, H, D);
    this.solid(fr, 0, 0, W, D, H + 2, 'oberon');

    // Signature Orange Vertical Cladding Fins on the front
    for (let x = -W / 2 + 6; x <= W / 2 - 6; x += 4.5) {
      this.box('luluBand', fr, x, 2, D / 2 + 0.4, 1.2, H - 4, 0.8, { tint: [0.96, 0.46, 0.12] });
    }

    // Corner Glass Atrium Rotunda
    const rx = W / 2 - 8;
    const rz = D / 2 - 4;
    this.cylinder('glassWall', fr, rx, 0, rz, 9, 9.5, H + 3, 14, { cap: true });
    this.cylinder('glassDark', fr, rx, H + 3, rz, 0.5, 9, 3.5, 14, { cap: true }); // glass dome cap

    // Rooftop PVR Cinemas Projection Cube
    this.box('charcoal', fr, -8, H, -4, 28, 9, 22, { tile: 6 });
    this.slab('roofFlat', fr, -8, H + 9, -4, 28, 22, 3);

    // Multi-Level Attached Car Park at Rear
    this.facadeBox('carpark', fr, -10, 0, -D / 2 - 16, 42, 16, 28);
    this.solid(fr, -10, -D / 2 - 16, 42, 28, 18, 'oberon_park');

    // Paved forecourt plaza
    this.slab('pavers', fr, 0, 0.08, D / 2 + 15, W + 16, 26, 1.5);
    this.paved(fr, 0, D / 2 + 15, W + 16, 26);

    // Signage: Bright Orange Oberon Mall board & banners
    this.sign('oberon', fr, 0, H - 4, D / 2 + 0.8, 24, 'Z');
    this.sign('oberon', fr, rx, H - 1, rz + 8.5, 14, 'Z');
    this.banner(fr, -W / 4, 7, D / 2 + 0.5, 14, 8);
    this.banner(fr, W / 4 - 6, 7, D / 2 + 0.5, 14, 8);

    // Forecourt parking
    for (let i = 0; i < 8; i++) {
      if (this.rng.chance(0.8)) this.park(fr, -24 + i * 6.5, D / 2 + 20, Math.PI, 'car');
    }
  }

  // =================================== Ernakulam North (Town) Railway Station
  _northStation() {
    const c = LANDMARKS.north_station.p;
    const fr = frame(c[0], c[1], Math.cos(LANDMARKS.north_station.rot), Math.sin(LANDMARKS.north_station.rot));
    this.northStationFrame = fr;
    const W = 62;
    const D = 22;
    const H = 10;

    // Station Main Building (Traditional Indian Railways red-brick & cream styling)
    this.facadeBox('hotelCream', fr, 0, 0, D / 2, W, H, D);
    this.box('terracotta', fr, 0, 0, D / 2, W + 0.4, 3.5, D + 0.4, { faces: 'xXzZ' }); // red brick base
    // Sloped hipped tiled roof
    this.box('terracotta', fr, 0, H, D / 2, W + 2, 2.2, D + 2, { tile: 4 });
    this.solid(fr, 0, D / 2, W, D, H + 3, 'north_station');

    // Station Nameboard: Yellow & Black Indian Railways standard
    this.sign('north_station', fr, 0, H - 1.2, D + 0.2, 20, 'Z');

    // Railway Corridor & Tracks (sunken cutting behind the station)
    const trackLen = 160;
    const trackW = 28;
    this.slab('asphalt', fr, 0, -1.2, -18, trackW, trackLen, 4); // stone ballast bed

    // 4 Tracks (broad gauge paired rails + wooden ties)
    for (const tx of [-9, -3, 3, 9]) {
      this.cylinder('chrome', fr, tx - 0.84, -1.1, -18, 0.04, 0.04, trackLen, 6);
      this.cylinder('chrome', fr, tx + 0.84, -1.1, -18, 0.04, 0.04, trackLen, 6);
    }

    // Platforms 1 & 2
    for (const px of [-14, 0, 14]) {
      this.slab('pavers', fr, px, -0.2, -18, 5.5, 130, 2);
      // Blue corrugated platform shelter canopies
      this.box('roofSteel', fr, px, 3.8, -18, 6.2, 0.25, 80, { tile: 4, tint: [0.15, 0.42, 0.78] });
      for (let z = -50; z <= 20; z += 18) {
        this.pole(fr, px, z, 3.8, 0.12, 'steel');
      }
    }

    // Pedestrian Overbridge (Footbridge crossing the tracks)
    this.box('greenSteel', fr, 0, 6.2, -18, 32, 2.2, 3.5, { faces: 'xXzZYy' });
    this.box('roofSteel', fr, 0, 7.4, -18, 33, 0.2, 4.0, { tint: [0.15, 0.42, 0.78] });
    for (const stX of [-14, 14]) {
      this.box('steel', fr, stX, 3.1, -18, 2.2, 6.2, 3.2, { faces: 'xXzZ' });
    }

    // Forecourt auto & taxi stand
    this.slab('pavers', fr, 0, 0.08, D + 14, W + 12, 24, 1.5);
    this.paved(fr, 0, D + 14, W + 12, 24);
    for (let i = 0; i < 6; i++) {
      this.park(fr, -20 + i * 7, D + 18, 0, 'auto');
    }
  }

  // ====================================== Marine Drive & Rainbow Bridge
  _marineDrive() {
    const c = LANDMARKS.marine_drive.p;
    const fr = frame(c[0], c[1], Math.cos(LANDMARKS.marine_drive.rot), Math.sin(LANDMARKS.marine_drive.rot));
    this.marineDriveFrame = fr;
    const promW = 24;
    const promL = 190;

    // Marine Drive Paved Waterfront Promenade
    this.slab('pavers', fr, 0, 0.15, 0, promW, promL, 1.5);
    this.paved(fr, 0, 0, promW + 4, promL + 4);

    // Decorative stainless steel sea-railings along water edge
    this.box('chrome', fr, promW / 2, 0.95, 0, 0.12, 0.08, promL, { faces: 'xXzZYy' });
    for (let z = -promL / 2 + 5; z <= promL / 2 - 5; z += 8) {
      this.pole(fr, promW / 2, z, 0.95, 0.06, 'chrome');
      this.box('black', fr, 2, 0.45, z, 2.2, 0.45, 0.6, { faces: 'xXzZYy' }); // park bench
    }

    // Signboard: Marine Drive Kochi Promenade
    this.sign('marine_drive', fr, 0, 3.2, 20, 16, 'Z', true);

    // The Iconic Rainbow Bridge (Mazhavil Paalam)
    const span = 42;
    const archH = 11;
    const bridgeZ = -30;
    // Parabolic Arch tube (red & white segments)
    const steps = 18;
    for (let i = 0; i < steps; i++) {
      const t0 = i / steps;
      const t1 = (i + 1) / steps;
      const x0 = (t0 - 0.5) * span;
      const x1 = (t1 - 0.5) * span;
      const y0 = Math.sin(t0 * Math.PI) * archH + 1.2;
      const y1 = Math.sin(t1 * Math.PI) * archH + 1.2;
      const midX = (x0 + x1) / 2;
      const midY = (y0 + y1) / 2;
      const tint = i % 2 === 0 ? [0.92, 0.18, 0.18] : [0.95, 0.95, 0.95]; // red and white
      this.cylinder('steel', fr, midX + promW / 2, midY, bridgeZ, 0.45, 0.45, span / steps, 8, { cap: true }, tint);

      // Vertical suspension cable stays
      if (i % 2 === 1 && midY > 3) {
        this.cylinder('steel', fr, midX + promW / 2, midY / 2, bridgeZ, 0.03, 0.03, midY, 6, { cap: true }, [0.85, 0.86, 0.88]);
      }
    }
    // Curved bridge pedestrian deck
    this.slab('pavers', fr, promW / 2, 2.2, bridgeZ, span + 4, 4.2, 1.2);
    const brP = fr.P(promW / 2, 0, bridgeZ);
    this.colliders.addBox(brP[0], brP[2], span / 2, 2.2, fr.rot, -1, 3.5, 'rainbow_bridge');

    // Chinese Fishing Nets (Cheena Vala) along the backwater edge
    for (const netZ of [-65, 45]) {
      const netX = promW / 2 + 3;
      const timber = [0.38, 0.25, 0.14];
      // 4 Cantilever Teak Support Pylons
      this.cylinder('steel', fr, netX, 0, netZ, 0.32, 0.36, 7.5, 6, { cap: true }, timber);
      // Cantilever beam dipping over water
      this.cylinder('steel', fr, netX + 6, 4.2, netZ, 0.22, 0.26, 14, 6, { cap: true }, timber);
      // Dipping fishing net mesh
      this.slab('lattice', fr, netX + 11, 0.4, netZ, 12, 12, 2, [0.85, 0.78, 0.65]);
      // Counterweight stones on rear cantilever
      this.cylinder('steel', fr, netX - 4, 1.8, netZ, 0.7, 0.75, 1.4, 8, { cap: true }, [0.45, 0.42, 0.4]);
    }

    // High Court of Kerala Monumental Block
    const hcW = 72;
    const hcD = 44;
    const hcH = 28;
    this.facadeBox('concreteLm', fr, -promW / 2 - hcD / 2 - 8, 0, 10, hcW, hcH, hcD);
    this.solid(fr, -promW / 2 - hcD / 2 - 8, 10, hcW, hcD, hcH + 2, 'high_court');
    // Classical entrance colonnade pillars
    for (let px = -hcW / 2 + 12; px <= hcW / 2 - 12; px += 7) {
      this.pole(fr, -promW / 2 - 8, 10 + px, hcH - 4, 0.55, 'white');
    }
    // High Court sign
    this.sign('high_court', fr, -promW / 2 - 7.5, hcH - 3, 10, 22, 'Z');
    // Rooftop flagpole with Indian Tricolour flag
    const flagX = -promW / 2 - hcD / 2 - 8;
    this.cylinder('steel', fr, flagX, hcH, 10, 0.08, 0.08, 8, 6, { cap: true }, [0.9, 0.92, 0.95]);
    this.box('white', fr, flagX + 1.2, hcH + 6.8, 10, 2.4, 0.45, 0.04, { tint: [0.96, 0.52, 0.12] }); // Saffron
    this.box('white', fr, flagX + 1.2, hcH + 6.35, 10, 2.4, 0.45, 0.04, { tint: [1, 1, 1] }); // White
    this.box('white', fr, flagX + 1.2, hcH + 5.9, 10, 2.4, 0.45, 0.04, { tint: [0.12, 0.58, 0.22] }); // Green
  }

  // =============================================== Kerala Startup Mission (TIZ Kalamassery)
  _ksum() {
    const c = LANDMARKS.ksum.p;
    // Front faces west (-X world) towards arrival gate from Kalamassery / KINFRA Rd
    const fr = frame(c[0], c[1], -1, 0);
    this.ksumFrame = fr;

    // 1. Forecourt, plaza apron, asphalt driveways & manicured landscaping
    this.slab('pavers', fr, 0, 0.08, 25, 90, 52, 1.5);
    this.paved(fr, 0, 25, 90, 52);
    this.slab('asphalt', fr, 0, 0.07, 46, 32, 26, 2.5);
    this.paved(fr, 0, 46, 32, 26);
    this.slab('lawn', fr, -38, 0.06, 25, 26, 48, 1.5);
    this.slab('lawn', fr, 38, 0.06, 25, 26, 48, 1.5);
    this.slab('lawn', fr, 0, 0.06, -28, 104, 28, 1.5);

    // 2. Central Arrival Roundabout & Flag Plaza
    this.cylinder('lawn', fr, 0, 0.08, 28, 7.8, 8.2, 0.2, 16);
    this.cylinder('pavers', fr, 0, 0.28, 28, 8.8, 9.2, 0.15, 16);
    // National flag & KSUM innovation flags
    this.cylinder('steel', fr, 0, 0.3, 28, 0.09, 0.08, 12, 6, { cap: true }, [0.92, 0.94, 0.96]);
    this.box('white', fr, 1.3, 11.5, 28, 2.6, 0.5, 0.04, { tint: [0.96, 0.52, 0.12] }); // Saffron
    this.box('white', fr, 1.3, 11.0, 28, 2.6, 0.5, 0.04, { tint: [1, 1, 1] }); // White
    this.box('white', fr, 1.3, 10.5, 28, 2.6, 0.5, 0.04, { tint: [0.12, 0.58, 0.22] }); // Green

    this.cylinder('steel', fr, -3.2, 0.3, 28, 0.08, 0.07, 10, 6, { cap: true }, [0.9, 0.92, 0.95]);
    this.box('white', fr, -2.1, 9.4, 28, 2.2, 1.3, 0.04, { tint: [0.0, 0.72, 0.95] }); // KSUM Cyan Flag

    this.cylinder('steel', fr, 3.2, 0.3, 28, 0.08, 0.07, 10, 6, { cap: true }, [0.9, 0.92, 0.95]);
    this.box('white', fr, 4.3, 9.4, 28, 2.2, 1.3, 0.04, { tint: [0.96, 0.48, 0.12] }); // Startup India Orange Flag

    // 3. Integrated Startup Complex (ISC) - Flagship 5-Storey Innovation Block
    const W = 62;
    const D = 28;
    const H = 23;
    const z0 = -6;
    const fz = z0 + D / 2; // front facade plane = 8

    this.facadeBox('charcoal', fr, 0, 0, z0, W, H, D);
    this.solid(fr, 0, z0, W, D, H + 2, 'ksum-isc');
    this.slab('roofFlat', fr, 0, H, z0, W, D, 4);

    // Front glass curtain wall across levels 1-5
    const gw = this.use('glassDark', fr);
    gw.quad(
      fr.P(-W / 2 + 2.5, 4.4, fz + 0.08),
      fr.P(W / 2 - 2.5, 4.4, fz + 0.08),
      fr.P(W / 2 - 2.5, H - 2.2, fz + 0.08),
      fr.P(-W / 2 + 2.5, H - 2.2, fz + 0.08),
      [[0, 0], [4.5, 0], [4.5, 2.6], [0, 2.6]],
      fr.N(0, 1)
    );

    // Architectural high-tech Cyan & Orange Accent Bands
    this.box('ksumCyan', fr, 0, 4.2, fz + 0.25, W - 3, 0.6, 0.35, { faces: 'xXZYy' });
    this.box('ksumCyan', fr, 0, H - 0.4, fz + 0.25, W - 3, 0.75, 0.35, { faces: 'xXZYy' });
    for (let k = -2; k <= 2; k++) {
      this.box('ksumCyan', fr, k * 12, 4.4, fz + 0.35, 0.45, H - 6.6, 0.3, { faces: 'xXZYy' });
    }

    // Double-height ground floor glass lobby
    const g0 = this.use('glassWall', fr);
    g0.quad(
      fr.P(-13, 0.1, fz + 0.08),
      fr.P(13, 0.1, fz + 0.08),
      fr.P(13, 4.2, fz + 0.08),
      fr.P(-13, 4.2, fz + 0.08),
      [[0, 0], [2, 0], [2, 1], [0, 1]],
      fr.N(0, 1)
    );

    // Modern glass & stainless steel entrance portico / porch
    this.box('white', fr, 0, 4.2, fz + 3.8, 17, 0.32, 7.2, { tint: [0.93, 0.96, 0.98] });
    this.box('ksumOrange', fr, 0, 4.05, fz + 7.42, 17.2, 0.25, 0.2, { faces: 'xXZYy' });
    this.pole(fr, -7.8, fz + 7.0, 4.2, 0.1, 'chrome');
    this.pole(fr, 7.8, fz + 7.0, 4.2, 0.1, 'chrome');
    this.box('concreteLm', fr, 0, 0, fz + 3.2, 15, 0.25, 6, { tile: 3 });

    // Official Landmark Signage on ISC
    this.sign('ksum_main', fr, 0, H - 2.8, fz + 0.4, 27, 'Z');
    this.sign('ksum_isc', fr, 0, 4.75, fz + 7.45, 13.5, 'Z');

    // Rooftop equipment & communications mast
    this.box('charcoal', fr, -18, H, z0, 10, 3.2, 10);
    this.box('charcoal', fr, 18, H, z0, 10, 3.2, 10);
    this.cylinder('steel', fr, 0, H, z0, 0.15, 0.35, 16, 6, { cap: true }, [0.85, 0.88, 0.9]);
    this.box('red', fr, 0, H + 16, z0, 0.45, 0.45, 0.45);

    // 4. Super Fab Lab & Maker Village (North Innovation Wing)
    const W2 = 28;
    const D2 = 22;
    const H2 = 14;
    const x2 = -36;
    const z2 = -12;
    const fz2 = z2 + D2 / 2; // -1
    this.box('roofSteel', fr, x2, 0, z2, W2, H2, D2, { tile: 6, tint: [0.88, 0.9, 0.92] });
    this.solid(fr, x2, z2, W2, D2, H2 + 2, 'ksum-fablab');
    this.slab('roofFlat', fr, x2, H2, z2, W2, D2, 3);
    for (let f = 1; f <= 3; f++) {
      this.box('glassDark', fr, x2, f * 3.8 - 1.2, fz2 + 0.1, W2 - 3, 1.8, 0.25, { faces: 'xXZYy' });
    }
    this.sign('ksum_fablab', fr, x2, H2 - 2.0, fz2 + 0.3, 16, 'Z');
    this.sign('ksum_maker', fr, x2, 4.0, fz2 + 0.3, 13, 'Z');

    // 5. Auditorium & Seminar Wing (South Wing)
    const W3 = 28;
    const D3 = 22;
    const H3 = 12;
    const x3 = 36;
    const z3 = -12;
    const fz3 = z3 + D3 / 2;
    this.box('hotelWhite', fr, x3, 0, z3, W3, H3, D3, { tile: 6 });
    this.box('ksumBlue', fr, x3, H3 - 1.2, fz3 + 0.1, W3 - 2, 1.2, 0.25, { faces: 'xXZYy' });
    this.solid(fr, x3, z3, W3, D3, H3 + 2, 'ksum-audi');
    this.slab('roofFlat', fr, x3, H3, z3, W3, D3, 3);

    // 6. Western Campus Arrival Gate & Monument Totem
    this.box('white', fr, -8, 0, 48, 4.2, 3.2, 3.6);
    this.solid(fr, -8, 48, 4.2, 3.6, 4, 'ksum-guard');
    this.box('glassWall', fr, -8, 1.0, 49.85, 3.4, 1.6, 0.2, { faces: 'xXZYy' });
    this.box('charcoal', fr, -8, 3.2, 48, 4.8, 0.35, 4.2);

    // Security boom barrier
    this.box('red', fr, -4.5, 0.85, 48, 0.35, 0.9, 0.35);
    this.box('red', fr, -1.2, 0.85, 48, 5.8, 0.12, 0.12, { tint: [0.92, 0.1, 0.1] });
    this.box('white', fr, -2.5, 0.85, 48, 1.3, 0.14, 0.14);

    // Monumental Welcome Totem
    this.box('charcoal', fr, 10, 0, 50, 9.2, 8.5, 1.4);
    this.box('ksumCyan', fr, 10, 8.2, 50, 9.6, 0.55, 1.6);
    this.solid(fr, 10, 50, 9.2, 1.4, 9, 'ksum-pylon');
    this.sign('ksum_gate', fr, 10, 3.2, 50.8, 8.4, 'Z', true);

    // 7. Tech Campus Parking - Cars & Startup Bikes
    const carX = [-24, -18, -12, 12, 18, 24];
    for (const px of carX) {
      this.park(fr, px, 18, Math.PI, 'car');
    }
    for (let i = 0; i < 14; i++) {
      this.park(fr, -33 + i * 1.5, 36, Math.PI / 2, 'bike');
    }

    // Street lighting poles along the campus arrival avenue
    for (let i = 0; i < 5; i++) {
      this.pole(fr, -42, 12 + i * 8, 4.8, 0.08, 'chrome');
      this.pole(fr, 42, 12 + i * 8, 4.8, 0.08, 'chrome');
    }
  }

  // ================================================================ supporting malls
  _minorMalls() {
    // Gold Souk Grande by Vyttila.
    const spots = [
      { id: 'goldsouk', at: P(-70, 218), key: 'luluStone', w: 58, d: 46, h: 20 },
    ];
    for (const s of spots) {
      const hit = this.world.roads.nearestEdge(s.at[0], s.at[1], 200);
      if (!hit) continue;
      const side = Math.sign(hit.lateral) || 1;
      const fr = frame(s.at[0], s.at[1], -hit.sample.nx * side, -hit.sample.nz * side);
      if (!this.surface.rectIsFree(s.at[0], s.at[1], s.w / 2, s.d / 2, fr.rot, [SURF.LAND, SURF.VERGE])) continue;
      if (s.key === 'glassWall') this.facadeBox(s.key, fr, 0, 0, 0, s.w, s.h, s.d);
      else this.box(s.key, fr, 0, 0, 0, s.w, s.h, s.d, { tile: 8 });
      this.box('charcoal', fr, 0, s.h, 0, s.w + 0.6, 2, s.d + 0.6, { tile: 6 });
      this.slab('roofFlat', fr, 0, s.h + 2, 0, s.w, s.d, 4);
      this.city._register(fr, s.w, s.d, s.h + 3, s.id);
      this.sign(s.id, fr, 0, s.h - 5.5, s.d / 2 + 0.06, 22, 'Z');
      this.banner(fr, -s.w / 4, 6, s.d / 2, 13, 8);
      this.banner(fr, s.w / 4, 6, s.d / 2, 13, 8);
    }
  }

  // ========================================================================= Al-Ameen
  _alameen() {
    // Reference coordinates from layout:
    // ALAMEEN_GATE: P(730, 2470) = [730, -2470]
    // College block faces south towards arrival avenue (c = [740, -2480])
    const c = LANDMARKS.alameen.p;
    // Front faces south towards the driveway
    const fr = frame(c[0], c[1], 0, 1);

    // 1. Grand Collegiate Entrance Arch spanning the gate avenue
    const gateP = NODES.ALAMEEN_GATE.p;
    const frGate = frame(gateP[0], gateP[1], 1, 0);
    // Two grand green masonry pillars
    this.box('alameenGreen', frGate, 0, 0, -7.5, 1.8, 8.2, 1.8);
    this.box('alameenGold', frGate, 0, 8.2, -7.5, 2.2, 0.5, 2.2);
    this.box('alameenGreen', frGate, 0, 0, 7.5, 1.8, 8.2, 1.8);
    this.box('alameenGold', frGate, 0, 8.2, 7.5, 2.2, 0.5, 2.2);
    // Overhead spanning arch beam
    this.box('alameenGreen', frGate, 0, 6.4, 0, 2.0, 2.2, 15.0);
    this.box('alameenGold', frGate, 0, 8.6, 0, 2.4, 0.4, 15.4);
    // Double-sided grand arch sign
    this.sign('alameen_arch', frGate, 0, 6.5, 1.05, 12.0, 'X', true);
    // Gate security outpost
    this.box('hotelWhite', frGate, -4, 0, 7.5, 4.0, 3.4, 3.2);
    this.solid(frGate, -4, 7.5, 4.0, 3.2, 4.0, 'alameen-guard');
    this.box('glassDark', frGate, -4, 1.2, 6.0, 3.2, 1.4, 0.2);
    // Colliders for entrance pillars
    this.colliders.addBox(gateP[0], gateP[1] - 7.5, 1.2, 1.2, 0, -1, 9, 'alameen-arch-l');
    this.colliders.addBox(gateP[0], gateP[1] + 7.5, 1.2, 1.2, 0, -1, 9, 'alameen-arch-r');

    // 2. Main Academic & Administrative Block (4-Storey Ivory & Emerald Facade)
    const W = 68;
    const D = 28;
    const H = 18;
    const z0 = -14;
    this.box('hotelCream', fr, 0, 0, z0, W, H, D, { tile: 4 });
    // Louver bands & window ribbons per floor
    for (let f = 1; f <= 4; f++) {
      this.box('alameenGreen', fr, 0, f * 4.0 - 0.8, -0.1, W - 2, 0.4, 0.3);
      this.box('glassDark', fr, 0, f * 4.0 - 2.8, -0.05, W - 4, 1.8, 0.2);
    }
    // Parapet with college emerald & gold crest trim
    this.box('alameenGreen', fr, 0, H, z0, W + 0.6, 1.2, D + 0.6);
    this.box('alameenGold', fr, 0, H + 1.2, z0, W + 1.0, 0.3, D + 1.0);
    this.solid(fr, 0, z0, W, D, H + 2, 'alameen-main');

    // Grand Entrance Portico & Columns
    for (const col of [-6, -2, 2, 6]) {
      this.cylinder('concreteLm', fr, col, 0, 3.0, 0.5, 0.55, 6.5, 12);
    }
    this.box('hotelCream', fr, 0, 6.5, 2.0, 16, 2.2, 6.5);
    this.box('alameenGreen', fr, 0, 8.7, 2.0, 16.4, 0.4, 6.9);
    this.box('pavers', fr, 0, 0, 3.5, 18, 0.4, 4.0);
    // Main building illuminated sign board
    this.sign('alameen_main', fr, 0, 13.5, 0.1, 24, 'Z');
    // Flagpoles for national flag & college colours
    this.pole(fr, -4, z0, H + 5.5, 0.08, 'chrome');
    this.pole(fr, 4, z0, H + 5.5, 0.08, 'chrome');

    // 3. AIS Space (AI & Innovation Hub / AIBIC Incubator)
    const xAI = 52;
    const zAI = -12;
    const wAI = 34;
    const dAI = 22;
    const hAI = 12;
    this.box('charcoal', fr, xAI, 0, zAI, wAI, hAI, dAI);
    // High-tech glass curtain wall facade
    this.box('glassDark', fr, xAI, 1.5, -0.9, wAI - 2, hAI - 2.5, 0.4);
    // Neon cyan architectural lighting trims
    this.box('ksumCyan', fr, xAI, hAI - 0.5, -0.8, wAI + 0.4, 0.6, 0.4);
    this.box('ksumCyan', fr, xAI, 4.2, -0.8, wAI - 1.6, 0.35, 0.4);
    // High-tech entrance canopy
    this.box('charcoal', fr, xAI, 4.2, 2.2, 12, 0.4, 5.5);
    this.box('ksumCyan', fr, xAI, 4.4, 4.8, 12.2, 0.25, 0.3);
    // AIS Space glowing sign
    this.sign('ais_space', fr, xAI, 8.2, -0.7, 18, 'Z');
    // Rooftop satellite dish & comms antenna
    this.cylinder('chrome', fr, xAI + 8, hAI, -16, 2.2, 0.4, 1.5, 12);
    this.pole(fr, xAI + 8, -16, hAI + 5.5, 0.07, 'chrome');
    this.solid(fr, xAI, zAI, wAI, dAI, hAI + 2, 'ais-space');

    // 4. Courtyard, Forecourt & Parking
    this.slab('pavers', fr, 15, 0.08, 12, 85, 24, 2);
    this.paved(fr, 15, 12, 85, 24);
    // Green manicured front lawns
    this.slab('lawn', fr, -24, 0.12, 14, 30, 18, 3);
    this.slab('lawn', fr, 50, 0.12, 14, 24, 18, 3);
    // College buses parked in apron
    this.city.parking.push({ x: fr.P(-18, 0, 14)[0], z: fr.P(-18, 0, 14)[2], heading: fr.rot + Math.PI / 2, kind: 'bus', fixed: true });
    this.city.parking.push({ x: fr.P(-8, 0, 14)[0], z: fr.P(-8, 0, 14)[2], heading: fr.rot + Math.PI / 2, kind: 'bus', fixed: true });
    // Student & faculty two-wheeler parking shed
    this.box('roofSteel', fr, 24, 2.6, 20, 22, 0.15, 4.5);
    for (const bx of [14, 24, 34]) this.pole(fr, bx, 20, 2.6, 0.06, 'chrome');
    for (let i = 0; i < 12; i++) {
      this.park(fr, 14 + i * 1.7, 20, Math.PI / 2, 'bike');
    }
    // Campus street lamps
    for (const lx of [-30, -5, 20, 45, 65]) {
      this.pole(fr, lx, 22, 5.2, 0.08, 'chrome');
    }

    // 5. Sports & Football Ground behind the college block
    this.slab('pitch', fr, 15, 0.06, -42, 70, 42, 6);
    this.paved(fr, 15, -42, 70, 42);
    for (const gx of [-18, 48]) {
      this.box('white', fr, gx, 0, -42, 0.2, 3.0, 7.3);
    }
  }

  // ========================================================================= Chikoos
  _chikoos() {
    // Roadside Kerala hotel at Edathala: P(685, 2380) = [685, -2380]
    // Facing the road: vector (-0.93, -0.35)
    const c = LANDMARKS.chikoos.p;
    const fr = frame(c[0], c[1], -0.93, -0.35);

    // 1. Main dining restaurant structure
    const W = 24;
    const D = 16;
    const H = 6.2;
    this.box('hotelCream', fr, 0, 0, -8, W, H, D, { tile: 4 });
    this.box('chikoosRed', fr, 0, H - 0.4, -8, W + 0.4, 0.6, D + 0.4);
    this.solid(fr, 0, -8, W, D, H + 1.5, 'chikoos-main');

    // 2. Open front veranda / porch with traditional sloping tiled roof
    this.slab('pavers', fr, 0, 0.15, 2.5, 22, 6, 2);
    // Veranda support columns
    for (let i = -3; i <= 3; i += 2) {
      this.box('concreteLm', fr, i * 3.2, 0, 5.2, 0.45, 3.8, 0.45);
    }
    // Terracotta tiled awning
    this.box('chikoosTile', fr, 0, 3.8, 2.6, 23, 0.35, 6.5, { faces: 'xXzZY' });

    // 3. Iconic Chikoos illuminated rooftop signage
    this.sign('chikoos', fr, 0, 6.4, 0.1, 14, 'Z');

    // 4. Live porotta & tea counter on veranda
    this.box('roofSteel', fr, -6.5, 0.15, 3.2, 5.5, 1.1, 1.8);
    this.box('glassDark', fr, -6.5, 1.25, 3.2, 5.3, 0.7, 0.1);
    this.box('chrome', fr, -4.5, 1.25, 3.2, 0.6, 0.8, 0.6);

    // 5. Veranda tables and chairs
    for (const tx of [1.5, 6.5]) {
      this.box('hotelWhite', fr, tx, 0.15, 3.0, 1.8, 0.85, 1.2);
      this.box('chikoosRed', fr, tx - 0.7, 0.15, 3.0, 0.45, 0.5, 0.45);
      this.box('chikoosRed', fr, tx + 0.7, 0.15, 3.0, 0.45, 0.5, 0.45);
    }

    // 6. Roadside menu chalkboard
    this.sign('chikoos_board', fr, 9.8, 0.2, 5.2, 2.4, 'Z', true);

    // 7. Paved apron & customer parking (bikes, auto, car)
    this.slab('asphalt', fr, 0, 0.06, 9.5, 30, 9, 3);
    this.paved(fr, 0, 9.5, 30, 9);
    for (let i = -4; i <= 4; i += 2) {
      this.park(fr, i * 2.2, 8.5, Math.PI / 2 + (i % 2 ? 0.1 : -0.1), 'bike');
    }
    this.park(fr, -11, 9.0, 0, 'auto');
    this.park(fr, 11, 9.0, 0, 'car');
  }

  // ========================================================================= Kombara
  _kombara() {
    // Kombara Commercial Junction at Edathala: P(640, 2260) = [640, -2260]
    // 1. Direction Gantry Sign before the junction fork
    this.signAt('dir_KOMBARA_n', 636, 4.2, -2248, 0.45, -0.89, 7.5, true);
    const frPole = frame(636, -2248, 1, 0);
    this.pole(frPole, -3.6, 0, 5.0, 0.08, 'steel');
    this.pole(frPole, 3.6, 0, 5.0, 0.08, 'steel');

    // 2. Kombara Auto Stand at the corner
    const frAuto = frame(654, -2252, -0.89, -0.45);
    this.slab('asphalt', frAuto, 0, 0.05, 0, 16, 8, 3);
    // Stand shelter with corrugated roof
    this.box('roofSteel', frAuto, 0, 3.2, 0, 12, 0.15, 5, { faces: 'xXzZY' });
    for (const px of [-5.5, 5.5]) {
      this.pole(frAuto, px, -2.2, 3.2, 0.06, 'steel');
      this.pole(frAuto, px, 2.2, 3.2, 0.06, 'steel');
    }
    // Auto stand board
    this.sign('kombara_auto', frAuto, 0, 2.6, 2.52, 5.0, 'Z', true);
    // Bench for drivers
    this.box('seats', frAuto, 0, 0, -1.2, 8, 0.5, 0.6);
    // Parked yellow & black autos
    this.park(frAuto, -3.8, 0.5, 0, 'auto');
    this.park(frAuto, -0.6, 0.5, 0, 'auto');
    this.park(frAuto, 2.6, 0.5, 0, 'auto');

    // 3. Roadside junction shop / tea stall
    this.box('hotelWhite', frAuto, 8, 0, -0.5, 4.5, 3.2, 4);
    this.box('terracotta', frAuto, 8, 2.8, 2.0, 4.8, 0.15, 1.8);
    this.solid(frAuto, 8, -0.5, 4.5, 4, 3.5, 'kombara-shop');
  }

  // ========================================================================= Kalamassery
  _kalamassery() {
    // Kalamassery Junction: P(-30, 1960) = [-30, -1960]
    // 1. Advance Highway Gantry spanning NH 544 northbound (~150m south of junction)
    // Normal to road is approx (0.22, -0.97)
    this.signAt('gantry_nh544_kal', -68, 6.8, -1860, 0.22, -0.97, 18.0, true);
    // Gantry support steel truss columns on both shoulders
    const frTruss = frame(-68, -1860, 0.22, -0.97);
    this.pole(frTruss, -11.5, 0, 8.2, 0.18, 'steel');
    this.pole(frTruss, 11.5, 0, 8.2, 0.18, 'steel');
    this.box('roofSteel', frTruss, 0, 7.8, 0, 24, 0.6, 0.8);

    // 2. Right-turn Exit Gantry at Kalamassery Junction onto KINFRA / KSUM Road
    this.signAt('gantry_kal_turn', -18, 6.2, -1945, 0.95, -0.28, 14.0, true);
    const frTurn = frame(-18, -1945, 0.95, -0.28);
    this.pole(frTurn, -8.0, 0, 7.4, 0.16, 'steel');
    this.box('roofSteel', frTurn, 0, 6.8, 0, 16, 0.5, 0.7);

    // 3. Kalamassery Municipal Complex & Commercial Town Centre (West side of NH 544)
    const frMun = frame(-72, -1975, 1, 0); // facing east towards NH 544
    const W = 46;
    const D = 28;
    const H = 20;
    this.box('hotelWhite', frMun, 0, 0, 0, W, H, D, { tile: 4 });
    this.box('glassWall', frMun, 0, 1.5, D / 2 + 0.1, W - 4, H - 3, 0.3);
    this.box('concreteLm', frMun, 0, H, 0, W + 0.6, 1.5, D + 0.6);
    this.solid(frMun, 0, 0, W, D, H + 2, 'kalamassery-municipality');

    // Municipal plaza & forecourt
    this.slab('pavers', frMun, 0, 0.08, 22, 54, 16, 2);
    this.paved(frMun, 0, 22, 54, 16);

    // Welcome Monument Pylon along the road shoulder
    this.box('charcoal', frMun, 16, 0, 26, 10, 5.2, 1.8);
    this.solid(frMun, 16, 26, 10, 1.8, 5.5, 'kal-pylon');
    this.sign('kal_welcome', frMun, 16, 2.0, 27.0, 9.2, 'Z', true);

    // Junction Bus Stop Shelter & Auto Stand on NH 544
    this.slab('asphalt', frMun, -14, 0.06, 26, 22, 8, 3);
    this.box('roofSteel', frMun, -14, 3.4, 26, 14, 0.15, 4.5);
    for (const px of [-19, -9]) {
      this.pole(frMun, px, 26, 3.4, 0.06, 'steel');
    }
    this.box('seats', frMun, -14, 0, 24.5, 10, 0.5, 0.6);
    this.park(frMun, -17, 27, 0, 'auto');
    this.park(frMun, -13, 27, 0, 'auto');
    this.park(frMun, -9, 27, 0, 'car');
  }

  // ============================================================================= Water Metro Terminals & Land Expansion
  _waterMetroTerminals() {
    this._highCourtTerminal();
    this._kakkanadTerminal();
    this._bolgattyTerminal();
    this._bolgattyPalace();
    this._vallarpadamBasilica();
    this._vallarpadamICTT();
    this._asterMedcity();
    this._vallarpadamRaceway();
  }

  _buildFloatingPontoon(fr, px, pz, len = 34, wid = 7.5, name = 'dock') {
    // 1. Sturdy steel-reinforced pontoon barge body in the water (-0.7m Y level)
    this.box('pontoonGrey', fr, px, -0.65, pz, len, 0.85, wid, { faces: 'xXzZYy' });
    // Slip-resistant checkered deck surface
    this.slab('pavers', fr, px, -0.22, pz, len - 0.4, wid - 0.4, 0.1, [0.75, 0.78, 0.82]);
    // Tell surface map this is a stable walkable paved surface at river level
    const brP = fr.P(px, 0, pz);
    this.surface.rect(brP[0], brP[2], len / 2, wid / 2, fr.rot, SURF.PAVED, [SURF.ROAD]);

    // Heavy black rubber fendering rub rails along berthing edges
    this.box('black', fr, px, -0.42, pz + wid / 2 + 0.15, len + 0.6, 0.38, 0.3);
    this.box('black', fr, px, -0.42, pz - wid / 2 - 0.15, len + 0.6, 0.38, 0.3);

    // 2. Cast-iron mooring bollards along both sides
    for (let bx = -len / 2 + 4; bx <= len / 2 - 4; bx += 8) {
      this.cylinder('steel', fr, px + bx, -0.22, pz + wid / 2 - 0.35, 0.14, 0.16, 0.45, 8, { cap: true }, [0.2, 0.22, 0.25]);
      this.cylinder('steel', fr, px + bx, -0.22, pz - wid / 2 + 0.35, 0.14, 0.16, 0.45, 8, { cap: true }, [0.2, 0.22, 0.25]);
    }

    // 3. Iconic Kochi Water Metro curved white canopy with teal columns
    const canopyH = 3.8;
    for (let cx = -len / 2 + 3; cx <= len / 2 - 3; cx += 7) {
      this.pole(fr, px + cx, pz + wid / 2 - 0.4, canopyH, 0.08, 'kwmTeal');
      this.pole(fr, px + cx, pz - wid / 2 + 0.4, canopyH, 0.08, 'kwmTeal');
    }
    this.box('white', fr, px, canopyH - 0.3, pz, len + 1.2, 0.25, wid + 0.8);
    this.box('kwmTeal', fr, px, canopyH - 0.1, pz, len + 0.8, 0.12, wid + 0.5);

    // 4. Electric fast-charging pantograph tower at mid-pontoon
    this.box('charcoal', fr, px, canopyH, pz, 1.2, 2.4, 1.2);
    this.cylinder('steel', fr, px, canopyH + 2.4, pz, 0.08, 0.08, 1.2, 6, { cap: true }, [0.95, 0.8, 0.1]);
    this.box('white', fr, px, canopyH + 3.0, pz, 1.6, 0.15, 0.8, { tint: [0.95, 0.8, 0.1] }); // charging arm head

    // Navigation beacons
    this.cylinder('steel', fr, px + len / 2, canopyH, pz + wid / 2, 0.04, 0.04, 0.6, 6, { cap: true }, [0.9, 0.1, 0.1]); // Port Red
    this.cylinder('steel', fr, px + len / 2, canopyH, pz - wid / 2, 0.04, 0.04, 0.6, 6, { cap: true }, [0.1, 0.9, 0.2]); // Starboard Green

    // End-cap safety handrails on far tips of the pontoon (leaving berth edges fully open for boat boarding)
    this.box('chrome', fr, px - len / 2 + 0.1, 0.8, pz, 0.08, 0.8, wid);
    this.box('chrome', fr, px + len / 2 - 0.1, 0.8, pz, 0.08, 0.8, wid);
    const endP1 = fr.P(px - len / 2, 0, pz);
    const endP2 = fr.P(px + len / 2, 0, pz);
    this.colliders.addBox(endP1[0], endP1[2], 0.15, wid / 2, fr.rot, -1, 3, name + '-end-1');
    this.colliders.addBox(endP2[0], endP2[2], 0.15, wid / 2, fr.rot, -1, 3, name + '-end-2');
  }

  // 1. High Court Water Metro Terminal (Marine Drive Harbour)
  _highCourtTerminal() {
    const c = LANDMARKS.high_court_terminal.p;
    // Front faces west (-X world) towards harbour and Bolgatty Island
    const fr = frame(c[0], c[1], -1, 0);
    this.highCourtWaterFrame = fr;

    // Waterfront approach plaza connecting to Marine Drive promenade
    this.slab('pavers', fr, -18, 0.12, 0, 18, 42, 1.5);
    this.paved(fr, -18, 0, 18, 42);

    // Landside terminal ticketing & security building
    const bW = 16;
    const bD = 28;
    const bH = 6.5;
    this.box('white', fr, -26, 0, 0, bW, bH, bD, { tile: 4 });
    this.box('kwmTeal', fr, -26, bH, 0, bW + 0.6, 0.6, bD + 0.6);
    this.box('glassWall', fr, -18.2, 0.8, 0, 0.3, bH - 1.6, bD - 4);
    this.solid(fr, -26, 0, bW, bD, bH + 1, 'hc-terminal-building');

    // Terminal sign
    this.sign('kwm_highcourt', fr, -18.0, 4.8, 0, 18.0, 'X', true);

    // Articulated passenger gangway bridge from land (Y=0.15) down to pontoon (Y=-0.25)
    const gangLen = 16;
    const gangW = 4.2;
    this.box('steel', fr, -8, -0.05, 0, gangLen, 0.3, gangW, { faces: 'xXzZYy' });
    this.box('chrome', fr, -8, 0.85, gangW / 2, gangLen, 0.08, 0.06);
    this.box('chrome', fr, -8, 0.85, -gangW / 2, gangLen, 0.08, 0.06);
    const gP = fr.P(-8, 0, 0);
    this.surface.rect(gP[0], gP[2], gangLen / 2, gangW / 2, fr.rot, SURF.PAVED, [SURF.ROAD]);
    // Safety side railings along gangway edges (not blocking center walkway)
    const gL = fr.P(-8, 0, gangW / 2);
    const gR = fr.P(-8, 0, -gangW / 2);
    this.colliders.addBox(gL[0], gL[2], gangLen / 2, 0.15, fr.rot, -1, 3, 'hc-gang-rail-l');
    this.colliders.addBox(gR[0], gR[2], gangLen / 2, 0.15, fr.rot, -1, 3, 'hc-gang-rail-r');

    // Main 36m Floating Pontoon Berth
    this._buildFloatingPontoon(fr, 12, 0, 36, 8.5, 'high-court-pontoon');
  }

  // 2. Vyttila Mobility Hub River Terminal & River Floating Pontoon
  _vyttilaRiverTerminal(hubCenter = LANDMARKS.hub.p) {
    const c = hubCenter;
    const pX = c[0] + 150; // 400
    const pZ = c[1] - 6;   // -156
    // Building faces East (+X) towards Kaniyampuzha river
    const fr = frame(pX, pZ, 1, 0);

    // Forecourt & arrival parking area (where the player parks cars and buses)
    this.slab('asphalt', fr, 0, 0.08, -14, 28, 16, 2.5);
    this.paved(fr, 0, -14, 28, 16);
    this.slab('pavers', fr, 0, 0.12, -4, 26, 10, 1.5);
    this.paved(fr, 0, -4, 26, 10);

    // Terminal Concourse Building (24m wide, 10m deep, 5m high)
    // Left Wing (North side, lx = -8): Administrative & ticketing offices
    this.box('white', fr, -8, 0, 0, 8, 5.0, 10, { tile: 4 });
    this.box('kwmTeal', fr, -8, 5.0, 0, 8.4, 0.5, 10.4);
    this.solid(fr, -8, 0, 8, 10, 5.5, 'vyt-terminal-north');

    // Right Wing (South side, lx = 8): Passenger lounge & amenities
    this.box('white', fr, 8, 0, 0, 8, 5.0, 10, { tile: 4 });
    this.box('kwmTeal', fr, 8, 5.0, 0, 8.4, 0.5, 10.4);
    this.solid(fr, 8, 0, 8, 10, 5.5, 'vyt-terminal-south');

    // Central Passenger Concourse (lx = -4 to +4): 8m WIDE OPEN WALK-THROUGH BREEZEWAY!
    this.slab('pavers', fr, 0, 0.12, 0, 8, 10, 1.5);
    this.paved(fr, 0, 0, 8, 10);

    // Glass facades on front & rear with entrance portals
    this.facadeBox('glassWall', fr, -8, 0.2, -5.1, 7.5, 4.4, 0.2, 'zxX');
    this.facadeBox('glassWall', fr, 8, 0.2, -5.1, 7.5, 4.4, 0.2, 'zxX');
    this.facadeBox('glassWall', fr, -8, 0.2, 5.1, 7.5, 4.4, 0.2, 'zxX');
    this.facadeBox('glassWall', fr, 8, 0.2, 5.1, 7.5, 4.4, 0.2, 'zxX');

    // Aerodynamic curved steel roof over the terminal
    const roof = this.use('roofSteel', fr);
    const rr = [];
    for (let k = 0; k <= 8; k++) {
      const t = k / 8;
      const row = [];
      for (const lz of [-5.8, 5.8]) {
        const p = fr.P(lerp(-13, 13, t), 0, lz);
        row.push([p[0], 5.1 + Math.sin(t * Math.PI) * 1.8, p[2], lz / 4, t * 4]);
      }
      rr.push(row);
    }
    roof.tint = [0.82, 0.92, 0.95];
    roof.ribbon(rr, [0, 1, 0]);
    roof.ribbon(rr, [0, -1, 0]);

    // Front illuminated bilingual station sign facing arriving cars & buses
    this.sign('waterMetro', fr, 0, 3.8, -5.35, 13, 'Z', true);

    // Riverside Promenade Terrace (lx = 0, lz = 10, X = 410)
    this.slab('pavers', fr, 0, 0.12, 10, 26, 10, 1.5);
    this.paved(fr, 0, 10, 26, 10);
    this.surface.rect(pX + 10, pZ, 5, 13, 0, SURF.PAVED, [SURF.ROAD]);

    // Promenade safety railings along water edge
    this.box('chrome', fr, -9.5, 0.85, 14.8, 0.08, 0.85, 7.0);
    this.box('chrome', fr, 9.5, 0.85, 14.8, 0.08, 0.85, 7.0);
    this.colliders.addBox(pX + 14.8, pZ + 9.5, 0.15, 3.5, 0, -1, 3, 'vyt-prom-rail-n');
    this.colliders.addBox(pX + 14.8, pZ - 9.5, 0.15, 3.5, 0, -1, 3, 'vyt-prom-rail-s');

    // Covered Articulated Gangway (lz = 14 to 26, X = 414 to 426)
    const gangLen = 12;
    const gangW = 4.4;
    this.box('steel', fr, 0, -0.06, 20, gangW, 0.25, gangLen, { faces: 'xXzZYy' });
    this.slab('pavers', fr, 0, 0.08, 20, gangW - 0.4, gangLen - 0.4, 1.0, [0.82, 0.86, 0.9]);
    this.surface.rect(pX + 20, pZ, gangLen / 2, gangW / 2, 0, SURF.PAVED, [SURF.ROAD]);

    // Gangway handrails on North & South edges
    this.box('chrome', fr, -gangW / 2, 0.8, 20, 0.08, 0.8, gangLen);
    this.box('chrome', fr, gangW / 2, 0.8, 20, 0.08, 0.8, gangLen);
    this.colliders.addBox(pX + 20, pZ + gangW / 2, 0.15, gangLen / 2, 0, -1, 3, 'vyt-gang-rail-n');
    this.colliders.addBox(pX + 20, pZ - gangW / 2, 0.15, gangLen / 2, 0, -1, 3, 'vyt-gang-rail-s');

    // Gangway canopy posts and roof
    for (const gz of [16, 20, 24]) {
      this.pole(fr, -gangW / 2 + 0.1, gz, 3.2, 0.06, 'kwmTeal');
      this.pole(fr, gangW / 2 - 0.1, gz, 3.2, 0.06, 'kwmTeal');
    }
    this.box('white', fr, 0, 3.2, 20, gangW + 0.4, 0.15, gangLen);
    this.box('kwmTeal', fr, 0, 3.3, 20, gangW + 0.2, 0.08, gangLen);
    this.sign('waterMetro', fr, 0, 3.0, 14.5, 5.0, 'Z');

    // Main River Floating Pontoon Berth at X = 426, Z = -156
    const pontoonFr = frame(pX + 26, pZ, 1, 0); // (426, -156) facing East
    this.vyttilaWaterFrame = pontoonFr;

    const pLen = 34; // North-South
    const pWid = 8.2; // East-West
    // Sturdy steel pontoon barge body in the water
    this.box('pontoonGrey', pontoonFr, 0, -0.65, 0, pLen, 0.85, pWid, { faces: 'xXzZYy' });
    this.slab('pavers', pontoonFr, 0, -0.22, 0, pLen - 0.8, pWid - 0.6, 0.1, [0.78, 0.82, 0.86]);
    this.surface.rect(pX + 26, pZ, pWid / 2, pLen / 2, 0, SURF.PAVED, [SURF.ROAD]);

    // Heavy rubber fendering on berths
    this.box('black', pontoonFr, 0, -0.42, pWid / 2 + 0.15, pLen + 0.6, 0.38, 0.3);
    this.box('black', pontoonFr, 0, -0.42, -pWid / 2 - 0.15, pLen + 0.6, 0.38, 0.3);

    // Cast-iron mooring bollards
    for (let bx = -pLen / 2 + 3; bx <= pLen / 2 - 3; bx += 7) {
      this.cylinder('steel', pontoonFr, bx, -0.22, pWid / 2 - 0.35, 0.14, 0.16, 0.45, 8, { cap: true }, [0.2, 0.22, 0.25]);
      this.cylinder('steel', pontoonFr, bx, -0.22, -pWid / 2 + 0.35, 0.14, 0.16, 0.45, 8, { cap: true }, [0.2, 0.22, 0.25]);
    }

    // Overhead teal canopy with solar roof
    const canopyH = 3.8;
    for (let cx = -pLen / 2 + 3; cx <= pLen / 2 - 3; cx += 7) {
      this.pole(pontoonFr, cx, pWid / 2 - 0.4, canopyH, 0.08, 'kwmTeal');
      this.pole(pontoonFr, cx, -pWid / 2 + 0.4, canopyH, 0.08, 'kwmTeal');
    }
    this.box('white', pontoonFr, 0, canopyH - 0.3, 0, pLen + 1.2, 0.25, pWid + 0.8);
    this.box('kwmTeal', pontoonFr, 0, canopyH - 0.1, 0, pLen + 0.8, 0.12, pWid + 0.5);

    // Pantograph charging tower
    this.box('charcoal', pontoonFr, 0, canopyH, 0, 1.2, 2.4, 1.2);
    this.cylinder('steel', pontoonFr, 0, canopyH + 2.4, 0, 0.08, 0.08, 1.2, 6, { cap: true }, [0.95, 0.8, 0.1]);
    this.box('white', pontoonFr, 0, canopyH + 3.0, 0, 1.6, 0.15, 0.8, { tint: [0.95, 0.8, 0.1] });

    // Navigation lights
    this.cylinder('steel', pontoonFr, pLen / 2, canopyH, pWid / 2, 0.04, 0.04, 0.6, 6, { cap: true }, [0.9, 0.1, 0.1]); // Port Red
    this.cylinder('steel', pontoonFr, -pLen / 2, canopyH, pWid / 2, 0.04, 0.04, 0.6, 6, { cap: true }, [0.1, 0.9, 0.2]); // Starboard Green

    // End-cap railings on North and South ends
    this.box('chrome', pontoonFr, -pLen / 2 + 0.1, 0.8, 0, 0.08, 0.8, pWid);
    this.box('chrome', pontoonFr, pLen / 2 - 0.1, 0.8, 0, 0.08, 0.8, pWid);
    this.colliders.addBox(pX + 26, pZ + pLen / 2, pWid / 2, 0.15, 0, -1, 3, 'vyt-dock-end-n');
    this.colliders.addBox(pX + 26, pZ - pLen / 2, pWid / 2, 0.15, 0, -1, 3, 'vyt-dock-end-s');
  }

  // 3. Kakkanad (Chittethukara / Infopark) Terminal & IT Skyline
  _kakkanadTerminal() {
    const c = LANDMARKS.kakkanad_terminal.p;
    // Front faces west (-X world) towards water basin arrival
    const fr = frame(c[0], c[1], -1, 0);
    this.kakkanadFrame = fr;

    // Terminal forecourt and bus turnaround loop from Seaport-Airport Road
    this.slab('asphalt', fr, -25, 0.08, 0, 32, 48, 2.5);
    this.paved(fr, -25, 0, 32, 48);
    this.slab('pavers', fr, -8, 0.12, 0, 12, 38, 1.5);
    this.paved(fr, -8, 0, 12, 38);

    // Chittethukara terminal concourse
    const bW = 18;
    const bD = 32;
    const bH = 7.0;
    this.box('white', fr, -18, 0, 0, bW, bH, bD);
    this.box('kwmCyan', fr, -18, bH, 0, bW + 0.6, 0.6, bD + 0.6);
    this.box('glassWall', fr, -8.8, 0.8, 0, 0.3, bH - 1.6, bD - 4);
    this.solid(fr, -18, 0, bW, bD, bH + 1, 'kakkanad-terminal-hall');
    this.sign('kwm_kakkanad', fr, -8.6, 5.2, 0, 18.0, 'X', true);

    // Gangway into Kakkanad boat basin
    this.box('steel', fr, 2, -0.05, 0, 14, 0.3, 4.2);
    const gP = fr.P(2, 0, 0);
    this.surface.rect(gP[0], gP[2], 7, 2.1, fr.rot, SURF.PAVED, [SURF.ROAD]);
    // Safety side railings along gangway edges
    const gL = fr.P(2, 0, 2.1);
    const gR = fr.P(2, 0, -2.1);
    this.colliders.addBox(gL[0], gL[2], 7, 0.15, fr.rot, -1, 3, 'kkd-gang-rail-l');
    this.colliders.addBox(gR[0], gR[2], 7, 0.15, fr.rot, -1, 3, 'kkd-gang-rail-r');

    // 34m Basin Floating Pontoon
    this._buildFloatingPontoon(fr, 20, 0, 34, 8.2, 'kakkanad-pontoon');

    // ------------------------------------------------------------- Infopark IT Skyline
    // Tower 1 (Infopark Software Development Block - 52m glass tower)
    const t1X = -45;
    const t1Z = -45;
    const t1H = 52;
    this.box('charcoal', fr, t1X, 0, t1Z, 36, t1H, 26, { tile: 4 });
    this.box('glassWall', fr, t1X, 2, t1Z, 36.4, t1H - 4, 26.4);
    this.box('roofSteel', fr, t1X, t1H, t1Z, 38, 2.0, 28);
    this.solid(fr, t1X, t1Z, 36, 26, t1H + 2, 'infopark-tower-1');

    // Tower 2 (SmartCity Tech High-Rise - 64m glass skyscraper)
    const t2X = -45;
    const t2Z = 45;
    const t2H = 64;
    this.box('charcoal', fr, t2X, 0, t2Z, 32, t2H, 30, { tile: 4 });
    this.box('glassWall', fr, t2X, 2, t2Z, 32.4, t2H - 4, 30.4);
    this.box('roofSteel', fr, t2X, t2H, t2Z, 34, 2.5, 32);
    this.solid(fr, t2X, t2Z, 32, 30, t2H + 2, 'infopark-tower-2');

    // Infopark Gate Monument Sign
    this.box('charcoal', fr, -38, 0, 0, 6, 6.2, 14);
    this.sign('infopark_it', fr, -38, 4.2, 0, 12.0, 'X', true);
  }

  // 4. Bolgatty Island Water Metro Jetty
  _bolgattyTerminal() {
    const c = LANDMARKS.bolgatty_terminal.p;
    // Island faces east (+X world) towards High Court and harbour fairway
    const fr = frame(c[0], c[1], 1, 0);
    this.bolgattyFrame = fr;

    // Island heritage stone quay and lush tropical lawns
    this.slab('lawn', fr, -25, 0.08, 0, 36, 50, 1.5);
    this.slab('pavers', fr, -8, 0.12, 0, 14, 36, 1.5);
    this.paved(fr, -8, 0, 14, 36);

    // Bolgatty Island Welcome Pavilion
    this.box('white', fr, -18, 0, 0, 12, 5.0, 18);
    this.box('roofSteel', fr, -18, 5.0, 0, 14, 0.6, 20);
    this.solid(fr, -18, 0, 12, 18, 5.5, 'bolgatty-pavilion');
    this.sign('kwm_bolgatty', fr, -11.8, 3.8, 0, 12.0, 'X', true);

    // Gangway down to island pontoon
    this.box('steel', fr, 2, -0.05, 0, 14, 0.3, 4.0);
    const gP = fr.P(2, 0, 0);
    this.surface.rect(gP[0], gP[2], 7, 2, fr.rot, SURF.PAVED, [SURF.ROAD]);
    const gL = fr.P(2, 0, 2);
    const gR = fr.P(2, 0, -2);
    this.colliders.addBox(gL[0], gL[2], 7, 0.15, fr.rot, -1, 3, 'bol-gang-rail-l');
    this.colliders.addBox(gR[0], gR[2], 7, 0.15, fr.rot, -1, 3, 'bol-gang-rail-r');

    // 30m Island Floating Pontoon
    this._buildFloatingPontoon(fr, 18, 0, 30, 7.5, 'bolgatty-pontoon');
  }

  // 5. Bolgatty Palace & Island Resort (Dutch Colonial Heritage, 1744)
  _bolgattyPalace() {
    const c = LANDMARKS.bolgatty_palace?.p || P(-1910, 390);
    // Faces east (+X) towards the Cochin backwaters and palace lawns
    const fr = frame(c[0], c[1], 1, 0);
    this.bolgattyPalaceFrame = fr;

    // 1. Sprawling royal palace lawns and paved heritage carriage courtyard
    this.slab('lawn', fr, 0, 0.08, 0, 56, 56, 2.0);
    this.slab('pavers', fr, 12, 0.12, 0, 26, 32, 1.5);
    this.paved(fr, 12, 0, 26, 32);

    // 2. Central 2-Storey Dutch Colonial Heritage Mansion
    // Main heritage hall (18m wide, 30m deep, 8.5m high)
    this.box('hotelCream', fr, -8, 0, 0, 18, 8.5, 30);
    this.box('terracotta', fr, -8, 8.5, 0, 20, 2.4, 32); // Dutch terracotta hip roof
    this.solid(fr, -8, 0, 18, 30, 10.5, 'bolgatty-palace-main');

    // Grand colonnaded veranda with white pillars along east front
    for (let pz = -12; pz <= 12; pz += 6) {
      this.cylinder('white', fr, 1.8, 0, pz, 0.3, 0.3, 4.2, 8, { cap: true });
    }
    this.box('terracotta', fr, 1.2, 4.2, 0, 3.0, 0.45, 30); // Veranda awning

    // Heritage entrance pediment with Dutch crest
    this.box('white', fr, 1.6, 4.65, 0, 1.0, 1.8, 8);
    this.sign('bolgatty_palace', fr, 2.2, 4.9, 0, 7.5, 'X', true);

    // 3. Circular heritage garden fountain plaza in the carriage turnaround
    this.cylinder('concreteLm', fr, 14, 0.12, 0, 3.6, 3.8, 0.6, 16, { cap: true });
    this.cylinder('kwmTeal', fr, 14, 0.6, 0, 3.2, 3.2, 0.15, 16, { cap: true }); // Water pool
    this.cylinder('white', fr, 14, 0.7, 0, 0.7, 0.5, 1.6, 8, { cap: true });     // Center tier

    // 4. Luxury parking bays on north side of carriage loop
    this.slab('asphalt', fr, 14, 0.08, 18, 14, 10, 2.5);
    this.paved(fr, 14, 18, 14, 10);
  }

  // 6. National Shrine Basilica of Our Lady of Ransom, Vallarpadam (Estd. 1524)
  _vallarpadamBasilica() {
    const c = LANDMARKS.vallarpadam_basilica?.p || P(-2280, 760);
    const fr = frame(c[0], c[1], 1, 0);
    this.vallarpadamFrame = fr;

    // 1. Grand Pilgrim Plaza & Sacred Grotto Courtyard
    this.slab('lawn', fr, 0, 0.08, 0, 70, 70, 2.5);
    this.slab('pavers', fr, 16, 0.12, 0, 36, 44, 1.5);
    this.paved(fr, 16, 0, 36, 44);

    // 2. Central Basilica Nave (Portuguese-Gothic white facade with terracotta roof)
    const naveW = 20;
    const naveD = 36;
    const naveH = 15;
    this.box('white', fr, -8, 0, 0, naveW, naveH, naveD);
    this.box('terracotta', fr, -8, naveH, 0, naveW + 2, 3.2, naveD + 2); // Gothic high-pitched tile roof
    this.solid(fr, -8, 0, naveW, naveD, naveH + 3, 'vallarpadam-nave');

    // 3. Iconic Twin Gothic Belfries (rising 28m on North and South corners of front facade)
    for (const bZ of [-14, 14]) {
      this.box('white', fr, 3.5, 0, bZ, 7, 22, 7);
      this.solid(fr, 3.5, bZ, 7, 7, 22, `vallarpadam-tower-${bZ}`);
      this.box('black', fr, 3.5, 17, bZ, 7.2, 3.5, 4.5);
      this.box('terracotta', fr, 3.5, 22, bZ, 6.2, 5.0, 6.2);
      this.cylinder('alameenGold', fr, 3.5, 27, bZ, 0.2, 0.05, 3.2, 4, { cap: true });
      this.cylinder('alameenGold', fr, 3.5, 29, bZ, 0.08, 0.08, 1.4, 4, { cap: true });
    }

    // Grand arched basilica portal & rose window
    this.box('white', fr, 2.5, 0, 0, 4.5, 9.0, 18);
    this.cylinder('white', fr, 4.8, 4.5, 0, 3.8, 3.8, 0.4, 16, { cap: true });
    this.cylinder('kwmTeal', fr, 4.9, 4.5, 0, 3.2, 3.2, 0.3, 16, { cap: true });
    this.sign('vallarpadam_basilica', fr, 4.8, 9.5, 0, 14.0, 'X', true);

    // 4. Miraculous Marian Grotto Shrine in front courtyard
    this.box('concreteLm', fr, 20, 0.12, 0, 8, 4.5, 8);
    this.cylinder('concreteLm', fr, 20, 2.2, 0, 2.6, 2.6, 3.5, 12, { cap: true });
    this.cylinder('white', fr, 20, 1.2, 0, 0.5, 0.4, 1.6, 8, { cap: true });
    this.cylinder('lamp', fr, 20, 0.8, -1.2, 0.1, 0.1, 0.4, 6, { cap: true });

    // 5. Pilgrim coach & visitor parking on south side
    this.slab('asphalt', fr, 16, 0.08, 28, 28, 16, 2.5);
    this.paved(fr, 16, 28, 28, 16);
    this.park(fr, 8, 28, 0, 'car');
    this.park(fr, 14, 28, 0, 'car');
    this.park(fr, 20, 28, 0, 'auto');
  }

  // 7. DP World Cochin - Vallarpadam International Container Transshipment Terminal (ICTT)
  _vallarpadamICTT() {
    const c = LANDMARKS.vallarpadam_ictt?.p || P(-2200, 1080);
    const fr = frame(c[0], c[1], -1, 0);
    this.icttFrame = fr;

    // 1. Heavy industrial reinforced concrete port apron
    this.slab('concreteLm', fr, 0, 0.12, 0, 80, 110, 4.0);
    this.paved(fr, 0, 0, 80, 110);
    this.box('black', fr, 36, -0.4, 0, 2.5, 1.2, 110);

    // 2. Giant Ship-to-Shore (STS) Rail-Mounted Container Gantry Cranes (42m high)
    for (const cz of [-32, 28]) {
      const legW = 1.2;
      for (const lx of [20, 32]) {
        for (const lz of [-5.5, 5.5]) {
          this.box('ksumOrange', fr, lx, 0, cz + lz, legW, 26, legW);
        }
      }
      this.box('ksumOrange', fr, 26, 25, cz, 18, 2.5, 14);
      this.box('ksumBlue', fr, 26, 27, cz, 12, 12, 10);
      this.box('ksumOrange', fr, 42, 29, cz, 32, 1.8, 4.0);
      this.box('charcoal', fr, 38, 24, cz, 4.0, 1.5, 3.2);
      this.solid(fr, 26, cz, 16, 14, 38, `ictt-crane-${cz}`);
    }

    // 3. Multicolored Intermodal Shipping Container Stacks
    const containerColors = ['ksumBlue', 'alameenGreen', 'ksumOrange', 'white', 'red'];
    for (let row = -1; row <= 1; row++) {
      const rx = -12 + row * 16;
      for (let stack = -3; stack <= 3; stack++) {
        if (stack === 0) continue;
        const sz = stack * 13;
        const color = containerColors[Math.abs(row * 3 + stack) % containerColors.length];
        const hTiers = ((Math.abs(row + stack) % 2) + 2);
        for (let tier = 0; tier < hTiers; tier++) {
          this.box(color, fr, rx, 0.12 + tier * 2.6, sz, 12.2, 2.5, 2.44);
        }
        this.solid(fr, rx, sz, 12.2, 2.44, hTiers * 2.6, `container-stack-${row}-${stack}`);
      }
    }

    // 4. Customs gatehouse, security scale & DP World monument sign
    this.box('white', fr, -32, 0, 0, 12, 6.0, 24);
    this.box('ksumBlue', fr, -32, 6.0, 0, 13, 0.6, 25);
    this.solid(fr, -32, 0, 12, 24, 7, 'ictt-customs-office');
    this.sign('ictt_vallarpadam', fr, -25.8, 4.5, 0, 18.0, 'X', true);

    // 5. Port container trailer parking
    this.slab('asphalt', fr, -32, 0.08, 30, 22, 18, 3.0);
    this.paved(fr, -32, 30, 22, 18);
    this.park(fr, -32, 26, Math.PI / 2, 'car');
    this.park(fr, -32, 34, Math.PI / 2, 'car');
  }

  // 8. Aster Medcity Multi-Specialty Quaternary Care Hospital, Cheranalloor
  _asterMedcity() {
    const c = LANDMARKS.aster_medcity?.p || P(-1340, 2260);
    const fr = frame(c[0], c[1], 1, 0);
    this.asterFrame = fr;

    // 1. Sprawling waterfront campus lawns & vehicular entry concourse
    this.slab('lawn', fr, 0, 0.08, 0, 90, 80, 2.5);
    this.slab('pavers', fr, 18, 0.12, 0, 36, 48, 1.5);
    this.paved(fr, 18, 0, 36, 48);

    // 2. Main 7-Storey Quaternary Care Medical Centre (34m high)
    const hW = 32;
    const hD = 48;
    const hH = 34;
    this.box('white', fr, -10, 0, 0, hW, hH, hD, { tile: 4 });
    for (let fY = 4; fY <= hH - 6; fY += 5) {
      this.box('glassWall', fr, 6.1, fY, 0, 0.4, 3.2, hD - 4);
      this.box('glassWall', fr, -26.1, fY, 0, 0.4, 3.2, hD - 4);
    }
    this.box('roofSteel', fr, -10, hH, 0, hW + 1.2, 1.4, hD + 1.2);
    this.solid(fr, -10, 0, hW, hD, hH + 2, 'aster-main-hospital');
    this.sign('aster_medcity', fr, 6.3, hH - 4.5, 0, 22.0, 'X', true);

    // 3. Emergency & Trauma Care Pavilion (South wing)
    const emW = 18;
    const emD = 22;
    const emH = 8.5;
    this.box('white', fr, 8, 0, -22, emW, emH, emD);
    this.box('red', fr, 8, emH, -22, emW + 0.6, 0.6, emD + 0.6);
    this.solid(fr, 8, -22, emW, emD, emH + 1, 'aster-emergency-pavilion');
    this.box('roofSteel', fr, 20, 4.2, -22, 10, 0.3, 16);
    this.pole(fr, 24, -30, 4.2, 0.15, 'steel');
    this.pole(fr, 24, -14, 4.2, 0.15, 'steel');
    this.sign('aster_emergency', fr, 17.2, 3.6, -22, 10.0, 'X', true);

    // 4. Rooftop Emergency Helicopter Helipad (16m x 16m raised platform)
    this.box('charcoal', fr, -10, hH + 1.4, 10, 16, 0.6, 16);
    this.box('helipadYellow', fr, -10, hH + 1.8, 10, 14, 0.05, 14, { faces: 'Y' });
    this.cylinder('charcoal', fr, -10, hH + 1.85, 10, 5.0, 5.0, 0.06, 16, { cap: true });
    this.colliders.addBox(fr.P(-10, 0, 18)[0], fr.P(-10, 0, 18)[2], 8, 0.2, fr.rot, hH + 1, hH + 3, 'helipad-rail-n');
    this.colliders.addBox(fr.P(-10, 0, 2)[0], fr.P(-10, 0, 2)[2], 8, 0.2, fr.rot, hH + 1, hH + 3, 'helipad-rail-s');

    // 5. Circular healing garden fountain plaza in the entry concourse
    this.cylinder('concreteLm', fr, 22, 0.12, 6, 4.5, 4.8, 0.7, 16, { cap: true });
    this.cylinder('kwmTeal', fr, 22, 0.7, 6, 4.0, 4.0, 0.15, 16, { cap: true });
    this.cylinder('white', fr, 22, 0.8, 6, 0.9, 0.7, 2.2, 8, { cap: true });

    // 6. Curving waterfront promenade along riverbank on the west
    this.slab('pavers', fr, -34, 0.12, 0, 12, 70, 1.5);
    this.paved(fr, -34, 0, 12, 70);
    this.box('concreteLm', fr, -40, 0.45, 0, 0.6, 0.9, 70);

    // 7. Ambulance & doctor parking bays
    this.slab('asphalt', fr, 26, 0.08, -22, 16, 18, 2.5);
    this.paved(fr, 26, -22, 16, 18);
    this.park(fr, 22, -22, 0, 'car');
    this.park(fr, 28, -22, 0, 'car');
    this.park(fr, 22, -27, 0, 'car');
  }

  // ========================================================================= Aluva
  _aluva() {
    const c = LANDMARKS.aluva_terminal.p;
    // Facing west towards NH 544 and Aluva Flyover
    const fr = frame(c[0], c[1], -1, 0);

    // 1. Aluva Metro Terminal Interchange Concourse & Skywalk
    const tW = 42;
    const tD = 58;
    const tH = 18;
    this.box('hotelWhite', fr, 0, 0, 0, tW, tH, tD, { tile: 4 });
    this.box('teal', fr, 0, tH, 0, tW + 1.0, 1.2, tD + 1.0);
    this.box('glassWall', fr, 0, 2.0, tD / 2 + 0.1, tW - 4, tH - 4, 0.4);
    this.solid(fr, 0, 0, tW, tD, tH + 2, 'aluva-terminal-main');
    this.sign('aluva_term', fr, 0, tH - 3.2, tD / 2 + 0.2, 22.0, 'Z', true);

    // Metro skywalk bridge towards NH 544 elevated viaduct
    this.box('concreteLm', fr, 24, 11.5, 0, 26, 3.8, 5.5);
    this.box('glassWall', fr, 24, 12.0, 2.8, 26, 2.8, 0.2);
    this.box('glassWall', fr, 24, 12.0, -2.8, 26, 2.8, 0.2);

    // 2. KSRTC Bus Stand Apron & Passenger Platform Shelters (East side)
    this.slab('asphalt', fr, -28, 0.06, 0, 36, 68, 3.5);
    this.paved(fr, -28, 0, 36, 68);
    // Bus platform shelters with red & yellow trim
    for (const pZ of [-18, 0, 18]) {
      this.slab('pavers', fr, -28, 0.18, pZ, 28, 4.5, 1.5);
      this.box('roofSteel', fr, -28, 3.8, pZ, 26, 0.2, 5.2, { faces: 'xXzZY' });
      this.box('red', fr, -28, 3.9, pZ + 2.65, 26, 0.35, 0.2);
      for (const pX of [-38, -28, -18]) {
        this.pole(fr, pX, pZ, 3.8, 0.08, 'steel');
      }
      this.box('seats', fr, -28, 0.18, pZ, 12, 0.5, 0.6);
      this.park(fr, -28, pZ + 4.8, Math.PI / 2, 'bus');
    }

    // 3. Auto Rickshaw & Taxi Pick-up Stand (West apron)
    this.slab('pavers', fr, 16, 0.1, 24, 20, 12, 2.0);
    this.box('roofSteel', fr, 16, 3.2, 24, 16, 0.15, 6.0);
    this.pole(fr, 9, 24, 3.2, 0.07, 'steel');
    this.pole(fr, 23, 24, 3.2, 0.07, 'steel');
    this.park(fr, 12, 26, 0, 'auto');
    this.park(fr, 16, 26, 0, 'auto');
    this.park(fr, 20, 26, 0, 'auto');
  }

  // ========================================================================= Muttom
  _muttom() {
    const c = LANDMARKS.muttom_depot.p;
    // Facing north-west towards depot road and NH 544
    const fr = frame(c[0], c[1], 0.85, 0.52);

    // 1. Sprawling Rail Stabling Yard Apron & KMRL Rail Infrastructure
    this.slab('asphalt', fr, 0, 0.06, 0, 78, 68, 3.0);
    this.paved(fr, 0, 0, 78, 68);

    // 2. Rolling Stock Overhaul & Maintenance Shed (High-Bay Industrial Hangar)
    const sW = 34;
    const sD = 54;
    const sH = 14;
    this.box('roofSteel', fr, -14, 0, 0, sW, sH, sD, { faces: 'xXzZY' });
    this.box('charcoal', fr, -14, 0, sD / 2 - 0.1, sW - 4, sH - 2, 0.4);
    this.box('charcoal', fr, -14, 0, -sD / 2 + 0.1, sW - 4, sH - 2, 0.4);
    this.solid(fr, -14, 0, sW, sD, sH + 2, 'muttom-hangar');

    // KMRL Depot Sign
    this.sign('muttom_depot', fr, -14, sH - 2.5, sD / 2 + 0.1, 16.0, 'Z', true);

    // 3. Stabling Yard Tracks & Stabled Metro Train Consists
    for (const rX of [12, 20, 28]) {
      this.box('concreteDark', fr, rX, 0.05, 0, 1.2, 0.15, 60);
      this.box('rail', fr, rX - 0.45, 0.2, 0, 0.08, 0.12, 60);
      this.box('rail', fr, rX + 0.45, 0.2, 0, 0.08, 0.12, 60);
      // Stabled turquoise Kochi Metro cars on maintenance tracks
      this.box('teal', fr, rX, 1.8, -4, 2.8, 3.2, 28);
      this.box('white', fr, rX, 2.6, -4, 2.82, 0.9, 27);
      this.box('glassDark', fr, rX, 2.4, -4, 2.85, 0.6, 24);
      this.box('charcoal', fr, rX, 0.5, -4, 2.6, 0.8, 26);
    }

    // 4. KMRL Administrative & Operations Control Building
    const aW = 22;
    const aD = 24;
    const aH = 11;
    this.box('hotelWhite', fr, 20, 0, -20, aW, aH, aD);
    this.box('glassWall', fr, 20, 1.5, -20 + aD / 2 + 0.1, aW - 3, aH - 3, 0.3);
    this.box('concreteLm', fr, 20, aH, -20, aW + 0.6, 1.0, aD + 0.6);
    this.solid(fr, 20, -20, aW, aD, aH + 1, 'kmrl-admin');
  }

  // ========================================================================= Petta Bridge
  _pettaBridge() {
    const c = LANDMARKS.petta_bridge.p;
    const fr = frame(c[0], c[1], 1, 0);

    // 1. Canal Promenade Quaysides & Stone Embankments
    this.slab('pavers', fr, 0, 0.1, 18, 38, 10, 1.5);
    this.paved(fr, 0, 18, 38, 10);
    this.slab('pavers', fr, 0, 0.1, -18, 38, 10, 1.5);
    this.paved(fr, 0, -18, 38, 10);

    // Bridge name board
    this.sign('petta_bridge', fr, 12, 1.2, 14, 8.0, 'Z', true);

    // Stone decorative balustrades
    this.box('concreteLm', fr, 0, 0.8, 13.5, 36, 0.9, 0.4);
    this.box('concreteLm', fr, 0, 0.8, -13.5, 36, 0.9, 0.4);

    // Street food kiosks & fruit stalls on Petta market corner
    this.box('hotelCream', fr, -12, 0, 21, 5.0, 3.2, 4.0);
    this.box('terracotta', fr, -12, 2.8, 22.8, 5.4, 0.2, 2.2);
    this.solid(fr, -12, 21, 5.0, 4.0, 3.5, 'petta-stall-1');

    this.box('hotelWhite', fr, 10, 0, 21, 4.5, 3.0, 3.5);
    this.box('terracotta', fr, 10, 2.6, 22.5, 4.8, 0.2, 2.0);
    this.solid(fr, 10, 21, 4.5, 3.5, 3.2, 'petta-stall-2');
  }

  // ========================================================================= Thrippunithura
  _thrippunithura() {
    const c = LANDMARKS.thrippunithura_terminal.p;
    // Facing north-west towards terminal road
    const fr = frame(c[0], c[1], 0.8, -0.6);

    // 1. Main Terminal Complex & Multi-Modal Railway Interchange
    const tW = 46;
    const tD = 38;
    const tH = 19;
    this.box('hotelCream', fr, 0, 0, 0, tW, tH, tD, { tile: 4 });
    this.box('teal', fr, 0, tH, 0, tW + 0.8, 1.4, tD + 0.8);
    this.box('alameenGold', fr, 0, tH + 1.4, 0, tW + 1.2, 0.4, tD + 1.2);
    this.box('glassWall', fr, 0, 2.0, tD / 2 + 0.1, tW - 4, tH - 5, 0.4);
    this.solid(fr, 0, 0, tW, tD, tH + 2, 'thripunithura-term-main');

    // Terminal Sign Board
    this.sign('thrippunithura_term', fr, 0, tH - 3.5, tD / 2 + 0.2, 22.0, 'Z', true);

    // 2. Royal Kerala Gable Architectural Crown
    const gW = 18;
    const gH = 4.5;
    this.box('terracotta', fr, 0, tH + 1.8, tD / 2 - 2, gW, gH, 8, { faces: 'xXzZY' });
    this.box('alameenGold', fr, 0, tH + 1.8 + gH, tD / 2 - 2, 0.4, 1.8, 0.4);

    // 3. Southern Railway Interconnecting Skywalk
    this.box('concreteLm', fr, 28, 12, 0, 22, 3.6, 5.0);
    this.box('glassWall', fr, 28, 12.5, 2.6, 22, 2.6, 0.2);
    this.box('glassWall', fr, 28, 12.5, -2.6, 22, 2.6, 0.2);

    // 4. Passenger Drop-off Concourse, Auto Stand & Bus Bays
    this.slab('asphalt', fr, 0, 0.06, 28, 52, 18, 3.0);
    this.paved(fr, 0, 28, 52, 18);
    this.slab('pavers', fr, 0, 0.12, 22, 48, 8, 2.0);
    this.box('roofSteel', fr, 0, 3.4, 22, 38, 0.2, 6.0);
    for (const pX of [-16, 0, 16]) {
      this.pole(fr, pX, 22, 3.4, 0.08, 'steel');
    }
    this.park(fr, -12, 28, 0, 'auto');
    this.park(fr, -6, 28, 0, 'auto');
    this.park(fr, 6, 28, 0, 'car');
    this.park(fr, 14, 28, 0, 'bus');
  }

  // ========================================================================= Hill Palace
  _hillPalace() {
    const c = LANDMARKS.hill_palace.p;
    // Facing north towards Hill Palace approach road
    const fr = frame(c[0], c[1], 0, 1);

    // 1. Royal Estate Gardens, Manicured Lawns & Cobblestone Courtyard
    this.slab('lawn', fr, 0, 0.06, 0, 80, 75, 2.5);
    this.slab('pavers', fr, 0, 0.1, 16, 44, 28, 2.0);
    this.paved(fr, 0, 16, 44, 28);

    // 2. Historic Royal Palace (White & Teak Kerala-Dutch Palatial Mansion)
    const pW = 54;
    const pD = 28;
    const pH = 15;
    this.box('white', fr, 0, 0, -4, pW, pH, pD, { tile: 4 });
    // Colonial colonnade portico veranda on the ground and first floors
    for (let fY = 0; fY <= 6; fY += 6) {
      this.slab('pavers', fr, 0, fY + 0.12, 12, 32, 6, 1.5);
      for (let pX = -14; pX <= 14; pX += 4.5) {
        this.box('white', fr, pX, fY, 14.5, 0.6, 5.2, 0.6);
      }
    }
    // Classical timber eaves and balustrades
    this.box('terracotta', fr, 0, pH, -4, pW + 2.0, 1.2, pD + 2.0);
    // Multitiered traditional sloping terracotta tiled roofs
    this.box('chikoosTile', fr, 0, pH + 1.2, -4, pW + 3.2, 3.8, pD + 3.2, { faces: 'xXzZY' });
    this.box('chikoosTile', fr, 0, pH + 4.8, -4, pW * 0.6, 3.2, pD * 0.6, { faces: 'xXzZY' });
    this.box('alameenGold', fr, 0, pH + 8.2, -4, 0.35, 2.2, 0.35); // Golden Thazhikakkudam pinnacle

    this.solid(fr, 0, -4, pW, pD, pH + 6, 'hill-palace-main');

    // 3. Palace Entrance Gate Arch with Heritage Sign
    const frGate = frame(c[0], c[1] + 32, 0, 1);
    this.box('white', frGate, -10, 0, 0, 2.4, 7.5, 2.4);
    this.box('alameenGold', frGate, -10, 7.5, 0, 2.8, 0.5, 2.8);
    this.box('white', frGate, 10, 0, 0, 2.4, 7.5, 2.4);
    this.box('alameenGold', frGate, 10, 7.5, 0, 2.8, 0.5, 2.8);
    this.box('white', frGate, 0, 5.8, 0, 20.0, 2.0, 2.2);
    this.box('terracotta', frGate, 0, 7.8, 0, 22.0, 1.6, 3.0, { faces: 'xXzZY' });
    this.sign('hill_palace', frGate, 0, 6.0, 1.2, 16.0, 'Z', true);
    this.colliders.addBox(frGate.P(-10, 0, 0)[0], frGate.P(-10, 0, 0)[2], 1.5, 1.5, 0, -1, 8, 'palace-gate-l');
    this.colliders.addBox(frGate.P(10, 0, 0)[0], frGate.P(10, 0, 0)[2], 1.5, 1.5, 0, -1, 8, 'palace-gate-r');

    // Ornamental royal courtyard stone lamps (Deepastambham)
    this.cylinder('concreteLm', fr, -18, 0.1, 16, 0.8, 1.1, 4.2, 8, { cap: true });
    this.cylinder('concreteLm', fr, 18, 0.1, 16, 0.8, 1.1, 4.2, 8, { cap: true });
  }

  // 9. Vallarpadam Marine International Raceway (Bugatti Speed Proving Ground & Circuit)
  _vallarpadamRaceway() {
    const c = LANDMARKS.vallarpadam_raceway?.p || P(-2260, 1140);
    const fr = frame(c[0], c[1], 0, 1);
    this.racewayFrame = fr;

    // 1. Paddock Apron & Pit Straight Concrete Grounds
    this.slab('concreteLm', fr, 0, 0.1, 40, 70, 160, 4.0);
    this.paved(fr, 0, 40, 70, 160);

    // 2. Start / Finish Line Overhead Gantry (spanning across 16m track)
    this.box('charcoal', fr, -8.5, 0, 0, 1.2, 7.8, 1.2);
    this.box('charcoal', fr, 8.5, 0, 0, 1.2, 7.8, 1.2);
    this.solid(fr, -8.5, 0, 1.5, 1.5, 8.0, 'gantry-tower-l');
    this.solid(fr, 8.5, 0, 1.5, 1.5, 8.0, 'gantry-tower-r');

    // Horizontal truss across the straight
    this.box('charcoal', fr, 0, 6.4, 0, 18.2, 1.8, 1.6);
    this.box('black', fr, 0, 6.4, 0, 16.5, 1.4, 1.7);
    this.sign('raceway_gantry', fr, 0, 5.8, 0.88, 16.0, 'Z', true);

    // 5 Start Signal Lights
    for (let i = -2; i <= 2; i++) {
      this.box('red', fr, i * 1.6, 5.1, 0.88, 0.55, 0.55, 0.15);
      this.box('black', fr, i * 1.6, 5.1, 0.86, 0.75, 0.75, 0.1);
    }

    // 3. Two-Storey Pit Building & Team Garages (East side, lx = 25, lz = -20 to 80)
    this.box('concreteLm', fr, 25, 0, 30, 14, 4.2, 100);
    this.solid(fr, 25, 30, 14, 100, 8.5, 'raceway-pit-building');

    // Team Garage Rollup Doors & Banners
    this.box('ksumBlue', fr, 17.9, 0.1, -10, 0.2, 3.8, 18); // Garage 1: Bugatti Atelier
    this.sign('raceway_bugatti', fr, 17.8, 4.2, -10, 16.0, 'X', true);

    this.box('red', fr, 17.9, 0.1, 15, 0.2, 3.8, 18); // Garage 2: Porsche Motorsport
    this.box('charcoal', fr, 17.9, 0.1, 40, 0.2, 3.8, 18); // Garage 3: Michelin Tyre Lab
    this.box('chikoosRed', fr, 17.9, 0.1, 65, 0.2, 3.8, 18); // Garage 4: Brototype Racing

    // Upper VIP Hospitality Lounge with Panorama Glass Wall
    this.box('glassDark', fr, 25, 4.2, 30, 13.6, 3.2, 98);
    this.box('roofSteel', fr, 25, 7.4, 30, 14.8, 0.6, 102);
    this.sign('raceway_banner', fr, 25, 7.8, -10, 22.0, 'z', true);

    // Pit Lane Concrete Apron
    this.slab('asphalt', fr, 13, 0.05, 30, 10, 120, 3.0);
    this.paved(fr, 13, 30, 10, 120);

    // 4. Main Grandstand A (West side across straight, lx = -25, lz = -10 to 70)
    this.box('concreteLm', fr, -25, 0, 30, 16, 2.0, 80);
    this.box('seats', fr, -23, 2.0, 30, 12, 4.0, 78);
    this.solid(fr, -25, 30, 16, 80, 11.0, 'raceway-grandstand-a');

    // Grandstand steel pillars & angled sun canopy
    this.box('greenSteel', fr, -32, 0, 30, 1.2, 11.0, 80);
    this.box('roofSteel', fr, -24, 10.5, 30, 18.0, 0.5, 82);
    this.sign('raceway_grandstand', fr, -16.8, 1.8, 30, 18.0, 'X', true);

    // 5. Radar Speed Trap Gantry at 520m down the straight (lz = 520)
    this.box('charcoal', fr, -7.5, 0, 520, 1.0, 7.0, 1.0);
    this.box('charcoal', fr, 7.5, 0, 520, 1.0, 7.0, 1.0);
    this.box('charcoal', fr, 0, 6.2, 520, 16.0, 1.6, 1.2);
    this.sign('raceway_speedtrap', fr, 0, 5.6, 520.6, 14.0, 'z', true);

    // 6. Turn 1 Hairpin Runoff & Impact Tire Barriers (lz = 780 to 820)
    this.slab('pavers', fr, 0, 0.04, 800, 40, 50, 2.0, [0.82, 0.74, 0.55]);
    this.box('charcoal', fr, 0, 0.05, 825, 45, 1.4, 2.8);
    this.solid(fr, 0, 825, 45, 2.8, 1.5, 'raceway-t1-barrier');

    // 7. Floodlight Towers along the circuit
    for (const fz of [-20, 180, 420, 720]) {
      this.box('roofSteel', fr, -13.5, 0, fz, 0.7, 18.0, 0.7);
      this.box('lamp', fr, -13.5, 18.0, fz, 3.2, 0.8, 1.6);
      this.box('roofSteel', fr, 19.5, 0, fz, 0.7, 18.0, 0.7);
      this.box('lamp', fr, 19.5, 18.0, fz, 3.2, 0.8, 1.6);
    }
  }

  // ========================================================================= Maradu - Petta - Thrippunithura Signs
  _maraduSigns() {
    // 1. Maradu Junction Advance Overhead Gantry (on Kundannoor-Maradu Road approaching Maradu Jn)
    // MARADU_JN is at [400, 760]. Approaching along +X, road normal is Z.
    const frMaradu = frame(370, 762, 1, 0);
    this.solid(frMaradu, 0, -8.5, 0.5, 0.5, 6.5, 'maradu-gantry-pole-l');
    this.solid(frMaradu, 0, 8.5, 0.5, 0.5, 6.5, 'maradu-gantry-pole-r');
    this.pole(frMaradu, 0, -8.5, 6.5, 0.16, 'steel');
    this.pole(frMaradu, 0, 8.5, 6.5, 0.16, 'steel');
    this.box('steel', frMaradu, 0, 5.8, 0, 0.25, 0.25, 17.0);
    this.box('steel', frMaradu, 0, 4.2, 0, 0.25, 0.25, 17.0);
    this.sign('dir_MARADU', frMaradu, 0, 4.4, 0, 8.5, 'x', true);

    // 2. SN Junction Advance Gantry (on Maradu Mini Bypass approaching SN Junction)
    // SN_JN is at [910, 750]. Approaching along +X.
    const frSN = frame(880, 752, 1, 0);
    this.solid(frSN, 0, -8.5, 0.5, 0.5, 6.5, 'sn-gantry-pole-l');
    this.solid(frSN, 0, 8.5, 0.5, 0.5, 6.5, 'sn-gantry-pole-r');
    this.pole(frSN, 0, -8.5, 6.5, 0.16, 'steel');
    this.pole(frSN, 0, 8.5, 6.5, 0.16, 'steel');
    this.box('steel', frSN, 0, 5.8, 0, 0.25, 0.25, 17.0);
    this.box('steel', frSN, 0, 4.2, 0, 0.25, 0.25, 17.0);
    this.sign('dir_SN', frSN, 0, 4.4, 0, 8.5, 'x', true);

    // 3. Thrippunithura Statue Junction Advance Sign
    // THRI_TOWN is at [1220, 900].
    const frStatue = frame(1195, 890, 0.86, 0.5);
    this.solid(frStatue, 0, 8.0, 0.4, 0.4, 5.5, 'statue-sign-pole');
    this.pole(frStatue, 0, 8.0, 5.5, 0.12, 'steel');
    this.sign('dir_TRP_statue', frStatue, 0, 3.8, 8.0, 7.5, 'x', true);
  }
}



