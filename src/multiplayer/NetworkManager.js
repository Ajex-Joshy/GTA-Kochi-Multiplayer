// Network Manager for Kochi Multiplayer using Socket.IO

import { io } from 'socket.io-client';

export class NetworkManager {
  constructor(game) {
    this.game = game;
    this.socket = null;
    this.connected = false;
    this.currentRoom = null;
    this.activeRoomSession = null; // Persists room credentials for seamless auto-rejoin
    this.isRejoining = false;
    this.playerId = null;
    this.playerName = localStorage.getItem('kochi_mp_name') || 'Driver_' + Math.floor(100 + Math.random() * 900);
    this.hostId = null;
    this.isHost = false;
    this.ping = 0;
    this.roomList = [];
    this.listeners = new Map();

    this.serverUrl = null;
    this._lastSendTime = 0;
    this._sendInterval = 1000 / 15; // 15 Hz smooth state sync rate (prevents socket buffer congestion)
    this._pingTimer = null;
    this._keepAliveTimer = null;

    let token = sessionStorage.getItem('kochi_mp_token');
    if (!token) {
      token = 'usr_' + Math.random().toString(36).slice(2, 10) + '_' + Date.now();
      sessionStorage.setItem('kochi_mp_token', token);
    }
    this.sessionToken = token;
    this._rejoinAttempts = 0;

    this._startKeepAlive();
  }

  on(event, fn) {
    if (!this.listeners.has(event)) this.listeners.set(event, []);
    this.listeners.get(event).push(fn);
  }

  emitLocal(event, data) {
    const list = this.listeners.get(event);
    if (list) {
      for (const fn of list) {
        try {
          fn(data);
        } catch (err) {
          console.error(`[Multiplayer] Error in listener for ${event}:`, err);
        }
      }
    }
  }

  _startKeepAlive() {
    if (this._keepAliveTimer) clearInterval(this._keepAliveTimer);
    this._keepAliveTimer = setInterval(() => {
      if (this.serverUrl && this.serverUrl.startsWith('http')) {
        // Send lightweight HTTP GET to keep Render awake and warm
        fetch(this.serverUrl, { method: 'GET', mode: 'no-cors', cache: 'no-store' }).catch(() => {});
      }
    }, 25000);
  }

  setServerUrl(url) {
    const clean = (url || '').trim();
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.connected = false;
    this.currentRoom = null;
    this.activeRoomSession = null;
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
    const host = window.location.hostname;
    const isLocalhost =
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host.startsWith('192.168.') ||
      host.startsWith('10.') ||
      host.endsWith('.local') ||
      window.location.port === '5173';

    let url = serverUrl || storedUrl || envUrl;
    if (!url) {
      url = isLocalhost ? window.location.origin : 'https://gta-kochi-multiplayer.onrender.com';
    }

    this.serverUrl = url;
    console.log(`[Multiplayer] Connecting to server at: ${url}`);

    this.socket = io(url, {
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      transports: ['websocket', 'polling'],
      timeout: 25000,
    });

    this.socket.on('connect', () => {
      this.connected = true;
      this.playerId = this.socket.id;
      console.log(`[Multiplayer] Connected! Socket ID: ${this.socket.id}`);
      this.emitLocal('connected', { id: this.socket.id, url: this.serverUrl });
      this._startPing();

      // Seamlessly rejoin room if we were previously in one
      if (this.activeRoomSession) {
        this._autoRejoinActiveRoom();
      }
    });

    this.socket.on('connect_error', (err) => {
      this.connected = false;
      console.warn('[Multiplayer] Connection error:', err.message);
      this.emitLocal('connect_error', { error: err.message, url: this.serverUrl });
    });

    this.socket.on('disconnect', (reason) => {
      this.connected = false;
      console.log(`[Multiplayer] Disconnected from server: ${reason}`);
      this.emitLocal('disconnected', { reason, willRejoin: !!this.activeRoomSession });
    });

    this.socket.on('rooms_list', (rooms) => {
      this.roomList = rooms;
      this.emitLocal('rooms_list', rooms);
    });

    this.socket.on('player_joined', (player) => {
      this.emitLocal('player_joined', player);
    });

    this.socket.on('player_reconnected', (player) => {
      this.emitLocal('player_reconnected', player);
    });

    this.socket.on('player_status_change', (data) => {
      this.emitLocal('player_status_change', data);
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

    this.socket.on('host_changed', (data) => {
      this.hostId = data.hostId;
      this.isHost = (this.playerId === data.hostId);
      this.emitLocal('host_changed', data);
    });
  }

  ensureConnected(timeoutMs = 15000) {
    if (this.socket && this.connected) {
      return Promise.resolve(true);
    }

    if (!this.socket) {
      this.connect();
    }

    return new Promise((resolve) => {
      let resolved = false;

      const onConnect = () => {
        if (resolved) return;
        resolved = true;
        clearTimeout(timer);
        this.socket?.off('connect', onConnect);
        resolve(true);
      };

      const timer = setTimeout(() => {
        if (resolved) return;
        resolved = true;
        this.socket?.off('connect', onConnect);
        resolve(this.connected);
      }, timeoutMs);

      this.socket?.once('connect', onConnect);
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

  _autoRejoinActiveRoom() {
    if (!this.activeRoomSession || !this.connected || this.isRejoining) return;
    const session = this.activeRoomSession;
    this.isRejoining = true;
    this._rejoinAttempts = (this._rejoinAttempts || 0) + 1;
    console.log(`[Multiplayer] Attempting auto-rejoin to room "${session.roomName}" (attempt ${this._rejoinAttempts})...`);
    this.emitLocal('room_rejoining', session);

    this.joinRoom({
      roomName: session.roomName,
      password: session.password,
      playerName: session.playerName,
      isAutoRejoin: true,
    })
      .then((res) => {
        this.isRejoining = false;
        if (res.success) {
          this._rejoinAttempts = 0;
          console.log(`[Multiplayer] Auto-rejoined room "${session.roomName}" successfully.`);
          this.emitLocal('room_rejoined', res);
        } else {
          console.warn(`[Multiplayer] Auto-rejoin attempt ${this._rejoinAttempts} failed: ${res.error}`);
          // If room expired/reset on server restart and player was the host, auto-recreate the room
          if (res.error?.includes('does not exist') && this.isHost) {
            console.log(`[Multiplayer] Room no longer exists on server. Re-creating room as host...`);
            this.createRoom({
              roomName: session.roomName,
              password: session.password,
              playerName: session.playerName,
              vehicleType: session.vehicleType,
            }).then((createRes) => {
              if (createRes.success) {
                this._rejoinAttempts = 0;
                this.emitLocal('room_rejoined', createRes);
              }
            });
            return;
          }

          // Retry up to 3 times before abandoning session
          if (this._rejoinAttempts < 3 && this.activeRoomSession) {
            setTimeout(() => {
              if (this.activeRoomSession && !this.currentRoom) {
                this._autoRejoinActiveRoom();
              }
            }, 2000 * this._rejoinAttempts);
          } else {
            this._rejoinAttempts = 0;
            this.activeRoomSession = null;
            this.currentRoom = null;
            this.emitLocal('room_left');
          }
        }
      })
      .catch((err) => {
        this.isRejoining = false;
        console.warn('[Multiplayer] Auto-rejoin error:', err);
      });
  }

  async createRoom({ roomName, password, playerName, vehicleType }) {
    if (!this.socket || !this.connected) {
      const ok = await this.ensureConnected(12000);
      if (!ok) {
        return {
          success: false,
          error: 'Multiplayer server is waking up (takes ~15-25s on free hosting). Please click again in a few seconds.',
        };
      }
    }

    return new Promise((resolve) => {
      this.playerName = (playerName || this.playerName).trim();
      localStorage.setItem('kochi_mp_name', this.playerName);

      let timedOut = false;
      const timer = setTimeout(() => {
        timedOut = true;
        resolve({ success: false, error: 'Server request timed out. Please try again.' });
      }, 9000);

      this.socket.emit(
        'create_room',
        {
          roomName,
          password,
          playerName: this.playerName,
          vehicleType,
          sessionToken: this.sessionToken,
        },
        (res) => {
          if (timedOut) return;
          clearTimeout(timer);
          if (res?.success) {
            this.currentRoom = res.roomName;
            this.hostId = res.hostId || this.playerId;
            this.isHost = true;
            this.activeRoomSession = {
              roomName: res.roomName,
              password,
              playerName: this.playerName,
              vehicleType,
            };
            this.emitLocal('room_joined', res);
          }
          resolve(res || { success: false, error: 'Empty server response' });
        },
      );
    });
  }

  async joinRoom({ roomName, password, playerName, isAutoRejoin = false }) {
    if (!this.socket || !this.connected) {
      const ok = await this.ensureConnected(12000);
      if (!ok) {
        return {
          success: false,
          error: 'Multiplayer server is waking up (takes ~15-25s on free hosting). Please click again in a few seconds.',
        };
      }
    }

    return new Promise((resolve) => {
      this.playerName = (playerName || this.playerName).trim();
      localStorage.setItem('kochi_mp_name', this.playerName);

      let timedOut = false;
      const timer = setTimeout(() => {
        timedOut = true;
        resolve({ success: false, error: 'Server request timed out. Please try again.' });
      }, 9000);

      this.socket.emit(
        'join_room',
        {
          roomName,
          password,
          playerName: this.playerName,
          sessionToken: this.sessionToken,
        },
        (res) => {
          if (timedOut) return;
          clearTimeout(timer);
          if (res?.success) {
            this.currentRoom = res.roomName;
            this.hostId = res.hostId || null;
            this.isHost = (this.playerId === res.hostId);
            this.activeRoomSession = {
              roomName: res.roomName,
              password,
              playerName: this.playerName,
              vehicleType: res.startingVehicle,
            };
            if (!isAutoRejoin) {
              this.emitLocal('room_joined', res);
            }
          }
          resolve(res || { success: false, error: 'Empty server response' });
        },
      );
    });
  }

  leaveRoom() {
    this.activeRoomSession = null;
    this.currentRoom = null;
    if (this.socket && this.connected) {
      this.socket.emit('leave_room');
    }
    this.emitLocal('room_left');
  }

  sendChat(message) {
    if (!this.socket || !this.currentRoom || !this.connected) return;
    this.socket.emit('chat_message', message);
  }

  sendHorn(honk) {
    if (!this.socket || !this.currentRoom || !this.connected) return;
    if (this.socket.volatile) {
      this.socket.volatile.emit('player_horn', honk);
    } else {
      this.socket.emit('player_horn', honk);
    }
  }

  // Throttle state updates to ~25 times per second and use volatile emit to prevent network buffer bloat
  sendPlayerState(state) {
    if (!this.socket || !this.currentRoom || !this.connected) return;
    const now = performance.now();
    if (now - this._lastSendTime < this._sendInterval) return;
    this._lastSendTime = now;

    if (this.socket.volatile) {
      this.socket.volatile.emit('player_update', state);
    } else {
      this.socket.emit('player_update', state);
    }
  }
}

