// Manages remote players, handles sync loops and local vehicle state broadcasting

import { RemotePlayer } from './RemotePlayer.js';

export class RemoteEntityManager {
  constructor(game, network) {
    this.game = game;
    this.network = network;
    this.players = new Map();

    this._setupNetworkListeners();
  }

  _setupNetworkListeners() {
    this.network.on('room_joined', (data) => {
      this.clearAll();
      for (const p of data.players) {
        if (p.id !== this.network.playerId) {
          this.addPlayer(p);
        }
      }
    });

    this.network.on('room_rejoined', (data) => {
      // Keep existing players whose IDs match or update them
      const newIds = new Set((data.players || []).map((p) => p.id));
      for (const [id, player] of this.players.entries()) {
        if (!newIds.has(id)) {
          player.dispose();
          this.players.delete(id);
        }
      }
      for (const p of data.players || []) {
        if (p.id !== this.network.playerId) {
          if (this.players.has(p.id)) {
            this.players.get(p.id).receiveUpdate(p);
          } else {
            this.addPlayer(p);
          }
        }
      }
    });

    this.network.on('player_joined', (player) => {
      if (player.id !== this.network.playerId) {
        this.addPlayer(player);
        this.game.hud?.toast(`🚗 ${player.name} joined the room!`);
      }
    });

    this.network.on('player_reconnected', (player) => {
      if (player.id !== this.network.playerId) {
        // If an old instance exists with different socket ID or name, re-bind it
        let existingPlayer = this.players.get(player.id);
        if (!existingPlayer) {
          for (const [sid, p] of this.players.entries()) {
            if (p.name.toLowerCase() === player.name.toLowerCase()) {
              existingPlayer = p;
              this.players.delete(sid);
              this.players.set(player.id, existingPlayer);
              break;
            }
          }
        }
        if (existingPlayer) {
          existingPlayer.receiveUpdate(player);
        } else {
          this.addPlayer(player);
        }
        this.game.hud?.toast(`🚗 ${player.name} reconnected!`);
      }
    });

    this.network.on('player_updated', (data) => {
      const p = this.players.get(data.id);
      if (p) {
        p.receiveUpdate(data);
      } else if (data.id !== this.network.playerId) {
        this.addPlayer(data);
      }
    });

    this.network.on('player_left', (data) => {
      this.removePlayer(data.id);
      this.game.hud?.toast(`👋 ${data.name || 'A driver'} left the room.`);
    });

    this.network.on('player_horn', (data) => {
      const p = this.players.get(data.id);
      if (p) p.playHorn();
    });

    this.network.on('room_left', () => {
      this.clearAll();
    });
  }

  addPlayer(data) {
    if (!data || !data.id || this.players.has(data.id)) return;
    try {
      const player = new RemotePlayer(this.game, data);
      this.players.set(data.id, player);
    } catch (err) {
      console.error('[Multiplayer] Failed to add remote player:', err);
    }
  }

  removePlayer(id) {
    const player = this.players.get(id);
    if (player) {
      try {
        player.dispose();
      } catch (err) {
        console.warn('[Multiplayer] Error disposing player:', err);
      }
      this.players.delete(id);
    }
  }

  clearAll() {
    for (const player of this.players.values()) {
      try {
        player.dispose();
      } catch (err) {
        console.warn('[Multiplayer] Error disposing player:', err);
      }
    }
    this.players.clear();
  }

  update(dt) {
    // 1. Update all remote players with error isolation
    for (const player of this.players.values()) {
      try {
        player.update(dt);
      } catch (err) {
        console.error('[Multiplayer] Remote player update error:', err);
      }
    }

    // 2. Broadcast local player state to the room
    try {
      this._broadcastLocalState();
    } catch (err) {
      console.error('[Multiplayer] Broadcast local state error:', err);
    }
  }

  _broadcastLocalState() {
    if (!this.network.connected || !this.network.currentRoom) return;

    const player = this.game.player;
    if (!player) return;

    const v = player.vehicle;
    let state;

    if (v) {
      if (!Number.isFinite(v.pos?.x) || !Number.isFinite(v.pos?.z)) return;

      state = {
        name: this.network.playerName,
        driving: true,
        vehicleType: v.type,
        color: v.colour,
        x: Math.round(v.pos.x * 100) / 100,
        y: Math.round(v.pos.y * 100) / 100,
        z: Math.round(v.pos.z * 100) / 100,
        heading: Math.round(v.heading * 1000) / 1000,
        pitch: Math.round(((v.pitch || 0) + (v.bodyPitch || 0)) * 1000) / 1000,
        roll: Math.round(((v.roll || 0) + (v.bodyRoll || 0)) * 1000) / 1000,
        steer: Math.round((v.steer || 0) * 100) / 100,
        speed: Math.round((v.vf || 0) * 10) / 10,
        brakeLight: (v.brakeLight || 0) > 0.2 ? 1 : 0,
        illumination: !!v.illumination,
        deform: v.deform,
      };
    } else {
      if (!Number.isFinite(player.pos?.x) || !Number.isFinite(player.pos?.z)) return;

      state = {
        name: this.network.playerName,
        driving: false,
        x: Math.round(player.pos.x * 100) / 100,
        y: Math.round(player.pos.y * 100) / 100,
        z: Math.round(player.pos.z * 100) / 100,
        heading: Math.round((player.heading || 0) * 1000) / 1000,
        pitch: 0,
        roll: 0,
        steer: 0,
        speed: Math.round((player.speed || 0) * 10) / 10,
        brakeLight: 0,
        illumination: false,
      };
    }

    this.network.sendPlayerState(state);
  }

  /** Provides remote player obstacles for local collision avoidance/bumping */
  getObstaclesNear(x, z, radius) {
    const list = [];
    for (const p of this.players.values()) {
      const d = Math.hypot(p.pos.x - x, p.pos.z - z);
      if (d < radius + p.halfLength + 2) {
        list.push(p);
      }
    }
    return list;
  }

  /** For HUD minimap display */
  getMinimapBlips() {
    const blips = [];
    for (const p of this.players.values()) {
      blips.push({
        id: p.id,
        name: p.name,
        x: p.pos.x,
        z: p.pos.z,
        heading: p.heading,
        driving: p.driving,
        isTracked: !!p.isTracked,
      });
    }
    return blips;
  }
}
