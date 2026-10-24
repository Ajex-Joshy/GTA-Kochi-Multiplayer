import { defineConfig } from 'vite';
import { Server } from 'socket.io';
import { setupMultiplayerServer } from './server/multiplayerServer.js';

function multiplayerPlugin() {
  return {
    name: 'multiplayer-socket-server',
    configureServer(server) {
      if (server.httpServer) {
        const io = new Server(server.httpServer, {
          cors: { origin: '*' },
          pingInterval: 20000,
          pingTimeout: 45000,
          connectTimeout: 30000,
        });
        setupMultiplayerServer(io);
        console.log('[Multiplayer] Attached Socket.IO to Vite Dev Server');
      }
    },
  };
}

export default defineConfig({
  plugins: [multiplayerPlugin()],
  server: { host: '127.0.0.1', port: 5173, strictPort: false, open: false },
  build: { target: 'es2022', chunkSizeWarningLimit: 2000 },
});

