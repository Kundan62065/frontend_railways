import { io } from 'socket.io-client';

const BACKEND_URL = import.meta.env.VITE_SOCKET_URL ||
  (import.meta.env.VITE_API_BASE_URL?.replace('/api/v1', '')) ||
  'http://localhost:8000';

let socket = null;

export const initSocket = (token) => {
  if (socket?.connected) return socket;
  socket = io(BACKEND_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 2000,
  });
  socket.on('connect',       () => console.log('✅ Socket connected:', socket.id));
  socket.on('disconnect',    (r) => console.log('❌ Socket disconnected:', r));
  socket.on('connect_error', (e) => console.warn('⚠️ Socket error:', e.message));
  return socket;
};

export const getSocket         = () => socket;
export const disconnectSocket  = () => { if (socket) { socket.disconnect(); socket = null; } };
export const joinShiftRoom     = (shiftId) => socket?.connected && socket.emit('join:shift', shiftId);
export const leaveShiftRoom    = (shiftId) => socket?.connected && socket.emit('leave:shift', shiftId);
export const isSocketConnected = () => socket?.connected || false;

export const subscribeToDutyAlerts = (onAlert) => {
  if (!socket) return () => {};
  socket.on('dutyAlert', onAlert);
  return () => socket.off('dutyAlert', onAlert);
};

export const subscribeToShiftUpdates = (onUpdate) => {
  if (!socket) return () => {};
  socket.on('shift:created', onUpdate);
  socket.on('shift:updated', onUpdate);
  socket.on('shiftCompleted', onUpdate);
  return () => {
    socket.off('shift:created', onUpdate);
    socket.off('shift:updated', onUpdate);
    socket.off('shiftCompleted', onUpdate);
  };
};

export default { initSocket, getSocket, disconnectSocket, joinShiftRoom, leaveShiftRoom, subscribeToDutyAlerts, subscribeToShiftUpdates, isSocketConnected };
