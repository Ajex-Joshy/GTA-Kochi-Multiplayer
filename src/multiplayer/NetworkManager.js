// Network Manager for Kochi Multiplayer using Socket.IO

import { io } from 'socket.io-client';

export class NetworkManager {
  constructor(game) {
    this.game = game;
    this.socket = null;
    this.connected = false;
    this.currentRoom = null;
    this.playerId = null;
    this.playerName = localStorage.getItem('kochi_mp_name') || 'Driver_' + Math.floor(100 + Math.random() * 900);
    this.ping = 0;
    this.roomList = [];
    this.listeners = new Map();

    this.serverUrl = null;
    this._lastSendTime = 0;
    this._sendInterval = 1000 / 25; // 25 Hz state sync rate
    this._pingTimer = null;
  }

  on(event, fn) {
    if (!this.listeners.has(event)) this.listeners.set(event, []);
    this.listeners.get(event).push(fn);
  }

  emitLocal(event, data) {
    const list = this.listeners.get(event);
    if (list) {
      for (const fn of list) fn(data);
    }
  }

  setServerUrl(url) {
    const clean = (url || '').trim();
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.connected = false;
    this.currentRoom = null;
    if (clean) {
      localStorage.setItem('kochi_mp_server', clean);
    } else {
      localStorage.removeItem('kochi_mp_server');
    }
    this.connect(clean);
  }

  connect(serverUrl) {
    if (this.socket) return;

    const envUrl = import.meta.env?.VITE_MULTIPLAYER_URL;
    const storedUrl = localStorage.getItem('kochi_mp_server');
    const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

    let url = serverUrl || storedUrl || envUrl;
    if (!url) {
      url = isLocalhost ? window.location.origin : 'https://gta-kochi-multiplayer.onrender.com';
    }

    this.serverUrl = url;
    console.log(`[Multiplayer] Connecting to server at: ${url}`);

    this.socket = io(url, {
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      transports: ['websocket', 'polling'],
      timeout: 10000,
    });

    this.socket.on('connect', () => {
      this.connected = true;
      this.playerId = this.socket.id;
      console.log(`[Multiplayer] Connected! Socket ID: ${this.socket.id}`);
      this.emitLocal('connected', { id: this.socket.id, url: this.serverUrl });
      this._startPing();
    });

    this.socket.on('connect_error', (err) => {
      this.connected = false;
      console.warn('[Multiplayer] Connection error:', err.message);
      this.emitLocal('connect_error', { error: err.message, url: this.serverUrl });
    });

    this.socket.on('disconnect', () => {
      this.connected = false;
      this.currentRoom = null;
      console.log('[Multiplayer] Disconnected from server');
      this.emitLocal('disconnected');
    });

    this.socket.on('rooms_list', (rooms) => {
      this.roomList = rooms;
      this.emitLocal('rooms_list', rooms);
    });

    this.socket.on('player_joined', (player) => {
      this.emitLocal('player_joined', player);
    });

    this.socket.on('player_updated', (data) => {
      this.emitLocal('player_updated', data);
    });

    this.socket.on('player_left', (data) => {
      this.emitLocal('player_left', data);
    });

    this.socket.on('chat_received', (data) => {
      this.emitLocal('chat_received', data);
    });

    this.socket.on('player_horn_event', (data) => {
      this.emitLocal('player_horn', data);
    });
  }

  _startPing() {
    if (this._pingTimer) clearInterval(this._pingTimer);
    this._pingTimer = setInterval(() => {
      if (!this.socket || !this.connected) return;
      const start = Date.now();
      this.socket.emit('ping_check', start, () => {
        this.ping = Math.round((Date.now() - start) / 2);
        this.emitLocal('ping', this.ping);
      });
    }, 3000);
  }

  refreshRooms() {
    if (this.socket && this.connected) {
      this.socket.emit('list_rooms');
    }
  }

  createRoom({ roomName, password, playerName, vehicleType }) {
    return new Promise((resolve) => {
      if (!this.socket || !this.connected) {
        return resolve({ success: false, error: 'Not connected to multiplayer server.' });
      }

      this.playerName = playerName || this.playerName;
      localStorage.setItem('kochi_mp_name', this.playerName);

      this.socket.emit(
        'create_room',
        {
          roomName,
          password,
          playerName: this.playerName,
          vehicleType,
        },
        (res) => {
          if (res.success) {
            this.currentRoom = res.roomName;
            this.emitLocal('room_joined', res);
          }
          resolve(res);
        },
      );
    });
  }

  joinRoom({ roomName, password, playerName }) {
    return new Promise((resolve) => {
      if (!this.socket || !this.connected) {
        return resolve({ success: false, error: 'Not connected to multiplayer server.' });
      }

      this.playerName = playerName || this.playerName;
      localStorage.setItem('kochi_mp_name', this.playerName);

      this.socket.emit(
        'join_room',
        {
          roomName,
          password,
          playerName: this.playerName,
        },
        (res) => {
          if (res.success) {
            this.currentRoom = res.roomName;
            this.emitLocal('room_joined', res);
          }
          resolve(res);
        },
      );
    });
  }

  leaveRoom() {
    if (!this.socket || !this.currentRoom) return;
    this.socket.emit('leave_room');
    this.currentRoom = null;
    this.emitLocal('room_left');
  }

  sendChat(message) {
    if (!this.socket || !this.currentRoom) return;
    this.socket.emit('chat_message', message);
  }

  sendHorn(honk) {
    if (!this.socket || !this.currentRoom) return;
    this.socket.emit('player_horn', honk);
  }

  // Throttle state updates to ~25 times per second
  sendPlayerState(state) {
    if (!this.socket || !this.currentRoom) return;
    const now = performance.now();
    if (now - this._lastSendTime < this._sendInterval) return;
    this._lastSendTime = now;

    this.socket.emit('player_update', state);
  }
}
