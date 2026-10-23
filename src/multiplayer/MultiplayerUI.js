// Multiplayer UI: Lobby, Room Browser, Create Room modal, In-Game HUD, Players Roster & Chat

import { getLocationName } from '../world/layout.js';

export class MultiplayerUI {
  constructor(game, network) {
    this.game = game;
    this.network = network;
    this.trackedPlayerId = null;
    this._rosterTimer = null;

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
          <div class="mp-driver-quickbar">
            <label>YOUR DRIVER NAME</label>
            <input type="text" id="mp-browse-driver-name" maxlength="16" placeholder="Enter your driver name..." />
          </div>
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
                <option value="water_metro">⚡ Kochi Water Metro (Electric Catamaran)</option>
                <option value="speedboat">🚤 Kerala Speedboat (Twin-Outboard 35 Knots)</option>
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

        <!-- JOIN ROOM DIALOG (NAME & OPTIONAL PASSWORD) -->
        <div id="mp-join-dialog" class="mp-dialog hidden">
          <div class="mp-dialog-content">
            <h3 id="mp-join-dialog-title">Join Room</h3>
            <p id="mp-join-dialog-sub">Enter your driver name to join this room.</p>

            <div class="mp-dialog-field">
              <label>YOUR DRIVER NAME</label>
              <input type="text" id="mp-join-driver-name" maxlength="16" placeholder="Enter your driver name" required />
            </div>

            <div id="mp-join-password-wrap" class="mp-dialog-field hidden">
              <label>ROOM PASSWORD</label>
              <input type="password" id="mp-join-dialog-input" maxlength="20" placeholder="Enter room password" />
            </div>

            <div id="mp-join-dialog-error" class="mp-error hidden"></div>
            <div class="mp-dialog-actions">
              <button type="button" id="mp-btn-dialog-cancel" class="mp-btn-secondary">Cancel</button>
              <button type="button" id="mp-btn-dialog-confirm" class="mp-btn-primary">🚀 Join Room</button>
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
      <div class="mp-status-info" id="mp-hud-info-clickable" title="Click to view all drivers & locations [Tab]">
        <div class="mp-status-room" id="mp-hud-room-name">ROOM: -</div>
        <div class="mp-status-meta">
          <span id="mp-hud-count">1 Driver</span> · <span id="mp-hud-ping">-- ms</span>
        </div>
      </div>
      <button id="mp-btn-hud-players" class="mp-status-btn mp-btn-roster" title="View Players in Kochi [Tab]">👥 Drivers [Tab]</button>
      <button id="mp-btn-hud-chat" class="mp-status-btn" title="Open Chat (T)">💬 Chat [T]</button>
      <button id="mp-btn-hud-leave" class="mp-status-btn mp-btn-danger" title="Leave Room">✕ Leave</button>
    `;
    document.getElementById('hud')?.appendChild(statusHud);

    // 2.5 In-Game Players Roster Modal
    const playersModal = document.createElement('div');
    playersModal.id = 'mp-players-modal';
    playersModal.className = 'mp-modal-overlay hidden';
    playersModal.innerHTML = `
      <div class="mp-modal-card mp-roster-card">
        <div class="mp-modal-header">
          <div class="mp-badge">👥 KOCHI CONVOY · REAL-TIME ROSTER</div>
          <h2 class="mp-title" id="mp-roster-room-title">DRIVERS IN ROOM</h2>
          <p class="mp-sub">Live locations, status, speed, and vehicles of all connected drivers in Kochi.</p>
          <button id="mp-btn-close-roster" class="mp-close-btn" title="Close (Tab or Esc)">✕</button>
        </div>

        <div class="mp-roster-toolbar">
          <div class="mp-roster-summary">
            <span id="mp-roster-count" class="mp-count-label">1 Active Driver</span>
            <span class="mp-roster-dot-live"></span>
            <span class="mp-roster-live-text">Live GPS Sync</span>
          </div>
          <div class="mp-roster-hint"><kbd>Tab</kbd> to toggle roster</div>
        </div>

        <div id="mp-players-list" class="mp-players-container">
          <!-- Dynamic Player Cards rendered here -->
        </div>

        <div class="mp-roster-footer">
          <button id="mp-btn-roster-chat" class="mp-btn-secondary" type="button">💬 Open Chat [T]</button>
          <button id="mp-btn-roster-close" class="mp-btn-primary" type="button">Back to Cruise</button>
        </div>
      </div>
    `;
    document.body.appendChild(playersModal);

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
    const browseDriverInput = document.getElementById('mp-browse-driver-name');
    const createDriverInput = document.getElementById('mp-input-driver-name');

    if (browseDriverInput) browseDriverInput.value = this.network.playerName;
    if (createDriverInput) createDriverInput.value = this.network.playerName;

    browseDriverInput?.addEventListener('input', (e) => {
      this._setDriverName(e.target.value);
    });

    createDriverInput?.addEventListener('input', (e) => {
      this._setDriverName(e.target.value);
    });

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
    const createForm = document.getElementById('mp-create-form');
    createForm?.addEventListener('submit', async (e) => {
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

    // HUD Roster button & HUD info click
    document.getElementById('mp-btn-hud-players')?.addEventListener('click', () => {
      this.togglePlayersModal();
    });

    document.getElementById('mp-hud-info-clickable')?.addEventListener('click', () => {
      this.togglePlayersModal();
    });

    // Roster Modal Close & Actions
    document.getElementById('mp-btn-close-roster')?.addEventListener('click', () => {
      this.closePlayersModal();
    });

    document.getElementById('mp-btn-roster-close')?.addEventListener('click', () => {
      this.closePlayersModal();
    });

    document.getElementById('mp-btn-roster-chat')?.addEventListener('click', () => {
      this.closePlayersModal();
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
      const pModal = document.getElementById('mp-players-modal');

      // Toggle Players Roster with 'Tab'
      if (e.code === 'Tab' && this.network.currentRoom) {
        if (!['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) {
          e.preventDefault();
          this.togglePlayersModal();
          return;
        }
      }

      // Toggle chat with 'T' or 'Enter'
      if ((e.code === 'KeyT' || e.code === 'Enter') && this.network.currentRoom) {
        if (pModal && !pModal.classList.contains('hidden')) return;
        if (document.activeElement !== chatInput && !modal.classList.contains('hidden')) return;
        if (document.activeElement !== chatInput) {
          e.preventDefault();
          this.focusChat();
        }
      } else if (e.code === 'Escape') {
        if (pModal && !pModal.classList.contains('hidden')) {
          this.closePlayersModal();
        } else if (document.activeElement === chatInput) {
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
      this.closePlayersModal();
      if (this.trackedPlayerId) {
        this.game.remoteEntities?.players?.get(this.trackedPlayerId)?.setTracked(false);
        this.trackedPlayerId = null;
      }
      document.getElementById('mp-status-hud')?.classList.add('hidden');
      document.getElementById('mp-chat-hud')?.classList.add('hidden');
      this.game.hud?.toast('Left multiplayer room.');
    });

    this.network.on('player_joined', (player) => {
      this._updatePlayerCount();
      const pModal = document.getElementById('mp-players-modal');
      if (pModal && !pModal.classList.contains('hidden')) {
        this._renderPlayersRoster();
      }
      this.addChatMessage({
        senderName: 'SYSTEM',
        message: `${player.name} joined the room`,
        isSystem: true,
      });
    });

    this.network.on('player_reconnected', (player) => {
      this._updatePlayerCount();
      const pModal = document.getElementById('mp-players-modal');
      if (pModal && !pModal.classList.contains('hidden')) {
        this._renderPlayersRoster();
      }
      this.addChatMessage({
        senderName: 'SYSTEM',
        message: `${player.name} reconnected`,
        isSystem: true,
      });
    });

    this.network.on('player_status_change', (data) => {
      const pModal = document.getElementById('mp-players-modal');
      if (pModal && !pModal.classList.contains('hidden')) {
        this._renderPlayersRoster();
      }
      if (data.disconnected) {
        this.addChatMessage({
          senderName: 'SYSTEM',
          message: `${data.name} connection dropped (reconnecting...)`,
          isSystem: true,
        });
      }
    });

    this.network.on('player_updated', () => {
      const pModal = document.getElementById('mp-players-modal');
      if (pModal && !pModal.classList.contains('hidden')) {
        // Roster is active, update cards
        this._renderPlayersRoster();
      }
    });

    this.network.on('player_left', (data) => {
      this._updatePlayerCount();
      if (this.trackedPlayerId === data.id) {
        this.trackedPlayerId = null;
        this.game.hud?.toast(`Tracked driver left the room.`);
      }
      const pModal = document.getElementById('mp-players-modal');
      if (pModal && !pModal.classList.contains('hidden')) {
        this._renderPlayersRoster();
      }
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
      water_metro: 'Kochi Water Metro',
      speedboat: 'Kerala Speedboat',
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

  _setDriverName(name) {
    const clean = (name || '').trim().slice(0, 16);
    if (!clean) return;
    this.network.playerName = clean;
    localStorage.setItem('kochi_mp_name', clean);

    const bInput = document.getElementById('mp-browse-driver-name');
    const cInput = document.getElementById('mp-input-driver-name');
    const jInput = document.getElementById('mp-join-driver-name');

    if (bInput && bInput.value !== clean && document.activeElement !== bInput) bInput.value = clean;
    if (cInput && cInput.value !== clean && document.activeElement !== cInput) cInput.value = clean;
    if (jInput && jInput.value !== clean && document.activeElement !== jInput) jInput.value = clean;
  }

  _handleJoinRoomClick(room) {
    const dialog = document.getElementById('mp-join-dialog');
    const dialogTitle = document.getElementById('mp-join-dialog-title');
    const dialogSub = document.getElementById('mp-join-dialog-sub');
    const driverInput = document.getElementById('mp-join-driver-name');
    const passwordWrap = document.getElementById('mp-join-password-wrap');
    const passwordInput = document.getElementById('mp-join-dialog-input');
    const dialogError = document.getElementById('mp-join-dialog-error');
    const btnConfirm = document.getElementById('mp-btn-dialog-confirm');
    const btnCancel = document.getElementById('mp-btn-dialog-cancel');

    dialogTitle.textContent = `Join "${room.name}"`;
    const carLabel = this._getVehicleLabel(room.startingVehicle);
    dialogSub.innerHTML = `Starting Vehicle: <strong>${carLabel}</strong> · ${room.playerCount}/${room.maxPlayers} Drivers · ${room.hasPassword ? '🔒 Password Required' : '🔓 Public Room'}`;

    driverInput.value = this.network.playerName || '';
    passwordInput.value = '';
    dialogError.classList.add('hidden');

    if (room.hasPassword) {
      passwordWrap.classList.remove('hidden');
    } else {
      passwordWrap.classList.add('hidden');
    }

    dialog.classList.remove('hidden');
    driverInput.focus();
    driverInput.select();

    const onConfirm = async () => {
      const enteredName = driverInput.value.trim();
      if (!enteredName) {
        dialogError.textContent = 'Please enter your driver name.';
        dialogError.classList.remove('hidden');
        driverInput.focus();
        return;
      }

      this._setDriverName(enteredName);

      const password = room.hasPassword ? passwordInput.value.trim() : '';
      if (room.hasPassword && !password) {
        dialogError.textContent = 'Please enter the room password.';
        dialogError.classList.remove('hidden');
        passwordInput.focus();
        return;
      }

      btnConfirm.disabled = true;
      btnConfirm.textContent = 'Joining...';

      try {
        const res = await this.network.joinRoom({
          roomName: room.name,
          password,
          playerName: enteredName,
        });

        if (res.success) {
          dialog.classList.add('hidden');
          this.closeModal();
          this._applyPlayerCar(res.startingVehicle || room.startingVehicle || 'porsche');
        } else {
          dialogError.textContent = res.error || 'Failed to join room';
          dialogError.classList.remove('hidden');
        }
      } catch (err) {
        dialogError.textContent = 'Error: ' + (err.message || 'Failed to join');
        dialogError.classList.remove('hidden');
      } finally {
        btnConfirm.disabled = false;
        btnConfirm.textContent = '🚀 Join Room';
      }
    };

    btnConfirm.onclick = onConfirm;
    btnCancel.onclick = () => dialog.classList.add('hidden');

    driverInput.onkeydown = (e) => {
      if (e.key === 'Enter') {
        if (room.hasPassword) {
          passwordInput.focus();
        } else {
          onConfirm();
        }
      }
      if (e.key === 'Escape') dialog.classList.add('hidden');
    };

    passwordInput.onkeydown = (e) => {
      if (e.key === 'Enter') onConfirm();
      if (e.key === 'Escape') dialog.classList.add('hidden');
    };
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
    const isBoat = targetType === 'water_metro' || targetType === 'speedboat';
    let posX = spot[0];
    let posZ = spot[2];
    let head = heading;

    // If starting in a boat and currently on land, spawn in water at High Court Terminal jetty
    if (isBoat && (this.game.world?.terrain?.waterDistance(posX, posZ) ?? 0) > -1.0) {
      posX = -1625;
      posZ = -390;
      head = -Math.PI / 2;
      p.teleport(posX, posZ, head);
    }

    const newCar = this.game.vehicleManager.spawn(targetType, posX, posZ, head);
    if (newCar) {
      p.enter(newCar);
      this.game.hud?.setDriving(newCar);
      this.game.hud?.toast(`Starting vehicle: ${newCar.spec?.label || targetType}!`);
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
    const bInput = document.getElementById('mp-browse-driver-name');
    const cInput = document.getElementById('mp-input-driver-name');
    if (bInput) bInput.value = this.network.playerName;
    if (cInput) cInput.value = this.network.playerName;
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

  // --------------------------------------------------------------------------
  // In-Game Players Roster Modal & GPS Tracking
  // --------------------------------------------------------------------------

  _getVehicleIcon(type) {
    const icons = {
      water_metro: '⚡ Kochi Water Metro',
      speedboat: '🚤 Kerala Speedboat',
      bugatti: '🏎️ Bugatti Chiron',
      porsche: '🏎️ Porsche 911 GT3',
      komban: '🚌 Komban Bus',
      defender: '🚙 Defender SUV',
      auto: '🛺 Auto Rickshaw',
      sedan: '🚗 Ambassador',
      hatchback: '🚐 Maruti Omni',
      motorcycle: '🏍️ Superbike',
      scooter: '🛵 Chetak Scooter',
      walking: '🚶 On Foot (Walking)',
    };
    return icons[type] || '🚗 ' + (type || 'Car');
  }

  openPlayersModal() {
    this.exitGameLock();
    const modal = document.getElementById('mp-players-modal');
    if (!modal) return;
    modal.classList.remove('hidden');
    this._renderPlayersRoster();

    if (this._rosterTimer) clearInterval(this._rosterTimer);
    this._rosterTimer = setInterval(() => {
      this._renderPlayersRoster();
    }, 350);
  }

  closePlayersModal() {
    if (this._rosterTimer) {
      clearInterval(this._rosterTimer);
      this._rosterTimer = null;
    }
    const modal = document.getElementById('mp-players-modal');
    if (modal) modal.classList.add('hidden');
    this.game.canvas.focus();
  }

  togglePlayersModal() {
    const modal = document.getElementById('mp-players-modal');
    if (modal?.classList.contains('hidden')) {
      this.openPlayersModal();
    } else {
      this.closePlayersModal();
    }
  }

  _renderPlayersRoster() {
    const listEl = document.getElementById('mp-players-list');
    const titleEl = document.getElementById('mp-roster-room-title');
    const countEl = document.getElementById('mp-roster-count');
    if (!listEl) return;

    if (titleEl && this.network.currentRoom) {
      titleEl.textContent = `ROOM: ${this.network.currentRoom.toUpperCase()}`;
    }

    const localPlayer = this.game.player;
    const remotePlayersMap = this.game.remoteEntities?.players || new Map();
    const totalCount = remotePlayersMap.size + 1;

    if (countEl) {
      countEl.textContent = `${totalCount} ${totalCount === 1 ? 'Active Driver' : 'Active Drivers'}`;
    }

    // Local player status
    const localPos = localPlayer?.pos || { x: 0, y: 0, z: 0 };
    const localVehicle = localPlayer?.vehicle;
    const isLocalDriving = !!localVehicle;
    const localVehicleType = localVehicle?.spec?.id || (isLocalDriving ? 'porsche' : 'walking');
    const isMarineLocal = localVehicle?.spec?.category === 'marine' || localVehicleType === 'water_metro' || localVehicleType === 'speedboat';
    const localKmh = isLocalDriving ? Math.round(Math.abs(localVehicle.speed || 0) * 3.6) : Math.round(Math.abs(localPlayer?.speed || 0) * 3.6);
    const localSpeedStr = isMarineLocal ? `${Math.round(localKmh * 0.539957)} Knots` : `${localKmh} km/h`;
    const localLocation = getLocationName(localPos.x, localPos.z);

    let html = `
      <!-- LOCAL PLAYER CARD -->
      <div class="mp-player-card local-player">
        <div class="mp-player-left">
          <div class="mp-player-avatar">
            <span class="mp-dot-online"></span>
            <span class="mp-avatar-initial">${(this.network.playerName || 'D')[0].toUpperCase()}</span>
          </div>
          <div class="mp-player-main">
            <div class="mp-player-name-row">
              <strong class="mp-player-name">${this.network.playerName || 'Driver'}</strong>
              <span class="mp-badge-tag mp-badge-you">YOU</span>
              ${this.network.isHost ? '<span class="mp-badge-tag mp-badge-host" title="Room Host">👑 HOST</span>' : ''}
            </div>
            <div class="mp-player-details">
              <span class="mp-vehicle-badge">${this._getVehicleIcon(localVehicleType)}</span>
              <span class="mp-speed-badge">⚡ ${isLocalDriving ? localSpeedStr : 'Walking'}</span>
            </div>
            <div class="mp-player-location">
              <span class="mp-loc-pin">📍</span> ${localLocation}
            </div>
          </div>
        </div>
        <div class="mp-player-right">
          <span class="mp-status-pill-online">ACTIVE</span>
        </div>
      </div>
    `;

    // REMOTE PLAYERS
    if (remotePlayersMap.size === 0) {
      html += `
        <div class="mp-empty-roster-hint">
          <p>No other drivers in this room yet.</p>
          <small>Share room name "<strong>${this.network.currentRoom || 'Kochi'}</strong>" with friends to cruise together!</small>
        </div>
      `;
    } else {
      for (const p of remotePlayersMap.values()) {
        const distM = Math.round(Math.hypot(p.pos.x - localPos.x, p.pos.z - localPos.z));
        const distStr = distM < 1000 ? `${distM} m away` : `${(distM / 1000).toFixed(1)} km away`;
        const isBoat = p.vehicleType === 'water_metro' || p.vehicleType === 'speedboat';
        const kmh = Math.round(Math.abs(p.speed || 0) * 3.6);
        const speedDisplay = isBoat ? `${Math.round(kmh * 0.539957)} Knots` : `${kmh} km/h`;
        const loc = getLocationName(p.pos.x, p.pos.z);
        const isHost = this.network.hostId === p.id;
        const isTracked = this.trackedPlayerId === p.id;

        html += `
          <div class="mp-player-card ${isTracked ? 'is-tracked' : ''}" data-player-id="${p.id}">
            <div class="mp-player-left">
              <div class="mp-player-avatar">
                <span class="${p.disconnected ? 'mp-dot-reconnecting' : 'mp-dot-online'}"></span>
                <span class="mp-avatar-initial">${(p.name || 'D')[0].toUpperCase()}</span>
              </div>
              <div class="mp-player-main">
                <div class="mp-player-name-row">
                  <strong class="mp-player-name">${p.name}</strong>
                  ${isHost ? '<span class="mp-badge-tag mp-badge-host" title="Room Host">👑 HOST</span>' : ''}
                  ${isTracked ? '<span class="mp-badge-tag mp-badge-tracked">🎯 TRACKED</span>' : ''}
                </div>
                <div class="mp-player-details">
                  <span class="mp-vehicle-badge">${this._getVehicleIcon(p.vehicleType)}</span>
                  <span class="mp-speed-badge">⚡ ${p.driving ? speedDisplay : 'Walking'}</span>
                  <span class="mp-distance-badge">📏 ${distStr}</span>
                </div>
                <div class="mp-player-location">
                  <span class="mp-loc-pin">📍</span> ${loc}
                </div>
              </div>
            </div>
            <div class="mp-player-right">
              <div class="mp-player-actions">
                <button class="mp-btn-action mp-btn-track ${isTracked ? 'active' : ''}" data-action="track" data-id="${p.id}" title="${isTracked ? 'Stop tracking' : 'Track on Minimap GPS'}">
                  ${isTracked ? '📍 Tracked' : '🧭 Track'}
                </button>
                <button class="mp-btn-action mp-btn-teleport" data-action="teleport" data-id="${p.id}" title="Teleport to cruise near ${p.name}">
                  ⚡ Meet
                </button>
              </div>
            </div>
          </div>
        `;
      }
    }

    listEl.innerHTML = html;

    // Attach click listeners to Track and Teleport buttons
    listEl.querySelectorAll('.mp-btn-action').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const action = btn.dataset.action;
        const playerId = btn.dataset.id;
        const targetPlayer = remotePlayersMap.get(playerId);
        if (!targetPlayer) return;

        if (action === 'track') {
          this.toggleTrackPlayer(playerId);
        } else if (action === 'teleport') {
          this.teleportNearPlayer(targetPlayer);
        }
      });
    });
  }

  toggleTrackPlayer(playerId) {
    const remotePlayersMap = this.game.remoteEntities?.players;
    const targetPlayer = remotePlayersMap?.get(playerId);

    if (this.trackedPlayerId === playerId) {
      // Untrack
      targetPlayer?.setTracked(false);
      this.trackedPlayerId = null;
      this.game.hud?.toast('Untracked player.');
    } else {
      // Clear previous
      if (this.trackedPlayerId && remotePlayersMap?.has(this.trackedPlayerId)) {
        remotePlayersMap.get(this.trackedPlayerId).setTracked(false);
      }
      this.trackedPlayerId = playerId;
      targetPlayer?.setTracked(true);
      const loc = getLocationName(targetPlayer.pos.x, targetPlayer.pos.z);
      this.game.hud?.toast(`🧭 Tracking ${targetPlayer.name} (${loc}) on GPS!`);
    }

    this._renderPlayersRoster();
  }

  teleportNearPlayer(targetPlayer) {
    if (!targetPlayer) return;
    const p = this.game.player;
    if (!p) return;

    // Offset ~6.5 meters behind target player
    const offsetHead = targetPlayer.heading || 0;
    const offsetX = -Math.sin(offsetHead) * 6.5;
    const offsetZ = -Math.cos(offsetHead) * 6.5;
    const targetX = targetPlayer.pos.x + offsetX;
    const targetZ = targetPlayer.pos.z + offsetZ;

    const v = p.vehicle;
    if (v) {
      const isMarine = v.spec?.category === 'marine' || v.spec?.id === 'water_metro' || v.spec?.id === 'speedboat';
      const targetY = isMarine ? -0.85 : (this.game.world?.ground?.height(targetX, targetZ, 60, 100) || 0);
      v.pos.set(targetX, targetY, targetZ);
      v.heading = offsetHead;
      v.vx = v.vz = v.vf = v.vl = 0;
      v.sync();
    } else {
      p.teleport(targetX, targetZ, offsetHead);
    }

    this.game.cameraController?.snapBehind(offsetHead);
    this.closePlayersModal();
    const loc = getLocationName(targetPlayer.pos.x, targetPlayer.pos.z);
    this.game.hud?.toast(`⚡ Teleported near ${targetPlayer.name} at ${loc}!`);
  }
}
