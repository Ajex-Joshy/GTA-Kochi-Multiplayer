// Socket.IO Room-Based Multiplayer Server for Kochi Open World

export function setupMultiplayerServer(io) {
  // roomName -> {
  //   name: string,
  //   password: string|null,
  //   createdAt: number,
  //   hostId: string,
  //   startingVehicle: string,
  //   players: Map<socketId, PlayerData>,
  //   cleanupTimer: Timeout|null
  // }
  const rooms = new Map();

  function getPublicRoomList() {
    const list = [];
    for (const [name, room] of rooms.entries()) {
      let connectedCount = 0;
      for (const p of room.players.values()) {
        if (!p.disconnected) connectedCount++;
      }
      list.push({
        name,
        hasPassword: !!room.password,
        playerCount: room.players.size,
        connectedCount,
        maxPlayers: 8,
        createdAt: room.createdAt,
        startingVehicle: room.startingVehicle || 'porsche',
      });
    }
    return list;
  }

  function permanentlyRemovePlayer(rName, targetSocketId) {
    const roomObj = rooms.get(rName);
    if (!roomObj) return;

    const p = roomObj.players.get(targetSocketId);
    if (p?.disconnectTimer) {
      clearTimeout(p.disconnectTimer);
      p.disconnectTimer = null;
    }

    roomObj.players.delete(targetSocketId);
    io.to(rName).emit('player_left', { id: targetSocketId, name: p?.name });

    if (roomObj.players.size === 0) {
      if (roomObj.cleanupTimer) clearTimeout(roomObj.cleanupTimer);
      rooms.delete(rName);
    } else if (roomObj.hostId === targetSocketId) {
      // Reassign host to next available connected player if possible
      let nextHost = null;
      for (const [sid, pl] of roomObj.players.entries()) {
        if (!pl.disconnected) {
          nextHost = sid;
          break;
        }
      }
      if (!nextHost) {
        nextHost = roomObj.players.keys().next().value;
      }
      roomObj.hostId = nextHost;
      io.to(rName).emit('host_changed', { hostId: nextHost });
    }

    io.emit('rooms_list', getPublicRoomList());
  }

  io.on('connection', (socket) => {
    let currentRoom = null;
    let playerData = null;

    // Send available rooms on connect
    socket.emit('rooms_list', getPublicRoomList());

    socket.on('list_rooms', () => {
      socket.emit('rooms_list', getPublicRoomList());
    });

    // Create Room
    socket.on('create_room', ({ roomName, password, playerName, vehicleType, sessionToken }, callback) => {
      const cleanName = (roomName || '').trim().slice(0, 24);
      if (!cleanName) {
        return callback?.({ success: false, error: 'Room name cannot be empty.' });
      }

      if (rooms.has(cleanName)) {
        return callback?.({ success: false, error: 'A room with this name already exists.' });
      }

      if (currentRoom) {
        leaveCurrentRoom(true);
      }

      const startingVehicle = vehicleType || 'porsche';
      const roomObj = {
        name: cleanName,
        password: password ? String(password).trim() : null,
        createdAt: Date.now(),
        hostId: socket.id,
        startingVehicle,
        players: new Map(),
        cleanupTimer: null,
      };

      rooms.set(cleanName, roomObj);
      currentRoom = cleanName;

      playerData = {
        id: socket.id,
        sessionToken: sessionToken || null,
        name: (playerName || 'Driver').trim().slice(0, 16),
        vehicleType: startingVehicle,
        x: 0,
        y: 0,
        z: 0,
        heading: 0,
        pitch: 0,
        roll: 0,
        steer: 0,
        speed: 0,
        brakeLight: 0,
        driving: true,
        horn: false,
        ping: 0,
        lastSeen: Date.now(),
        disconnected: false,
        disconnectTimer: null,
      };

      roomObj.players.set(socket.id, playerData);
      socket.join(cleanName);

      callback?.({
        success: true,
        roomName: cleanName,
        playerId: socket.id,
        hostId: socket.id,
        startingVehicle,
        players: Array.from(roomObj.players.values()),
      });

      io.emit('rooms_list', getPublicRoomList());
    });

    // Join Room
    socket.on('join_room', ({ roomName, password, playerName, sessionToken }, callback) => {
      const cleanName = (roomName || '').trim();
      const roomObj = rooms.get(cleanName);

      if (!roomObj) {
        return callback?.({ success: false, error: 'Room does not exist.' });
      }

      if (roomObj.password && roomObj.password !== String(password || '').trim()) {
        return callback?.({ success: false, error: 'Incorrect room password.' });
      }

      const cleanDriverName = (playerName || 'Driver').trim().slice(0, 16);

      // Check for reconnecting session: first match by sessionToken if provided, else by name
      let existingSessionSid = null;
      let existingPlayerData = null;

      for (const [sid, p] of roomObj.players.entries()) {
        const tokenMatch = sessionToken && p.sessionToken && p.sessionToken === sessionToken;
        const nameMatch = (!sessionToken || !p.sessionToken) && p.name.toLowerCase() === cleanDriverName.toLowerCase();
        if (tokenMatch || nameMatch) {
          existingSessionSid = sid;
          existingPlayerData = p;
          break;
        }
      }

      if (existingPlayerData) {
        // Cancel disconnect grace timer
        if (existingPlayerData.disconnectTimer) {
          clearTimeout(existingPlayerData.disconnectTimer);
          existingPlayerData.disconnectTimer = null;
        }
        if (roomObj.cleanupTimer) {
          clearTimeout(roomObj.cleanupTimer);
          roomObj.cleanupTimer = null;
        }

        // Rebind to new socket
        roomObj.players.delete(existingSessionSid);
        existingPlayerData.id = socket.id;
        if (sessionToken) existingPlayerData.sessionToken = sessionToken;
        existingPlayerData.disconnected = false;
        existingPlayerData.lastSeen = Date.now();
        roomObj.players.set(socket.id, existingPlayerData);

        if (roomObj.hostId === existingSessionSid) {
          roomObj.hostId = socket.id;
        }

        currentRoom = cleanName;
        playerData = existingPlayerData;
        socket.join(cleanName);

        // Notify room that player is back
        socket.to(cleanName).emit('player_reconnected', playerData);

        callback?.({
          success: true,
          roomName: cleanName,
          playerId: socket.id,
          hostId: roomObj.hostId,
          startingVehicle: roomObj.startingVehicle || 'porsche',
          players: Array.from(roomObj.players.values()),
        });

        io.emit('rooms_list', getPublicRoomList());
        return;
      }

      // Check max drivers for new entrant
      if (roomObj.players.size >= 8) {
        return callback?.({ success: false, error: 'Room is full (max 8 drivers).' });
      }

      if (currentRoom) {
        leaveCurrentRoom(true);
      }

      const startingVehicle = roomObj.startingVehicle || 'porsche';
      currentRoom = cleanName;
      playerData = {
        id: socket.id,
        sessionToken: sessionToken || null,
        name: cleanDriverName,
        vehicleType: startingVehicle,
        x: 0,
        y: 0,
        z: 0,
        heading: 0,
        pitch: 0,
        roll: 0,
        steer: 0,
        speed: 0,
        brakeLight: 0,
        driving: true,
        horn: false,
        ping: 0,
        lastSeen: Date.now(),
        disconnected: false,
        disconnectTimer: null,
      };

      if (roomObj.cleanupTimer) {
        clearTimeout(roomObj.cleanupTimer);
        roomObj.cleanupTimer = null;
      }

      roomObj.players.set(socket.id, playerData);
      socket.join(cleanName);

      // Notify existing players in room
      socket.to(cleanName).emit('player_joined', playerData);

      callback?.({
        success: true,
        roomName: cleanName,
        playerId: socket.id,
        hostId: roomObj.hostId,
        startingVehicle,
        players: Array.from(roomObj.players.values()),
      });

      io.emit('rooms_list', getPublicRoomList());
    });

    // State sync: volatile emit drops queued frames when bandwidth is constrained
    socket.on('player_update', (data) => {
      if (!currentRoom || !playerData) return;
      const roomObj = rooms.get(currentRoom);
      if (!roomObj) return;

      Object.assign(playerData, data, { id: socket.id, lastSeen: Date.now(), disconnected: false });

      // Relay via volatile emit to avoid backpressure disconnects on Render
      if (socket.to(currentRoom).volatile) {
        socket.to(currentRoom).volatile.emit('player_updated', playerData);
      } else {
        socket.to(currentRoom).emit('player_updated', playerData);
      }
    });

    // Chat Message
    socket.on('chat_message', (text) => {
      if (!currentRoom || !playerData) return;
      const cleanText = String(text || '').trim().slice(0, 140);
      if (!cleanText) return;

      const payload = {
        senderId: socket.id,
        senderName: playerData.name,
        message: cleanText,
        time: Date.now(),
      };

      io.to(currentRoom).emit('chat_received', payload);
    });

    // Horn / Audio trigger sync
    socket.on('player_horn', (isHonking) => {
      if (!currentRoom) return;
      if (socket.to(currentRoom).volatile) {
        socket.to(currentRoom).volatile.emit('player_horn_event', { id: socket.id, honk: !!isHonking });
      } else {
        socket.to(currentRoom).emit('player_horn_event', { id: socket.id, honk: !!isHonking });
      }
    });

    // Ping / Pong for latency calculation
    socket.on('ping_check', (timestamp, callback) => {
      callback?.(timestamp);
    });

    // Leave room
    function leaveCurrentRoom(immediate = false) {
      if (!currentRoom) return;
      const rName = currentRoom;
      const roomObj = rooms.get(rName);

      if (immediate) {
        // Intentional leave: remove immediately
        permanentlyRemovePlayer(rName, socket.id);
      } else if (roomObj && playerData) {
        // Network drop: give 120-second grace window before removing
        playerData.disconnected = true;
        playerData.disconnectedAt = Date.now();

        socket.to(rName).emit('player_status_change', {
          id: socket.id,
          name: playerData.name,
          disconnected: true,
        });

        playerData.disconnectTimer = setTimeout(() => {
          permanentlyRemovePlayer(rName, socket.id);
        }, 120000);

        // If all players are disconnected, keep room alive for 180 seconds for auto-reconnects
        const hasConnected = Array.from(roomObj.players.values()).some((p) => !p.disconnected);
        if (!hasConnected && !roomObj.cleanupTimer) {
          roomObj.cleanupTimer = setTimeout(() => {
            const r = rooms.get(rName);
            if (r) {
              const stillConnected = Array.from(r.players.values()).some((p) => !p.disconnected);
              if (!stillConnected) {
                for (const p of r.players.values()) {
                  if (p.disconnectTimer) clearTimeout(p.disconnectTimer);
                }
                rooms.delete(rName);
                io.emit('rooms_list', getPublicRoomList());
              }
            }
          }, 180000);
        }
      }

      socket.leave(rName);
      currentRoom = null;
      playerData = null;
      io.emit('rooms_list', getPublicRoomList());
    }

    socket.on('leave_room', () => {
      leaveCurrentRoom(true);
      socket.emit('left_room_success');
    });

    socket.on('disconnect', () => {
      leaveCurrentRoom(false);
    });
  });
}

