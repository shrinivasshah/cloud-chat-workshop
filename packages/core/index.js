export class InputError extends Error { constructor(message, status = 400) { super(message); this.status = status; } }
export function validateMessage(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input) || ['room','author','text'].some(key => typeof input[key] !== 'string')) throw new InputError('Room, name and message must be strings.');
  const room = input.room.trim();
  const author = input.author.trim();
  const text = input.text.trim();
  if (author.includes('\0') || text.includes('\0')) throw new InputError('Names and messages must not contain NUL characters.');
  if (!/^[a-z0-9-]{1,40}$/.test(room)) throw new InputError('Room must use 1–40 lowercase letters, numbers or hyphens.');
  if (!author || author.length > 40) throw new InputError('Name must contain 1–40 characters.');
  if (!text || text.length > 2000) throw new InputError('Message must contain 1–2000 characters.');
  return { room, author, text };
}
export function makeMessage(input) {
  return { ...validateMessage(input), id: crypto.randomUUID(), createdAt: new Date().toISOString() };
}
export function mergeMessages(previous, incoming) {
  return [...new Map([...previous, ...incoming].map(message => [message.id, message])).values()]
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
}
