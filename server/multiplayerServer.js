// Socket.IO Room-Based Multiplayer Server for Kochi Open World

export function setupMultiplayerServer(io) {
  // roomName -> { password: string|null, createdAt: number, hostId: string, players: Map<socketId, PlayerData> }
  const rooms = new Map();

  function getPublicRoomList() {
    const list = [];
    for (const [name, room] of rooms.entries()) {
      list.push({
        name,
        hasPassword: !!room.password,
        playerCount: room.players.size,
        maxPlayers: 8,
        createdAt: room.createdAt,
        startingVehicle: room.startingVehicle || 'porsche',
      });
    }
    return list;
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
    socket.on('create_room', ({ roomName, password, playerName, vehicleType }, callback) => {
      const cleanName = (roomName || '').trim().slice(0, 24);
      if (!cleanName) {
        return callback?.({ success: false, error: 'Room name cannot be empty.' });
      }

      if (rooms.has(cleanName)) {
        return callback?.({ success: false, error: 'A room with this name already exists.' });
      }

      if (currentRoom) {
        leaveCurrentRoom();
      }

      const startingVehicle = vehicleType || 'porsche';
      const roomObj = {
        name: cleanName,
        password: password ? String(password).trim() : null,
        createdAt: Date.now(),
        hostId: socket.id,
        startingVehicle,
        players: new Map(),
      };

      rooms.set(cleanName, roomObj);
      currentRoom = cleanName;

      playerData = {
        id: socket.id,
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
      };

      roomObj.players.set(socket.id, playerData);
      socket.join(cleanName);

      callback?.({
        success: true,
        roomName: cleanName,
        playerId: socket.id,
        startingVehicle,
        players: Array.from(roomObj.players.values()),
      });

      // Broadcast updated room list to lobby
      io.emit('rooms_list', getPublicRoomList());
    });

    // Join Room
    socket.on('join_room', ({ roomName, password, playerName }, callback) => {
      const cleanName = (roomName || '').trim();
      const roomObj = rooms.get(cleanName);

      if (!roomObj) {
        return callback?.({ success: false, error: 'Room does not exist.' });
      }

      if (roomObj.players.size >= 8) {
        return callback?.({ success: false, error: 'Room is full (max 8 drivers).' });
      }

      if (roomObj.password && roomObj.password !== String(password || '').trim()) {
        return callback?.({ success: false, error: 'Incorrect room password.' });
      }

      if (currentRoom) {
        leaveCurrentRoom();
      }

      const startingVehicle = roomObj.startingVehicle || 'porsche';
      currentRoom = cleanName;
      playerData = {
        id: socket.id,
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
      };

      roomObj.players.set(socket.id, playerData);
      socket.join(cleanName);

      // Notify existing players in room
      socket.to(cleanName).emit('player_joined', playerData);

      callback?.({
        success: true,
        roomName: cleanName,
        playerId: socket.id,
        startingVehicle,
        players: Array.from(roomObj.players.values()),
      });

      io.emit('rooms_list', getPublicRoomList());
    });

    // State sync (sent at 20-30Hz by active players)
    socket.on('player_update', (data) => {
      if (!currentRoom || !playerData) return;
      const roomObj = rooms.get(currentRoom);
      if (!roomObj) return;

      // Update cached state
      Object.assign(playerData, data, { id: socket.id, lastSeen: Date.now() });

      // Relay to other clients in room
      socket.to(currentRoom).emit('player_updated', playerData);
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
      socket.to(currentRoom).emit('player_horn_event', { id: socket.id, honk: !!isHonking });
    });

    // Ping / Pong for latency calculation
    socket.on('ping_check', (timestamp, callback) => {
      callback?.(timestamp);
    });

    // Leave room
    function leaveCurrentRoom() {
      if (!currentRoom) return;
      const roomObj = rooms.get(currentRoom);
      if (roomObj) {
        roomObj.players.delete(socket.id);
        socket.to(currentRoom).emit('player_left', { id: socket.id, name: playerData?.name });

        if (roomObj.players.size === 0) {
          rooms.delete(currentRoom);
        } else if (roomObj.hostId === socket.id) {
          // Reassign host
          const nextHost = roomObj.players.keys().next().value;
          roomObj.hostId = nextHost;
          io.to(currentRoom).emit('host_changed', { hostId: nextHost });
        }
      }

      socket.leave(currentRoom);
      currentRoom = null;
      playerData = null;
      io.emit('rooms_list', getPublicRoomList());
    }

    socket.on('leave_room', () => {
      leaveCurrentRoom();
      socket.emit('left_room_success');
    });

    socket.on('disconnect', () => {
      leaveCurrentRoom();
    });
  });
}
