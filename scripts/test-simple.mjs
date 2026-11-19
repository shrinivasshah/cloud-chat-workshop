import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { WebSocket } from 'ws';
const mode=process.env.CHAT_MODE||'pair',port=4202,clients=[];
const child=spawn(process.execPath,['apps/simple/server.js'],{env:{...process.env,CHAT_MODE:mode,SIMPLE_PORT:String(port)},stdio:['ignore','pipe','pipe']});
let log='';child.stdout.on('data',data=>log+=data);child.stderr.on('data',data=>log+=data);
async function wait(fn){for(let i=0;i<150;i++){const result=await fn();if(result)return result;await new Promise(r=>setTimeout(r,40));}throw new Error('Timed out. '+log);}
function client(name){const ws=new WebSocket(`ws://127.0.0.1:${port}/ws?person=${encodeURIComponent(name)}`,{origin:'http://127.0.0.1:3200'});const events=[];ws.on('message',raw=>events.push(JSON.parse(raw)));ws.on('error',()=>{});clients.push(ws);return {ws,events,wait:type=>wait(()=>events.find(e=>e.type===type))};}
try{
 await wait(async()=>{try{return (await fetch(`http://127.0.0.1:${port}/api/health`)).ok;}catch{return false;}});
 const a=client('Ada'),b=client('Ben');await a.wait('joined');await b.wait('joined');
 if(mode==='pair'){const c=client('Charlie');assert.match((await c.wait('rejected')).error,/exactly two seats/);const duplicate=client('Ada');assert.match((await duplicate.wait('rejected')).error,/already connected/);}
 else {const c=client('Charlie');await c.wait('joined');assert.equal((await (await fetch(`http://127.0.0.1:${port}/api/health`)).json()).participants.length,3);}
 a.ws.send(JSON.stringify({type:'message',requestId:'first',text:'Unicode ✓ नमस्ते',author:'Impersonator'}));
 const message=(await b.wait('message')).message;assert.equal(message.author,'Ada');assert.equal(message.text,'Unicode ✓ नमस्ते');assert.equal((await a.wait('sent')).requestId,'first');
 a.ws.send(JSON.stringify({type:'message',requestId:'bad',text:'\0'}));assert.match((await a.wait('error')).error,/NUL/);
 a.ws.close();await wait(()=>a.ws.readyState===WebSocket.CLOSED);const replacement=client('Ada');assert.equal((await replacement.wait('joined')).messages[0].id,message.id);
 const rejected=await new Promise(resolve=>{const ws=new WebSocket(`ws://127.0.0.1:${port}/ws?person=Eve`,{origin:'https://external.example'});ws.on('unexpected-response',(_,res)=>{resolve(res.statusCode);res.destroy();});ws.on('error',()=>{});clients.push(ws);});assert.equal(rejected,403);
 console.log(`${mode}: admission, real delivery, server-assigned author, validation, reconnect history and origin guard passed.`);
}finally{for(const ws of clients)ws.terminate();child.kill('SIGTERM');}
