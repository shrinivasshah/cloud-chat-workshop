import http from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';
import { makeMessage } from '@workshop/core';
const pair = process.env.CHAT_MODE !== 'group';
const seats = new Map();
const history = [];
const sockets = new WebSocketServer({ noServer:true, maxPayload:8192 });
function localOrigin(origin) { if(!origin)return true;try {const u=new URL(origin);return ['http:','https:'].includes(u.protocol)&&['localhost','127.0.0.1','[::1]'].includes(u.hostname);}catch{return false;} }
const server = http.createServer((req,res)=>{
 const ok = req.url==='/api/health';
 res.writeHead(ok?200:404,{'content-type':'application/json','cache-control':'no-store'});
 res.end(JSON.stringify(ok?{ok:true,mode:pair?'pair':'group',participants:[...seats.keys()],capacity:pair?2:32}:{error:'Not found'}));
});
function broadcast(event) {const data=JSON.stringify(event);for(const ws of seats.values())if(ws.readyState===WebSocket.OPEN){if(ws.bufferedAmount>1024*1024)ws.close(1013,'Client too slow');else ws.send(data);} }
server.on('upgrade',(request,socket,head)=>{
 let url;try{url=new URL(request.url,'http://localhost');}catch{socket.destroy();return;}
 if(url.pathname!=='/ws'||!localOrigin(request.headers.origin)){socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');socket.destroy();return;}
 const name=(url.searchParams.get('person')||'').trim();
 sockets.handleUpgrade(request,socket,head,ws=>{
  let error;
  if(!name||name.length>40||name.includes('\0'))error='Choose a name with 1–40 characters.';
  else if(pair&&!['Ada','Ben'].includes(name))error='This lesson has exactly two seats: Ada and Ben.';
  else if(seats.has(name))error=`${name} is already connected. Close that tab or choose the other seat.`;
  else if(seats.size>=(pair?2:32))error=pair?'Both seats are taken.':'This local lab supports 32 active participants.';
  if(error){ws.send(JSON.stringify({type:'rejected',error}));ws.close(4003,'Seat unavailable');return;}
  seats.set(name,ws);ws.isAlive=true;ws.on('pong',()=>ws.isAlive=true);ws.on('error',()=>{});
  ws.send(JSON.stringify({type:'joined',backendId:'one-local-server',name,messages:history}));
  broadcast({type:'presence',participants:[...seats.keys()]});
  ws.on('message',raw=>{
   let input;
   try{
    input=JSON.parse(raw.toString());
    if(!input||input.type!=='message'||typeof input.requestId!=='string'||input.requestId.length>80)throw new Error('Invalid message request.');
    // The server assigns author from the claimed seat, never from message payload.
    const message=makeMessage({room:'general',author:name,text:input.text});
    history.push(message);if(history.length>100)history.shift();
    broadcast({type:'message',message});
    ws.send(JSON.stringify({type:'sent',requestId:input.requestId}));
   }catch(error){ws.send(JSON.stringify({type:'error',error:error.message,requestId:input?.requestId}));}
  });
  ws.on('close',()=>{if(seats.get(name)===ws)seats.delete(name);broadcast({type:'presence',participants:[...seats.keys()]});});
 });
});
const heartbeat=setInterval(()=>{for(const ws of seats.values()){if(!ws.isAlive){ws.terminate();continue;}ws.isAlive=false;ws.ping();}},15000);heartbeat.unref();
server.listen(Number(process.env.SIMPLE_PORT||4201),'127.0.0.1',()=>console.log(`Local ${pair?'two-person':'group'} chat API on 127.0.0.1:${process.env.SIMPLE_PORT||4201}`));
function stop(){clearInterval(heartbeat);for(const ws of sockets.clients)ws.close(1001,'Server stopping');server.close(()=>process.exit(0));setTimeout(()=>process.exit(1),3000).unref();}
process.on('SIGINT',stop);process.on('SIGTERM',stop);
