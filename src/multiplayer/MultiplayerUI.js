// Multiplayer UI: Lobby, Room Browser, Create Room modal, In-Game HUD & Chat

export class MultiplayerUI {
  constructor(game, network) {
    this.game = game;
    this.network = network;

    this._createDOM();
    this._setupEvents();
    this._setupNetworkListeners();
  }

  _createDOM() {
    // 1. Main Multiplayer Modal (Lobby)
    const modal = document.createElement('div');
    modal.id = 'mp-modal';
    modal.className = 'mp-modal-overlay hidden';
    modal.innerHTML = `
      <div class="mp-modal-card">
        <div class="mp-modal-header">
          <div class="mp-badge">🌐 MULTIPLAYER NETWORK</div>
          <h2 class="mp-title">KOCHI DRIVE ROOMS</h2>
          <p class="mp-sub">Create or join a room with friends and cruise Kochi together in real-time!</p>
          <button id="mp-btn-close-modal" class="mp-close-btn" title="Close">✕</button>
        </div>

        <div class="mp-tabs">
          <button id="mp-tab-browse" class="mp-tab active">BROWSE ROOMS</button>
          <button id="mp-tab-create" class="mp-tab">CREATE ROOM</button>
        </div>

        <!-- BROWSE ROOMS TAB -->
        <div id="mp-pane-browse" class="mp-pane">
          <div class="mp-pane-toolbar">
            <span id="mp-rooms-count" class="mp-count-label">0 rooms active</span>
            <button id="mp-btn-refresh-rooms" class="mp-btn-secondary">🔄 Refresh</button>
          </div>
          <div id="mp-rooms-list" class="mp-rooms-container">
            <div class="mp-empty-state">No rooms created yet. Be the first to create one!</div>
          </div>
        </div>

        <!-- CREATE ROOM TAB -->
        <div id="mp-pane-create" class="mp-pane hidden">
          <form id="mp-create-form" class="mp-form">
            <div class="mp-form-group">
              <label>YOUR DRIVER NAME</label>
              <input type="text" id="mp-input-driver-name" maxlength="16" placeholder="e.g. Kozhikode Drift King" required />
            </div>

            <div class="mp-form-group">
              <label>ROOM NAME</label>
              <input type="text" id="mp-input-room-name" maxlength="24" placeholder="e.g. Kochi Night Cruisers" required />
            </div>

            <div class="mp-form-group">
              <label>PASSWORD <small>(Optional — leave empty for public)</small></label>
              <input type="password" id="mp-input-password" maxlength="20" placeholder="Room password" />
            </div>

            <div class="mp-form-group">
              <label>STARTING VEHICLE <small>(All drivers joining this room will start with this vehicle)</small></label>
              <select id="mp-select-vehicle">
                <option value="porsche">Porsche 911 GT3 (Speed & Handling)</option>
                <option value="bugatti">Bugatti Chiron (Hypercar 420+ km/h)</option>
                <option value="komban">Komban Tourist Bus (DJ Sound & Lights)</option>
                <option value="defender">Land Rover Defender (SUV)</option>
                <option value="auto">Bajaj RE Auto Rickshaw</option>
                <option value="sedan">Ambassador Classic</option>
                <option value="hatchback">Maruti Omni Van</option>
                <option value="motorcycle">Royal Enfield Superbike</option>
                <option value="scooter">Chetak Scooter</option>
              </select>
            </div>

            <div id="mp-create-error" class="mp-error hidden"></div>

            <div class="mp-form-actions">
              <button type="submit" id="mp-btn-submit-create" class="mp-btn-primary">🚀 CREATE & ENTER ROOM</button>
            </div>
          </form>
        </div>

        <!-- JOIN PASSWORD PROMPT DIALOG -->
        <div id="mp-join-dialog" class="mp-dialog hidden">
          <div class="mp-dialog-content">
            <h3 id="mp-join-dialog-title">Enter Room Password</h3>
            <p id="mp-join-dialog-sub">This room requires a password to enter.</p>
            <input type="password" id="mp-join-dialog-input" placeholder="Password" />
            <div id="mp-join-dialog-error" class="mp-error hidden"></div>
            <div class="mp-dialog-actions">
              <button id="mp-btn-dialog-cancel" class="mp-btn-secondary">Cancel</button>
              <button id="mp-btn-dialog-confirm" class="mp-btn-primary">Join Room</button>
            </div>
          </div>
        </div>

        <!-- SERVER STATUS & CONFIG BAR -->
        <div class="mp-server-bar">
          <div class="mp-server-status">
            <span id="mp-server-dot" class="mp-server-dot red"></span>
            <span id="mp-server-status-text">Connecting to server...</span>
          </div>
          <button id="mp-btn-toggle-server-cfg" class="mp-btn-server-cfg" type="button">⚙️ Server URL</button>
        </div>
        <div id="mp-server-cfg-drawer" class="mp-server-cfg-drawer hidden">
          <label>BACKEND WEBSOCKET SERVER URL</label>
          <div class="mp-server-input-group">
            <input type="url" id="mp-input-server-url" placeholder="e.g. https://your-server.onrender.com" />
            <button id="mp-btn-save-server" class="mp-btn-primary" type="button">Connect</button>
          </div>
          <small class="mp-server-hint">Vercel is static-only. The Node/Socket.IO backend must run on a service like Render or Railway.</small>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    // 2. Active Multiplayer HUD Badge (Top-left)
    const statusHud = document.createElement('div');
    statusHud.id = 'mp-status-hud';
    statusHud.className = 'mp-status-pill hidden';
    statusHud.innerHTML = `
      <div class="mp-status-indicator"></div>
      <div class="mp-status-info">
        <div class="mp-status-room" id="mp-hud-room-name">ROOM: -</div>
        <div class="mp-status-meta">
          <span id="mp-hud-count">1 Driver</span> · <span id="mp-hud-ping">-- ms</span>
        </div>
      </div>
      <button id="mp-btn-hud-chat" class="mp-status-btn" title="Open Chat (T)">💬 Chat [T]</button>
      <button id="mp-btn-hud-leave" class="mp-status-btn mp-btn-danger" title="Leave Room">✕ Leave</button>
    `;
    document.getElementById('hud')?.appendChild(statusHud);

    // 3. In-Game Chat Box
    const chatHud = document.createElement('div');
    chatHud.id = 'mp-chat-hud';
    chatHud.className = 'mp-chat-container hidden';
    chatHud.innerHTML = `
      <div id="mp-chat-messages" class="mp-chat-messages"></div>
      <form id="mp-chat-form" class="mp-chat-input-bar">
        <input type="text" id="mp-chat-input" placeholder="Type message... (Press Enter to send, Esc to cancel)" maxlength="120" autocomplete="off" />
        <button type="submit" class="mp-chat-send">Send</button>
      </form>
    `;
    document.getElementById('hud')?.appendChild(chatHud);

    // 4. Multiplayer Button in Main Controls HUD
    const controls = document.getElementById('controls');
    if (controls) {
      const mpBtn = document.createElement('button');
      mpBtn.id = 'btn-open-multiplayer';
      mpBtn.className = 'mp-launcher-btn';
      mpBtn.innerHTML = `🌐 Multiplayer Rooms [P]`;
      controls.prepend(mpBtn);
    }
  }

  _setupEvents() {
    const modal = document.getElementById('mp-modal');
    const tabBrowse = document.getElementById('mp-tab-browse');
    const tabCreate = document.getElementById('mp-tab-create');
    const paneBrowse = document.getElementById('mp-pane-browse');
    const paneCreate = document.getElementById('mp-pane-create');
    const btnClose = document.getElementById('mp-btn-close-modal');
    const btnRefresh = document.getElementById('mp-btn-refresh-rooms');
    const createForm = document.getElementById('mp-create-form');
    const driverInput = document.getElementById('mp-input-driver-name');

    if (driverInput) {
      driverInput.value = this.network.playerName;
    }

    tabBrowse.addEventListener('click', () => {
      tabBrowse.classList.add('active');
      tabCreate.classList.remove('active');
      paneBrowse.classList.remove('hidden');
      paneCreate.classList.add('hidden');
      this.network.refreshRooms();
    });

    tabCreate.addEventListener('click', () => {
      tabCreate.classList.add('active');
      tabBrowse.classList.remove('active');
      paneCreate.classList.remove('hidden');
      paneBrowse.classList.add('hidden');
    });

    btnClose.addEventListener('click', () => {
      this.closeModal();
    });

    btnRefresh.addEventListener('click', () => {
      this.network.refreshRooms();
    });

    document.getElementById('btn-open-multiplayer')?.addEventListener('click', () => {
      this.openModal();
    });

    // Create Room Submission
    createForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errorEl = document.getElementById('mp-create-error');
      errorEl.classList.add('hidden');

      const roomName = document.getElementById('mp-input-room-name').value;
      const password = document.getElementById('mp-input-password').value;
      const driverName = document.getElementById('mp-input-driver-name').value;
      const vehicleType = document.getElementById('mp-select-vehicle').value;

      const submitBtn = document.getElementById('mp-btn-submit-create');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Creating Room...';

      try {
        const res = await this.network.createRoom({
          roomName,
          password,
          playerName: driverName,
          vehicleType,
        });

        if (res.success) {
          this.closeModal();
          this._applyPlayerCar(res.startingVehicle || vehicleType);
        } else {
          errorEl.textContent = res.error || 'Failed to create room';
          errorEl.classList.remove('hidden');
        }
      } catch (err) {
        errorEl.textContent = 'Error: ' + (err.message || 'Failed to create room');
        errorEl.classList.remove('hidden');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = '🚀 CREATE & ENTER ROOM';
      }
    });

    // Chat events
    const chatForm = document.getElementById('mp-chat-form');
    const chatInput = document.getElementById('mp-chat-input');
    chatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = chatInput.value.trim();
      if (text) {
        this.network.sendChat(text);
        chatInput.value = '';
      }
      chatInput.blur();
      this.game.canvas.focus();
    });

    // HUD Leave Room
    document.getElementById('mp-btn-hud-leave')?.addEventListener('click', () => {
      this.network.leaveRoom();
    });

    // HUD Chat button
    document.getElementById('mp-btn-hud-chat')?.addEventListener('click', () => {
      this.focusChat();
    });

    // Server Config Drawer events
    const btnToggleServer = document.getElementById('mp-btn-toggle-server-cfg');
    const drawer = document.getElementById('mp-server-cfg-drawer');
    const inputServer = document.getElementById('mp-input-server-url');
    const btnSaveServer = document.getElementById('mp-btn-save-server');

    if (inputServer) {
      inputServer.value = this.network.serverUrl || localStorage.getItem('kochi_mp_server') || '';
    }

    btnToggleServer?.addEventListener('click', () => {
      drawer?.classList.toggle('hidden');
    });

    btnSaveServer?.addEventListener('click', () => {
      const url = inputServer?.value?.trim();
      this.network.setServerUrl(url);
      drawer?.classList.add('hidden');
      this.game.hud?.toast(`Connecting to ${url || 'default'}...`);
    });

    // Global Key shortcuts
    window.addEventListener('keydown', (e) => {
      // Toggle chat with 'T' or 'Enter'
      if ((e.code === 'KeyT' || e.code === 'Enter') && this.network.currentRoom) {
        if (document.activeElement !== chatInput && !modal.classList.contains('hidden')) return;
        if (document.activeElement !== chatInput) {
          e.preventDefault();
          this.focusChat();
        }
      } else if (e.code === 'Escape') {
        if (document.activeElement === chatInput) {
          chatInput.blur();
          this.game.canvas.focus();
        } else if (!modal.classList.contains('hidden')) {
          this.closeModal();
        }
      } else if (e.code === 'KeyP' && !['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) {
        // Toggle multiplayer modal with 'P'
        this.toggleModal();
      }
    });
  }

  _setupNetworkListeners() {
    const updateServerStatus = (connected, statusState, detail) => {
      const dot = document.getElementById('mp-server-dot');
      const text = document.getElementById('mp-server-status-text');
      if (dot && text) {
        if (connected) {
          dot.className = 'mp-server-dot green';
          text.textContent = `Online (${this.network.serverUrl || 'local'})`;
        } else if (statusState === 'reconnecting') {
          dot.className = 'mp-server-dot yellow';
          text.textContent = detail || 'Reconnecting...';
        } else {
          dot.className = 'mp-server-dot red';
          text.textContent = detail ? `Offline: ${detail}` : 'Not connected to server';
        }
      }
    };

    if (this.network.connected) {
      updateServerStatus(true);
    } else {
      updateServerStatus(false, 'offline', 'Connecting...');
    }

    this.network.on('connected', (data) => {
      updateServerStatus(true, 'online', data?.url);
      document.getElementById('mp-create-error')?.classList.add('hidden');
    });

    this.network.on('connect_error', () => {
      if (this.network.activeRoomSession) {
        updateServerStatus(false, 'reconnecting', 'Reconnecting to server...');
      } else {
        updateServerStatus(false, 'offline', 'Cannot reach server');
      }
    });

    this.network.on('disconnected', (data) => {
      if (data?.willRejoin) {
        updateServerStatus(false, 'reconnecting', 'Reconnecting to room...');
        this.game.hud?.toast('⚠️ Connection lost. Reconnecting...');
      } else {
        updateServerStatus(false, 'offline', 'Disconnected');
      }
    });

    this.network.on('room_rejoining', (session) => {
      updateServerStatus(false, 'reconnecting', `Rejoining ${session.roomName}...`);
    });

    this.network.on('room_rejoined', (data) => {
      updateServerStatus(true);
      this.game.hud?.toast('✅ Reconnected to room!');
      this._updatePlayerCount(data.players?.length || 1);
      const roomNameEl = document.getElementById('mp-hud-room-name');
      if (roomNameEl) roomNameEl.textContent = `ROOM: ${data.roomName}`;
      this.addChatMessage({
        senderName: 'SYSTEM',
        message: 'Reconnected to room successfully.',
        isSystem: true,
      });
    });

    this.network.on('rooms_list', (rooms) => {
      this._renderRooms(rooms);
    });

    this.network.on('room_joined', (data) => {
      const statusHud = document.getElementById('mp-status-hud');
      const chatHud = document.getElementById('mp-chat-hud');
      statusHud?.classList.remove('hidden');
      chatHud?.classList.remove('hidden');

      const roomNameEl = document.getElementById('mp-hud-room-name');
      if (roomNameEl) roomNameEl.textContent = `ROOM: ${data.roomName}`;

      this._updatePlayerCount(data.players?.length || 1);
      this.addChatMessage({
        senderName: 'SYSTEM',
        message: `Entered room "${data.roomName}". Press [T] to chat!`,
        isSystem: true,
      });
    });

    this.network.on('room_left', () => {
      document.getElementById('mp-status-hud')?.classList.add('hidden');
      document.getElementById('mp-chat-hud')?.classList.add('hidden');
      this.game.hud?.toast('Left multiplayer room.');
    });

    this.network.on('player_joined', (player) => {
      this._updatePlayerCount();
      this.addChatMessage({
        senderName: 'SYSTEM',
        message: `${player.name} joined the room`,
        isSystem: true,
      });
    });

    this.network.on('player_reconnected', (player) => {
      this._updatePlayerCount();
      this.addChatMessage({
        senderName: 'SYSTEM',
        message: `${player.name} reconnected`,
        isSystem: true,
      });
    });

    this.network.on('player_status_change', (data) => {
      if (data.disconnected) {
        this.addChatMessage({
          senderName: 'SYSTEM',
          message: `${data.name} connection dropped (reconnecting...)`,
          isSystem: true,
        });
      }
    });

    this.network.on('player_left', (data) => {
      this._updatePlayerCount();
      this.addChatMessage({
        senderName: 'SYSTEM',
        message: `${data.name || 'A driver'} left the room`,
        isSystem: true,
      });
    });

    this.network.on('chat_received', (data) => {
      this.addChatMessage(data);
    });

    this.network.on('ping', (ping) => {
      const pingEl = document.getElementById('mp-hud-ping');
      if (pingEl) pingEl.textContent = `${ping} ms`;
    });
  }

  _renderRooms(rooms) {
    const listEl = document.getElementById('mp-rooms-list');
    const countEl = document.getElementById('mp-rooms-count');
    if (!listEl) return;

    if (countEl) countEl.textContent = `${rooms.length} ${rooms.length === 1 ? 'room' : 'rooms'} active`;

    if (!rooms || rooms.length === 0) {
      listEl.innerHTML = `<div class="mp-empty-state">No rooms active right now.<br>Click "CREATE ROOM" to start one!</div>`;
      return;
    }

    listEl.innerHTML = '';
    for (const room of rooms) {
      const item = document.createElement('div');
      item.className = 'mp-room-card';
      item.innerHTML = `
        <div class="mp-room-info">
          <div class="mp-room-title">
            <span class="mp-room-lock">${room.hasPassword ? '🔒' : '🔓'}</span>
            <strong>${room.name}</strong>
          </div>
          <div class="mp-room-meta">
            ${room.playerCount} / ${room.maxPlayers} Drivers · Starting Car: <strong>${this._getVehicleLabel(room.startingVehicle)}</strong> · ${room.hasPassword ? 'Password' : 'Public'}
          </div>
        </div>
        <button class="mp-btn-join mp-btn-primary" data-room="${room.name}" data-locked="${room.hasPassword}">
          JOIN ROOM
        </button>
      `;

      item.querySelector('.mp-btn-join').addEventListener('click', () => {
        this._handleJoinRoomClick(room);
      });

      listEl.appendChild(item);
    }
  }

  _getVehicleLabel(type) {
    const labels = {
      bugatti: 'Bugatti Chiron',
      porsche: 'Porsche 911 GT3',
      komban: 'Komban Bus',
      defender: 'Defender SUV',
      auto: 'Auto Rickshaw',
      sedan: 'Ambassador',
      hatchback: 'Omni Van',
      motorcycle: 'Superbike',
      scooter: 'Scooter',
    };
    return labels[type] || type || 'Porsche';
  }

  _handleJoinRoomClick(room) {
    const driverName = document.getElementById('mp-input-driver-name')?.value || this.network.playerName;

    if (room.hasPassword) {
      // Show password prompt dialog
      const dialog = document.getElementById('mp-join-dialog');
      const dialogTitle = document.getElementById('mp-join-dialog-title');
      const dialogInput = document.getElementById('mp-join-dialog-input');
      const dialogError = document.getElementById('mp-join-dialog-error');
      const btnConfirm = document.getElementById('mp-btn-dialog-confirm');
      const btnCancel = document.getElementById('mp-btn-dialog-cancel');

      dialogTitle.textContent = `Password for "${room.name}"`;
      dialogInput.value = '';
      dialogError.classList.add('hidden');
      dialog.classList.remove('hidden');
      dialogInput.focus();

      const onConfirm = async () => {
        const password = dialogInput.value.trim();
        btnConfirm.disabled = true;
        btnConfirm.textContent = 'Joining...';

        try {
          const res = await this.network.joinRoom({
            roomName: room.name,
            password,
            playerName: driverName,
          });

          if (res.success) {
            dialog.classList.add('hidden');
            this.closeModal();
            this._applyPlayerCar(res.startingVehicle || room.startingVehicle || 'porsche');
          } else {
            dialogError.textContent = res.error || 'Failed to join';
            dialogError.classList.remove('hidden');
          }
        } catch (err) {
          dialogError.textContent = 'Error: ' + (err.message || 'Failed to join');
          dialogError.classList.remove('hidden');
        } finally {
          btnConfirm.disabled = false;
          btnConfirm.textContent = 'Join Room';
        }
      };

      btnConfirm.onclick = onConfirm;
      btnCancel.onclick = () => dialog.classList.add('hidden');
      dialogInput.onkeydown = (e) => {
        if (e.key === 'Enter') onConfirm();
        if (e.key === 'Escape') dialog.classList.add('hidden');
      };
    } else {
      // Direct join
      const joinBtn = document.querySelector(`.mp-btn-join[data-room="${room.name}"]`);
      if (joinBtn) {
        joinBtn.disabled = true;
        joinBtn.textContent = 'Joining...';
      }

      this.network
        .joinRoom({
          roomName: room.name,
          password: '',
          playerName: driverName,
        })
        .then((res) => {
          if (res.success) {
            this.closeModal();
            this._applyPlayerCar(res.startingVehicle || room.startingVehicle || 'porsche');
          } else {
            alert(res.error || 'Failed to join room');
          }
        })
        .catch((err) => {
          alert('Join error: ' + (err.message || 'Unknown network error'));
        })
        .finally(() => {
          if (joinBtn) {
            joinBtn.disabled = false;
            joinBtn.textContent = 'JOIN ROOM';
          }
        });
    }
  }

  _applyPlayerCar(vehicleType) {
    if (!this.game || !this.game.player) return;
    const p = this.game.player;
    const spot = [p.pos.x, p.pos.y, p.pos.z];
    const heading = p.heading;

    if (p.vehicle) {
      const oldVehicle = p.vehicle;
      p.exit();
      const idx = this.game.vehicleManager.list.indexOf(oldVehicle);
      if (idx >= 0) {
        this.game.vehicleManager.list.splice(idx, 1);
        oldVehicle.visual?.dispose?.();
        oldVehicle.activeWing?.dispose?.();
      }
    }

    const targetType = vehicleType || 'porsche';
    const newCar = this.game.vehicleManager.spawn(targetType, spot[0], spot[2], heading);
    if (newCar) {
      p.enter(newCar);
      this.game.hud?.setDriving(newCar);
      this.game.hud?.toast(`🚗 Starting vehicle: ${newCar.spec?.label || targetType}!`);
    }
  }

  _updatePlayerCount(explicitCount) {
    const countEl = document.getElementById('mp-hud-count');
    if (!countEl) return;
    const count = explicitCount ?? (this.game.remoteEntities?.players?.size || 0) + 1;
    countEl.textContent = `${count} ${count === 1 ? 'Driver' : 'Drivers'}`;
  }

  exitGameLock() {
    try {
      if (document.pointerLockElement) {
        document.exitPointerLock();
      }
      this.game.input?.exitLock?.();
    } catch {
      /* pointer lock optional */
    }
  }

  focusChat() {
    this.exitGameLock();
    const chatInput = document.getElementById('mp-chat-input');
    if (chatInput) {
      chatInput.focus();
    }
  }

  addChatMessage(data) {
    const container = document.getElementById('mp-chat-messages');
    if (!container) return;

    const row = document.createElement('div');
    row.className = `mp-chat-row ${data.isSystem ? 'system' : ''}`;
    if (data.isSystem) {
      row.innerHTML = `<span class="mp-chat-system">${data.message}</span>`;
    } else {
      const isMe = data.senderId === this.network.playerId;
      row.innerHTML = `<span class="mp-chat-sender ${isMe ? 'me' : ''}">${data.senderName}:</span> <span class="mp-chat-text">${data.message}</span>`;
    }

    container.appendChild(row);
    container.scrollTop = container.scrollHeight;

    // Auto fade after 9 seconds if not focused
    setTimeout(() => {
      row.classList.add('fade-out');
      setTimeout(() => row.remove(), 1000);
    }, 9000);
  }

  openModal() {
    this.exitGameLock();
    document.getElementById('mp-modal')?.classList.remove('hidden');
    this.network.refreshRooms();
  }

  closeModal() {
    document.getElementById('mp-modal')?.classList.add('hidden');
    document.getElementById('mp-join-dialog')?.classList.add('hidden');
    this.game.canvas.focus();
  }

  toggleModal() {
    const modal = document.getElementById('mp-modal');
    if (modal?.classList.contains('hidden')) {
      this.openModal();
    } else {
      this.closeModal();
    }
  }
}
