import { summarizeRoom } from './catchup.js';
import http from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';
import { makeMessage, InputError } from '@workshop/core';
import { connectBroker, publishEvent, EXCHANGE, JOBS } from './broker.js';
import { initializeStore, saveMessage, recordMessage, listMessages, storageMode, checkStorage, startOutbox, closeStore } from './store.js';
const backendId = process.env.BACKEND_ID || 'local-backend';
const jobs = new Map();
await initializeStore();
const { connection, channel } = await connectBroker();
const sockets = new WebSocketServer({ noServer: true, maxPayload: 16384 });
function json(response, status, data) { if(response.destroyed) return; response.writeHead(status, { 'content-type':'application/json', 'cache-control':'no-store', 'x-backend-id': backendId }); response.end(JSON.stringify(data)); }
async function body(request) {
  if (Number(request.headers['content-length']) > 16384) { request.resume(); throw new InputError('Request body is too large.',413); }
  const chunks = []; let bytes = 0;
  for await (const chunk of request.iterator({destroyOnReturn:false})) { bytes += chunk.length; if (bytes > 16384) { request.resume(); throw new InputError('Request body is too large.',413); } chunks.push(chunk); }
  let data; try { data = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { throw new InputError('Body must be valid JSON.'); }
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new InputError('Body must be a JSON object.');
  return data;
}
function allowedOrigin(origin) { if (!origin) return true; try { const url=new URL(origin); return ['http:','https:'].includes(url.protocol) && ['localhost','127.0.0.1','[::1]'].includes(url.hostname); } catch { return false; } }
const server = http.createServer(async (request, response) => {
  try {
    if (!allowedOrigin(request.headers.origin)) return json(response,403,{error:'Only local workshop origins are allowed.'});
    const url = new URL(request.url, 'http://localhost');
    if (request.method === 'GET' && url.pathname === '/api/live') return json(response,200,{ok:true,backendId});
    if (request.method === 'GET' && url.pathname === '/api/health') { await checkStorage(); return json(response, 200, { ok: true, backendId, storageMode }); }
    const catchupRoute = url.pathname.match(/^\/api\/rooms\/([a-z0-9-]{1,40})\/catch-up$/);
    if(catchupRoute && request.method==='POST') {
      const options=await body(request);const controller=new AbortController();
      response.on('close',()=>{if(!response.writableEnded)controller.abort();});
      const result=await summarizeRoom(await listMessages(catchupRoute[1]),{limit:options.limit,after:options.after},{signal:controller.signal});
      return json(response,200,{...result,room:catchupRoute[1]});
    }
    const roomRoute = url.pathname.match(/^\/api\/rooms\/([a-z0-9-]{1,40})\/messages$/);
    if (roomRoute && request.method === 'GET') return json(response, 200, { messages: await listMessages(roomRoute[1]), backendId });
    if (roomRoute && request.method === 'POST') {
      const input = await body(request);
      const message = makeMessage({ room: roomRoute[1], author: input.author, text: input.text });
      await saveMessage(message);
      return json(response, 201, { message, backendId });
    }
    if (url.pathname === '/api/jobs' && request.method === 'POST') {
      const job = { id: crypto.randomUUID(), text: 'A separate competing-consumer demo job', createdAt: new Date().toISOString() };
      channel.sendToQueue(JOBS, Buffer.from(JSON.stringify(job)), { persistent: true, contentType:'application/json' });
      await channel.waitForConfirms(); return json(response, 202, { job });
    }
    if (url.pathname === '/api/jobs/results' && request.method === 'GET') return json(response, 200, { results: [...jobs.values()] });
    return json(response, 404, { error:'Not found.' });
  } catch (error) { console.error(error.message); if (!response.headersSent) json(response, error.status || 503, { error: error.status ? error.message : 'Service unavailable. Please retry.' }); }
});
const { queue } = await channel.assertQueue('', { exclusive: true, autoDelete: true });
await channel.bindQueue(queue, EXCHANGE, '');
const { consumerTag } = await channel.consume(queue, envelope => {
  if (!envelope) { if (!connection.workshopClosing) process.exit(1); return; }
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
  if (!allowedOrigin(request.headers.origin)) { socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n'); socket.destroy(); return; }
  let url; try { url = new URL(request.url, 'http://localhost'); } catch { socket.destroy(); return; }
  const room = url.searchParams.get('room') || '';
  if (url.pathname !== '/ws' || !/^[a-z0-9-]{1,40}$/.test(room)) { socket.destroy(); return; }
  // Local unauthenticated lab only. Production must authenticate and authorize rooms.
  sockets.handleUpgrade(request, socket, head, ws => { ws.room = room; ws.isAlive = true; ws.on('pong', () => { ws.isAlive = true; }); ws.on('error', () => {}); ws.send(JSON.stringify({ type:'joined', room, backendId })); });
});
const heartbeat = setInterval(() => { for (const socket of sockets.clients) { if (!socket.isAlive) { socket.terminate(); continue; } socket.isAlive = false; socket.ping(); } }, 30000);
heartbeat.unref();
const stopOutbox = startOutbox(event => publishEvent(channel, event));
server.listen(Number(process.env.PORT || 4100), process.env.HOST || '127.0.0.1', () => console.log(JSON.stringify({ ready: true, backendId, subscriberQueue: queue, storageMode })));

let shuttingDown = false;
async function shutdown() {
  if (shuttingDown) return; shuttingDown = true;
  const deadline = setTimeout(() => process.exit(1), 8000); deadline.unref();
  connection.workshopClosing = true; clearInterval(heartbeat);
  for (const socket of sockets.clients) socket.close(1001, 'Server restarting');
  const closed = new Promise(resolve => server.close(resolve));
  try { await stopOutbox(); await channel.cancel(consumerTag); await closed; await connection.close(); await closeStore(); process.exit(0); }
  catch (error) { console.error('Shutdown:', error.message); process.exit(1); }
}
process.on('SIGTERM', shutdown); process.on('SIGINT', shutdown);
