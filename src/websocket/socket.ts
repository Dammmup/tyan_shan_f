import { io, type Socket } from 'socket.io-client';
import { refreshAccessToken } from '../api/client';
import { useAuthStore } from '../stores/authStore';

const wsUrl = import.meta.env.VITE_WS_URL || 'http://localhost:3000';

/** The server hung up, most often on an expired token; try again this soon. */
const KNOCK_AGAIN_MS = 3_000;

let socket: Socket | null = null;

/**
 * The live connection of the person signed in. The server puts it into the
 * right rooms by itself, so pages only have to listen.
 */
export function getSocket(): Socket {
  if (socket) return socket;
  const created = io(wsUrl, {
    autoConnect: false,
    transports: ['websocket', 'polling'],
    // Some routers and antiviruses cut websockets; plain requests get through.
    tryAllTransports: true,
    reconnectionDelayMax: 5_000,
    // Read on every attempt: the token changes every quarter of an hour.
    auth: (cb) => cb({ token: useAuthStore.getState().accessToken }),
  });
  created.on('disconnect', (reason) => {
    if (reason !== 'io server disconnect') return;
    const stale = useAuthStore.getState().accessToken ?? undefined;
    window.setTimeout(() => {
      void refreshAccessToken(stale)
        .catch(() => null)
        .then(() => {
          if (socket === created && useAuthStore.getState().user) created.connect();
        });
    }, KNOCK_AGAIN_MS);
  });
  socket = created;
  return created;
}

export function connectSocket(): Socket {
  const s = getSocket();
  if (!s.connected) s.connect();
  return s;
}

export function disconnectSocket(): void {
  socket?.disconnect();
  socket = null;
}
