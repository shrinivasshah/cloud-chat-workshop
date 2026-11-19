const rooms = new Map();
export async function initializeStore() {}
export async function saveMessage(message) { recordMessage(message); return message; }
export function recordMessage(message) {
  const messages = rooms.get(message.room) || [];
  if (!messages.some(item => item.id === message.id)) messages.push(message);
  rooms.set(message.room, messages.slice(-100));
}
export async function listMessages(room) { return rooms.get(room) || []; }
export const storageMode = 'per-backend memory';
