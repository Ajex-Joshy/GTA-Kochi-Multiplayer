import http from 'http';
import { Server } from 'socket.io';
import { setupMultiplayerServer } from './multiplayerServer.js';

const PORT = process.env.PORT || 3001;
const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ status: 'ok', game: 'Kochi Miniature Multiplayer Server' }));
});

const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
  pingInterval: 20000,
  pingTimeout: 45000,
  connectTimeout: 30000,
  maxHttpBufferSize: 1e6,
});

setupMultiplayerServer(io);

server.listen(PORT, () => {
  console.log(`[Multiplayer] Kochi Room Server listening on http://localhost:${PORT}`);
});
