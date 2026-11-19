import http from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';
import { makeMessage } from '@workshop/core';
import { connectBroker, publishEvent, EXCHANGE, JOBS } from './broker.js';
import { initializeStore, saveMessage, recordMessage, listMessages, storageMode } from './store.js';
const backendId = process.env.BACKEND_ID || 'local-backend';
const jobs = new Map();
await initializeStore();
const { channel } = await connectBroker();
const sockets = new WebSocketServer({ noServer: true, maxPayload: 16384 });
function json(response, status, data) { response.writeHead(status, { 'content-type':'application/json', 'cache-control':'no-store', 'x-backend-id': backendId }); response.end(JSON.stringify(data)); }
async function body(request) {
  let data = ''; for await (const chunk of request) { data += chunk; if (data.length > 16384) throw new Error('Request body is too large.'); }
  try { return JSON.parse(data); } catch { throw new Error('Body must be valid JSON.'); }
}
const server = http.createServer(async (request, response) => {
  try {
    const url = new URL(request.url, 'http://localhost');
    if (request.method === 'GET' && url.pathname === '/api/health') return json(response, 200, { ok: true, backendId, storageMode });
    const roomRoute = url.pathname.match(/^\/api\/rooms\/([a-z0-9-]{1,40})\/messages$/);
    if (roomRoute && request.method === 'GET') return json(response, 200, { messages: await listMessages(roomRoute[1]), backendId });
    if (roomRoute && request.method === 'POST') {
      const input = await body(request);
      const message = makeMessage({ room: roomRoute[1], author: input.author, text: input.text });
      await saveMessage(message);
      await publishEvent(channel, { type:'message', message });
      return json(response, 201, { message, backendId });
    }
    if (url.pathname === '/api/jobs' && request.method === 'POST') {
      const job = { id: crypto.randomUUID(), text: 'A separate competing-consumer demo job', createdAt: new Date().toISOString() };
      channel.sendToQueue(JOBS, Buffer.from(JSON.stringify(job)), { persistent: true, contentType:'application/json' });
      await channel.waitForConfirms(); return json(response, 202, { job });
    }
    if (url.pathname === '/api/jobs/results' && request.method === 'GET') return json(response, 200, { results: [...jobs.values()] });
    return json(response, 404, { error:'Not found.' });
  } catch (error) { console.error(error.message); if (!response.headersSent) json(response, error.message.includes('must') || error.message.includes('too large') ? 400 : 503, { error: error.message }); }
});
const { queue } = await channel.assertQueue('', { exclusive: true, autoDelete: true });
await channel.bindQueue(queue, EXCHANGE, '');
await channel.consume(queue, envelope => {
  if (!envelope) return;
  try {
    const event = JSON.parse(envelope.content.toString());
    if (event.type === 'message') {
      recordMessage(event.message);
      const payload = JSON.stringify(event);
      for (const socket of sockets.clients) if (socket.room === event.message.room && socket.readyState === WebSocket.OPEN) {
        if (socket.bufferedAmount > 1024 * 1024) socket.close(1013, 'Client too slow'); else socket.send(payload);
      }
    }
    if (event.type === 'job.completed') { jobs.set(event.jobId, event); if (jobs.size > 100) jobs.delete(jobs.keys().next().value); }
    channel.ack(envelope);
  } catch (error) { console.error('Invalid event:', error.message); channel.nack(envelope, false, false); }
});
server.on('upgrade', (request, socket, head) => {
  const url = new URL(request.url, 'http://localhost');
  const room = url.searchParams.get('room') || '';
  if (url.pathname !== '/ws' || !/^[a-z0-9-]{1,40}$/.test(room)) { socket.destroy(); return; }
  // Local unauthenticated lab only. Production must authenticate and authorize rooms.
  sockets.handleUpgrade(request, socket, head, ws => { ws.room = room; ws.isAlive = true; ws.on('pong', () => { ws.isAlive = true; }); ws.on('error', () => {}); ws.send(JSON.stringify({ type:'joined', room, backendId })); });
});
const heartbeat = setInterval(() => { for (const socket of sockets.clients) { if (!socket.isAlive) { socket.terminate(); continue; } socket.isAlive = false; socket.ping(); } }, 30000);
heartbeat.unref();
server.listen(Number(process.env.PORT || 4100), process.env.HOST || '127.0.0.1', () => console.log(JSON.stringify({ ready: true, backendId, subscriberQueue: queue, storageMode })));
