// Heads-up display: minimap, speedometer, interaction prompt, district banner, big map.

import { WORLD, ZONES, LANDMARKS, NODES } from '../world/layout.js';
import { SURF } from '../world/SurfaceMap.js';
import { SIGN_FONT } from '../core/Assets.js';

const $ = (id) => document.getElementById(id);
const MAP_SCALE = 0.5; // map pixels per metre

const POIS = [
  { key: 'lulu', label: 'LuLu Mall', ml: 'ലുലു മാൾ', icon: '🛍' },
  { key: 'kalamassery', label: 'Kalamassery Town & Metro', ml: 'കളമശ്ശേരി', icon: '🏛' },
  { key: 'oberon', label: 'Oberon Mall', ml: 'ഓബറോൺ മാൾ', icon: '🏬' },
  { key: 'stadium', label: 'JLN Stadium', ml: 'കലൂർ സ്റ്റേഡിയം', icon: '🏟' },
  { key: 'north_station', label: 'Ernakulam North', ml: 'എറണാകുളം നോർത്ത്', icon: '🚉' },
  { key: 'marine_drive', label: 'Marine Drive', ml: 'മറൈൻ ഡ്രൈവ്', icon: '⛵' },
  { key: 'high_court_terminal', label: 'High Court Water Metro', ml: 'ഹൈക്കോടതി വാട്ടർ മെട്രോ', icon: '🚤' },
  { key: 'bolgatty_terminal', label: 'Bolgatty Island Jetty', ml: 'ബോൾഗാട്ടി ജെട്ടി', icon: '🚤' },
  { key: 'hub', label: 'Vyttila Mobility Hub', ml: 'വൈറ്റില ഹബ്', icon: '🚌' },
  { key: 'vyttila_terminal', label: 'Vyttila Water Metro', ml: 'വൈറ്റില വാട്ടർ മെട്രോ', icon: '🚤' },
  { key: 'kakkanad_terminal', label: 'Kakkanad Water Metro', ml: 'കാക്കനാട് വാട്ടർ മെട്രോ', icon: '🚤' },
  { key: 'forum', label: 'Forum Kochi', ml: 'ഫോറം', icon: '🛒' },
  { key: 'brototype', label: 'Brototype', ml: 'ബ്രോട്ടോടൈപ്പ്', icon: '💻' },
  { key: 'aluva_terminal', label: 'Aluva Metro Terminal', ml: 'ആലുവ മെട്രോ', icon: '🚇' },
  { key: 'muttom_depot', label: 'Muttom Metro Yard', ml: 'മുട്ടം യാർഡ്', icon: '🚇' },
  { key: 'petta_bridge', label: 'Petta Bridge', ml: 'പേട്ട പാലം', icon: '🌉' },
  { key: 'thrippunithura_terminal', label: 'Thrippunithura Terminal', ml: 'തൃപ്പൂണിത്തുറ', icon: '🚇' },
  { key: 'hill_palace', label: 'Hill Palace Museum', ml: 'ഹിൽ പാലസ്', icon: '🏰' },
  { key: 'ksum', label: 'Kerala Startup Mission (TIZ)', ml: 'സ്റ്റാർട്ടപ്പ് മിഷൻ', icon: '🚀' },
  { key: 'alameen', label: 'Al-Ameen College', ml: 'അൽ-അമീൻ കോളേജ്', icon: '🎓' },
  { key: 'ais_space', label: 'AIS Space (AI Hub)', ml: 'എഐ സ്പേസ്', icon: '🤖' },
  { key: 'chikoos', label: 'Chikoos Hotel', ml: 'ചിക്കൂസ് ഹോട്ടൽ', icon: '☕' },
  { key: 'vallarpadam_raceway', label: 'Vallarpadam Marine Raceway', ml: 'വല്ലാർപാടം റേസ്‌വേ', icon: '🏁' },
];

export class HUD {
  constructor(game) {
    this.game = game;
    this.el = {
      hud: $('hud'),
      zone: $('zone'),
      zoneMl: $('zone-ml'),
      zoneEn: $('zone-en'),
      zoneRoad: $('zone-road'),
      speedo: $('speedo'),
      speed: $('speed-value'),
      fill: $('speedo-fill'),
      gear: $('gear'),
      vname: $('vehicle-name'),
      prompt: $('prompt'),
      promptText: $('prompt-text'),
      toast: $('toast'),
      controls: $('controls'),
      foot: $('controls-foot'),
      drive: $('controls-drive'),
      fps: $('fps'),
      minimap: $('minimap'),
      compass: $('compass'),
      bigmap: $('bigmap'),
      bigCanvas: $('bigmap-canvas'),
      btnCamera: $('btn-camera'),
      btnIllumination: $('btn-illumination'),
      wingBadge: $('active-wing-status'),
      tcsStatus: $('tcs-status'),
      btnTcs: $('btn-tcs'),
      launchHud: $('launch-control-hud'),
      launchFill: $('launch-meter-fill'),
      recordCar: $('record-car-name'),
      recordSpeed: $('record-speed-val'),
      recordAlert: $('record-alert'),
      btnStartRace: $('btn-start-race'),
      raceActiveHud: $('race-active-hud'),
      raceTimeVal: $('race-time-val'),
      raceTopSpeedVal: $('race-top-speed-val'),
      raceRecordTarget: $('race-record-target'),
      raceCountdown: $('race-countdown'),
      countdownText: $('countdown-text'),
      countdownSub: $('countdown-sub'),
      impactFlash: $('impact-flash'),
      raceModal: $('race-modal'),
      raceNewRecordBanner: $('race-new-record-banner'),
      resRaceTop: $('res-race-top'),
      resAlltimeTop: $('res-alltime-top'),
      resRaceTime: $('res-race-time'),
      resRaceCar: $('res-race-car'),
      btnRaceAgain: $('btn-race-again'),
      btnRaceClose: $('btn-race-close'),
    };
    this.zoneName = '';
    this.zoneTimer = 0;
    this.toastTimer = 0;
    this.promptShown = null;
    this.frames = 0;
    this.fpsTime = 0;
    this.mapOpen = false;
    this.mini = this.el.minimap.getContext('2d');
    this.arc = 377;
    this._lastSpeed = -1;
    this._buildMap();
    this.el.bigCanvas.addEventListener('click', (e) => this._mapClick(e));
    if (this.el.btnCamera) {
      this.el.btnCamera.addEventListener('click', (e) => {
        e.stopPropagation();
        this.game.cycleCamera();
      });
    }
    if (this.el.btnIllumination) {
      this.el.btnIllumination.addEventListener('click', (e) => {
        e.stopPropagation();
        this.game.toggleIllumination();
      });
    }

    // Top Speed Record state
    let storedRecord = null;
    try {
      storedRecord = JSON.parse(localStorage.getItem('kochi_top_speed_record') || 'null');
    } catch {}
    this.topRecord = storedRecord || { speed: 421, car: 'Bugatti Chiron' };
    this._newRecordTimer = 0;
    this._renderTopRecord();

    let storedLapRecord = null;
    try {
      storedLapRecord = JSON.parse(localStorage.getItem('kochi_raceway_lap_record') || 'null');
    } catch {}
    this.lapRecord = storedLapRecord || { time: 48.5, car: 'Bugatti Chiron' };

    // Speed Race State
    this.raceState = 'idle'; // 'idle' | 'countdown' | 'racing' | 'finished'
    this.raceTime = 0;
    this.raceTopSpeed = 0;
    this.countdownVal = 3;
    this.countdownTimer = 0;
    this._goTimer = 0;
    this.raceModalOpen = false;
    this.isCircuitRace = false;
    this.circuitCheckpoints = null;
    this.currentCpIndex = 0;
    this.sectorTimes = [];
    this.trapSpeed = 0;

    if (this.el.btnStartRace) {
      this.el.btnStartRace.addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggleRace();
      });
    }
    if (this.el.btnRaceAgain) {
      this.el.btnRaceAgain.addEventListener('click', (e) => {
        e.stopPropagation();
        this.startRace();
      });
    }
    if (this.el.btnRaceClose) {
      this.el.btnRaceClose.addEventListener('click', (e) => {
        e.stopPropagation();
        this.closeRaceModal();
      });
    }
    if (this.el.btnTcs) {
      this.el.btnTcs.addEventListener('click', (e) => {
        e.stopPropagation();
        this.game.toggleTCS?.();
      });
    }
    window.addEventListener('kochi:gamepad', (e) => {
      if (e.detail?.connected) {
        this.toast('🎮 Gamepad Connected: Analog Triggers, Stick Steering & Dual-Rumble Ready!');
      } else {
        this.toast('🎮 Gamepad Disconnected');
      }
    });
  }

  // ------------------------------------------------------------------------------ map
  toMap(x, z) {
    return [(x - this.mapMinX) * MAP_SCALE, (z - this.mapMinZ) * MAP_SCALE];
  }

  _buildMap() {
    const world = this.game.world;
    const s = world.surface;
    this.mapMinX = s.minX;
    this.mapMinZ = s.minZ;
    const w = Math.ceil(s.w * MAP_SCALE);
    const h = Math.ceil(s.h * MAP_SCALE);
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    // Base raster from the surface map (2x2 metre blocks).
    const img = ctx.createImageData(w, h);
    const colours = {
      [SURF.LAND]: [38, 56, 44],
      [SURF.VERGE]: [42, 60, 47],
      [SURF.ROAD]: [92, 96, 100],
      [SURF.SIDEWALK]: [120, 112, 104],
      [SURF.MEDIAN]: [70, 92, 66],
      [SURF.PAVED]: [104, 100, 94],
      [SURF.BUILDING]: [74, 80, 84],
      [SURF.RESERVED]: [60, 76, 66],
      [SURF.OPEN]: [46, 70, 50],
    };
    const water = [36, 78, 98];
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const x = s.minX + (i + 0.5) / MAP_SCALE;
        const z = s.minZ + (j + 0.5) / MAP_SCALE;
        const t = s.typeAt(x, z);
        let col = colours[t] || colours[SURF.LAND];
        if ((t === SURF.LAND || t === SURF.VERGE || t === SURF.RESERVED) && world.terrain.waterDistance(x, z) < 0) col = water;
        const k = (j * w + i) * 4;
        img.data[k] = col[0];
        img.data[k + 1] = col[1];
        img.data[k + 2] = col[2];
        img.data[k + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);

    // Roads as clean vector strokes.
    const stroke = (pts, width, colour, dash = null) => {
      ctx.beginPath();
      pts.forEach((p, i) => {
        const [x, y] = this.toMap(p[0], p[1]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.lineWidth = width;
      ctx.strokeStyle = colour;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.setLineDash(dash || []);
      ctx.stroke();
      ctx.setLineDash([]);
    };
    const widths = { highway: 13, arterial: 7.5, street: 4 };
    const fills = { highway: '#f0c95a', arterial: '#e9e9e4', street: '#c9c9c4' };
    for (const pass of [0, 1]) {
      for (const e of world.roads.edges) {
        const pts = e.samples.map((p) => [p.x, p.z]);
        if (pass === 0) stroke(pts, widths[e.cls] + 3, 'rgba(10,14,16,0.75)');
        else stroke(pts, widths[e.cls], fills[e.cls]);
      }
    }
    for (const f of world.roads.flyovers) {
      const pts = f.samples.filter((p) => p.h > 1.5).map((p) => [p.x, p.z]);
      stroke(pts, 9.5, 'rgba(10,14,16,0.85)');
      stroke(pts, 6.5, '#ffe9a6');
    }
    if (world.metro) {
      for (const line of world.metro.lines) {
        const pts = line.path.map((p) => [p.x, p.z]);
        stroke(pts, 4.5, 'rgba(0,0,0,0.6)');
        stroke(pts, 2.6, '#2fd6cf');
        for (const st of line.stations) {
          const [x, y] = this.toMap(st.x, st.z);
          ctx.fillStyle = '#0a2a2a';
          ctx.beginPath();
          ctx.arc(x, y, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#2fd6cf';
          ctx.beginPath();
          ctx.arc(x, y, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    this.mapBase = c;

    // Labelled version for the big map.
    const big = document.createElement('canvas');
    big.width = w;
    big.height = h;
    const b = big.getContext('2d');
    b.drawImage(c, 0, 0);
    b.textAlign = 'center';
    b.textBaseline = 'middle';
    for (const z of ZONES) {
      const [x, y] = this.toMap(z.p[0], z.p[1]);
      b.font = `700 15px ${SIGN_FONT}`;
      b.lineWidth = 4;
      b.strokeStyle = 'rgba(0,0,0,0.75)';
      b.fillStyle = 'rgba(255,255,255,0.88)';
      b.strokeText(z.name, x + 46, y - 30);
      b.fillText(z.name, x + 46, y - 30);
    }
    this.poiHits = [];
    for (const p of POIS) {
      const lm = LANDMARKS[p.key];
      const [x, y] = this.toMap(lm.p[0], lm.p[1]);
      b.fillStyle = '#ffd34d';
      b.strokeStyle = '#111';
      b.lineWidth = 3;
      b.beginPath();
      b.arc(x, y, 13, 0, Math.PI * 2);
      b.fill();
      b.stroke();
      b.font = '15px sans-serif';
      b.fillStyle = '#111';
      b.fillText(p.icon, x, y + 1);
      b.font = `700 17px ${SIGN_FONT}`;
      b.lineWidth = 5;
      b.strokeStyle = 'rgba(0,0,0,0.85)';
      b.fillStyle = '#ffd34d';
      b.strokeText(p.label, x, y + 27);
      b.fillText(p.label, x, y + 27);
      this.poiHits.push({ x, y, key: p.key, label: p.label });
    }
    for (const id in NODES) {
      const n = NODES[id];
      if (!n.toward) continue;
      const [x, y] = this.toMap(n.p[0], n.p[1]);
      b.font = `700 12px ${SIGN_FONT}`;
      b.lineWidth = 3;
      b.strokeStyle = 'rgba(0,0,0,0.8)';
      b.fillStyle = 'rgba(190,230,255,0.9)';
      const tx = Math.max(90, Math.min(w - 90, x));
      const ty = Math.max(14, Math.min(h - 14, y));
      b.strokeText(`→ ${n.toward}`, tx, ty);
      b.fillText(`→ ${n.toward}`, tx, ty);
    }
    this.mapBig = big;
    this.el.bigCanvas.width = w;
    this.el.bigCanvas.height = h;
  }

  rebuildMap() {
    this._buildMap();
  }

  _drawMinimap(px, pz, yaw, heading) {
    const ctx = this.mini;
    const size = this.el.minimap.width;
    const zoom = this.game.player.vehicle ? 1.35 : 1.9;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#1d2a26';
    ctx.fillRect(0, 0, size, size);
    const [mx, my] = this.toMap(px, pz);
    // Rotate so that the camera's forward direction points up.
    ctx.translate(size / 2, size / 2);
    ctx.rotate(yaw - Math.PI);
    ctx.scale(zoom, zoom);
    ctx.translate(-mx, -my);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.mapBase, 0, 0);
    // Landmark pips.
    for (const p of this.poiHits) {
      ctx.fillStyle = '#ffd34d';
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Traffic blips.
    const traffic = this.game.traffic;
    if (traffic) {
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      for (const v of traffic.active) {
        const [x, y] = this.toMap(v.x, v.z);
        ctx.fillRect(x - 1.2, y - 1.2, 2.4, 2.4);
      }
    }
    // Remote multiplayer players
    const mpBlips = this.game.remoteEntities?.getMinimapBlips();
    if (mpBlips && mpBlips.length > 0) {
      const now = Date.now();
      for (const blip of mpBlips) {
        const [bx, by] = this.toMap(blip.x, blip.z);
        if (blip.isTracked) {
          const pulse = 6.5 + Math.sin(now * 0.008) * 2.2;
          ctx.strokeStyle = '#ffd700';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(bx, by, pulse, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = '#ffea00';
          ctx.strokeStyle = '#1a1400';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(bx, by, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillStyle = '#00e5ff';
          ctx.strokeStyle = '#002233';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(bx, by, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // Player arrow.
    ctx.translate(size / 2, size / 2);
    ctx.rotate(yaw - Math.PI - heading + Math.PI);
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(7.5, 8);
    ctx.lineTo(0, 4);
    ctx.lineTo(-7.5, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.el.compass.style.transform = `rotate(${yaw - Math.PI}rad)`;
  }

  toggleMap(force) {
    this.mapOpen = force ?? !this.mapOpen;
    this.el.bigmap.classList.toggle('hidden', !this.mapOpen);
    if (this.mapOpen) this._drawBigMap();
    return this.mapOpen;
  }

  _drawBigMap() {
    const ctx = this.el.bigCanvas.getContext('2d');
    ctx.drawImage(this.mapBig, 0, 0);
    const p = this.game.player.pos;
    const [x, y] = this.toMap(p.x, p.z);
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#d22';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  _mapClick(e) {
    const r = this.el.bigCanvas.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * this.el.bigCanvas.width;
    const y = ((e.clientY - r.top) / r.height) * this.el.bigCanvas.height;
    let best = null;
    let bd = 60;
    for (const p of this.poiHits) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bd) {
        bd = d;
        best = p;
      }
    }
    if (best) {
      this.game.fastTravel(best.key);
      this.toggleMap(false);
    }
  }

  // ---------------------------------------------------------------------------- widgets
  prompt(text) {
    if (text === this.promptShown) return;
    this.promptShown = text;
    this.el.prompt.classList.toggle('hidden', !text);
    if (text) this.el.promptText.textContent = text;
  }

  toast(text, seconds = 3) {
    this.el.toast.textContent = text;
    this.el.toast.classList.remove('hidden');
    this.toastTimer = seconds;
  }

  setDriving(vehicle) {
    this.el.speedo.classList.toggle('hidden', !vehicle);
    this.el.foot.classList.toggle('hidden', !!vehicle);
    this.el.drive.classList.toggle('hidden', !vehicle);
    if (vehicle) {
      this.el.vname.textContent = vehicle.spec.label;
      this.updateIlluminationButton(vehicle.illumination);
      if (this.el.wingBadge) this.el.wingBadge.classList.toggle('hidden', !vehicle.activeWing);
      if (this.el.tcsStatus) this.el.tcsStatus.classList.remove('hidden');
      this.updateTCSBadge(vehicle.tcs);
    } else {
      if (this.el.wingBadge) this.el.wingBadge.classList.add('hidden');
      if (this.el.launchHud) this.el.launchHud.classList.add('hidden');
      if (this.el.tcsStatus) this.el.tcsStatus.classList.add('hidden');
    }
    this._lastSpeed = -1;
  }

  updateTCSBadge(mode) {
    const isSport = mode === 'sport';
    if (this.el.tcsStatus) {
      this.el.tcsStatus.textContent = isSport ? '🛡️ TCS: SPORT' : '🔥 TCS: PRO DRIFT';
      this.el.tcsStatus.className = isSport ? 'tcs-badge tcs-sport' : 'tcs-badge tcs-drift';
    }
    if (this.el.btnTcs) {
      this.el.btnTcs.textContent = isSport ? '🛡️ TCS: SPORT [K]' : '🔥 TCS: DRIFT [K]';
      this.el.btnTcs.className = isSport ? 'tcs-toggle' : 'tcs-toggle drift-active';
    }
  }

  updateIlluminationButton(active) {
    if (!this.el.btnIllumination) return;
    const v = this.game.player?.vehicle;
    const isKomban = v?.type === 'komban';
    this.el.btnIllumination.textContent = isKomban ? (active ? '✨ DJ Illumination: ON' : '✨ DJ Illumination [L]') : (active ? '💡 Lights: ON' : '💡 Lights [L]');
    this.el.btnIllumination.classList.toggle('active', !!active);
    this.el.btnIllumination.classList.toggle('komban-mode', isKomban);
  }

  updateCameraButton(name) {
    if (!this.el.btnCamera) return;
    this.el.btnCamera.textContent = `📷 ${name} [C]`;
  }

  _renderTopRecord() {
    if (this.el.recordCar) this.el.recordCar.textContent = this.topRecord.car;
    if (this.el.recordSpeed) this.el.recordSpeed.innerHTML = `${Math.round(this.topRecord.speed)} <small>KM/H</small>`;
  }

  toggleControls() {
    this.el.controls.classList.toggle('faded');
  }

  toggleRace() {
    if (this.raceState === 'racing' || this.raceState === 'countdown') {
      this.endRace('manual');
    } else {
      this.startRace();
    }
  }

  startRace() {
    let v = this.game.player.vehicle;
    if (!v) {
      // Find Bugatti Chiron or nearest vehicle and enter it
      v = this.game.vehicles?.list?.find((veh) => veh.type === 'bugatti') || this.game.vehicles?.list?.[0];
      if (v) {
        this.game.player.enter(v);
        this.toast(`🏎️ Entered ${v.spec.label} for Speed Race!`);
      } else {
        this.toast('⚠️ Enter a vehicle first to start race!');
        return;
      }
    }

    this.closeRaceModal();

    // Check if on or near Vallarpadam Marine Raceway
    const distToRaceway = Math.hypot(v.pos.x - (-2260), v.pos.z - (-1140));
    const onRaceway = distToRaceway < 650 || (v.pos.x < -2150 && v.pos.x > -2850 && v.pos.z < -1050 && v.pos.z > -2100);
    this.isCircuitRace = onRaceway;

    if (this.isCircuitRace) {
      // Position car on Pole Position facing forward down the Ehra Straight
      v.vx = v.vz = v.vf = v.vl = v.vy = 0;
      v.pitch = v.roll = 0;
      v.pos.set(-2260, this.game.world.ground.height(-2260, -1145, 60, 100), -1145);
      v.heading = 0;
      v.sync();

      this.circuitCheckpoints = [
        { id: 's1', name: 'Speed Trap', x: -2310, z: -1660, r: 38, speedTrap: true },
        { id: 's2', name: 'Parabolica', x: -2600, z: -1680, r: 45 },
        { id: 's3', name: 'Chicane', x: -2480, z: -1260, r: 40 },
        { id: 'finish', name: 'Finish Line', x: -2260, z: -1140, r: 32, finish: true },
      ];
      this.currentCpIndex = 0;
      this.sectorTimes = [];
      this.trapSpeed = 0;
      this.toast('🏁 VALLARPADAM GRAND PRIX · POLE POSITION READY!');
    } else {
      // Reset vehicle on road upright, facing forward for launch
      v.vx = v.vz = v.vf = v.vl = v.vy = 0;
      v.pitch = v.roll = 0;
      const lane = this.game.traffic?.nearestLanePoint(v.pos.x, v.pos.z);
      if (lane) {
        v.pos.set(lane.x, lane.y + 0.25, lane.z);
        v.heading = Math.atan2(lane.tx, lane.tz);
      }
      v.sync();
    }

    this.raceState = 'countdown';
    this.countdownVal = 3;
    this.countdownTimer = 0.85;
    this._goTimer = 0;
    this.raceTime = 0;
    this.raceTopSpeed = 0;

    if (this.el.countdownText) this.el.countdownText.textContent = '3';
    if (this.el.countdownSub) this.el.countdownSub.textContent = this.isCircuitRace ? 'CIRCUIT START!' : 'GET READY!';
    if (this.el.raceCountdown) this.el.raceCountdown.classList.remove('hidden');
    if (this.el.raceActiveHud) this.el.raceActiveHud.classList.add('hidden');
    if (this.el.btnStartRace) this.el.btnStartRace.textContent = '⏹ STOP RACE [X]';

    this.game.audio?._tone?.({ freq: 440, dur: 0.15, gain: 0.1, type: 'sine' });
  }

  onImpact(strength) {
    if (this.el.impactFlash && strength >= 5.5) {
      this.el.impactFlash.classList.remove('hidden');
      setTimeout(() => this.el.impactFlash?.classList.add('hidden'), 450);
    }
    const v = this.game.player?.vehicle;
    if (v && strength >= 5.0) {
      const dmgPct = Math.round((v.damage || 0) * 100);
      this.toast(`💥 CRASH IMPACT: ${Math.round(strength * 3.6)} KM/H · CHASSIS DAMAGE: ${dmgPct}%`);
    }
    if (this.raceState === 'racing' && strength >= 6.5) {
      this.endRace('crash');
    }
  }

  endRace(reason = 'crash') {
    if (this.raceState !== 'racing' && this.raceState !== 'countdown') return;
    this.raceState = 'finished';
    this.raceModalOpen = true;

    if (this.el.raceActiveHud) this.el.raceActiveHud.classList.add('hidden');
    if (this.el.raceCountdown) this.el.raceCountdown.classList.add('hidden');
    if (this.el.btnStartRace) this.el.btnStartRace.textContent = '🏁 START SPEED RACE [X]';

    const v = this.game.player.vehicle;
    const isLapFinished = reason === 'lap_finished';

    // Flash screen red if crash
    if (reason === 'crash' && this.el.impactFlash) {
      this.el.impactFlash.classList.remove('hidden');
      setTimeout(() => this.el.impactFlash?.classList.add('hidden'), 500);
    }

    let isNewRecord = false;
    if (isLapFinished) {
      const bestLap = this.lapRecord?.time || 999;
      if (this.raceTime < bestLap) {
        this.lapRecord = { time: this.raceTime, car: v ? v.spec.label : 'Bugatti Chiron' };
        try {
          localStorage.setItem('kochi_raceway_lap_record', JSON.stringify(this.lapRecord));
        } catch {}
        isNewRecord = true;
      }
      // Chequered flag victory fanfare!
      this.game.audio?._tone?.({ freq: 523, dur: 0.2, gain: 0.18, type: 'sawtooth' });
      this.game.audio?._tone?.({ freq: 659, dur: 0.2, gain: 0.18, type: 'sawtooth', delay: 0.18 });
      this.game.audio?._tone?.({ freq: 784, dur: 0.2, gain: 0.18, type: 'sawtooth', delay: 0.36 });
      this.game.audio?._tone?.({ freq: 1046, dur: 0.6, gain: 0.24, type: 'sawtooth', delay: 0.54 });
    } else {
      isNewRecord = this.raceTopSpeed > this.topRecord.speed;
      if (isNewRecord) {
        this.topRecord = { speed: this.raceTopSpeed, car: v ? v.spec.label : 'Bugatti Chiron' };
        try {
          localStorage.setItem('kochi_top_speed_record', JSON.stringify(this.topRecord));
        } catch {}
        this._renderTopRecord();
        this.game.audio?._tone?.({ freq: 880, dur: 0.6, gain: 0.2, type: 'sawtooth' });
      }
    }

    // Populate modal fields
    const modalBadge = this.el.raceModal?.querySelector('.race-modal-badge');
    const modalTitle = this.el.raceModal?.querySelector('.race-modal-title');
    if (modalBadge) {
      modalBadge.textContent = isLapFinished ? '🏁 CHEQUERED FLAG · LAP COMPLETED!' : '💥 HEAVY IMPACT DETECTED!';
      modalBadge.style.color = isLapFinished ? '#38bdf8' : '#ef4444';
    }
    if (modalTitle) {
      modalTitle.textContent = isLapFinished ? 'VALLARPADAM GRAND PRIX' : 'RACE FINISHED';
    }

    if (this.el.resRaceTop) {
      const displayTop = this.trapSpeed ? Math.max(this.raceTopSpeed, this.trapSpeed) : this.raceTopSpeed;
      this.el.resRaceTop.innerHTML = `${displayTop} <small>KM/H</small>`;
    }
    if (this.el.resAlltimeTop) {
      if (isLapFinished) {
        const bestTimeStr = (this.lapRecord?.time || this.raceTime).toFixed(2);
        this.el.resAlltimeTop.innerHTML = `${bestTimeStr} <small>SEC</small>`;
      } else {
        this.el.resAlltimeTop.innerHTML = `${Math.round(this.topRecord.speed)} <small>KM/H</small>`;
      }
    }
    if (this.el.resRaceTime) {
      const mins = Math.floor(this.raceTime / 60);
      const secs = (this.raceTime % 60).toFixed(2).padStart(5, '0');
      this.el.resRaceTime.textContent = `${String(mins).padStart(2, '0')}:${secs}`;
    }
    if (this.el.resRaceCar) {
      this.el.resRaceCar.textContent = v ? v.spec.label : 'Bugatti Chiron';
    }

    if (this.el.raceNewRecordBanner) {
      this.el.raceNewRecordBanner.textContent = isLapFinished ? '🏆 NEW CIRCUIT LAP RECORD SET! 🏆' : '🏆 NEW ALL-TIME SPEED RECORD SET! 🏆';
      this.el.raceNewRecordBanner.classList.toggle('hidden', !isNewRecord);
    }

    if (this.el.raceModal) {
      this.el.raceModal.classList.remove('hidden');
    }
  }

  closeRaceModal() {
    this.raceModalOpen = false;
    this.raceState = 'idle';
    this._goTimer = 0;
    if (this.el.raceModal) this.el.raceModal.classList.add('hidden');
    if (this.el.raceActiveHud) this.el.raceActiveHud.classList.add('hidden');
    if (this.el.raceCountdown) this.el.raceCountdown.classList.add('hidden');
    if (this.el.btnStartRace) this.el.btnStartRace.textContent = '🏁 START SPEED RACE [X]';
  }

  update(dt) {
    const g = this.game;
    const p = g.player;
    const v = p.vehicle;
    if (v) {
      const kmh = Math.round(v.kmh);
      if (kmh !== this._lastSpeed) {
        this._lastSpeed = kmh;
        this.el.speed.textContent = kmh;
        const f = Math.min(1, kmh / (v.spec.top * 3.6 * 1.02));
        this.el.fill.style.strokeDashoffset = String(this.arc * (1 - f));
        this.el.fill.style.stroke = f > 0.85 ? '#ff6b4a' : '#ffd34d';

        // Check for new all-time top speed record!
        if (kmh > this.topRecord.speed) {
          this.topRecord = { speed: kmh, car: v.spec.label };
          try {
            localStorage.setItem('kochi_top_speed_record', JSON.stringify(this.topRecord));
          } catch {}
          this._renderTopRecord();
          this._newRecordTimer = 4.0;
          if (this.el.recordAlert) this.el.recordAlert.classList.remove('hidden');
        }
      }
      const gear = v.vf < -0.3 ? 'R' : Math.abs(v.vf) < 0.3 ? 'N' : String(Math.min(v.spec.gears || 5, 1 + Math.floor((Math.abs(v.vf) / v.spec.top) * (v.spec.gears || 5))));
      if (gear !== this._gear) {
        this._gear = gear;
        this.el.gear.textContent = gear;
      }

      if (v.activeWing && this.el.wingBadge) {
        this.el.wingBadge.classList.remove('hidden');
        const m = v.activeWing.mode;
        if (m === 'airbrake') {
          this.el.wingBadge.textContent = '🪽 AIRBRAKE 80°';
          this.el.wingBadge.className = 'active-wing-badge airbrake-active';
        } else if (m === 'top_speed') {
          this.el.wingBadge.textContent = '⚡ TOP SPEED WING';
          this.el.wingBadge.className = 'active-wing-badge topspeed-active';
        } else if (m === 'handling') {
          this.el.wingBadge.textContent = '🏎️ AERO WING: 12°';
          this.el.wingBadge.className = 'active-wing-badge handling-active';
        } else {
          this.el.wingBadge.textContent = '🪽 WING: STOWED';
          this.el.wingBadge.className = 'active-wing-badge stowed';
        }
      } else if (this.el.wingBadge && !v.activeWing) {
        this.el.wingBadge.classList.add('hidden');
      }

      // Bugatti Launch Control Staging HUD
      if (this.el.launchHud) {
        if (v.launchArmed) {
          this.el.launchHud.classList.remove('hidden');
          if (this.el.launchFill) {
            this.el.launchFill.style.width = `${Math.round((v.launchSpool || 0) * 100)}%`;
          }
        } else {
          this.el.launchHud.classList.add('hidden');
        }
      }
    }

    // Race Countdown Ticker
    if (this.raceState === 'countdown') {
      this.countdownTimer -= dt;
      if (this.countdownTimer <= 0) {
        this.countdownVal--;
        if (this.countdownVal > 0) {
          this.countdownTimer = 0.85;
          if (this.el.countdownText) this.el.countdownText.textContent = String(this.countdownVal);
          this.game.audio?._tone?.({ freq: 440, dur: 0.15, gain: 0.1, type: 'sine' });
        } else if (this.countdownVal === 0) {
          if (this.el.countdownText) this.el.countdownText.textContent = 'GO!';
          if (this.el.countdownSub) this.el.countdownSub.textContent = 'FLOOR IT!';
          this.game.audio?._tone?.({ freq: 880, dur: 0.35, gain: 0.15, type: 'sawtooth' });
          this.raceState = 'racing';
          this._goTimer = 0.75;
          if (this.el.raceActiveHud) this.el.raceActiveHud.classList.remove('hidden');
          if (this.el.raceRecordTarget) this.el.raceRecordTarget.innerHTML = `${Math.round(this.topRecord.speed)} <small>KM/H</small>`;
        }
      }
    }

    // Dismiss "GO!" overlay after display duration
    if (this._goTimer > 0) {
      this._goTimer -= dt;
      if (this._goTimer <= 0) {
        if (this.el.raceCountdown) this.el.raceCountdown.classList.add('hidden');
      }
    }

    // Active Racing Ticker
    if (this.raceState === 'racing') {
      this.raceTime += dt;
      const mins = Math.floor(this.raceTime / 60);
      const secs = (this.raceTime % 60).toFixed(1).padStart(4, '0');
      if (this.el.raceTimeVal) this.el.raceTimeVal.textContent = `${String(mins).padStart(2, '0')}:${secs}`;

      if (v) {
        const kmh = Math.round(v.kmh);
        if (kmh > this.raceTopSpeed) {
          this.raceTopSpeed = kmh;
          if (this.el.raceTopSpeedVal) this.el.raceTopSpeedVal.innerHTML = `${this.raceTopSpeed} <small>KM/H</small>`;
        }

        // Circuit Checkpoint Progression
        if (this.isCircuitRace && this.circuitCheckpoints && this.currentCpIndex < this.circuitCheckpoints.length) {
          const cp = this.circuitCheckpoints[this.currentCpIndex];
          const distToCp = Math.hypot(v.pos.x - cp.x, v.pos.z - cp.z);
          if (distToCp <= cp.r) {
            const split = this.raceTime.toFixed(2);
            this.sectorTimes.push(split);
            if (cp.speedTrap) {
              this.trapSpeed = kmh;
              this.game.audio?._tone?.({ freq: 1100, dur: 0.22, gain: 0.18, type: 'sawtooth' });
              this.toast(`⚡ SPEED TRAP: ${this.trapSpeed} KM/H! · SECTOR 1: ${split}s`);
            } else if (cp.finish) {
              this.endRace('lap_finished');
            } else {
              this.game.audio?._tone?.({ freq: 659, dur: 0.18, gain: 0.14, type: 'triangle' });
              this.toast(`🏁 ${cp.name} SPLIT: ${split}s`);
            }
            this.currentCpIndex++;
          }
        }
      }
    }

    if (this._newRecordTimer > 0) {
      this._newRecordTimer -= dt;
      if (this._newRecordTimer <= 0 && this.el.recordAlert) {
        this.el.recordAlert.classList.add('hidden');
      }
    }

    // District banner.
    let zone = null;
    let best = Infinity;
    for (const z of ZONES) {
      const d = Math.hypot(p.pos.x - z.p[0], p.pos.z - z.p[1]) / z.r;
      if (d < 1 && d < best) {
        best = d;
        zone = z;
      }
    }
    if (zone && zone.name !== this.zoneName) {
      this.zoneName = zone.name;
      this.el.zoneMl.textContent = zone.ml;
      this.el.zoneEn.textContent = zone.name;
      this.zoneTimer = 5.5;
      this.el.zone.classList.add('show');
    }
    const road = g.currentRoadName?.() || '';
    if (road !== this._road) {
      this._road = road;
      this.el.zoneRoad.textContent = road;
      if (road && this.zoneTimer < 2.5) {
        this.zoneTimer = 3.5;
        this.el.zone.classList.add('show');
      }
    }
    if (this.zoneTimer > 0) {
      this.zoneTimer -= dt;
      if (this.zoneTimer <= 0) this.el.zone.classList.remove('show');
    }
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.el.toast.classList.add('hidden');
    }

    this._drawMinimap(p.pos.x, p.pos.z, g.cameraController.yaw + (v ? g.cameraController.lookYaw : 0), p.heading);
    if (this.mapOpen) this._drawBigMap();

    this.frames++;
    this.fpsTime += dt;
    if (this.fpsTime >= 0.5) {
      const fps = Math.round(this.frames / this.fpsTime);
      const info = g.renderer.info.render;
      this.el.fps.textContent = `${fps} fps · ${info.calls} calls · ${(info.triangles / 1000).toFixed(0)}k tris · ${g.pipeline.scale.toFixed(2)}x`;
      this.frames = 0;
      this.fpsTime = 0;
    }
  }
}

export { WORLD };
